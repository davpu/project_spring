import { Status, type Tone } from '../../components/Status';
import type { SoilStatus } from '../../lib/moisture';

const SOIL: Record<SoilStatus, { tone: Tone; label: string }> = {
  ok: { tone: 'ok', label: 'Healthy' },
  dry: { tone: 'danger', label: 'Needs water' },
  stale: { tone: 'warn', label: 'No recent data' },
  'no-data': { tone: 'neutral', label: 'No data yet' },
};

export function SoilStatusText({ status }: { status: SoilStatus }) {
  const { tone, label } = SOIL[status];
  return <Status tone={tone}>{label}</Status>;
}
