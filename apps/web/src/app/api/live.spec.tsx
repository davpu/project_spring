import { act, render, screen } from '@testing-library/react';
import type { LiveEvent } from '@org/shared';
import { useState } from 'react';
import { LiveProvider, useLive, useLiveRefresh } from './live';

vi.mock('../session', () => ({
  useSession: () => ({ user: { id: 'u1', email: 'a@b.c' } }),
}));

/** Just enough of EventSource to push named events from a test. */
class FakeEventSource {
  static last: FakeEventSource | null = null;
  onopen: (() => void) | null = null;
  onerror: (() => void) | null = null;
  closed = false;
  private readonly handlers = new Map<string, (m: MessageEvent) => void>();
  constructor(readonly url: string) {
    FakeEventSource.last = this;
  }
  addEventListener(type: string, handler: (m: MessageEvent) => void) {
    this.handlers.set(type, handler);
  }
  close() {
    this.closed = true;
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

    act(() => source.onopen?.());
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
});
