import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Posts } from 'src/database/models/post.entity';
import { Approval } from 'src/database/models/approval.entity';
import { PublishingHistory } from 'src/database/models/publishing-history.entity';
import { PublishingJob } from 'src/database/models/publishing-job.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Posts,
      Approval,
      PublishingJob,
      PublishingHistory,
    ]),
  ],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule { }