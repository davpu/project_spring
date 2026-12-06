import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Window, WindowContent, WindowHeader } from 'react95';
import { Button } from '../ui/Button';
import styled from 'styled-components';

/** Win95 had no transparency, so it greyed the screen with a dither pattern. */
const Dither = styled.div`
  display: grid;
  place-items: center;
  position: fixed;
  inset: 0;
  z-index: 1500;
  padding: 16px;
  background: repeating-conic-gradient(#000 0 25%, transparent 0 50%) 0 0 / 2px
    2px;
`;

const Header = styled(WindowHeader)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

/**
 * A modal dialog window over the whole desktop; Escape and the × button close
 * it. Rendered through a portal so it sits above every desktop window and the
 * taskbar, whichever window opened it.
 */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>(
      'input, select, textarea, button:not([data-close])',
    );
    first?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // Capture phase, so the Start menu's own Escape handler does not also fire.
      event.stopPropagation();
      onCloseRef.current();
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      previous?.focus?.();
    };
  }, []);

  return createPortal(
    <Dither>
      <Window
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{ width: 'min(440px, 100%)' }}
      >
        <Header>
          <span id={titleId}>{title}</span>
          <Button
            size="sm"
            square
            aria-label="Close"
            data-close
            onClick={onClose}
          >
            <span style={{ fontWeight: 'bold', transform: 'translateY(-1px)' }}>
              ×
            </span>
          </Button>
        </Header>
        <WindowContent>{children}</WindowContent>
      </Window>
    </Dither>,
    document.body,
  );
}
