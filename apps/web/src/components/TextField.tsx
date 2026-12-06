import { useId, type ReactNode } from 'react';
import { TextInput, type TextInputProps } from '../ui/TextInput';
import { cx } from '../ui/cx';
import { FieldRow } from './FieldRow';
import styles from './TextField.module.css';

export type TextFieldProps = {
  label: string;
  /** Validation message, shown under the hint and announced with the input. */
  error?: string;
  hint?: ReactNode;
  /** Rendered next to the input, e.g. a show/hide toggle. */
  adornment?: ReactNode;
} & Omit<TextInputProps, 'fullWidth'>;

export function TextField({
  label,
  error,
  hint,
  adornment,
  id,
  ...inputProps
}: TextFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy =
    [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <FieldRow label={label} id={inputId}>
      <div className={styles.controls}>
        <TextInput
          {...inputProps}
          id={inputId}
          fullWidth
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
        />
        {adornment}
      </div>
      {hint && (
        <div id={hintId} className={styles.message}>
          {hint}
        </div>
      )}
      {error && (
        <div id={errorId} className={cx(styles.message, styles.error)}>
          {error}
        </div>
      )}
    </FieldRow>
  );
}
