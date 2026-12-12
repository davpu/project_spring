import { Controller, Sse, UseGuards, type MessageEvent } from '@nestjs/common';
import { SkipThrottle } from '@nestjs/throttler';
import { interval, map, merge, type Observable } from 'rxjs';
import { AuthGuard, UserId } from '../auth/auth.guard';
import { LiveService } from './live.service';

/** Often enough that no proxy on the way closes the connection as idle. */
export const PING_INTERVAL_MS = 25_000;

@Controller()
@UseGuards(AuthGuard)
export class LiveController {
  constructor(private readonly live: LiveService) {}

  /**
   * Server-sent events: one message per stored reading or gateway status
   * change, named after the event's `type`. See `LiveEvent` in `@org/shared`.
   */
  @Sse('live')
  @SkipThrottle()
  stream(@UserId() userId: string): Observable<MessageEvent> {
    return merge(
      this.live
        .forUser(userId)
        .pipe(map((event) => ({ type: event.type, data: event }))),
      interval(PING_INTERVAL_MS).pipe(map(() => ({ type: 'ping', data: '' }))),
    );
  }
}
