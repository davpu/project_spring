import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './Separator.module.css';

/** An etched horizontal line, e.g. between groups of menu items. */
export function Separator({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      role="separator"
      className={cx(styles.separator, className)}
      {...props}
    />
  );
}
