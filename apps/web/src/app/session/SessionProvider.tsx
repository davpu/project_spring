import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { UserDto } from '@org/shared';
import { auth } from '../../api/endpoints';
import { onUnauthorized } from '../../api/client';
import { SessionContext, type Session } from './session-context';

/**
 * Who is logged in. The session itself is an HttpOnly cookie the page cannot
 * read, so on load we ask the API, and any 401 later drops the user back to
 * the login page.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [status, setStatus] = useState<Session['status']>('loading');
  const queryClient = useQueryClient();

  // The next person to log on must not see the previous one's data.
  useEffect(() => {
    if (!user) queryClient.clear();
  }, [user, queryClient]);

  useEffect(() => {
    const controller = new AbortController();
    auth
      .me(controller.signal)
      .then((me) => setUser(me))
      .catch(() => undefined)
      .finally(() => {
        if (!controller.signal.aborted) setStatus('ready');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    onUnauthorized(() => setUser(null));
    return () => onUnauthorized(null);
  }, []);

  const logout = useCallback(async () => {
    try {
      await auth.logout();
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({ user, status, setUser, logout }),
    [user, status, logout],
  );

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  );
}
