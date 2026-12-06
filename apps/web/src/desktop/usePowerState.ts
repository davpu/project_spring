import { useEffect, useState } from 'react';
import { closeTab, wasBootRequested } from './power';

export type Power = 'starting' | 'splash' | 'on' | 'shutting-down' | 'off';

/** How long each power state lasts before moving on, in ms. */
const TIMINGS: Partial<Record<Power, number>> = {
  starting: 800,
  splash: 1200,
  'shutting-down': 5000,
};

/** The boot and shut-down sequence: each timed state moves on by itself. */
export function usePowerState() {
  const [power, setPower] = useState<Power>(() =>
    wasBootRequested() ? 'starting' : 'on',
  );

  useEffect(() => {
    const delay = TIMINGS[power];
    if (delay === undefined) return;
    const id = setTimeout(() => {
      if (power === 'starting') setPower('splash');
      if (power === 'splash') setPower('on');
      if (power === 'shutting-down') {
        closeTab();
        // Only seen when the browser refused to close the tab.
        setPower('off');
      }
    }, delay);
    return () => clearTimeout(id);
  }, [power]);

  return { power, shutDown: () => setPower('shutting-down') };
}
