import { FailureCounter } from './failure-counter';

describe('FailureCounter', () => {
  let now = 0;
  const counter = (maxKeys?: number) =>
    new FailureCounter({ limit: 3, windowMs: 60_000, maxKeys }, () => now);
  beforeEach(() => {
    now = 1_000_000;
  });
  const fill = (c: FailureCounter, key: string, n = 3) => {
    for (let i = 0; i < n; i++) c.add(key);
  };

  it('allows the limit, then blocks the rest of the window', () => {
    const c = counter();
    for (let i = 0; i < 3; i++) {
      expect(c.blockedFor('a')).toBe(0);
      c.add('a');
    }
    now += 10_000;
    expect(c.blockedFor('a')).toBe(50_000);
  });

  it('unblocks when the window ends', () => {
    const c = counter();
    fill(c, 'a');
    now += 60_000;
    expect(c.blockedFor('a')).toBe(0);
    c.add('a');
    expect(c.blockedFor('a')).toBe(0);
  });

  it('keeps keys apart', () => {
    const c = counter();
    fill(c, 'a');
    expect(c.blockedFor('b')).toBe(0);
  });

  it('starts over after a reset', () => {
    const c = counter();
    fill(c, 'a');
    c.reset('a');
    expect(c.blockedFor('a')).toBe(0);
  });

  describe('when full', () => {
    it('drops expired keys first', () => {
      const c = counter(10);
      fill(c, 'blocked');
      for (let i = 0; i < 9; i++) c.add(`old-${i}`);
      now += 60_000;
      fill(c, 'blocked');
      c.add('new');
      expect(c.blockedFor('blocked')).toBeGreaterThan(0);
      expect(c.size).toBeLessThanOrEqual(10);
    });

    it('drops keys below the limit before blocked ones', () => {
      const c = counter(10);
      fill(c, 'blocked');
      for (let i = 0; i < 20; i++) c.add(`flood-${i}`);
      expect(c.blockedFor('blocked')).toBeGreaterThan(0);
      expect(c.size).toBeLessThanOrEqual(10);
    });

    it('drops blocked keys only when nothing else is left', () => {
      const c = counter(10);
      for (let i = 0; i < 10; i++) fill(c, `blocked-${i}`);
      c.add('new');
      expect(c.size).toBeLessThanOrEqual(10);
    });
  });
});
