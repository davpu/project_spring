import { LoginRequestSchema } from '@org/shared';
import { Button } from '../../ui/Button';
import styled from 'styled-components';
import { FormError } from '../../components/FormError';
import { PasswordField } from '../../components/PasswordField';
import { TextField } from '../../components/TextField';
import { TextLink } from '../../components/TextLink';
import { useForm } from '../../lib/useForm';
import { auth } from '../../api/endpoints';
import { useDesktopWindow } from '../../desktop/useDesktopWindow';
import { LogonDialog } from './LogonDialog';
import type { ViewProps } from './types';

const LinkButton = styled(TextLink)`
  align-self: flex-start;

  @media (min-width: 480px) {
    margin-left: calc(var(--label-width) + 8px);
  }
`;

export function LoginView({ onNavigate, onAuthenticated }: ViewProps) {
  const desktopWindow = useDesktopWindow();
  const form = useForm(
    LoginRequestSchema,
    { email: '', password: '' },
    async (values) => onAuthenticated(await auth.login(values)),
  );

  return (
    <LogonDialog
      label="Log in"
      prompt="Type an email and password to log on to Spring."
      onSubmit={form.handleSubmit}
      pending={form.pending}
      onCancel={desktopWindow?.close}
      extraButtons={
        <Button type="button" fullWidth onClick={() => onNavigate('register')}>
          Sign Up...
        </Button>
      }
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
        autoComplete="current-password"
        {...form.field('password')}
      />
      <LinkButton type="button" onClick={() => onNavigate('forgot')}>
        Forgot password?
      </LinkButton>
      <FormError>{form.formError}</FormError>
    </LogonDialog>
  );
}
