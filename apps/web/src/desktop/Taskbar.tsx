import type { ReactNode } from 'react';
import { AppBar, Toolbar } from 'react95';
import { Computer4 } from '@react95/icons/Computer4';
import { FileFind } from '@react95/icons/FileFind';
import { Folder } from '@react95/icons/Folder';
import { Help } from '@react95/icons/Help';
import { Logo } from '@react95/icons/Logo';
import { Rundll1 } from '@react95/icons/Rundll1';
import { Settings } from '@react95/icons/Settings';
import styled from 'styled-components';
import { Button } from '../ui/Button';
import { Menu } from '../ui/Menu';
import { Clock } from './Clock';
import type { WindowId } from './window-search';
import type { WindowSpec } from './windows';

const Bar = styled(AppBar)`
  top: auto;
  bottom: 0;
  z-index: 1000;
`;

const Tasks = styled.div`
  display: flex;
  flex: 1;
  gap: 4px;
  min-width: 0;
  margin: 0 4px;
`;

const TaskButton = styled(Button)`
  justify-content: flex-start;
  gap: 4px;
  width: 160px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
`;

/** Placeholder entries do nothing yet, like most of the Win95 Start menu. */
const START_ITEMS: { icon: ReactNode; label: string }[] = [
  { icon: <Folder variant="32x32_4" />, label: 'Programs' },
  { icon: <Settings variant="32x32_4" />, label: 'Settings' },
  { icon: <FileFind variant="32x32_4" />, label: 'Find' },
  {
    icon: <Help variant="16x16_4" style={{ width: 32, height: 32 }} />,
    label: 'Help',
  },
  { icon: <Rundll1 variant="32x32_4" />, label: 'Run...' },
];

type TaskbarProps = {
  windows: WindowSpec[];
  activeId: WindowId | null;
  onTaskClick: (id: WindowId) => void;
  onShutDown: () => void;
};

export function Taskbar({
  windows,
  activeId,
  onTaskClick,
  onShutDown,
}: TaskbarProps) {
  return (
    <Bar position="fixed">
      <Toolbar style={{ height: 40, padding: '2px 4px' }}>
        <Menu.Root>
          <Menu.Trigger
            render={(props, state) => (
              <Button
                {...props}
                active={state.open}
                style={{ fontWeight: 'bold', gap: 4 }}
              />
            )}
          >
            <Logo variant="32x32_4" style={{ width: 20, height: 20 }} />
            Start
          </Menu.Trigger>
          <Menu.Popup side="top">
            {START_ITEMS.map((item) => (
              <Menu.Item key={item.label}>
                {item.icon}
                {item.label}
              </Menu.Item>
            ))}
            <Menu.Separator />
            <Menu.Item onClick={onShutDown}>
              <Computer4 variant="32x32_4" />
              Shut Down...
            </Menu.Item>
          </Menu.Popup>
        </Menu.Root>
        <Tasks>
          {windows.map((w) => (
            <TaskButton
              key={w.id}
              active={w.id === activeId}
              onClick={() => onTaskClick(w.id)}
            >
              {w.smallIcon}
              {w.title}
            </TaskButton>
          ))}
        </Tasks>
        <Clock />
      </Toolbar>
    </Bar>
  );
}
