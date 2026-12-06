import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { METRICS, type Metric } from '@org/shared';
import { Button } from '../../ui/Button';
import { GroupBox } from '../../ui/GroupBox';
import { LineChart } from '../../components/LineChart';
import { Loaded } from '../../components/Loaded';
import { Row, Stack } from '../../components/layout';
import { METRIC_LABELS } from '../../lib/format';
import { readingsQuery } from '../../api/queries';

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
  const readings = useQuery({
    ...readingsQuery(
      planterId,
      metric,
      RANGES.find((r) => r.id === range) ?? RANGES[0],
    ),
    // Keep the old chart while another range loads, but never draw one
    // metric's points under another metric's axis and units.
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === metric ? previous : undefined,
  });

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
        <Loaded query={readings}>
          {(data) => (
            <div style={{ opacity: readings.isPlaceholderData ? 0.6 : 1 }}>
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
