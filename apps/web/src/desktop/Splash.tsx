import { useEffect, type ReactNode } from 'react';
import { Logo } from '@react95/icons/Logo';
import { startBusy } from '../lib/busy';
import { cx } from '../ui/cx';
import styles from './screens.module.css';

/** Shows the hourglass for as long as the calling screen is mounted. */
function useBusyWhileMounted() {
  useEffect(() => startBusy(), []);
}

/** The cloudy Win95 boot/shut-down screen around a message. */
export function Splash({ children }: { children: ReactNode }) {
  useBusyWhileMounted();
  return (
    <div role="status" className={cx(styles.fullscreen, styles.sky)}>
      <Logo
        variant="32x32_4"
        aria-hidden
        style={{ width: 96, height: 96, imageRendering: 'pixelated' }}
      />
      {children}
      <div className={styles.progressStrip} />
    </div>
  );
}
