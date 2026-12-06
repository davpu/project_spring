import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getRouteApi, useNavigate } from '@tanstack/react-router';
import type { GatewayDto } from '@org/shared';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import {
  ActionCell,
  Cell,
  DataTable,
  Num,
  TableRow,
} from '../../components/DataTable';
import { EmptyNote } from '../../components/EmptyNote';
import { Loaded } from '../../components/Loaded';
import { Muted, Row, Stack } from '../../components/layout';
import { formatDate, formatRelative } from '../../lib/format';
import { useUnpairGateway } from '../../api/mutations';
import { gatewayListQuery, keys } from '../../api/queries';
import { GatewayStatus } from './GatewayStatus';
import { PairDialog } from './PairDialog';

const route = getRouteApi('/spring/gateways');

export function GatewaysView() {
  const pairNow = route.useSearch({ select: (search) => !!search.pair });
  const navigate = useNavigate();
  const list = useQuery(gatewayListQuery());
  const queryClient = useQueryClient();
  const unpair = useUnpairGateway();
  const [pairingOpen, setPairingOpen] = useState(pairNow);
  const [justPaired, setJustPaired] = useState(false);
  const [toRemove, setToRemove] = useState<GatewayDto | null>(null);

  const openPairing = () => {
    setJustPaired(false);
    setPairingOpen(true);
  };
  const closePairing = () => {
    setPairingOpen(false);
    // Forget the "open the dialog" request so Back or a reload does not
    // open it again.
    if (pairNow) {
      void navigate({
        to: '/gateways',
        search: (prev) => ({ ...prev, pair: undefined }),
        replace: true,
      });
    }
  };

  const now = Date.now();

  return (
    <Stack>
      <Row style={{ justifyContent: 'space-between' }}>
        <Muted>
          Gateways collect readings from your planters and send them here.
        </Muted>
        <Button primary onClick={openPairing}>
          Pair a gateway...
        </Button>
      </Row>

      {justPaired && (
        <p role="status" style={{ margin: 0 }}>
          Gateway paired. Its planters will appear as soon as it sends the first
          readings.
        </p>
      )}

      <Loaded query={list}>
        {(items) =>
          items.length === 0 ? (
            <EmptyNote title="No gateways yet">
              Pair a gateway with a one-time code to start receiving readings.
            </EmptyNote>
          ) : (
            <DataTable
              columns={[
                { label: 'Name' },
                { label: 'Status' },
                { label: 'Last seen' },
                { label: 'Planters', numeric: true },
                { label: 'Paired' },
                { label: 'Actions', hidden: true },
              ]}
            >
              {items.map((g) => (
                <TableRow key={g.id}>
                  <Cell>
                    <b>{g.name}</b>
                  </Cell>
                  <Cell>
                    <GatewayStatus gateway={g} now={now} />
                  </Cell>
                  <Cell>
                    <Muted>{formatRelative(g.lastSeenAt, now)}</Muted>
                  </Cell>
                  <Num>{g.planterCount}</Num>
                  <Cell>
                    <Muted>{formatDate(g.createdAt)}</Muted>
                  </Cell>
                  <ActionCell>
                    <Button size="sm" onClick={() => setToRemove(g)}>
                      Unpair
                    </Button>
                  </ActionCell>
                </TableRow>
              ))}
            </DataTable>
          )
        }
      </Loaded>

      {pairingOpen && (
        <PairDialog
          onClose={closePairing}
          onPaired={() => {
            closePairing();
            setJustPaired(true);
            void queryClient.invalidateQueries({ queryKey: keys.gateways });
          }}
        />
      )}
      {toRemove && (
        <ConfirmDialog
          title="Unpair gateway"
          confirmLabel="Unpair"
          onConfirm={async () => {
            await unpair.mutateAsync(toRemove.id);
            setToRemove(null);
          }}
          onCancel={() => setToRemove(null)}
        >
          Unpair <b>{toRemove.name}</b>? It is cut off from the broker and its
          planters, plants and readings are deleted. To use it again it needs a
          new pairing code.
        </ConfirmDialog>
      )}
    </Stack>
  );
}
