import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './Select.module.css';

export type SelectProps = ComponentProps<'select'> & {
  options: { value: string; label: string }[];
  fullWidth?: boolean;
};

/**
 * A Win95 dropdown on a native select, so phones open their own picker.
 * `className` and `style` go to the frame.
 */
export function Select({
  options,
  fullWidth = false,
  className,
  style,
  ...props
}: SelectProps) {
  return (
    <div
      className={cx(styles.field, fullWidth && styles.fullWidth, className)}
      style={style}
    >
      <select className={styles.select} {...props}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span className={styles.button} aria-hidden />
    </div>
  );
}
