import type { ComponentProps } from 'react';
import { cx } from '../ui/cx';
import styles from './TextLink.module.css';

/** A button that looks like a Win95 hyperlink, for navigating inside the app. */
export function TextLink({ className, ...props }: ComponentProps<'button'>) {
  return <button className={cx(styles.link, className)} {...props} />;
}
