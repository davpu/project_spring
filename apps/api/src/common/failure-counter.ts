import { createHash, randomBytes } from 'node:crypto';

export interface FailureCounterOptions {
  /** Attempts allowed inside one window; the next one is refused. */
  limit: number;
  windowMs: number;
  /** Keys kept at most, so a flood of distinct keys cannot grow memory without bound. */
  maxKeys?: number;
}

/**
 * Counts attempts per key in a fixed window, in memory.
 *
 * The throttler limits requests per client address. This counts per target
 * instead (an account, an account from one address), so it holds however many
 * addresses the attempts come from. Like the throttler's own store it lives in
 * this process, which is enough for one API instance.
 *
 * An attempt is counted when it starts (`add`), not when it is known to have
 * failed: checking and counting happen in one synchronous step, so concurrent
 * requests cannot all pass the check before any of them is counted. A caller
 * that succeeds takes its attempt back with `reset`.
 */
export class FailureCounter {
  /** Keyed by a short salted hash (`hashKey`), so memory per key does not depend on the key. */
  private readonly windows = new Map<
    string,
    { attempts: number; resetAt: number }
  >();
  private readonly maxKeys: number;

  constructor(
    private readonly options: FailureCounterOptions,
    private readonly now: () => number = Date.now,
  ) {
    this.maxKeys = options.maxKeys ?? 50_000;
  }

  /** Milliseconds until the key may try again; 0 when it may try now. */
  blockedFor(key: string): number {
    const window = this.live(hashKey(key));
    if (!window || window.attempts < this.options.limit) return 0;
    return window.resetAt - this.now();
  }

  /** Counts one attempt. Check `blockedFor` first, in the same synchronous step. */
  add(key: string): void {
    const id = hashKey(key);
    const window = this.live(id);
    if (window) {
      window.attempts++;
      return;
    }
    if (this.windows.size >= this.maxKeys) this.evict();
    this.windows.set(id, {
      attempts: 1,
      resetAt: this.now() + this.options.windowMs,
    });
  }

  reset(key: string): void {
    this.windows.delete(hashKey(key));
  }

  get size(): number {
    return this.windows.size;
  }

  private live(id: string) {
    const window = this.windows.get(id);
    if (window && window.resetAt <= this.now()) {
      this.windows.delete(id);
      return undefined;
    }
    return window;
  }

  /**
   * Frees a tenth of the room at once, so a flood does not pay a full sweep on
   * every new key. Expired windows go first, then ones below the limit (they
   * protect little), and blocked keys only if nothing else is left: a flood of
   * new keys must not be a way to unblock the key it is aimed at.
   */
  private evict(): void {
    const target = Math.floor(this.maxKeys * 0.9);
    const now = this.now();
    const passes: ((w: { attempts: number; resetAt: number }) => boolean)[] = [
      (w) => w.resetAt <= now,
      (w) => w.attempts < this.options.limit,
      () => true,
    ];
    for (const shouldDrop of passes) {
      for (const [id, window] of this.windows) {
        if (this.windows.size <= target) return;
        if (shouldDrop(window)) this.windows.delete(id);
      }
    }
  }
}

/**
 * Keys hold emails and client addresses; only a salted hash of them is kept.
 * The salt is new on every start and never stored, so the hashes cannot be
 * matched to anything outside this process, and nothing outlives it.
 */
const SALT = randomBytes(16);

export function hashKey(key: string): string {
  return createHash('sha256')
    .update(SALT)
    .update(key)
    .digest('base64url')
    .slice(0, 22);
}
