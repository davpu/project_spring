import { useEffect, type ReactNode } from 'react';
import { Logo } from '@react95/icons/Logo';
import styled, { keyframes } from 'styled-components';
import { startBusy } from '../lib/busy';
import { Fullscreen } from './screen-styles';

const Sky = styled(Fullscreen)`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 24px;
  color: #fff;
  text-align: center;
  text-shadow: 2px 2px 0 #000;
  background:
    radial-gradient(ellipse 18% 8% at 20% 25%, #fff9 40%, transparent 70%),
    radial-gradient(ellipse 22% 9% at 75% 18%, #fff8 40%, transparent 70%),
    radial-gradient(ellipse 25% 10% at 65% 70%, #fff7 40%, transparent 70%),
    radial-gradient(ellipse 20% 8% at 25% 78%, #fff8 40%, transparent 70%),
    linear-gradient(#1d4fc4, #6fa6f0);
`;

const scroll = keyframes`
  from { background-position: 0 0; }
  to { background-position: 400px 0; }
`;

/** The scrolling colour strip from the bottom of the Win95 boot screen. */
const ProgressStrip = styled.div`
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 12px;
  background: linear-gradient(
      90deg,
      #000080,
      #1084d0,
      #a0e0ff,
      #1084d0,
      #000080
    )
    0 0 / 400px 100% repeat-x;
  animation: ${scroll} 1.2s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/** Shows the hourglass for as long as the calling screen is mounted. */
function useBusyWhileMounted() {
  useEffect(() => startBusy(), []);
}

/** The cloudy Win95 boot/shut-down screen around a message. */
export function Splash({ children }: { children: ReactNode }) {
  useBusyWhileMounted();
  return (
    <Sky role="status">
      <Logo
        variant="32x32_4"
        aria-hidden
        style={{ width: 96, height: 96, imageRendering: 'pixelated' }}
      />
      {children}
      <ProgressStrip />
    </Sky>
  );
}
