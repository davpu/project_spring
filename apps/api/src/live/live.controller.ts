import {
  Controller,
  Inject,
  Sse,
  UseGuards,
  type MessageEvent,
} from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import {
  concatMap,
  filter,
  interval,
  map,
  merge,
  share,
  takeUntil,
  type Observable,
} from 'rxjs';
import { AuthGuard, SessionId, UserId } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { LiveService } from './live.service';

/** Often enough that no proxy on the way closes the connection as idle. */
export const PING_INTERVAL_MS = 25_000;
/** Injection token for the ping interval, so tests need not wait 25 seconds. */
export const PING_INTERVAL = Symbol('PING_INTERVAL');

@Controller()
@UseGuards(AuthGuard)
export class LiveController {
  constructor(
    private readonly live: LiveService,
    private readonly auth: AuthService,
    @Inject(PING_INTERVAL) private readonly pingIntervalMs: number,
  ) {}

  /**
   * Server-sent events: one message per stored reading or gateway status
   * change, named after the event's `type`. See `LiveEvent` in `@org/shared`.
   *
   * The guard only checks the session when the stream opens, so before every
   * ping the session is checked again, and the stream ends once it has been
   * revoked (logout elsewhere, password reset) or has expired. The browser's
   * EventSource then reconnects, gets a 401 and stops.
   */
  @Sse('live')
  @SkipThrottle()
  stream(
    @UserId() userId: string,
    @SessionId() sessionId: string,
  ): Observable<MessageEvent> {
    const checks = interval(this.pingIntervalMs).pipe(
      concatMap(() => this.auth.isSessionLive(sessionId, userId)),
      share(),
    );
    return merge(
      this.live
        .forUser(userId)
        .pipe(map((event) => ({ type: event.type, data: event }))),
      checks.pipe(
        filter((live) => live),
        map(() => ({ type: 'ping', data: '' })),
      ),
    ).pipe(takeUntil(checks.pipe(filter((live) => !live))));
  }
}
