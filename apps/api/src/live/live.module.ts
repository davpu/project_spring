import { Global, Module } from '@nestjs/common';
import {
  LiveController,
  PING_INTERVAL,
  PING_INTERVAL_MS,
} from './live.controller';
import { LiveService } from './live.service';

@Global()
@Module({
  controllers: [LiveController],
  providers: [
    LiveService,
    { provide: PING_INTERVAL, useValue: PING_INTERVAL_MS },
  ],
  exports: [LiveService],
})
export class LiveModule {}
