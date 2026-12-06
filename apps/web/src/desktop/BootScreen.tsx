import { cx } from '../ui/cx';
import styles from './screens.module.css';
import { Splash } from './Splash';

export function BootScreen({ stage }: { stage: 'starting' | 'splash' }) {
  if (stage === 'starting') {
    return (
      <div
        role="status"
        className={cx(styles.fullscreen, styles.black)}
        style={{ placeItems: 'start', padding: 16 }}
      >
        Starting Spring 95...
      </div>
    );
  }
  return (
    <Splash>
      <h1 className={styles.bootTitle}>Spring 95</h1>
    </Splash>
  );
}
