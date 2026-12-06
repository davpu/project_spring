import type { ComponentProps, ReactNode } from 'react';
import { Button, type ButtonProps } from './Button';
import { cx } from './cx';
import styles from './Window.module.css';

/** The raised grey frame of a window or dialog, with its drop shadow. */
export function Window({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx(styles.window, className)} {...props} />;
}

/**
 * The title bar: blue while the window is active, grey otherwise. `title`
 * on the left (an icon may go first), `controls` on the right.
 */
export function WindowHeader({
  title,
  controls,
  active = true,
  className,
  ...props
}: Omit<ComponentProps<'div'>, 'title'> & {
  title: ReactNode;
  controls?: ReactNode;
  active?: boolean;
}) {
  return (
    <div
      className={cx(styles.header, !active && styles.inactive, className)}
      {...props}
    >
      <span className={styles.title}>{title}</span>
      {controls && <span className={styles.controls}>{controls}</span>}
    </div>
  );
}

/** A button in the title bar, e.g. × or □. Name it with `aria-label`. */
export function TitleBarButton({ children, ...props }: ButtonProps) {
  return (
    <Button size="sm" square {...props}>
      <span aria-hidden className={styles.glyph}>
        {children}
      </span>
    </Button>
  );
}

export function WindowContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cx(styles.content, className)} {...props} />;
}
