import type { ReactNode } from 'react';
import styled from 'styled-components';

/**
 * Label beside the control, Win95 dialog style; stacks again on phones. The
 * label column width comes from `--label-width` so a form can align its
 * labels.
 */
const Grid = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  @media (min-width: 480px) {
    display: grid;
    grid-template-columns: var(--label-width, 140px) minmax(0, 1fr);
    align-items: center;
    column-gap: 8px;

    & > :not(label) {
      grid-column: 2;
    }
  }
`;

/** A labelled row for any control; `children` receives the id to put on it. */
export function FieldRow({
  label,
  id,
  children,
}: {
  label: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <Grid>
      <label htmlFor={id}>{label}</label>
      {children}
    </Grid>
  );
}
