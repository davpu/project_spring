import { Injectable } from '@nestjs/common';
import type { LiveEvent } from '@org/shared';
import { Subject, filter, map, type Observable } from 'rxjs';

interface Addressed {
  userId: string;
  event: LiveEvent;
}

/**
 * Fans out what ingest stores to the browsers that are watching. Events are
 * addressed to the owning user, so a stream only ever carries that user's own
 * gateways and planters. In memory only: one API process is all there is, and
 * a browser that misses an event still catches up on its next REST load.
 */
@Injectable()
export class LiveService {
  private readonly events = new Subject<Addressed>();

  publish(userId: string, event: LiveEvent): void {
    this.events.next({ userId, event });
  }

  forUser(userId: string): Observable<LiveEvent> {
    return this.events.pipe(
      filter((e) => e.userId === userId),
      map((e) => e.event),
    );
  }
}
