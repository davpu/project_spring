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

/**
 * A live event, or `null` after the stream came back from an outage: events
 * may have been missed meanwhile, so every view should reload.
 */
type Listener = (event: LiveEvent | null) => void;

type Live = {
  /** True while the event stream is open. */
  connected: boolean;
  subscribe: (listener: Listener) => () => void;
};

const LiveContext = createContext<Live>({
  connected: false,
  subscribe: () => () => undefined,
});

/** Waits before reopening a stream the browser gave up on, doubling to a cap. */
export const RETRY_MIN_MS = 1_000;
export const RETRY_MAX_MS = 30_000;
/**
 * The server pings every 25 s. A stream silent for longer than this is dead
 * even if the browser still thinks it is open: a proxy that kept the client
 * side up after the API went away, a NAT that dropped it quietly.
 */
export const SILENCE_LIMIT_MS = 60_000;
const WATCHDOG_MS = 10_000;

/**
 * One `GET /api/live` event stream for the whole page while someone is signed
 * in. The browser retries a dropped connection by itself, but gives up for
 * good on an error response (a 502 from the proxy while the API restarts, a
 * 429): then the stream is reopened here, with backoff. After any outage the
 * views reload once, since events sent meanwhile are not replayed. A stream
 * that goes silent past `SILENCE_LIMIT_MS` is reopened too. Slow
 * polling stays as a fallback, so a missed event only delays data.
 */
export function LiveProvider({ children }: { children: ReactNode }) {
  const { user } = useSession();
  const userId = user?.id;
  const listeners = useRef(new Set<Listener>());
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!userId || typeof EventSource === 'undefined') return;
    let source: EventSource | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;
    let delay = RETRY_MIN_MS;
    let hadOutage = false;
    let stopped = false;
    let lastHeard = Date.now();
    const heard = () => {
      lastHeard = Date.now();
    };

    const notify = (event: LiveEvent | null) => {
      for (const listener of listeners.current) listener(event);
    };
    const handle = (message: MessageEvent<string>) => {
      heard();
      let event: LiveEvent;
      try {
        event = JSON.parse(message.data) as LiveEvent;
      } catch {
        return;
      }
      notify(event);
    };

    const open = () => {
      const current = new EventSource('/api/live', { withCredentials: true });
      source = current;
      current.onopen = () => {
        heard();
        setConnected(true);
        delay = RETRY_MIN_MS;
        if (hadOutage) {
          hadOutage = false;
          notify(null);
        }
      };
      current.onerror = () => {
        setConnected(false);
        hadOutage = true;
        // CONNECTING means the browser is already retrying by itself.
        if (current.readyState !== EventSource.CLOSED || stopped) return;
        current.close();
        retryTimer = setTimeout(open, delay);
        delay = Math.min(delay * 2, RETRY_MAX_MS);
      };
      for (const type of LIVE_EVENT_TYPES) {
        current.addEventListener(type, handle);
      }
      current.addEventListener('ping', heard);
    };
    open();

    const watchdog = setInterval(() => {
      if (!source || source.readyState !== EventSource.OPEN) return;
      if (Date.now() - lastHeard < SILENCE_LIMIT_MS) return;
      source.close();
      setConnected(false);
      hadOutage = true;
      clearTimeout(retryTimer);
      open();
    }, WATCHDOG_MS);

    return () => {
      stopped = true;
      clearInterval(watchdog);
      clearTimeout(retryTimer);
      source?.close();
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
 * Calls `refresh` shortly after a live event that `matches`, and after the
 * stream recovers from an outage, coalescing a burst into one call. `refresh`
 * and `matches` may change on every render.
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
      if (timer || (event && !latest.current.matches(event))) return;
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
