import { z } from 'zod';
import { WINDOW_IDS, type WindowId } from './window-search';

/** The free area for windows: the viewport minus the taskbar, in px. */
export type Desk = { width: number; height: number };

/** A window on the desk in px. `height: null` is as tall as its content. */
export type Rect = {
  x: number;
  y: number;
  width: number;
  height: number | null;
};

/** Narrower desks (phones) always show windows maximised. */
export const MOBILE_WIDTH = 640;

export const MIN_SIZE = { width: 240, height: 120 };

/**
 * What is remembered about a window. The position is a share of the free
 * space around it (0 = left/top edge, 1 = right/bottom edge), so a window
 * keeps its place on any monitor and can never land off screen. The size
 * stays in px: the bitmap font does not scale, so a relative size would be
 * huge and empty on 4K and cramped on a laptop.
 */
const StoredGeometrySchema = z.object({
  rx: z.number().min(0).max(1),
  ry: z.number().min(0).max(1),
  width: z.number().positive(),
  height: z.number().positive().nullable(),
  /** How tall the window was when saved, to place one that fits its content. */
  measuredHeight: z.number().nonnegative(),
  maximized: z.boolean(),
});

export type StoredGeometry = z.infer<typeof StoredGeometrySchema>;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

/** A size kept at least `min` and at most `max`; `max` wins on tiny desks. */
const fitSize = (size: number, min: number, max: number) =>
  Math.max(Math.min(min, max), Math.min(size, max));

/** Share of `free` that `offset` takes; 0 when there is no room to move. */
const share = (offset: number, free: number) =>
  free > 0 ? clamp(offset / free, 0, 1) : 0;

/** The rect shrunk to fit the desk and moved fully onto it. */
export function fitRect(
  rect: Rect,
  measuredHeight: number,
  desk: Desk,
  min = MIN_SIZE,
): Rect {
  const width = fitSize(rect.width, min.width, desk.width);
  const height =
    rect.height === null ? null : fitSize(rect.height, min.height, desk.height);
  const tall = Math.min(height ?? measuredHeight, desk.height);
  return {
    x: clamp(rect.x, 0, Math.max(0, desk.width - width)),
    y: clamp(rect.y, 0, Math.max(0, desk.height - tall)),
    width,
    height,
  };
}

export function toStored(
  rect: Rect,
  measuredHeight: number,
  desk: Desk,
  maximized: boolean,
): StoredGeometry {
  const width = Math.min(rect.width, desk.width);
  const tall = Math.min(rect.height ?? measuredHeight, desk.height);
  return {
    rx: share(rect.x, desk.width - width),
    ry: share(rect.y, desk.height - tall),
    width: rect.width,
    height: rect.height,
    measuredHeight,
    maximized,
  };
}

/** Where a remembered window goes on this desk. */
export function fromStored(
  stored: StoredGeometry,
  desk: Desk,
  min = MIN_SIZE,
): Rect {
  const width = fitSize(stored.width, min.width, desk.width);
  const height =
    stored.height === null
      ? null
      : fitSize(stored.height, min.height, desk.height);
  const tall = Math.min(height ?? stored.measuredHeight, desk.height);
  return {
    x: Math.round(stored.rx * Math.max(0, desk.width - width)),
    y: Math.round(stored.ry * Math.max(0, desk.height - tall)),
    width,
    height,
  };
}

const STORAGE_KEY = 'spring:windows:v1';

/**
 * Every remembered window. Storage outlives the code that wrote it, so an
 * entry that does not parse is dropped and its window opens as new.
 */
export function loadGeometry(): Partial<Record<WindowId, StoredGeometry>> {
  let raw: unknown;
  try {
    raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
  if (typeof raw !== 'object' || raw === null) return {};
  const entries = raw as Record<string, unknown>;
  const result: Partial<Record<WindowId, StoredGeometry>> = {};
  for (const id of WINDOW_IDS) {
    const parsed = StoredGeometrySchema.safeParse(entries[id]);
    if (parsed.success) result[id] = parsed.data;
  }
  return result;
}

export function saveGeometry(id: WindowId, geometry: StoredGeometry) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...loadGeometry(), [id]: geometry }),
    );
  } catch {
    // Storage full or blocked: the window just won't be remembered.
  }
}
