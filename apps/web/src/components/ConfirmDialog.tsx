import { useState, type ReactNode } from 'react';
import { Button } from '../ui/Button';
import { describeError } from '../api/client';
import { trackBusy } from '../lib/busy';
import { Dialog } from '../ui/Dialog';
import { FormError } from './FormError';
import { Actions } from './layout';

/**
 * A destructive-action prompt that runs `onConfirm` itself: the buttons are
 * disabled while it is pending and a failure is shown inside the dialog. On
 * success the caller closes the dialog from within `onConfirm`.
 */
export function ConfirmDialog({
  title,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
}: {
  title: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  children: ReactNode;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setPending(true);
    setError(null);
    try {
      await trackBusy(onConfirm);
    } catch (err) {
      setError(describeError(err));
      setPending(false);
    }
  };

  return (
    <Dialog
      title={title}
      onClose={() => {
        if (!pending) onCancel();
      }}
    >
      <p style={{ margin: 0 }}>{children}</p>
      <FormError>{error}</FormError>
      <Actions>
        <Button disabled={pending} onClick={onCancel} style={{ width: 90 }}>
          Cancel
        </Button>
        <Button
          primary
          disabled={pending}
          onClick={() => void confirm()}
          style={{ minWidth: 90 }}
        >
          {confirmLabel}
        </Button>
      </Actions>
    </Dialog>
  );
}
