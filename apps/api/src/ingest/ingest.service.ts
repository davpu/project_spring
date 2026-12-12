import { Inject, Injectable, Logger } from '@nestjs/common';
import { gateways, planters, readings, type Database } from '@org/db';
import {
  GatewayStatusSchema,
  TelemetryPayloadSchema,
  parseStatusTopic,
  parseTelemetryTopic,
  telemetryToReadings,
  topics,
} from '@org/shared';
import { eq, sql } from '@org/db';
import { PG_FOREIGN_KEY_VIOLATION, pgErrorCode } from '../common/pg-errors';
import { DB } from '../db/db.module';
import { LiveService } from '../live/live.service';
import { DynsecService } from '../mqtt/dynsec.service';
import { MqttService } from '../mqtt/mqtt.service';

export type IngestOutcome =
  | 'stored'
  | 'bad-topic'
  | 'bad-json'
  | 'invalid-payload'
  | 'bad-timestamp'
  | 'unknown-gateway'
  | 'bad-status';

/** Telemetry is a handful of numbers; anything bigger is not from our gateway. */
const MAX_PAYLOAD_BYTES = 4096;
/**
 * A reading's own `ts` is trusted only within this window. Hypertable chunks
 * are created per timestamp, so an arbitrary date would create arbitrary chunks.
 */
const MAX_AGE_MS = 365 * 24 * 3_600_000;
const MAX_FUTURE_MS = 24 * 3_600_000;
const PLANTER_CACHE_LIMIT = 10_000;

/**
 * Persists telemetry the gateways publish. Which gateway a message belongs to
 * comes from its topic, and the broker ACL only lets a gateway publish under
 * its own id, so the topic is trustworthy without checking the sender again.
 */
@Injectable()
export class IngestService {
  private readonly logger = new Logger(IngestService.name);
  /** `gatewayId/sensorKey` -> planter id, to skip a lookup per message. */
  private readonly planterIds = new Map<string, string>();

  constructor(
    @Inject(DB) private readonly db: Database,
    mqtt: MqttService,
    dynsec: DynsecService,
    private readonly live: LiveService,
  ) {
    const filters = [topics.telemetryFilter, topics.statusFilter];
    mqtt.onConnect(async () => {
      await dynsec.ensureIngestAccess();
      await mqtt.subscribe(filters);
      this.logger.log(`Subscribed to ${filters.join(', ')}`);
    });
    mqtt.onMessage(async (topic, payload, retained) => {
      // The dynamic-security replies arrive through the same connection.
      if (topic.startsWith('$CONTROL/')) return;
      const outcome = parseStatusTopic(topic)
        ? await this.handleStatus(topic, payload, new Date(), retained)
        : await this.handleMessage(topic, payload);
      if (outcome !== 'stored') {
        this.logger.warn(`Dropped message on ${topic}: ${outcome}`);
      }
    });
  }

  async handleMessage(
    topic: string,
    payload: Buffer,
    receivedAt = new Date(),
  ): Promise<IngestOutcome> {
    const parsedTopic = parseTelemetryTopic(topic);
    if (!parsedTopic) return 'bad-topic';

    if (payload.length > MAX_PAYLOAD_BYTES) return 'invalid-payload';
    let json: unknown;
    try {
      json = JSON.parse(payload.toString('utf8'));
    } catch {
      return 'bad-json';
    }
    const body = TelemetryPayloadSchema.safeParse(json);
    if (!body.success) return 'invalid-payload';

    const rows = telemetryToReadings(body.data, receivedAt);
    const age = receivedAt.getTime() - rows[0].time.getTime();
    if (age > MAX_AGE_MS || -age > MAX_FUTURE_MS) return 'bad-timestamp';

    const { gatewayId, sensorKey } = parsedTopic;
    const planterId = await this.store(gatewayId, sensorKey, rows);
    if (!planterId) return 'unknown-gateway';

    const [owner] = await this.db
      .update(gateways)
      .set({ lastSeenAt: receivedAt })
      .where(eq(gateways.id, gatewayId))
      .returning({ userId: gateways.userId });
    if (owner) {
      this.live.publish(owner.userId, {
        type: 'reading',
        planterId,
        gatewayId,
        time: rows[0].time.toISOString(),
        values: Object.fromEntries(rows.map((r) => [r.metric, r.value])),
      });
    }
    return 'stored';
  }

  /**
   * A gateway's `online`/`offline` announcement. The gateway publishes it
   * retained, so after the API (re)subscribes it gets every gateway's current
   * state at once, including an `offline` it missed while it was down.
   *
   * A retained `online` is only a claim about the past: a broker restored from
   * persistence replays it even if the gateway never came back, because a
   * broker going down fires no last will. So only a live `online` counts as
   * activity (`lastSeenAt`); the web app treats a gateway as online only while
   * that activity is recent.
   */
  async handleStatus(
    topic: string,
    payload: Buffer,
    receivedAt = new Date(),
    retained = false,
  ): Promise<IngestOutcome> {
    const parsedTopic = parseStatusTopic(topic);
    if (!parsedTopic) return 'bad-topic';
    // An empty retained message is how a status gets cleared (on unpairing).
    if (payload.length === 0) return 'stored';
    const status = GatewayStatusSchema.safeParse(
      payload.toString('utf8').trim(),
    );
    if (!status.success) return 'bad-status';

    const [owner] = await this.db
      .update(gateways)
      .set(
        status.data === 'online' && !retained
          ? { status: status.data, lastSeenAt: receivedAt }
          : { status: status.data },
      )
      .where(eq(gateways.id, parsedTopic.gatewayId))
      .returning({ userId: gateways.userId });
    if (!owner) return 'unknown-gateway';
    if (retained) return 'stored';

    this.live.publish(owner.userId, {
      type: 'gateway',
      gatewayId: parsedTopic.gatewayId,
      status: status.data,
      at: receivedAt.toISOString(),
    });
    return 'stored';
  }

  /** Returns the planter the rows went to, or null for an unknown gateway. */
  private async store(
    gatewayId: string,
    sensorKey: string,
    rows: ReturnType<typeof telemetryToReadings>,
  ): Promise<string | null> {
    // A cached planter id goes stale if the planter was deleted meanwhile; the
    // foreign key then rejects the insert, and one retry re-resolves it.
    for (let attempt = 0; ; attempt++) {
      const planterId = await this.resolvePlanter(gatewayId, sensorKey);
      if (!planterId) return null;
      try {
        await this.db
          .insert(readings)
          .values(rows.map((row) => ({ planterId, ...row })))
          // QoS 1 can redeliver; the primary key makes that harmless.
          .onConflictDoNothing();
        return planterId;
      } catch (error) {
        if (pgErrorCode(error) !== PG_FOREIGN_KEY_VIOLATION || attempt > 0) {
          throw error;
        }
        this.planterIds.delete(`${gatewayId}/${sensorKey}`);
      }
    }
  }

  /**
   * Finds the planter for a sensor key, creating it on first sight so a new
   * node needs no setup. Returns null if the gateway itself does not exist.
   */
  private async resolvePlanter(
    gatewayId: string,
    sensorKey: string,
  ): Promise<string | null> {
    const cacheKey = `${gatewayId}/${sensorKey}`;
    const cached = this.planterIds.get(cacheKey);
    if (cached) return cached;

    try {
      const [row] = await this.db
        .insert(planters)
        .values({ gatewayId, sensorKey, name: sensorKey })
        .onConflictDoUpdate({
          target: [planters.gatewayId, planters.sensorKey],
          // A no-op update, only so RETURNING yields the existing row's id.
          set: { sensorKey: sql`excluded.sensor_key` },
        })
        .returning({ id: planters.id });
      if (this.planterIds.size >= PLANTER_CACHE_LIMIT) this.planterIds.clear();
      this.planterIds.set(cacheKey, row.id);
      return row.id;
    } catch (error) {
      if (pgErrorCode(error) === PG_FOREIGN_KEY_VIOLATION) return null;
      throw error;
    }
  }
}
