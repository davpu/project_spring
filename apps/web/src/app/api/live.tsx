import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { LIVE_EVENT_TYPES, type LiveEvent } from '@org/shared';
import { useSession } from '../session';

type Listener = (event: LiveEvent) => void;

type Live = {
  /** True while the event stream is open. */
  connected: boolean;
  subscribe: (listener: Listener) => () => void;
};

const LiveContext = createContext<Live>({
  connected: false,
  subscribe: () => () => undefined,
});

/**
 * One `GET /api/live` event stream for the whole page while someone is signed
 * in. The browser reconnects it on its own after a network blip; the views
 * keep their slow polling as a fallback, so a missed event only delays data.
 */
export function LiveProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const userId = user?.id;
  const listeners = useRef(new Set<Listener>());
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!userId || typeof EventSource === 'undefined') return;
    const source = new EventSource('/api/live', { withCredentials: true });
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);
    const handle = (message: MessageEvent<string>) => {
      let event: LiveEvent;
      try {
        event = JSON.parse(message.data) as LiveEvent;
      } catch {
        return;
      }
      for (const listener of listeners.current) listener(event);
    };
    for (const type of LIVE_EVENT_TYPES) {
      source.addEventListener(type, handle);
    }
    return () => {
      source.close();
      setConnected(false);
    };
  }, [userId]);

  const value = useMemo<Live>(
    () => ({
      connected,
      subscribe: (listener) => {
        listeners.current.add(listener);
        return () => listeners.current.delete(listener);
      },
    }),
    [connected],
  );

  return <LiveContext.Provider value={value}>{children}</LiveContext.Provider>;
}

export function useLive(): Live {
  return useContext(LiveContext);
}

/** Several nodes reporting at once should cost one reload, not one each. */
const COALESCE_MS = 300;

/**
 * Calls `refresh` shortly after a live event that `matches`, coalescing a
 * burst into one call. `refresh` and `matches` may change on every render.
 */
export function useLiveRefresh(
  refresh: () => void,
  matches: (event: LiveEvent) => boolean = () => true,
): void {
  const { subscribe } = useLive();
  const latest = useRef({ refresh, matches });
  latest.current = { refresh, matches };

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = subscribe((event) => {
      if (!latest.current.matches(event) || timer) return;
      timer = setTimeout(() => {
        timer = undefined;
        latest.current.refresh();
      }, COALESCE_MS);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
    };
  }, [subscribe]);
}
