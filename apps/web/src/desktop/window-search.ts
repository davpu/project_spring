import { defaultStringifySearch } from '@tanstack/react-router';

export const WINDOW_IDS = ['computer', 'spring', 'recycle'] as const;

export type WindowId = (typeof WINDOW_IDS)[number];

/**
 * Search params every URL carries: which desktop windows are open and which
 * of those are minimised, e.g. `?open=spring,recycle&min=recycle`.
 */
export type WindowSearch = {
  open?: WindowId[];
  min?: WindowId[];
};

const isWindowId = (value: unknown): value is WindowId =>
  WINDOW_IDS.includes(value as WindowId);

/** Unknown ids and duplicates are dropped; an empty list is no list. */
function parseIds(value: unknown): WindowId[] | undefined {
  const raw =
    typeof value === 'string'
      ? value.split(',')
      : Array.isArray(value)
        ? value
        : [];
  const ids = [...new Set(raw.filter(isWindowId))];
  return ids.length > 0 ? ids : undefined;
}

/** `validateSearch` of the root route: never throws, a bad URL just loses windows. */
export function validateWindowSearch(
  search: Record<string, unknown>,
): WindowSearch {
  const open = parseIds(search.open);
  const min = parseIds(search.min)?.filter((id) => open?.includes(id));
  return { open, min: min?.length ? min : undefined };
}

/**
 * The router's default serialisation, except that lists are written as
 * `a,b` instead of JSON, which `validateWindowSearch` reads back.
 */
export function stringifySearch(search: Record<string, unknown>): string {
  const flat = Object.fromEntries(
    Object.entries(search).map(([key, value]) => [
      key,
      Array.isArray(value)
        ? value.length > 0
          ? value.join(',')
          : undefined
        : value,
    ]),
  );
  // A comma is fine unescaped in a query string and much easier to read.
  return defaultStringifySearch(flat).replace(/%2C/g, ',');
}
