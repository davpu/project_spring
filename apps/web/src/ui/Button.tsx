import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './Button.module.css';

export type ButtonProps = ComponentProps<'button'> & {
  /** The dialog's default button, with an extra black ring. */
  primary?: boolean;
  size?: 'sm' | 'md';
  /** As wide as it is tall, for an icon or a glyph like ×. */
  square?: boolean;
  /** Shown pressed in, e.g. the taskbar button of the active window. */
  active?: boolean;
  fullWidth?: boolean;
};

/** A raised Win95 push button. */
export function Button({
  primary = false,
  size = 'md',
  square = false,
  active = false,
  fullWidth = false,
  type = 'button',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        styles.button,
        primary && styles.primary,
        size === 'sm' && styles.sm,
        square && styles.square,
        active && styles.active,
        fullWidth && styles.fullWidth,
        className,
      )}
      {...props}
    />
  );
}
