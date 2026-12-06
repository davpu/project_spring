import type { ComponentProps, ReactNode } from 'react';
import { cx } from './cx';
import styles from './GroupBox.module.css';

export type GroupBoxProps = ComponentProps<'fieldset'> & {
  label?: ReactNode;
};

/** An etched frame with a caption, grouping related content. */
export function GroupBox({
  label,
  className,
  children,
  ...props
}: GroupBoxProps) {
  return (
    <fieldset className={cx(styles.groupBox, className)} {...props}>
      {label && <legend className={styles.legend}>{label}</legend>}
      {children}
    </fieldset>
  );
}
