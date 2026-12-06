import { useMemo, useSyncExternalStore } from 'react';
import type { Desk } from './window-geometry';

/** Height of the taskbar along the bottom of the screen, in px. */
export const TASKBAR_HEIGHT = 48;

const subscribe = (onChange: () => void) => {
  window.addEventListener('resize', onChange);
  return () => window.removeEventListener('resize', onChange);
};

// A string, so an unchanged viewport is an unchanged snapshot.
const snapshot = () => `${window.innerWidth}x${window.innerHeight}`;

/** The area windows can use, kept up to date as the browser is resized. */
export function useDeskSize(): Desk {
  const size = useSyncExternalStore(subscribe, snapshot);
  return useMemo(() => {
    const [width, height] = size.split('x').map(Number);
    return { width, height: Math.max(0, height - TASKBAR_HEIGHT) };
  }, [size]);
}
