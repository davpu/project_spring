import { useState } from 'react';
import { useMatch, useNavigate } from '@tanstack/react-router';
import { Hourglass } from '../../ui/Hourglass';
import { useSession } from '../../app/session/useSession';
import { ForgotPasswordView } from '../auth/ForgotPasswordView';
import { LoginView } from '../auth/LoginView';
import { RegisterView } from '../auth/RegisterView';
import { ResetPasswordView } from '../auth/ResetPasswordView';
import type { AuthView } from '../auth/types';
import { SpringShell } from './SpringShell';

const VIEWS = {
  login: LoginView,
  register: RegisterView,
  forgot: ForgotPasswordView,
} satisfies Record<AuthView, unknown>;

/**
 * Everything the Spring app does happens inside its desktop window: the
 * logon until someone is signed in, then the page the URL points at.
 */
export function SpringApp() {
  const { user, status, setUser } = useSession();
  const navigate = useNavigate();
  const resetLink = useMatch({
    from: '/spring/reset-password',
    shouldThrow: false,
  });
  const [view, setView] = useState<AuthView>('login');
  const [notice, setNotice] = useState<string | null>(null);

  // The link in the password-reset email lands here. The notice it leaves
  // behind lives in this component, which stays mounted on the way to `/`.
  if (resetLink) {
    const backToLogon = (message: string | null) => {
      setNotice(message);
      setView('login');
      void navigate({ to: '/', replace: true });
    };
    return (
      <ResetPasswordView
        token={resetLink.search.token ?? null}
        onSuccess={() =>
          backToLogon('Password updated. Log on with your new password.')
        }
        onCancel={() => backToLogon(null)}
      />
    );
  }

  if (status === 'loading') {
    return (
      <div
        role="status"
        aria-label="Loading"
        style={{ display: 'flex', justifyContent: 'center', padding: 24 }}
      >
        <Hourglass size={32} />
      </div>
    );
  }

  if (user) return <SpringShell />;

  const View = VIEWS[view];
  return (
    <>
      {notice && view === 'login' && (
        <p role="status" style={{ margin: '0 0 12px' }}>
          {notice}
        </p>
      )}
      <View
        key={view}
        onNavigate={(next) => {
          setNotice(null);
          setView(next);
        }}
        onAuthenticated={(next) => {
          // Whoever logs out next (here or from the Start menu) lands on login.
          setView('login');
          setNotice(null);
          setUser(next);
        }}
      />
    </>
  );
}
