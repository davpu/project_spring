import type { ReactNode } from 'react';
import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import styles from './Tabs.module.css';

/**
 * Win95 tabs over one panel. Arrow keys move between tabs. The panel shows
 * `children`: whatever the selected tab is about, e.g. the routed page.
 */
export function Tabs<T extends string>({
  value,
  onValueChange,
  tabs,
  children,
}: {
  value: T;
  onValueChange: (value: T) => void;
  tabs: { value: T; label: ReactNode }[];
  children: ReactNode;
}) {
  return (
    <BaseTabs.Root
      value={value}
      onValueChange={(next) => onValueChange(next as T)}
    >
      <BaseTabs.List className={styles.list}>
        {tabs.map((tab) => (
          <BaseTabs.Tab
            key={tab.value}
            value={tab.value}
            className={styles.tab}
          >
            {tab.label}
          </BaseTabs.Tab>
        ))}
      </BaseTabs.List>
      <BaseTabs.Panel value={value} className={styles.panel}>
        {children}
      </BaseTabs.Panel>
    </BaseTabs.Root>
  );
}
