import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { Button } from '../../ui/Button';
import { EmptyNote } from '../../components/EmptyNote';
import { Loaded, type QueryState } from '../../components/Loaded';
import { gatewayListQuery, planterListQuery } from '../../api/queries';
import { Overview } from './Overview';

export function DashboardView() {
  const navigate = useNavigate();
  // The same queries the Planters and Gateways tabs use, so switching tabs
  // shows cached data straight away.
  const planterList = useQuery(planterListQuery());
  const gatewayList = useQuery(gatewayListQuery());
  const overview: QueryState<{
    items: NonNullable<typeof planterList.data>;
    gatewayItems: NonNullable<typeof gatewayList.data>;
  }> = {
    data:
      planterList.data && gatewayList.data
        ? { items: planterList.data, gatewayItems: gatewayList.data }
        : undefined,
    error: planterList.error ?? gatewayList.error,
    dataUpdatedAt: Math.min(
      planterList.dataUpdatedAt,
      gatewayList.dataUpdatedAt,
    ),
    refetch: () => Promise.all([planterList.refetch(), gatewayList.refetch()]),
  };

  return (
    <Loaded query={overview}>
      {({ items, gatewayItems }) =>
        gatewayItems.length === 0 ? (
          <EmptyNote
            title="Pair your first gateway"
            action={
              <Button
                primary
                onClick={() =>
                  void navigate({ to: '/gateways', search: { pair: true } })
                }
              >
                Pair a gateway...
              </Button>
            }
          >
            A gateway collects the readings from your planters and sends them
            here. Pair one to see your plants on this page.
          </EmptyNote>
        ) : (
          <Overview items={items} gatewayItems={gatewayItems} />
        )
      }
    </Loaded>
  );
}
