import { useState } from 'react';
import { METRICS, type Metric } from '@org/shared';
import { Button, GroupBox } from 'react95';
import { LineChart } from '../../components/LineChart';
import { Loaded } from '../../components/Loaded';
import { Row, Stack } from '../../components/layout';
import { METRIC_LABELS } from '../../lib/format';
import { planters } from '../../api/endpoints';
import { useResource } from '../../api/useResource';

const RANGES = [
  { id: '24h', label: '24 hours', hours: 24 },
  { id: '7d', label: '7 days', hours: 24 * 7 },
  { id: '30d', label: '30 days', hours: 24 * 30 },
] as const;
type RangeId = (typeof RANGES)[number]['id'];

export function ReadingsBox({
  planterId,
  threshold,
}: {
  planterId: string;
  threshold: number;
}) {
  const [metric, setMetric] = useState<Metric>('soilHumidity');
  const [range, setRange] = useState<RangeId>('24h');
  const hours = RANGES.find((r) => r.id === range)?.hours ?? 24;

  const readings = useResource(
    (signal) => {
      const to = new Date();
      const from = new Date(to.getTime() - hours * 3_600_000);
      return planters.readings(planterId, { metric, from, to }, signal);
    },
    `${planterId}:${metric}:${range}`,
    60_000,
  );

  return (
    <GroupBox label="Readings">
      <Stack>
        <Row style={{ justifyContent: 'space-between' }}>
          <Row role="group" aria-label="Metric" style={{ gap: 0 }}>
            {METRICS.map((m) => (
              <Button
                key={m}
                size="sm"
                aria-pressed={m === metric}
                active={m === metric}
                onClick={() => setMetric(m)}
              >
                {METRIC_LABELS[m]}
              </Button>
            ))}
          </Row>
          <Row role="group" aria-label="Time range" style={{ gap: 0 }}>
            {RANGES.map((r) => (
              <Button
                key={r.id}
                size="sm"
                aria-pressed={r.id === range}
                active={r.id === range}
                onClick={() => setRange(r.id)}
              >
                {r.label}
              </Button>
            ))}
          </Row>
        </Row>
        <Loaded resource={readings}>
          {(data) => (
            <div style={{ opacity: readings.loading ? 0.6 : 1 }}>
              <LineChart
                metric={metric}
                points={data.points}
                fixedAxis={
                  metric === 'airTemperature' ? undefined : { min: 0, max: 100 }
                }
                threshold={metric === 'soilHumidity' ? threshold : undefined}
              />
            </div>
          )}
        </Loaded>
      </Stack>
    </GroupBox>
  );
}
