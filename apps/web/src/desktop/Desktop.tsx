import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useSession } from '../app/session/useSession';
import { BootScreen } from './BootScreen';
import { DesktopIcon } from './DesktopIcon';
import { DesktopWindow } from './DesktopWindow';
import { PoweredOffScreen } from './PoweredOffScreen';
import { restart } from './power';
import { ShutdownDialog, type ShutdownChoice } from './ShutdownDialog';
import { ShuttingDownScreen } from './ShuttingDownScreen';
import { Taskbar } from './Taskbar';
import { usePowerState } from './usePowerState';
import { useWindowStack } from './useWindowStack';
import { WINDOWS, type WindowId } from './windows';

const Screen = styled.div`
  position: fixed;
  inset: 0;
  overflow: hidden;
  background: ${({ theme }) => theme.desktopBackground};
`;

const Icons = styled.div`
  display: flex;
  flex-direction: column;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 12px;
  height: calc(100% - 48px);
  padding: 8px;
`;

export function Desktop() {
  const [selected, setSelected] = useState<WindowId | null>(null);
  const location = useLocation();
  // The password-reset link from the email opens the Spring window by itself.
  const { stack, minimized, activeId, focus, minimize, close, reset } =
    useWindowStack(() =>
      location.pathname === '/reset-password' ? ['app'] : [],
    );
  const { power, shutDown } = usePowerState();
  const [shutdownDialog, setShutdownDialog] = useState(false);
  const { user, logout } = useSession();

  const confirmShutdown = (choice: ShutdownChoice) => {
    setShutdownDialog(false);
    if (choice === 'shutdown') shutDown();
    if (choice === 'restart') restart();
    if (choice === 'logoff') {
      // "Close all programs and log on as a different user"
      void logout();
      reset(['app']);
    }
  };

  if (power === 'starting' || power === 'splash') {
    return <BootScreen stage={power} />;
  }
  if (power === 'shutting-down') return <ShuttingDownScreen />;
  if (power === 'off') return <PoweredOffScreen onPowerOn={restart} />;

  // Stable order for the taskbar; stacking is handled via zIndex.
  const openWindows = WINDOWS.filter((w) => stack.includes(w.id));

  return (
    <Screen onClick={() => setSelected(null)}>
      <Icons>
        {WINDOWS.map((w) => (
          <DesktopIcon
            key={w.id}
            icon={w.icon}
            label={w.title}
            selected={selected === w.id}
            onSelect={() => setSelected(w.id)}
            onOpen={() => focus(w.id)}
          />
        ))}
      </Icons>
      {openWindows.map((w, i) => (
        <DesktopWindow
          key={w.id}
          spec={w}
          title={w.id === 'app' && !user ? 'Welcome to Spring' : undefined}
          hidden={minimized.includes(w.id)}
          active={w.id === activeId}
          zIndex={10 + stack.indexOf(w.id)}
          initial={{ x: 120 + i * 24, y: 40 + i * 24 }}
          onFocus={() => focus(w.id)}
          onClose={() => close(w.id)}
        />
      ))}
      <Taskbar
        windows={openWindows}
        activeId={activeId}
        onTaskClick={(id) =>
          // Clicking the active task minimises it, like Win95.
          id === activeId ? minimize(id) : focus(id)
        }
        onShutDown={() => setShutdownDialog(true)}
      />
      {shutdownDialog && (
        <ShutdownDialog
          onConfirm={confirmShutdown}
          onCancel={() => setShutdownDialog(false)}
        />
      )}
    </Screen>
  );
}
