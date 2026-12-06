import type { ComponentProps, ReactNode } from 'react';
import { Radio as BaseRadio } from '@base-ui/react/radio';
import { RadioGroup as BaseRadioGroup } from '@base-ui/react/radio-group';
import { cx } from './cx';
import styles from './Radio.module.css';

type RadioGroupProps = Omit<
  ComponentProps<typeof BaseRadioGroup>,
  'className'
> & {
  className?: string;
};

/**
 * A set of radio buttons; arrow keys move between them. Name it with
 * `aria-labelledby` pointing at its caption.
 */
export function RadioGroup({ className, ...props }: RadioGroupProps) {
  return <BaseRadioGroup className={cx(styles.group, className)} {...props} />;
}

/** One choice in a RadioGroup, with its label. */
export function Radio({
  value,
  label,
  disabled,
}: {
  value: string;
  label: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className={styles.label}>
      <BaseRadio.Root
        value={value}
        disabled={disabled}
        className={styles.radio}
      >
        <BaseRadio.Indicator keepMounted className={styles.dot} />
      </BaseRadio.Root>
      <span className={styles.text}>{label}</span>
    </label>
  );
}
