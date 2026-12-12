
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ApprovalsController } from './approvals.controller';
import { ApprovalsService } from './approvals.service';
import { Approval } from 'src/database/models/approval.entity';
import { Posts } from 'src/database/models/post.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Approval, Posts]),
  ],
  controllers: [ApprovalsController],
  providers: [ApprovalsService],
  exports: [ApprovalsService],
})
export class ApprovalsModule {}
