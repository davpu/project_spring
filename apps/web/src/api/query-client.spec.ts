import { ApiError } from './client';
import { createQueryClient, trackQueryBusy } from './query-client';

const busy = () => document.documentElement.hasAttribute('data-busy');

describe('createQueryClient', () => {
  const retry = createQueryClient().getDefaultOptions().queries?.retry as (
    failureCount: number,
    error: unknown,
  ) => boolean;

  it('does not retry a 4xx answer', () => {
    expect(retry(0, new ApiError(404, 'Not found'))).toBe(false);
    expect(retry(0, new ApiError(401, 'Unauthorized'))).toBe(false);
  });

  it('retries network failures and 5xx answers twice', () => {
    expect(retry(0, new ApiError(0, 'offline'))).toBe(true);
    expect(retry(1, new ApiError(503, 'down'))).toBe(true);
    expect(retry(2, new ApiError(503, 'down'))).toBe(false);
  });
});

describe('trackQueryBusy', () => {
  it('shows the hourglass for a first load but not for a background refetch', async () => {
    const client = createQueryClient();
    const stop = trackQueryBusy(client);
    let resolve: (value: string) => void = () => undefined;
    const queryFn = () =>
      new Promise<string>((r) => {
        resolve = r;
      });

    const first = client.fetchQuery({ queryKey: ['x'], queryFn });
    expect(busy()).toBe(true);
    resolve('a');
    await first;
    expect(busy()).toBe(false);

    const again = client.fetchQuery({ queryKey: ['x'], queryFn, staleTime: 0 });
    expect(busy()).toBe(false);
    resolve('b');
    await again;

    stop();
    client.clear();
  });
});
