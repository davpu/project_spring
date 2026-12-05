import { queryOptions } from '@tanstack/react-query';
import type { Metric } from '@org/shared';
import { gateways, pairing, planters } from './endpoints';

/**
 * Query keys, hierarchical so a prefix invalidates everything below it:
 * `keys.planters` covers the list and every planter's detail.
 */
export const keys = {
  planters: ['planters'] as const,
  planterList: ['planters', 'list'] as const,
  planter: (id: string) => ['planters', 'detail', id] as const,
  readings: (planterId: string, metric: Metric, range: string) =>
    ['readings', planterId, metric, range] as const,
  gateways: ['gateways'] as const,
  pairingCode: (id: string) => ['pairing-codes', id] as const,
};

const REFRESH_MS = 30_000;
const READINGS_REFRESH_MS = 60_000;

export const planterListQuery = () =>
  queryOptions({
    queryKey: keys.planterList,
    queryFn: ({ signal }) => planters.list(signal),
    refetchInterval: REFRESH_MS,
  });

export const planterQuery = (id: string) =>
  queryOptions({
    queryKey: keys.planter(id),
    queryFn: ({ signal }) => planters.get(id, signal),
    refetchInterval: REFRESH_MS,
  });

/** The last `hours` of one metric; the window is computed at fetch time. */
export const readingsQuery = (
  planterId: string,
  metric: Metric,
  range: { id: string; hours: number },
) =>
  queryOptions({
    queryKey: keys.readings(planterId, metric, range.id),
    queryFn: ({ signal }) => {
      const to = new Date();
      const from = new Date(to.getTime() - range.hours * 3_600_000);
      return planters.readings(planterId, { metric, from, to }, signal);
    },
    refetchInterval: READINGS_REFRESH_MS,
  });

export const gatewayListQuery = () =>
  queryOptions({
    queryKey: keys.gateways,
    queryFn: ({ signal }) => gateways.list(signal),
    refetchInterval: REFRESH_MS,
  });

const PAIRING_POLL_MS = 2000;

/** Polls a pairing code every 2 s until it is redeemed or expires. */
export const pairingCodeQuery = (id: string) =>
  queryOptions({
    queryKey: keys.pairingCode(id),
    queryFn: ({ signal }) => pairing.status(id, signal),
    refetchInterval: (query) =>
      query.state.data === undefined || query.state.data.status === 'pending'
        ? PAIRING_POLL_MS
        : false,
    // The next poll is the retry; a code is never worth caching.
    retry: false,
    gcTime: 0,
  });
