import { useRef, useState, type PointerEvent } from 'react';
import { useDeskSize } from './useDeskSize';
import {
  MOBILE_WIDTH,
  fitRect,
  fromStored,
  loadGeometry,
  saveGeometry,
  toStored,
  type Rect,
  type StoredGeometry,
} from './window-geometry';
import type { WindowId } from './window-search';

type Gesture = {
  kind: 'move' | 'resize';
  startX: number;
  startY: number;
  rect: Rect;
};

/**
 * Where a window is and how big, as it is dragged, resized and maximised.
 * Remembered in localStorage per window once the user changes it; until
 * then the window opens at `initial`. Recomputed when the browser resizes,
 * so windows keep their relative place and stay on screen.
 */
export function useWindowGeometry(id: WindowId, initial: Rect) {
  const desk = useDeskSize();
  const [stored, setStored] = useState<StoredGeometry | null>(
    () => loadGeometry()[id] ?? null,
  );
  const elementRef = useRef<HTMLDivElement>(null);
  const measuredHeight = useRef(stored?.measuredHeight ?? 0);
  const gesture = useRef<Gesture | null>(null);
  // The last position of a drag, saved when it ends; state may lag a move.
  const dragged = useRef<StoredGeometry | null>(null);

  const mobile = desk.width < MOBILE_WIDTH;
  const maximized = mobile || (stored?.maximized ?? false);
  const rect = stored
    ? fromStored(stored, desk)
    : fitRect(initial, measuredHeight.current, desk);
  const shown: Rect = maximized
    ? { x: 0, y: 0, width: desk.width, height: desk.height }
    : rect;

  const measure = () => {
    measuredHeight.current =
      elementRef.current?.offsetHeight ?? measuredHeight.current;
    return measuredHeight.current;
  };

  const start = (kind: Gesture['kind']) => (e: PointerEvent) => {
    if (maximized || e.button !== 0) return;
    const tall = measure();
    gesture.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      // Resizing fixes the height of a window that fitted its content.
      rect:
        kind === 'resize' && rect.height === null
          ? { ...rect, height: tall }
          : rect,
    };
    // Missing in jsdom.
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const move = (e: PointerEvent) => {
    const g = gesture.current;
    if (!g) return;
    const dx = e.clientX - g.startX;
    const dy = e.clientY - g.startY;
    const next: Rect =
      g.kind === 'move'
        ? { ...g.rect, x: g.rect.x + dx, y: g.rect.y + dy }
        : {
            ...g.rect,
            width: g.rect.width + dx,
            height: (g.rect.height ?? measuredHeight.current) + dy,
          };
    const tall = measuredHeight.current;
    dragged.current = toStored(fitRect(next, tall, desk), tall, desk, false);
    setStored(dragged.current);
  };

  const end = () => {
    if (!gesture.current) return;
    gesture.current = null;
    if (dragged.current) saveGeometry(id, dragged.current);
    dragged.current = null;
  };

  const toggleMaximize = () => {
    if (mobile) return;
    const next = {
      ...(stored ?? toStored(rect, measure(), desk, false)),
      maximized: !maximized,
    };
    setStored(next);
    saveGeometry(id, next);
  };

  const handlers = (kind: Gesture['kind']) => ({
    onPointerDown: start(kind),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
  });

  return {
    elementRef,
    rect: shown,
    /** Space left below the window's top, for one that fits its content. */
    maxHeight: desk.height - shown.y,
    maximized,
    /** Phones show every window maximised and nothing can be moved. */
    fixed: mobile,
    moveHandlers: handlers('move'),
    resizeHandlers: handlers('resize'),
    toggleMaximize,
  };
}
