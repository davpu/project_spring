import { ProgressBar } from '../../ui/ProgressBar';
import styles from './MoistureBar.module.css';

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
    <div
      className={styles.bar}
      role="meter"
      aria-label="Soil moisture"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value === undefined ? undefined : clamped}
      aria-valuetext={value === undefined ? 'no data' : `${clamped}%`}
    >
      <ProgressBar value={clamped} hideValue={value === undefined} />
      <span
        className={styles.limit}
        style={{ left: `${threshold}%` }}
        title={`Needs water below ${threshold}%`}
      />
    </div>
  );
}
