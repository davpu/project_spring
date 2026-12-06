import { useState } from 'react';
import { rootRouteId, useNavigate, useSearch } from '@tanstack/react-router';
import type { WindowId } from './window-search';

const without = (ids: WindowId[], id: WindowId) => ids.filter((w) => w !== id);
const orNone = (ids: WindowId[]) => (ids.length > 0 ? ids : undefined);

/**
 * Open windows in stacking order; the last visible one is on top and active.
 *
 * Which windows are open and minimised lives in the URL (`?open=&min=`), so a
 * reload or a shared link brings them back. Changing it replaces the history
 * entry, so Back walks through pages in Spring rather than through every
 * click on the taskbar. Only the stacking order is kept in memory.
 */
export function useWindowStack() {
  const search = useSearch({ from: rootRouteId });
  const navigate = useNavigate();
  const [raised, setRaised] = useState<WindowId[]>([]);

  const open = search.open ?? [];
  const minimized = search.min ?? [];
  // Windows never raised this session sit underneath, in URL order.
  const stack = [
    ...open.filter((id) => !raised.includes(id)),
    ...raised.filter((id) => open.includes(id)),
  ];
  const visible = stack.filter((id) => !minimized.includes(id));
  const activeId = visible[visible.length - 1] ?? null;

  const update = (next: WindowSearch, home = false) =>
    void navigate({
      // Spring owns the path, so with its window closed only `/` is left.
      to: home ? '/' : '.',
      search: (prev) => ({
        ...prev,
        open: orNone(next.open),
        min: orNone(next.min),
      }),
      replace: true,
    });

  const focus = (id: WindowId) => {
    setRaised((r) => [...without(r, id), id]);
    if (!open.includes(id) || minimized.includes(id)) {
      update({
        open: open.includes(id) ? open : [...open, id],
        min: without(minimized, id),
      });
    }
  };
  const minimize = (id: WindowId) =>
    update({ open, min: [...without(minimized, id), id] });
  const close = (id: WindowId) =>
    update(
      { open: without(open, id), min: without(minimized, id) },
      id === 'spring',
    );
  /** Closes everything and opens exactly `ids`, back on the desktop's `/`. */
  const reset = (ids: WindowId[]) => {
    setRaised(ids);
    update({ open: ids, min: [] }, true);
  };

  return { stack, minimized, activeId, focus, minimize, close, reset };
}

type WindowSearch = { open: WindowId[]; min: WindowId[] };
