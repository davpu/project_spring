import type { CSSProperties, FormEvent, ReactNode } from 'react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { FormError } from './FormError';
import { Actions, Stack } from './layout';

/** A dialog around a form; OK submits, Cancel closes. */
export function FormDialog({
  title,
  submitLabel = 'OK',
  pending = false,
  formError,
  onSubmit,
  onClose,
  children,
}: {
  title: string;
  submitLabel?: string;
  pending?: boolean;
  formError?: string | null;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      title={title}
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <form noValidate onSubmit={onSubmit}>
        <Stack style={{ '--label-width': '140px' } as CSSProperties}>
          {children}
        </Stack>
        <FormError>{formError}</FormError>
        <Actions>
          <Button
            type="button"
            disabled={pending}
            onClick={onClose}
            style={{ width: 90 }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            primary
            disabled={pending}
            style={{ minWidth: 90 }}
          >
            {submitLabel}
          </Button>
        </Actions>
      </form>
    </Dialog>
  );
}
