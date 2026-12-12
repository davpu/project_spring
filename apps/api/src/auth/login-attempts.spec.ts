import { HttpStatus, type HttpException } from '@nestjs/common';
import {
  LOGIN_LIMIT_PER_ACCOUNT,
  LOGIN_LIMIT_PER_ADDRESS,
  LoginAttempts,
  TRUSTED_ADDRESS_TTL_MS,
} from './login-attempts';

const status = (fn: () => void): number => {
  try {
    fn();
    return 0;
  } catch (error) {
    return (error as HttpException).getStatus();
  }
};

describe('LoginAttempts', () => {
  const email = 'gardener@example.com';
  const owner = '198.51.100.7';
  const stranger = '203.0.113.9';
  /** Fills the account cap from many addresses, none of them the owner's. */
  const saturate = (attempts: LoginAttempts) => {
    for (let i = 0; i < LOGIN_LIMIT_PER_ACCOUNT.limit; i++) {
      attempts.begin(email, `10.0.${i >> 8}.${i & 255}`);
    }
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('refuses an address after its limit, but not the owner at another one', () => {
    const attempts = new LoginAttempts();
    for (let i = 0; i < LOGIN_LIMIT_PER_ADDRESS.limit; i++) {
      attempts.begin(email, stranger);
    }
    expect(status(() => attempts.begin(email, stranger))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    expect(status(() => attempts.begin(email, owner))).toBe(0);
  });

  it('refuses unknown addresses once all of them together reach the account cap', () => {
    const attempts = new LoginAttempts();
    saturate(attempts);
    expect(status(() => attempts.begin(email, owner))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    expect(status(() => attempts.begin('other@example.com', owner))).toBe(0);
  });

  it("lets the owner's proven address past a saturated account cap", () => {
    const attempts = new LoginAttempts();
    attempts.proven(email, owner);
    saturate(attempts);
    expect(status(() => attempts.begin(email, owner))).toBe(0);
    // Still held to its own per-address limit.
    for (let i = 1; i < LOGIN_LIMIT_PER_ADDRESS.limit; i++) {
      attempts.begin(email, owner);
    }
    expect(status(() => attempts.begin(email, owner))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('trusts the address for that account only, and only for a while', () => {
    const attempts = new LoginAttempts();
    attempts.proven(email, owner);
    saturate(attempts);
    vi.advanceTimersByTime(TRUSTED_ADDRESS_TTL_MS - 1);
    expect(status(() => attempts.begin(email, stranger))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
    expect(status(() => attempts.begin(email, owner))).toBe(0);
    vi.advanceTimersByTime(1);
    saturate(attempts);
    expect(status(() => attempts.begin(email, owner))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it('does not reset the account cap when the owner signs in', () => {
    const attempts = new LoginAttempts();
    saturate(attempts);
    attempts.proven(email, owner);
    expect(status(() => attempts.begin(email, stranger))).toBe(
      HttpStatus.TOO_MANY_REQUESTS,
    );
  });

  it("forgets the proven address's own failures", () => {
    const attempts = new LoginAttempts();
    for (let i = 0; i < LOGIN_LIMIT_PER_ADDRESS.limit; i++) {
      attempts.begin(email, owner);
    }
    attempts.proven(email, owner);
    expect(status(() => attempts.begin(email, owner))).toBe(0);
  });
});
