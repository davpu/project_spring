import type { ComponentProps } from 'react';
import { cx } from '../ui/cx';
import styles from './layout.module.css';

/** Small layout primitives shared by the Spring views. */

export function Muted({ className, ...props }: ComponentProps<'span'>) {
  return <span className={cx(styles.muted, className)} {...props} />;
}

export function Row({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx(styles.row, className)} {...props} />;
}

export function Actions({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cx(styles.row, styles.actions, className)} {...props} />
  );
}

export function Stack({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx(styles.stack, className)} {...props} />;
}

export function Centered({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx(styles.centered, className)} {...props} />;
}
