import { Outlet, useLocation, useNavigate } from '@tanstack/react-router';
import { Button } from '../../ui/Button';
import { Tabs } from '../../ui/Tabs';
import styled from 'styled-components';
import { Muted } from '../../components/layout';
import { useSession } from '../../app/session/useSession';

type TabId = 'dashboard' | 'planters' | 'gateways';

const TAB_PATHS = {
  dashboard: '/',
  planters: '/planters',
  gateways: '/gateways',
} as const satisfies Record<TabId, string>;

/** The tab a path belongs to; a planter's detail is on the Planters tab. */
function tabOf(pathname: string): TabId {
  if (pathname.startsWith('/planters')) return 'planters';
  if (pathname.startsWith('/gateways')) return 'gateways';
  return 'dashboard';
}

const Top = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
`;

export function SpringShell() {
  const { user, logout } = useSession();
  const pathname = useLocation({ select: (location) => location.pathname });
  const navigate = useNavigate();

  return (
    <div>
      <Top>
        <Muted>
          Logged on as <b>{user?.email}</b>
        </Muted>
        <Button
          size="sm"
          onClick={() =>
            // The next person to log on starts on the dashboard, not on a
            // planter of someone else's.
            void logout().finally(() => navigate({ to: '/' }))
          }
        >
          Log out
        </Button>
      </Top>
      <Tabs
        value={tabOf(pathname)}
        onValueChange={(tab) => void navigate({ to: TAB_PATHS[tab] })}
        tabs={[
          { value: 'dashboard', label: 'Dashboard' },
          { value: 'planters', label: 'Planters' },
          { value: 'gateways', label: 'Gateways' },
        ]}
      >
        <Outlet />
      </Tabs>
    </div>
  );
}
