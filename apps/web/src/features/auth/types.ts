import type { UserDto } from '@org/shared';

export type AuthView = 'login' | 'register' | 'forgot';

export type ViewProps = {
  onNavigate: (view: AuthView) => void;
  onAuthenticated: (user: UserDto) => void;
};
