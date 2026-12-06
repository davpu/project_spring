import type { GatewayDto } from '@org/shared';
import { Status } from '../../components/Status';
import { gatewayOnline } from '../../lib/moisture';

/**
 * The API has no online flag: it only records when telemetry last arrived, so
 * "online" means "sent data within the last `STALE_AFTER_MS`".
 */
export function GatewayStatus({
  gateway,
  now,
}: {
  gateway: GatewayDto;
  now: number;
}) {
  if (gateway.lastSeenAt === null) {
    return <Status tone="neutral">Never connected</Status>;
  }
  return gatewayOnline(gateway, now) ? (
    <Status tone="ok">Online</Status>
  ) : (
    <Status tone="warn">Offline</Status>
  );
}
