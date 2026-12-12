import { Inject, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { gateways, type Database } from '@org/db';
import { topics, type GatewayDto } from '@org/shared';
import { and, desc, eq, sql } from '@org/db';
import { DB } from '../db/db.module';
import { DynsecService } from '../mqtt/dynsec.service';
import { MqttService } from '../mqtt/mqtt.service';

@Injectable()
export class GatewaysService {
  private readonly logger = new Logger(GatewaysService.name);

  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly dynsec: DynsecService,
    private readonly mqtt: MqttService,
  ) {}

  async list(userId: string): Promise<GatewayDto[]> {
    const rows = await this.db
      .select({
        id: gateways.id,
        name: gateways.name,
        lastSeenAt: gateways.lastSeenAt,
        status: gateways.status,
        createdAt: gateways.createdAt,
        planterCount: sql<number>`(
          select count(*)::int from planters p where p.gateway_id = gateways.id
        )`,
      })
      .from(gateways)
      .where(eq(gateways.userId, userId))
      .orderBy(desc(gateways.createdAt));
    return rows.map((row) => ({
      ...row,
      lastSeenAt: row.lastSeenAt?.toISOString() ?? null,
      createdAt: row.createdAt.toISOString(),
    }));
  }

  /**
   * Unpairs a gateway. The broker credentials are revoked first: if that fails
   * nothing is deleted and the call can be retried, whereas deleting the row
   * first could leave a working credential behind with no record of it.
   */
  async remove(userId: string, id: string): Promise<void> {
    const [owned] = await this.db
      .select({ id: gateways.id })
      .from(gateways)
      .where(and(eq(gateways.id, id), eq(gateways.userId, userId)));
    if (!owned) throw new NotFoundException();

    await this.dynsec.removeGateway(id);
    await this.db.delete(gateways).where(eq(gateways.id, id));
    // Revoking the client drops its connection, which makes the broker publish
    // its last will; clear that retained status so it does not outlive the
    // gateway. Best effort: a leftover status names a gateway that no longer
    // exists, which ingest ignores.
    await this.mqtt
      .publish(topics.status(id), '', { qos: 1, retain: true })
      .catch((error: unknown) =>
        this.logger.warn(`Could not clear status of ${id}: ${String(error)}`),
      );
  }
}
