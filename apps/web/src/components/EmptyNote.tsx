import type { ReactNode } from 'react';
import { Frame } from '../ui/Frame';
import { Centered } from './layout';

/** A grey, sunken message for empty lists. */
export function EmptyNote({
  title,
  children,
  action,
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <Frame variant="well" style={{ padding: 16 }}>
      <Centered style={{ padding: 8 }}>
        <b>{title}</b>
        {children && (
          <p style={{ margin: 0, textAlign: 'center', maxWidth: 420 }}>
            {children}
          </p>
        )}
        {action}
      </Centered>
    </Frame>
  );
}
