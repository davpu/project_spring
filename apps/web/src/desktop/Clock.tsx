import { useEffect, useState } from 'react';
import { Frame } from '../ui/Frame';
import { Timedate } from '@react95/icons/Timedate';
import styles from './Taskbar.module.css';

const formatTime = (date: Date) =>
  date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Frame variant="well" className={styles.tray}>
      <Timedate variant="16x16_4" aria-hidden />
      <time dateTime={now.toISOString()} title={now.toLocaleDateString()}>
        {formatTime(now)}
      </time>
    </Frame>
  );
}
