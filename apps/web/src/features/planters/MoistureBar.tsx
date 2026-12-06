import { ProgressBar } from '../../ui/ProgressBar';
import styled from 'styled-components';

const BarWrap = styled.div`
  position: relative;
`;

const Limit = styled.span`
  position: absolute;
  top: -3px;
  bottom: -3px;
  width: 2px;
  background: #c00000;
`;

/** Soil moisture as a progress bar, with a red tick at the "needs water" limit. */
export function MoistureBar({
  value,
  threshold,
}: {
  value: number | undefined;
  threshold: number;
}) {
  const clamped = Math.min(100, Math.max(0, value ?? 0));
  return (
    <BarWrap
      role="meter"
      aria-label="Soil moisture"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value === undefined ? undefined : clamped}
      aria-valuetext={value === undefined ? 'no data' : `${clamped}%`}
    >
      <ProgressBar value={clamped} hideValue={value === undefined} />
      <Limit
        style={{ left: `${threshold}%` }}
        title={`Needs water below ${threshold}%`}
      />
    </BarWrap>
  );
}
