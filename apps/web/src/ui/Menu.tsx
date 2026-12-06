import type { ComponentProps, ReactNode } from 'react';
import { Menu as BaseMenu } from '@base-ui/react/menu';
import { cx } from './cx';
import styles from './Menu.module.css';

/**
 * A Win95 menu. Base UI handles opening, arrow keys, typeahead, Escape and
 * clicking outside; this only dresses it.
 *
 *   <Menu.Root>
 *     <Menu.Trigger render={<Button />}>Start</Menu.Trigger>
 *     <Menu.Popup side="top">
 *       <Menu.Item onClick={...}>Shut Down...</Menu.Item>
 *     </Menu.Popup>
 *   </Menu.Root>
 */
function Popup({
  side = 'bottom',
  align = 'start',
  children,
}: {
  side?: 'top' | 'bottom' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  children: ReactNode;
}) {
  return (
    <BaseMenu.Portal>
      <BaseMenu.Positioner
        side={side}
        align={align}
        className={styles.positioner}
      >
        <BaseMenu.Popup className={styles.popup}>{children}</BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  );
}

function Item({
  className,
  ...props
}: Omit<ComponentProps<typeof BaseMenu.Item>, 'className'> & {
  className?: string;
}) {
  return <BaseMenu.Item className={cx(styles.item, className)} {...props} />;
}

function Separator() {
  return <BaseMenu.Separator className={styles.separator} />;
}

export const Menu = {
  Root: BaseMenu.Root,
  Trigger: BaseMenu.Trigger,
  Popup,
  Item,
  Separator,
};
