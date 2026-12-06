import { Window, WindowContent, WindowHeader } from 'react95';
import { Button } from '../ui/Button';
import styled from 'styled-components';
import { DesktopWindowContext } from './useDesktopWindow';
import { useWindowGeometry } from './useWindowGeometry';
import type { WindowSpec } from './windows';

const Positioned = styled(Window)`
  position: absolute;
  display: flex;
  flex-direction: column;

  &[hidden] {
    display: none;
  }
`;

const Header = styled(WindowHeader)`
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  user-select: none;
  touch-action: none;
`;

const Title = styled.span`
  display: flex;
  align-items: center;
  gap: 4px;
  overflow: hidden;
  white-space: nowrap;
`;

const Controls = styled.span`
  display: flex;
  flex: none;
  gap: 2px;
`;

/** Scrolls when the window is smaller than what it shows. */
const Content = styled(WindowContent)`
  flex: 1;
  min-height: 0;
  overflow: auto;
`;

/** The diagonal grip in the bottom-right corner. */
const ResizeGrip = styled.div`
  position: absolute;
  right: 2px;
  bottom: 2px;
  width: 14px;
  height: 14px;
  cursor: nwse-resize;
  touch-action: none;
  background: linear-gradient(
    135deg,
    transparent 0 45%,
    ${({ theme }) => theme.borderDark} 45% 52%,
    transparent 52% 65%,
    ${({ theme }) => theme.borderDark} 65% 72%,
    transparent 72% 85%,
    ${({ theme }) => theme.borderDark} 85% 92%,
    transparent 92%
  );
`;

const Glyph = styled.span`
  font-weight: bold;
  transform: translateY(-1px);
`;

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
    <Positioned
      ref={geometry.elementRef}
      role="dialog"
      aria-label={title}
      hidden={hidden}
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
      <Header
        active={active}
        onDoubleClick={geometry.toggleMaximize}
        {...geometry.moveHandlers}
      >
        <Title>
          {spec.smallIcon}
          {title}
        </Title>
        <Controls onPointerDown={stop} onDoubleClick={stop}>
          {!fixed && (
            <Button
              size="sm"
              square
              aria-label={maximized ? 'Restore' : 'Maximize'}
              onClick={geometry.toggleMaximize}
            >
              <Glyph aria-hidden>{maximized ? '❐' : '□'}</Glyph>
            </Button>
          )}
          <Button size="sm" square aria-label="Close" onClick={onClose}>
            <Glyph aria-hidden>×</Glyph>
          </Button>
        </Controls>
      </Header>
      <DesktopWindowContext.Provider value={{ close: onClose }}>
        <Content>{spec.content}</Content>
      </DesktopWindowContext.Provider>
      {!maximized && <ResizeGrip aria-hidden {...geometry.resizeHandlers} />}
    </Positioned>
  );
}
