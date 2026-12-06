import { RegisterFormSchema } from '@org/shared';
import { FormError } from '../../components/FormError';
import { PasswordChecklist } from '../../components/PasswordChecklist';
import { PasswordField } from '../../components/PasswordField';
import { TextField } from '../../components/TextField';
import { useForm } from '../../lib/useForm';
import { auth } from '../../api/endpoints';
import { LogonDialog } from './LogonDialog';
import type { ViewProps } from './types';

export function RegisterView({ onNavigate, onAuthenticated }: ViewProps) {
  const form = useForm(
    RegisterFormSchema,
    { email: '', password: '', confirmPassword: '' },
    async ({ email, password }) =>
      onAuthenticated(await auth.register({ email, password })),
  );

  return (
    <LogonDialog
      label="Sign up"
      prompt="Type an email and password to register to Spring."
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
      <PasswordField
        label="Password:"
        autoComplete="new-password"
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
