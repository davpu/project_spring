import { defaultStringifySearch } from '@tanstack/react-router';
import { z } from 'zod';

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

/**
 * A list of window ids, written `a,b` in the URL. Unknown ids and duplicates
 * are dropped one by one rather than failing the list, and an empty list is
 * no list.
 */
const WindowIdsSchema = z
  .preprocess(
    (value) =>
      typeof value === 'string'
        ? value.split(',')
        : Array.isArray(value)
          ? value
          : [],
    z.array(z.unknown()),
  )
  .transform((raw) => [...new Set(raw.filter(isWindowId))])
  .transform((ids) => (ids.length > 0 ? ids : undefined));

/** Only an open window can be minimised. */
const WindowSearchSchema = z
  .object({ open: WindowIdsSchema, min: WindowIdsSchema })
  .transform(({ open, min }): WindowSearch => {
    const minimised = min?.filter((id) => open?.includes(id));
    return { open, min: minimised?.length ? minimised : undefined };
  });

/**
 * `validateSearch` of the root route: never throws, a bad URL just loses
 * windows. A function rather than the schema itself, so links and navigate()
 * keep typing `open` and `min` as window ids instead of the schema's
 * `unknown` input.
 */
export function validateWindowSearch(
  search: Record<string, unknown>,
): WindowSearch {
  return WindowSearchSchema.parse(search);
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
