import { useEffect } from 'react';
import styled, { keyframes } from 'styled-components';
import { Black } from './screen-styles';

const standby = keyframes`
  0%, 45% { opacity: 1; }
  55%, 100% { opacity: 0.15; }
`;

/** A monitor's amber standby light, the only hint that a click wakes it. */
const PowerLed = styled.span`
  position: absolute;
  right: 24px;
  bottom: 24px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #ffb000;
  box-shadow: 0 0 6px 2px #ffb00080;
  animation: ${standby} 2s ease-in-out infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/** What's left when the tab refuses to close: a switched-off monitor. */
export function PoweredOffScreen({ onPowerOn }: { onPowerOn: () => void }) {
  useEffect(() => {
    window.addEventListener('keydown', onPowerOn);
    return () => window.removeEventListener('keydown', onPowerOn);
  }, [onPowerOn]);

  return (
    <Black
      role="button"
      tabIndex={0}
      aria-label="Turn the app back on"
      onClick={onPowerOn}
    >
      <PowerLed aria-hidden />
    </Black>
  );
}
