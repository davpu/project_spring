import type { ReactNode } from 'react';
import { Button } from '../ui/Button';
import { Hourglass } from '../ui/Hourglass';
import { describeError } from '../api/client';
import { formatTime } from '../lib/format';
import { Centered, Muted, Row } from './layout';

/** The parts of a `useQuery` result that `Loaded` needs. */
export type QueryState<T> = {
  data: T | undefined;
  error: unknown;
  /** When `data` was last fetched, in ms; 0 if never. */
  dataUpdatedAt: number;
  refetch: () => unknown;
};

/**
 * Renders a query's loading and error states once, so views only write the
 * happy path. Data that is already there stays on screen during a refetch; if
 * a refetch fails, a notice above it says how old it is.
 */
export function Loaded<T>({
  query,
  children,
}: {
  query: QueryState<T>;
  children: (data: T) => ReactNode;
}) {
  const retry = () => void query.refetch();

  if (query.data !== undefined) {
    return (
      <>
        {query.error ? (
          <Row role="alert" style={{ marginBottom: 8 }}>
            <span style={{ color: '#c00' }}>
              Could not refresh, showing data from{' '}
              {formatTime(new Date(query.dataUpdatedAt))}.{' '}
              {describeError(query.error)}
            </span>
            <Button size="sm" onClick={retry}>
              Try again
            </Button>
          </Row>
        ) : null}
        {children(query.data)}
      </>
    );
  }
  if (query.error) {
    return (
      <Centered role="alert">
        <span style={{ color: '#c00' }}>{describeError(query.error)}</span>
        <Button onClick={retry}>Try again</Button>
      </Centered>
    );
  }
  return (
    <Centered role="status" aria-label="Loading">
      <Hourglass size={32} />
      <Muted>Please wait...</Muted>
    </Centered>
  );
}
