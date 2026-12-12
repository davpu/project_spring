import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import type { LiveEvent } from '@org/shared';
import { Observable, Subject, filter, finalize, map } from 'rxjs';

interface Addressed {
  userId: string;
  event: LiveEvent;
}

/**
 * Open streams one user may hold at once. A browser tab holds one; this leaves
 * room for several tabs and devices while stopping one account from tying up
 * connections without limit.
 */
export const MAX_STREAMS_PER_USER = 10;

/**
 * Fans out what ingest stores to the browsers that are watching. Events are
 * addressed to the owning user, so a stream only ever carries that user's own
 * gateways and planters. In memory only: one API process is all there is, and
 * a browser that misses an event still catches up on its next REST load.
 */
@Injectable()
export class LiveService {
  private readonly events = new Subject<Addressed>();
  private readonly open = new Map<string, number>();

  publish(userId: string, event: LiveEvent): void {
    this.events.next({ userId, event });
  }

  /** How many streams the user has open right now. */
  streams(userId: string): number {
    return this.open.get(userId) ?? 0;
  }

  /**
   * The user's events, counted as one open stream while subscribed. Throws 429
   * when the user already holds `MAX_STREAMS_PER_USER`.
   */
  forUser(userId: string): Observable<LiveEvent> {
    if (this.streams(userId) >= MAX_STREAMS_PER_USER) {
      throw new HttpException(
        'Too many open live streams',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return new Observable<LiveEvent>((subscriber) => {
      this.open.set(userId, this.streams(userId) + 1);
      const subscription = this.events
        .pipe(
          filter((e) => e.userId === userId),
          map((e) => e.event),
        )
        .subscribe(subscriber);
      return () => subscription.unsubscribe();
    }).pipe(
      finalize(() => {
        const left = this.streams(userId) - 1;
        if (left > 0) this.open.set(userId, left);
        else this.open.delete(userId);
      }),
    );
  }
}
