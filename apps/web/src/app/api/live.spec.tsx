import { act, render, screen } from '@testing-library/react';
import type { LiveEvent } from '@org/shared';
import { useState } from 'react';
import { LiveProvider, useLive, useLiveRefresh } from './live';

vi.mock('../session', () => ({
  useSession: () => ({ user: { id: 'u1', email: 'a@b.c' } }),
}));

/** Just enough of EventSource to push named events from a test. */
class FakeEventSource {
  static readonly CONNECTING = 0;
  static readonly OPEN = 1;
  static readonly CLOSED = 2;
  static last: FakeEventSource | null = null;
  static opened = 0;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  readyState = FakeEventSource.CONNECTING;
  closed = false;
  private readonly handlers = new Map<string, (m: MessageEvent) => void>();
  constructor(readonly url: string) {
    FakeEventSource.last = this;
    FakeEventSource.opened += 1;
  }
  addEventListener(type: string, handler: (m: MessageEvent) => void) {
    this.handlers.set(type, handler);
  }
  ping() {
    this.handlers.get('ping')?.({ data: '' } as MessageEvent);
  }
  close() {
    this.closed = true;
    this.readyState = FakeEventSource.CLOSED;
  }
  open() {
    this.readyState = FakeEventSource.OPEN;
    this.onopen?.();
  }
  /** What the browser does on an error response: give up for good. */
  fail() {
    this.readyState = FakeEventSource.CLOSED;
    this.onerror?.();
  }
  /** What it does on a dropped connection: retry by itself. */
  drop() {
    this.readyState = FakeEventSource.CONNECTING;
    this.onerror?.();
  }
  emit(event: LiveEvent) {
    this.handlers.get(event.type)?.({
      data: JSON.stringify(event),
    } as MessageEvent);
  }
}

const reading = (planterId: string): LiveEvent => ({
  type: 'reading',
  planterId,
  gatewayId: 'g1',
  time: new Date().toISOString(),
  values: { soilHumidity: 40 },
});

function Probe({ planterId }: { planterId: string }) {
  const [count, setCount] = useState(0);
  const { connected } = useLive();
  useLiveRefresh(
    () => setCount((c) => c + 1),
    (e) => e.type === 'reading' && e.planterId === planterId,
  );
  return (
    <p>
      {connected ? 'live' : 'idle'} {count}
    </p>
  );
}

describe('LiveProvider', () => {
  beforeEach(() => {
    FakeEventSource.opened = 0;
    vi.useFakeTimers();
    vi.stubGlobal('EventSource', FakeEventSource);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('opens /api/live and refreshes once per burst of matching events', () => {
    const { unmount } = render(
      <LiveProvider>
        <Probe planterId="p1" />
      </LiveProvider>,
    );
    const source = FakeEventSource.last;
    if (!source) throw new Error('no EventSource was opened');
    expect(source.url).toBe('/api/live');

    act(() => source.open());
    expect(screen.getByText('live 0')).toBeTruthy();

    act(() => {
      source.emit(reading('p1'));
      source.emit(reading('p1'));
      source.emit(reading('other'));
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('live 1')).toBeTruthy();

    act(() => {
      source.emit(reading('other'));
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('live 1')).toBeTruthy();

    unmount();
    expect(source.closed).toBe(true);
  });

  it('reopens a stream the browser gave up on, with backoff, and reloads once back', () => {
    render(
      <LiveProvider>
        <Probe planterId="p1" />
      </LiveProvider>,
    );
    const first = FakeEventSource.last;
    if (!first) throw new Error('no EventSource was opened');
    act(() => first.open());

    // A dropped connection is the browser's to retry: no new stream from us.
    act(() => {
      first.drop();
      vi.advanceTimersByTime(60_000);
    });
    expect(FakeEventSource.opened).toBe(1);

    // An error response (a 502 while the API restarts) closes it for good.
    act(() => first.fail());
    expect(screen.getByText('idle 0')).toBeTruthy();
    act(() => vi.advanceTimersByTime(999));
    expect(FakeEventSource.opened).toBe(1);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.opened).toBe(2);
    expect(first.closed).toBe(true);

    // Still failing: the next wait doubles.
    const second = FakeEventSource.last;
    if (!second) throw new Error('no EventSource was reopened');
    act(() => {
      second.fail();
      vi.advanceTimersByTime(1999);
    });
    expect(FakeEventSource.opened).toBe(2);
    act(() => vi.advanceTimersByTime(1));
    expect(FakeEventSource.opened).toBe(3);

    // Back: views reload once for whatever was missed.
    const third = FakeEventSource.last;
    if (!third) throw new Error('no EventSource was reopened');
    act(() => {
      third.open();
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('live 1')).toBeTruthy();
  });

  it('reopens a stream that went silent while the browser thought it open', () => {
    render(
      <LiveProvider>
        <Probe planterId="p1" />
      </LiveProvider>,
    );
    const first = FakeEventSource.last;
    if (!first) throw new Error('no EventSource was opened');
    act(() => first.open());

    // Pings keep it alive.
    for (let i = 0; i < 4; i++) {
      act(() => {
        vi.advanceTimersByTime(25_000);
        first.ping();
      });
    }
    expect(FakeEventSource.opened).toBe(1);

    // Then nothing: after a minute of silence it is replaced.
    act(() => vi.advanceTimersByTime(70_000));
    expect(first.closed).toBe(true);
    expect(FakeEventSource.opened).toBe(2);

    const second = FakeEventSource.last;
    if (!second) throw new Error('no EventSource was reopened');
    act(() => {
      second.open();
      vi.advanceTimersByTime(500);
    });
    expect(screen.getByText('live 1')).toBeTruthy();
  });
});
