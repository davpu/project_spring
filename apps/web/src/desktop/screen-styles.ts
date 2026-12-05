import styled from 'styled-components';

/** Shared backdrops for the boot, shut-down and power-off screens. */

export const Fullscreen = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2000;
`;

export const Black = styled(Fullscreen)`
  display: grid;
  place-items: center;
  background: #000;
  color: #aaa;
`;
