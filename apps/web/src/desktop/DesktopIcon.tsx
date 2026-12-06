import type { ReactNode } from 'react';
import { cx } from '../ui/cx';
import styles from './DesktopIcon.module.css';

type DesktopIconProps = {
  icon: ReactNode;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
};

export function DesktopIcon({
  icon,
  label,
  selected,
  onSelect,
  onOpen,
}: DesktopIconProps) {
  return (
    <button
      type="button"
      className={styles.icon}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
      onDoubleClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onOpen();
      }}
    >
      {icon}
      <span className={cx(styles.label, selected && styles.selected)}>
        {label}
      </span>
    </button>
  );
}
