import { PasswordSchema } from '@org/shared';
import { z } from 'zod';
import { FormError } from '../../components/FormError';
import { PasswordChecklist } from '../../components/PasswordChecklist';
import { PasswordField } from '../../components/PasswordField';
import { useForm } from '../../lib/useForm';
import { auth } from '../../api/endpoints';
import { LogonDialog } from './LogonDialog';

const NewPasswordSchema = z
  .object({ password: PasswordSchema, confirmPassword: z.string() })
  .refine((form) => form.password === form.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });

/**
 * Target of the link in the reset email (`/reset-password?token=...`). The
 * API does not sign the user in afterwards, so this hands back to the logon.
 */
export function ResetPasswordView({
  token,
  onSuccess,
  onCancel,
}: {
  token: string | null;
  onSuccess: () => void;
  onCancel: () => void;
}) {
  const form = useForm(
    NewPasswordSchema,
    { password: '', confirmPassword: '' },
    async ({ password }) => {
      await auth.resetPassword({ token: token ?? '', password });
      onSuccess();
    },
  );

  if (!token) {
    return (
      <LogonDialog
        label="Reset password"
        prompt={
          <span role="alert">
            The reset link is incomplete. Open it again from the email, or ask
            for a new one from the logon screen.
          </span>
        }
        onSubmit={(e) => {
          e.preventDefault();
          onCancel();
        }}
      />
    );
  }

  return (
    <LogonDialog
      label="New password"
      prompt="Choose a new password for Spring."
      onSubmit={form.handleSubmit}
      pending={form.pending}
      onCancel={onCancel}
    >
      <PasswordField
        label="New password:"
        autoComplete="new-password"
        autoFocus
        hint={<PasswordChecklist password={form.values.password} />}
        {...form.field('password')}
      />
      <PasswordField
        label="Confirm password:"
        autoComplete="new-password"
        {...form.field('confirmPassword')}
      />
      <FormError>{form.formError}</FormError>
    </LogonDialog>
  );
}
