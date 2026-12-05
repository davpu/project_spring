import { useState } from 'react';
import type { WindowId } from './windows';

/**
 * Open windows in stacking order; the last visible one is on top and active.
 * Minimised windows stay in the stack but are not visible.
 */
export function useWindowStack(initial: () => WindowId[]) {
  const [stack, setStack] = useState<WindowId[]>(initial);
  const [minimized, setMinimized] = useState<WindowId[]>([]);

  const focus = (id: WindowId) => {
    setStack((s) => [...s.filter((w) => w !== id), id]);
    setMinimized((m) => m.filter((w) => w !== id));
  };
  const minimize = (id: WindowId) => setMinimized((m) => [...m, id]);
  const close = (id: WindowId) => {
    setStack((s) => s.filter((w) => w !== id));
    setMinimized((m) => m.filter((w) => w !== id));
  };
  /** Closes everything and opens exactly `ids`. */
  const reset = (ids: WindowId[]) => {
    setMinimized([]);
    setStack(ids);
  };

  const visible = stack.filter((id) => !minimized.includes(id));
  const activeId = visible[visible.length - 1] ?? null;

  return { stack, minimized, activeId, focus, minimize, close, reset };
}
