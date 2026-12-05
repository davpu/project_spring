import { QueryClient } from '@tanstack/react-query';
import { startBusy } from '../lib/busy';
import { ApiError } from './client';

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // A 4xx answer will not change on retry; a dropped connection or a
        // 5xx might.
        retry: (failureCount, error) =>
          !(
            error instanceof ApiError &&
            error.status >= 400 &&
            error.status < 500
          ) && failureCount < 2,
      },
    },
  });
}

/**
 * Shows the hourglass while any query loads with nothing to show yet: a first
 * load, a new key or a retry after an error. Background refetches of data that
 * is already on screen stay quiet. Returns the unsubscribe function.
 */
export function trackQueryBusy(client: QueryClient): () => void {
  const cache = client.getQueryCache();
  let endBusy: (() => void) | null = null;

  const sync = () => {
    const loading = cache
      .getAll()
      .some(
        (q) =>
          q.state.status === 'pending' && q.state.fetchStatus === 'fetching',
      );
    if (loading && !endBusy) endBusy = startBusy();
    if (!loading && endBusy) {
      endBusy();
      endBusy = null;
    }
  };

  const unsubscribe = cache.subscribe(sync);
  return () => {
    unsubscribe();
    endBusy?.();
    endBusy = null;
  };
}
