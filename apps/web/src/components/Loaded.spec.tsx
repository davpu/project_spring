import { render, screen } from '@testing-library/react';
import { Providers } from '../app/Providers';
import { ApiError } from '../api/client';
import { Loaded, type QueryState } from './Loaded';

const renderLoaded = (query: QueryState<string>) =>
  render(
    <Providers>
      <Loaded query={query}>{(data) => <p>{data}</p>}</Loaded>
    </Providers>,
  );

const base = { dataUpdatedAt: 0, refetch: () => undefined };

describe('Loaded', () => {
  it('shows the data', () => {
    renderLoaded({ ...base, data: 'hello', error: null });
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an error with nothing cached', () => {
    renderLoaded({ ...base, data: undefined, error: new ApiError(503, 'x') });
    expect(screen.getByRole('alert').textContent).toContain(
      'temporarily unavailable',
    );
  });

  it('keeps cached data on screen but says a refresh failed', () => {
    renderLoaded({
      ...base,
      data: 'hello',
      error: new ApiError(0, 'Cannot reach the server.'),
      dataUpdatedAt: Date.now(),
    });
    expect(screen.getByText('hello')).toBeTruthy();
    expect(screen.getByRole('alert').textContent).toMatch(
      /Could not refresh, showing data from .*Cannot reach the server/,
    );
  });
});
