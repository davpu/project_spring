import type { ReactNode } from 'react';
import { Computer4 } from '@react95/icons/Computer4';
import { FileFind } from '@react95/icons/FileFind';
import { Folder } from '@react95/icons/Folder';
import { Help } from '@react95/icons/Help';
import { Logo } from '@react95/icons/Logo';
import { Rundll1 } from '@react95/icons/Rundll1';
import { Settings } from '@react95/icons/Settings';
import { Button } from '../ui/Button';
import { Menu } from '../ui/Menu';
import { Clock } from './Clock';
import styles from './Taskbar.module.css';
import type { WindowId } from './window-search';
import type { WindowSpec } from './windows';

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
    <header className={styles.bar}>
      <Menu.Root>
        <Menu.Trigger
          render={(props, state) => (
            <Button {...props} active={state.open} className={styles.start} />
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
      <div className={styles.tasks}>
        {windows.map((w) => (
          <Button
            className={styles.task}
            key={w.id}
            active={w.id === activeId}
            onClick={() => onTaskClick(w.id)}
          >
            {w.smallIcon}
            {w.title}
          </Button>
        ))}
      </div>
      <Clock />
    </header>
  );
}
