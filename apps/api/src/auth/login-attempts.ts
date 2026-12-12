import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { FailureCounter, hashKey } from '../common/failure-counter';

/**
 * Sign-in attempts allowed per account from one client address. This is the
 * limit an attacker at one address meets, and the only one a stranger can use
 * to lock someone out, so it stops at that one address.
 */
export const LOGIN_LIMIT_PER_ADDRESS = { limit: 10, windowMs: 15 * 60_000 };
/**
 * Sign-in attempts allowed per account from all addresses together: the cap
 * on a guesser who spreads over many addresses. Addresses the owner has
 * recently proved themselves from are not held to it (see TRUSTED_ADDRESS_TTL_MS).
 */
export const LOGIN_LIMIT_PER_ACCOUNT = { limit: 100, windowMs: 15 * 60_000 };
/**
 * How long an address stays trusted for an account after a successful sign-in
 * or password reset from it. Short on purpose: it is kept only as long as an
 * attack window lasts, which is all it needs to let the owner in past a
 * saturated account cap (reset the password, then sign in).
 */
export const TRUSTED_ADDRESS_TTL_MS = 15 * 60_000;
/** Trusted (account, address) pairs kept at most; the oldest go first. */
const MAX_TRUSTED = 50_000;

/**
 * Failed sign-ins per account. The throttler limits requests per client
 * address only; an attacker with many addresses gets around it.
 *
 * Addresses are counted whether or not they have an account, so a refusal
 * says nothing about which accounts exist. While refused, even the right
 * password is, or a guesser would learn when they hit it.
 *
 * Everything here is in memory and keyed by salted hashes: no email or client
 * address is stored, and nothing outlives the process.
 */
@Injectable()
export class LoginAttempts {
  private readonly fromAddress = new FailureCounter(LOGIN_LIMIT_PER_ADDRESS);
  private readonly overall = new FailureCounter(LOGIN_LIMIT_PER_ACCOUNT);
  /** hashKey(email, address) -> when the trust ends. */
  private readonly trusted = new Map<string, number>();

  /**
   * Counts a sign-in attempt, or throws 429. Synchronous on purpose: check and
   * count happen before the caller awaits anything, so concurrent attempts
   * cannot all slip past the check.
   */
  begin(email: string, ip: string): void {
    const key = addressKey(email, ip);
    const trusted = this.isTrusted(key);
    const wait = Math.max(
      this.fromAddress.blockedFor(key),
      trusted ? 0 : this.overall.blockedFor(email),
    );
    if (wait > 0) {
      const minutes = Math.ceil(wait / 60_000);
      throw new HttpException(
        `Too many failed sign-ins for this account. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    this.fromAddress.add(key);
    if (!trusted) this.overall.add(email);
  }

  /**
   * The owner proved themselves from this address (the right password, or a
   * reset link from the account's inbox). Their failures there are forgotten,
   * and the address is let past the account cap for a while. The account cap
   * itself stays: clearing it on every owner sign-in would hand a spread-out
   * guesser a fresh allowance each time.
   */
  proven(email: string, ip: string): void {
    const key = addressKey(email, ip);
    this.fromAddress.reset(key);
    const id = hashKey(key);
    this.trusted.delete(id); // re-inserted last, so the oldest stay first
    if (this.trusted.size >= MAX_TRUSTED) this.dropOldestTrusted();
    this.trusted.set(id, Date.now() + TRUSTED_ADDRESS_TTL_MS);
  }

  private isTrusted(key: string): boolean {
    const id = hashKey(key);
    const until = this.trusted.get(id);
    if (until === undefined) return false;
    if (until > Date.now()) return true;
    this.trusted.delete(id);
    return false;
  }

  /** Every entry has the same TTL, so insertion order is expiry order. */
  private dropOldestTrusted(): void {
    const target = Math.floor(MAX_TRUSTED * 0.9);
    for (const id of this.trusted.keys()) {
      if (this.trusted.size <= target) return;
      this.trusted.delete(id);
    }
  }
}

const addressKey = (email: string, ip: string) => `${email}\n${ip}`;
