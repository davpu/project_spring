import { createContext } from 'react';
import type { UserDto } from '@org/shared';

export type Session = {
  user: UserDto | null;
  /** `loading` until `/auth/me` has answered once. */
  status: 'loading' | 'ready';
  setUser: (user: UserDto | null) => void;
  logout: () => Promise<void>;
};

export const SessionContext = createContext<Session | null>(null);
