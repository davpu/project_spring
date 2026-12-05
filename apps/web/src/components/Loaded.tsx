import type { ReactNode } from 'react';
import { Button, Hourglass } from 'react95';
import { describeError } from '../api/client';
import type { Resource } from '../api/useResource';
import { Centered, Muted } from './layout';

/**
 * Renders a resource's loading and error states once, so views only write the
 * happy path. Data that is already there stays on screen during a reload.
 */
export function Loaded<T>({
  resource,
  children,
}: {
  resource: Resource<T>;
  children: (data: T) => ReactNode;
}) {
  if (resource.data !== undefined) return <>{children(resource.data)}</>;
  if (resource.error !== undefined) {
    return (
      <Centered role="alert">
        <span style={{ color: '#c00' }}>{describeError(resource.error)}</span>
        <Button onClick={resource.reload}>Try again</Button>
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
