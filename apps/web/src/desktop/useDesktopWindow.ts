import { createContext, useContext } from 'react';

export type DesktopWindowControls = { close: () => void };

export const DesktopWindowContext = createContext<DesktopWindowControls | null>(
  null,
);

/** Lets a window's content close its window; null outside a desktop window. */
export function useDesktopWindow() {
  return useContext(DesktopWindowContext);
}
