import { z } from 'zod';
import { METRICS, type Metric } from './metrics.js';
import type { GatewayStatus } from './topics.js';

/** Request and response contracts of the REST API, shared with the web app. */

// ---- auth ----------------------------------------------------------------

/** The request schemas (`LoginRequestSchema`, `RegisterRequestSchema`) live in `auth.ts`, shared with the forms. */
export interface UserDto {
  id: string;
  email: string;
}

// ---- gateways, planters, plants -----------------------------------------

export interface GatewayDto {
  id: string;
  name: string;
  lastSeenAt: string | null;
  /**
   * What the gateway last announced on `gateways/<id>/status`: `online` when it
   * connects, `offline` from its last will. Null until it announced anything.
   */
  status: GatewayStatus | null;
  createdAt: string;
  planterCount: number;
}

export interface LatestReadingDto {
  value: number;
  time: string;
}

export interface PlanterDto {
  id: string;
  gatewayId: string;
  gatewayName: string;
  name: string;
  sensorKey: string;
  createdAt: string;
  /** Most recent value per metric; a metric is missing until it was first reported. */
  latest: Partial<Record<Metric, LatestReadingDto>>;
}

export const UpdatePlanterRequestSchema = z.object({
  name: z.string().trim().min(1).max(80),
});
export type UpdatePlanterRequest = z.infer<typeof UpdatePlanterRequestSchema>;

export const PLANT_LIFECYCLES = ['annual', 'biennial', 'perennial'] as const;
export type PlantLifecycle = (typeof PLANT_LIFECYCLES)[number];

export const CreatePlantRequestSchema = z.object({
  species: z.string().trim().min(1).max(120),
  lifecycle: z.enum(PLANT_LIFECYCLES),
  /** Calendar date, `YYYY-MM-DD`. */
  plantedAt: z.iso.date().nullable().optional(),
});
export type CreatePlantRequest = z.infer<typeof CreatePlantRequestSchema>;

export const UpdatePlantRequestSchema = CreatePlantRequestSchema.partial();
export type UpdatePlantRequest = z.infer<typeof UpdatePlantRequestSchema>;

export interface PlantDto {
  id: string;
  planterId: string;
  species: string;
  lifecycle: PlantLifecycle;
  plantedAt: string | null;
  createdAt: string;
}

// ---- readings ------------------------------------------------------------

export const READING_BUCKETS = ['raw', '5min', 'hour', 'day'] as const;
export type ReadingBucket = (typeof READING_BUCKETS)[number];

const IsoInstantSchema = z.iso.datetime({ offset: true });

export const ReadingsQuerySchema = z
  .object({
    metric: z.enum(METRICS),
    /** Defaults to 24 hours before `to`. */
    from: IsoInstantSchema.optional(),
    /** Defaults to now. */
    to: IsoInstantSchema.optional(),
    /** Defaults to a resolution that keeps the response small for the range. */
    bucket: z.enum(READING_BUCKETS).optional(),
  })
  .refine((q) => !q.from || !q.to || Date.parse(q.from) < Date.parse(q.to), {
    message: '`from` must be earlier than `to`',
    path: ['from'],
  });
export type ReadingsQuery = z.infer<typeof ReadingsQuerySchema>;

/** A raw reading has `min === max === avg` and `samples === 1`. */
export interface ReadingPointDto {
  time: string;
  avg: number;
  min: number;
  max: number;
  samples: number;
}

export interface ReadingsResponse {
  metric: Metric;
  bucket: ReadingBucket;
  from: string;
  to: string;
  points: ReadingPointDto[];
}

/**
 * Picks the coarsest bucket that still gives a useful number of points.
 * Never `raw`: a node reports every ~30 s, which is too dense to read as a
 * chart even over a few hours. Ask for `raw` explicitly to get every reading.
 */
export function defaultBucket(from: Date, to: Date): ReadingBucket {
  const hours = (to.getTime() - from.getTime()) / 3_600_000;
  if (hours <= 24) return '5min';
  if (hours <= 14 * 24) return 'hour';
  return 'day';
}

export interface PlanterDetailDto extends PlanterDto {
  plants: PlantDto[];
}

// ---- live updates (GET /live, server-sent events) -------------------------

/** New readings were stored for a planter. */
export interface LiveReadingEvent {
  type: 'reading';
  planterId: string;
  gatewayId: string;
  time: string;
  values: Partial<Record<Metric, number>>;
}

/** A gateway connected to or dropped off the broker. */
export interface LiveGatewayEvent {
  type: 'gateway';
  gatewayId: string;
  status: GatewayStatus;
  at: string;
}

/**
 * One event on the `GET /live` stream, sent as the SSE `data` of a message
 * whose event name is its `type`. Only the signed-in user's own gateways and
 * planters appear. The stream also sends a `ping` event with no data every
 * 25 seconds so proxies do not close an idle connection.
 */
export type LiveEvent = LiveReadingEvent | LiveGatewayEvent;
export const LIVE_EVENT_TYPES = ['reading', 'gateway'] as const;
