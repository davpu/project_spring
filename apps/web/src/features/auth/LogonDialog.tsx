import type { ReactNode } from 'react';
import { Password1010 } from '@react95/icons/Password1010';
import { Button } from '../../ui/Button';
import styles from './LogonDialog.module.css';

type LogonDialogProps = {
  label: string;
  prompt: ReactNode;
  onSubmit: (e: { preventDefault: () => void }) => void;
  pending?: boolean;
  /** Omitted when there is nothing to cancel to. */
  onCancel?: () => void;
  extraButtons?: ReactNode;
  children?: ReactNode;
};

export function LogonDialog({
  label,
  prompt,
  onSubmit,
  pending = false,
  onCancel,
  extraButtons,
  children,
}: LogonDialogProps) {
  return (
    <form
      className={styles.dialog}
      noValidate
      aria-label={label}
      onSubmit={onSubmit}
    >
      <Password1010
        variant="32x32_4"
        aria-hidden
        style={{ width: 48, height: 48, imageRendering: 'pixelated' }}
      />
      <div className={styles.main}>
        <p className={styles.prompt}>{prompt}</p>
        {children}
      </div>
      <div className={styles.buttons}>
        <Button type="submit" primary fullWidth disabled={pending}>
          OK
        </Button>
        {onCancel && (
          <Button type="button" fullWidth onClick={onCancel}>
            Cancel
          </Button>
        )}
        {extraButtons}
      </div>
    </form>
  );
}
