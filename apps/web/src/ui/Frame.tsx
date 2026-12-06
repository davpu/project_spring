import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './Frame.module.css';

export type FrameProps = ComponentProps<'div'> & {
  variant?: 'window' | 'well' | 'field';
};

/** A raised or sunken Win95 panel around anything. */
export function Frame({ variant = 'window', className, ...props }: FrameProps) {
  return (
    <div className={cx(styles.frame, styles[variant], className)} {...props} />
  );
}
