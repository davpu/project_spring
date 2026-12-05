import type { GatewayDto, PlanterDto } from '@org/shared';
import { gatewayOnline, getThreshold, soilStatus } from '../../lib/moisture';

/** A planter's soil status against its own (browser-stored) limit. */
export const planterStatus = (planter: PlanterDto, now: number) =>
  soilStatus(planter, getThreshold(planter.id), now);

/** What the dashboard flags: dry and stale planters, offline gateways. */
export function summarize(
  items: PlanterDto[],
  gatewayItems: GatewayDto[],
  now: number,
) {
  const dry = items.filter((p) => planterStatus(p, now) === 'dry');
  const stale = items.filter((p) => planterStatus(p, now) === 'stale');
  // A gateway that never reported is not "offline", it is still being set up.
  const offline = gatewayItems.filter(
    (g) => g.lastSeenAt !== null && !gatewayOnline(g, now),
  );
  const online = gatewayItems.filter((g) => gatewayOnline(g, now)).length;
  return {
    dry,
    stale,
    offline,
    online,
    attention: dry.length + stale.length + offline.length,
  };
}
