import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { and, eq, gt, lte, sessions, sql, users, type Database } from '@org/db';
import type { LoginRequest, RegisterRequest, UserDto } from '@org/shared';
import { PG_UNIQUE_VIOLATION, pgErrorCode } from '../common/pg-errors';
import { DB } from '../db/db.module';
import { LoginAttempts } from './login-attempts';
import { hashPassword, verifyAgainstDummy, verifyPassword } from './password';

export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
/** `sid` goes into a uuid column; anything else would be a query error, not a miss. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly jwt: JwtService,
    private readonly attempts: LoginAttempts,
  ) {}

  async register({ email, password }: RegisterRequest): Promise<UserDto> {
    const passwordHash = await hashPassword(password);
    try {
      const [user] = await this.db
        .insert(users)
        .values({ email, passwordHash })
        .returning({ id: users.id, email: users.email });
      return user;
    } catch (error) {
      if (pgErrorCode(error) === PG_UNIQUE_VIOLATION) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  /** `ip` is the client's address, for the per-account limits (see LoginAttempts). */
  async login({ email, password }: LoginRequest, ip: string): Promise<UserDto> {
    // Before any await: see LoginAttempts.begin.
    this.attempts.begin(email, ip);
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email));
    const ok = user
      ? await verifyPassword(password, user.passwordHash)
      : await verifyAgainstDummy(password);
    if (!user || !ok)
      throw new UnauthorizedException('Invalid email or password');
    this.attempts.proven(email, ip);
    return { id: user.id, email: user.email };
  }

  async findUser(id: string): Promise<UserDto | null> {
    const [user] = await this.db
      .select({ id: users.id, email: users.email })
      .from(users)
      .where(eq(users.id, id));
    return user ?? null;
  }

  /**
   * Starts a session: a row in `sessions`, and a JWT naming it. The JWT alone
   * is not enough to stay signed in, the row has to exist too, so the session
   * can be ended before the JWT expires (see `revokeToken`).
   */
  async issueToken(userId: string): Promise<string> {
    // Expired rows can never be used again; this is a cheap place to drop them.
    await this.db
      .delete(sessions)
      .where(
        and(eq(sessions.userId, userId), lte(sessions.expiresAt, sql`now()`)),
      );
    const [session] = await this.db
      .insert(sessions)
      .values({
        userId,
        expiresAt: new Date(Date.now() + SESSION_TTL_SECONDS * 1000),
      })
      .returning({ id: sessions.id });
    return this.jwt.signAsync(
      { sub: userId, sid: session.id },
      { expiresIn: SESSION_TTL_SECONDS },
    );
  }

  /** The live session a token names, or null. */
  async verifyToken(
    token: string,
  ): Promise<{ userId: string; sessionId: string } | null> {
    const claims = await this.readClaims(token);
    if (!claims) return null;
    return (await this.isSessionLive(claims.sid, claims.sub))
      ? { userId: claims.sub, sessionId: claims.sid }
      : null;
  }

  /**
   * Whether a session is still live. Long-lived connections call this again
   * after they were opened, so a logout or password reset ends them too.
   */
  async isSessionLive(sessionId: string, userId: string): Promise<boolean> {
    const [live] = await this.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(
        and(
          eq(sessions.id, sessionId),
          eq(sessions.userId, userId),
          gt(sessions.expiresAt, sql`now()`),
        ),
      );
    return Boolean(live);
  }

  /** Ends the session the token names. Anything else is ignored. */
  async revokeToken(token: string): Promise<void> {
    const claims = await this.readClaims(token);
    if (!claims) return;
    await this.db
      .delete(sessions)
      .where(and(eq(sessions.id, claims.sid), eq(sessions.userId, claims.sub)));
  }

  /**
   * Tokens issued before sessions were stored carry no `sid`; they are
   * refused, which signs those browsers out once.
   */
  private async readClaims(
    token: string,
  ): Promise<{ sub: string; sid: string } | null> {
    try {
      const payload = await this.jwt.verifyAsync<{
        sub?: unknown;
        sid?: unknown;
      }>(token);
      const { sub, sid } = payload;
      return typeof sub === 'string' &&
        typeof sid === 'string' &&
        UUID.test(sid)
        ? { sub, sid }
        : null;
    } catch {
      return null;
    }
  }
}
