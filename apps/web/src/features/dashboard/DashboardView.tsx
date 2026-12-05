import { Button } from 'react95';
import { EmptyNote } from '../../components/EmptyNote';
import { Loaded } from '../../components/Loaded';
import { gateways, planters } from '../../api/endpoints';
import { useResource } from '../../api/useResource';
import type { Navigate } from '../spring/SpringShell';
import { Overview } from './Overview';

const REFRESH_MS = 30_000;

export function DashboardView({ go }: { go: Navigate }) {
  const overview = useResource(
    (signal) =>
      Promise.all([planters.list(signal), gateways.list(signal)]).then(
        ([items, gatewayItems]) => ({ items, gatewayItems }),
      ),
    'dashboard',
    REFRESH_MS,
  );

  return (
    <Loaded resource={overview}>
      {({ items, gatewayItems }) =>
        gatewayItems.length === 0 ? (
          <EmptyNote
            title="Pair your first gateway"
            action={
              <Button
                primary
                onClick={() => go({ tab: 'gateways', pair: true })}
              >
                Pair a gateway...
              </Button>
            }
          >
            A gateway collects the readings from your planters and sends them
            here. Pair one to see your plants on this page.
          </EmptyNote>
        ) : (
          <Overview items={items} gatewayItems={gatewayItems} go={go} />
        )
      }
    </Loaded>
  );
}
