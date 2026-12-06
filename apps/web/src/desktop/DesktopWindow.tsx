import {
  TitleBarButton,
  Window,
  WindowContent,
  WindowHeader,
} from '../ui/Window';
import styles from './DesktopWindow.module.css';
import { DesktopWindowContext } from './useDesktopWindow';
import { useWindowGeometry } from './useWindowGeometry';
import type { WindowSpec } from './windows';

/** Keeps a click on a title-bar button from starting a drag or maximising. */
const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();

type DesktopWindowProps = {
  spec: WindowSpec;
  /** Overrides `spec.title`, e.g. while the window shows a logon dialog. */
  title?: string;
  active: boolean;
  hidden: boolean;
  zIndex: number;
  /** Where the window opens until the user moves it. */
  initial: { x: number; y: number };
  onFocus: () => void;
  onClose: () => void;
};

export function DesktopWindow({
  spec,
  title = spec.title,
  active,
  hidden,
  zIndex,
  initial,
  onFocus,
  onClose,
}: DesktopWindowProps) {
  const geometry = useWindowGeometry(spec.id, {
    ...initial,
    width: spec.width ?? 420,
    height: null,
  });
  const { rect, maximized, fixed } = geometry;

  return (
    <Window
      ref={geometry.elementRef}
      role="dialog"
      aria-label={title}
      hidden={hidden}
      className={styles.window}
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.width,
        height: rect.height ?? undefined,
        maxHeight: rect.height === null ? geometry.maxHeight : undefined,
        zIndex,
      }}
      onPointerDown={onFocus}
    >
      <WindowHeader
        active={active}
        className={styles.header}
        onDoubleClick={geometry.toggleMaximize}
        {...geometry.moveHandlers}
        title={
          <>
            {spec.smallIcon}
            {title}
          </>
        }
        controls={
          <span
            style={{ display: 'contents' }}
            onPointerDown={stop}
            onDoubleClick={stop}
          >
            {!fixed && (
              <TitleBarButton
                aria-label={maximized ? 'Restore' : 'Maximize'}
                onClick={geometry.toggleMaximize}
              >
                {maximized ? '❐' : '□'}
              </TitleBarButton>
            )}
            <TitleBarButton aria-label="Close" onClick={onClose}>
              ×
            </TitleBarButton>
          </span>
        }
      />
      <DesktopWindowContext.Provider value={{ close: onClose }}>
        <WindowContent className={styles.content}>{spec.content}</WindowContent>
      </DesktopWindowContext.Provider>
      {!maximized && (
        <div aria-hidden className={styles.grip} {...geometry.resizeHandlers} />
      )}
    </Window>
  );
}
