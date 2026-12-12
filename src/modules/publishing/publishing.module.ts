
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { PublishingController } from './publishing.controller';
import { PublishingService } from './publishing.service';
import { PublishingProcessor } from './publishing.processor';
import { MockPublishingProvider } from './providers/mock-publishing.provider';
import { Posts } from 'src/database/models/post.entity';
import { PublishingHistory } from 'src/database/models/publishing-history.entity';
import { PublishingJob } from 'src/database/models/publishing-job.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Posts,
      PublishingJob,
      PublishingHistory,
    ]),

    BullModule.registerQueue({
      name: 'publishing',
    }),
  ],
  controllers: [PublishingController],
  providers: [
    PublishingService,
    PublishingProcessor,
    MockPublishingProvider,
  ],
  exports: [PublishingService],
})
export class PublishingModule { }
