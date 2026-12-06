import type { ReactNode } from 'react';
import styles from './FieldRow.module.css';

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
    <div className={styles.grid}>
      <label htmlFor={id}>{label}</label>
      {children}
    </div>
  );
}
