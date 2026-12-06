import { useNavigate } from '@tanstack/react-router';
import type { GatewayDto, PlanterDto } from '@org/shared';
import { Button } from '../../ui/Button';
import { GroupBox } from '../../ui/GroupBox';
import {
  ActionCell,
  Cell,
  DataTable,
  Num,
  TableRow,
} from '../../components/DataTable';
import { Muted, Row, Stack } from '../../components/layout';
import { Status } from '../../components/Status';
import { TextLink } from '../../components/TextLink';
import { Tile } from '../../components/Tile';
import { formatRelative, formatValue } from '../../lib/format';
import { getThreshold, lastUpdate } from '../../lib/moisture';
import { MoistureBar } from '../planters/MoistureBar';
import { SoilStatusText } from '../planters/SoilStatusText';
import { planterStatus, summarize } from './attention';

export function Overview({
  items,
  gatewayItems,
}: {
  items: PlanterDto[];
  gatewayItems: GatewayDto[];
}) {
  const navigate = useNavigate();
  const now = Date.now();
  const { dry, stale, offline, online, attention } = summarize(
    items,
    gatewayItems,
    now,
  );

  const openPlanter = (id: string) => () =>
    void navigate({
      to: '/planters/$planterId',
      params: { planterId: id },
    });

  return (
    <Stack>
      <Row style={{ alignItems: 'stretch' }}>
        <Tile label="Planters" value={items.length} />
        <Tile
          label="Need water"
          value={dry.length}
          tone={dry.length > 0 ? 'danger' : 'ok'}
          note={dry.length > 0 ? 'Below their moisture limit' : 'All good'}
        />
        <Tile
          label="Gateways online"
          value={`${online} of ${gatewayItems.length}`}
          tone={offline.length > 0 ? 'warn' : 'ok'}
        />
      </Row>

      <GroupBox label="Needs attention">
        {attention === 0 ? (
          <Muted>Everything looks good. Nothing needs your attention.</Muted>
        ) : (
          <Stack style={{ gap: 6 }}>
            {dry.map((p) => (
              <Row key={p.id}>
                <Status tone="danger">Needs water</Status>
                <TextLink type="button" onClick={openPlanter(p.id)}>
                  {p.name}
                </TextLink>
                <Muted>
                  soil at{' '}
                  {formatValue('soilHumidity', p.latest.soilHumidity?.value)}
                </Muted>
              </Row>
            ))}
            {stale.map((p) => (
              <Row key={p.id}>
                <Status tone="warn">No recent data</Status>
                <TextLink type="button" onClick={openPlanter(p.id)}>
                  {p.name}
                </TextLink>
                <Muted>last reading {formatRelative(lastUpdate(p), now)}</Muted>
              </Row>
            ))}
            {offline.map((g) => (
              <Row key={g.id}>
                <Status tone="warn">Gateway offline</Status>
                <TextLink
                  type="button"
                  onClick={() => void navigate({ to: '/gateways' })}
                >
                  {g.name}
                </TextLink>
                <Muted>last seen {formatRelative(g.lastSeenAt, now)}</Muted>
              </Row>
            ))}
          </Stack>
        )}
      </GroupBox>

      <GroupBox label="Your planters">
        {items.length === 0 ? (
          <Muted>
            A planter shows up here by itself as soon as one of your nodes sends
            its first reading.
          </Muted>
        ) : (
          <DataTable
            columns={[
              { label: 'Name' },
              { label: 'Status' },
              { label: 'Soil moisture' },
              { label: 'Temperature', numeric: true },
              { label: 'Updated' },
              { label: 'Actions', hidden: true },
            ]}
          >
            {items.map((p) => (
              <TableRow key={p.id}>
                <Cell>
                  <b>{p.name}</b>
                  <br />
                  <Muted>{p.gatewayName}</Muted>
                </Cell>
                <Cell>
                  <SoilStatusText status={planterStatus(p, now)} />
                </Cell>
                <Cell style={{ minWidth: 140 }}>
                  <div style={{ marginBottom: 4 }}>
                    {formatValue('soilHumidity', p.latest.soilHumidity?.value)}
                  </div>
                  <MoistureBar
                    value={p.latest.soilHumidity?.value}
                    threshold={getThreshold(p.id)}
                  />
                </Cell>
                <Num>
                  {formatValue(
                    'airTemperature',
                    p.latest.airTemperature?.value,
                  )}
                </Num>
                <Cell>
                  <Muted>{formatRelative(lastUpdate(p), now)}</Muted>
                </Cell>
                <ActionCell>
                  <Button size="sm" onClick={openPlanter(p.id)}>
                    Detail
                  </Button>
                </ActionCell>
              </TableRow>
            ))}
          </DataTable>
        )}
      </GroupBox>
    </Stack>
  );
}
