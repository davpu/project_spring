import { useRef, type ReactNode, type RefObject } from 'react';
import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import styles from './Dialog.module.css';
import { TitleBarButton, Window, WindowContent, WindowHeader } from './Window';

/** What gets focus when a dialog opens, unless it names an element. */
const FIRST_FIELD =
  'input:not([type="hidden"], [aria-hidden="true"]), select, textarea, button:not([data-close])';

/**
 * A modal Win95 dialog over the whole desktop, whichever window opened it.
 * Base UI keeps focus inside while it is open and gives it back afterwards;
 * Escape and × call `onClose`; a click on the dithered backdrop does not.
 * Mount it to open it.
 */
export function Dialog({
  title,
  onClose,
  width = 440,
  initialFocus,
  children,
}: {
  title: string;
  onClose: () => void;
  width?: number;
  /** Focused on open; by default the first field or button below the title. */
  initialFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const popupRef = useRef<HTMLDivElement>(null);

  return (
    <BaseDialog.Root
      open
      // Win95 dialogs ignore clicks beside them; nothing typed gets lost.
      disablePointerDismissal
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className={styles.backdrop} />
        <BaseDialog.Viewport className={styles.viewport}>
          <BaseDialog.Popup
            ref={popupRef}
            className={styles.popup}
            style={{ width: `min(${width}px, 100%)` }}
            initialFocus={
              initialFocus ??
              (() =>
                popupRef.current?.querySelector<HTMLElement>(FIRST_FIELD) ??
                true)
            }
            render={<Window />}
          >
            <WindowHeader
              title={
                <BaseDialog.Title render={<span />}>{title}</BaseDialog.Title>
              }
              controls={
                <BaseDialog.Close
                  render={<TitleBarButton aria-label="Close" data-close />}
                >
                  ×
                </BaseDialog.Close>
              }
            />
            <WindowContent>{children}</WindowContent>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
