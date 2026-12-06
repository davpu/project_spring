import { useEffect } from 'react';
import { cx } from '../ui/cx';
import styles from './screens.module.css';

/** What's left when the tab refuses to close: a switched-off monitor. */
export function PoweredOffScreen({ onPowerOn }: { onPowerOn: () => void }) {
  useEffect(() => {
    window.addEventListener('keydown', onPowerOn);
    return () => window.removeEventListener('keydown', onPowerOn);
  }, [onPowerOn]);

  return (
    <div
      className={cx(styles.fullscreen, styles.black)}
      role="button"
      tabIndex={0}
      aria-label="Turn the app back on"
      onClick={onPowerOn}
    >
      <span aria-hidden className={styles.powerLed} />
    </div>
  );
}
