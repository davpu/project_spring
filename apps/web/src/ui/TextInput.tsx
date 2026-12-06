import type { ComponentProps } from 'react';
import { cx } from './cx';
import styles from './TextInput.module.css';

export type TextInputProps = ComponentProps<'input'> & {
  fullWidth?: boolean;
};

/**
 * A sunken white text field. `className` and `style` go to the frame, so
 * they size the field; everything else goes to the input.
 */
export function TextInput({
  fullWidth = false,
  className,
  style,
  type = 'text',
  ...props
}: TextInputProps) {
  return (
    <div
      className={cx(
        styles.field,
        fullWidth && styles.fullWidth,
        props.disabled && styles.disabled,
        className,
      )}
      style={style}
    >
      <input type={type} className={styles.input} {...props} />
    </div>
  );
}
