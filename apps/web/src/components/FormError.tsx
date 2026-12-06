import type { ReactNode } from 'react';
import styles from './FormError.module.css';

/** A form-level error, such as a wrong password or a server failure. */
export function FormError({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className={styles.alert}>
      {children}
    </p>
  ) : null;
}
