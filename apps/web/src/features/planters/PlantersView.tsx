import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import type { PlanterDto } from '@org/shared';
import { Button } from '../../ui/Button';
import {
  ActionCell,
  Cell,
  DataTable,
  Num,
  TableRow,
} from '../../components/DataTable';
import { EmptyNote } from '../../components/EmptyNote';
import { Loaded } from '../../components/Loaded';
import { Muted, Stack } from '../../components/layout';
import { formatRelative, formatValue } from '../../lib/format';
import { getThreshold, lastUpdate, soilStatus } from '../../lib/moisture';
import { planterListQuery } from '../../api/queries';
import { DeletePlanterDialog } from './DeletePlanterDialog';
import { SoilStatusText } from './SoilStatusText';

export function PlantersView() {
  const navigate = useNavigate();
  const list = useQuery(planterListQuery());
  const [toDelete, setToDelete] = useState<PlanterDto | null>(null);
  const now = Date.now();

  return (
    <Stack>
      <Muted>Every planter reported by your gateways.</Muted>
      <Loaded query={list}>
        {(items) =>
          items.length === 0 ? (
            <EmptyNote title="No planters yet">
              A planter appears by itself when one of your nodes sends its first
              reading through a paired gateway.
            </EmptyNote>
          ) : (
            <DataTable
              columns={[
                { label: 'Name' },
                { label: 'Status' },
                { label: 'Soil', numeric: true },
                { label: 'Temperature', numeric: true },
                { label: 'Air humidity', numeric: true },
                { label: 'Gateway' },
                { label: 'Updated' },
                { label: 'Actions', hidden: true },
              ]}
            >
              {items.map((p) => (
                <TableRow key={p.id}>
                  <Cell>
                    <b>{p.name}</b>
                  </Cell>
                  <Cell>
                    <SoilStatusText
                      status={soilStatus(p, getThreshold(p.id), now)}
                    />
                  </Cell>
                  <Num>
                    {formatValue('soilHumidity', p.latest.soilHumidity?.value)}
                  </Num>
                  <Num>
                    {formatValue(
                      'airTemperature',
                      p.latest.airTemperature?.value,
                    )}
                  </Num>
                  <Num>
                    {formatValue('airHumidity', p.latest.airHumidity?.value)}
                  </Num>
                  <Cell>{p.gatewayName}</Cell>
                  <Cell>
                    <Muted>{formatRelative(lastUpdate(p), now)}</Muted>
                  </Cell>
                  <ActionCell>
                    <Button
                      size="sm"
                      onClick={() =>
                        void navigate({
                          to: '/planters/$planterId',
                          params: { planterId: p.id },
                        })
                      }
                    >
                      Detail
                    </Button>
                    <Button size="sm" onClick={() => setToDelete(p)}>
                      Delete
                    </Button>
                  </ActionCell>
                </TableRow>
              ))}
            </DataTable>
          )
        }
      </Loaded>

      {toDelete && (
        <DeletePlanterDialog
          planter={toDelete}
          onDeleted={() => setToDelete(null)}
          onCancel={() => setToDelete(null)}
        />
      )}
    </Stack>
  );
}
