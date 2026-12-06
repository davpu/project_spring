import { useState } from 'react';
import { ForgotPasswordRequestSchema } from '@org/shared';
import { FormError } from '../../components/FormError';
import { TextField } from '../../components/TextField';
import { useForm } from '../../lib/useForm';
import { auth } from '../../api/endpoints';
import { LogonDialog } from './LogonDialog';
import type { ViewProps } from './types';

export function ForgotPasswordView({ onNavigate }: ViewProps) {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const form = useForm(
    ForgotPasswordRequestSchema,
    { email: '' },
    async (values) => {
      await auth.forgotPassword(values);
      setSentTo(values.email);
    },
  );

  if (sentTo) {
    return (
      <LogonDialog
        label="Reset password"
        prompt={
          <span role="status">
            If an account exists for <b>{sentTo}</b>, we've sent a link to reset
            your password.
          </span>
        }
        onSubmit={(e) => {
          e.preventDefault();
          onNavigate('login');
        }}
      />
    );
  }

  return (
    <LogonDialog
      label="Reset password"
      prompt="Type an email to reset your password for Spring."
      onSubmit={form.handleSubmit}
      pending={form.pending}
      onCancel={() => onNavigate('login')}
    >
      <TextField
        label="Email:"
        type="email"
        autoComplete="email"
        autoFocus
        {...form.field('email')}
      />
      <FormError>{form.formError}</FormError>
    </LogonDialog>
  );
}
