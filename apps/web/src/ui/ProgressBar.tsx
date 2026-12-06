import styles from './ProgressBar.module.css';

/**
 * A blue Win95 progress bar with its percentage on it. Purely visual: wrap
 * it in an element with the right role (progressbar, meter) and values.
 */
export function ProgressBar({
  value,
  hideValue = false,
}: {
  /** 0–100. */
  value: number;
  hideValue?: boolean;
}) {
  const label = hideValue ? null : `${Math.round(value)}%`;
  return (
    <div className={styles.progress} aria-hidden>
      <div className={styles.cutout}>
        <div className={styles.track}>{label}</div>
        <div
          className={styles.bar}
          style={{ clipPath: `inset(0 ${100 - value}% 0 0)` }}
        >
          {label}
        </div>
      </div>
    </div>
  );
}
