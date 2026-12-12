import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DashboardOverviewQueryDto } from './dto/dashboard-overview-query.dto';
import {
    DashboardActivity,
    DashboardOverview,
} from './interfaces/dashboard-overview.interface';
import { Posts } from 'src/database/models/post.entity';
import { PostStatus } from 'src/common/enums/post.enum';
import { PublishingStatus, PlatformPublishingStatus } from 'src/common/enums/publishing.enum';
import { Approval } from 'src/database/models/approval.entity';
import { PublishingHistory } from 'src/database/models/publishing-history.entity';
import { PublishingJob } from 'src/database/models/publishing-job.entity';

@Injectable()
export class DashboardService {
    constructor(
        @InjectRepository(Posts)
        private readonly postRepository: Repository<Posts>,

        @InjectRepository(Approval)
        private readonly approvalRepository: Repository<Approval>,

        @InjectRepository(PublishingJob)
        private readonly publishingJobRepository: Repository<PublishingJob>,

        @InjectRepository(PublishingHistory)
        private readonly publishingHistoryRepository: Repository<PublishingHistory>,
    ) { }

    async getOverview(
        query: DashboardOverviewQueryDto,
    ): Promise<DashboardOverview> {
        const postLimit = query.postLimit ?? 5;
        const activityLimit = query.activityLimit ?? 8;

        const [
            totalPosts,
            draftPosts,
            pendingApprovals,
            scheduledPosts,
            publishedPosts,
            failedPublishingJobs,
            recentPosts,
            recentActivity,
        ] = await Promise.all([
            this.postRepository.count(),

            this.postRepository.count({
                where: { status: PostStatus.DRAFT },
            }),

            this.postRepository.count({
                where: { status: PostStatus.PENDING_APPROVAL },
            }),

            this.postRepository.count({
                where: { status: PostStatus.SCHEDULED },
            }),

            this.postRepository.count({
                where: { status: PostStatus.PUBLISHED },
            }),

            this.publishingJobRepository.count({
                where: { status: PublishingStatus.FAILED },
            }),

            this.getRecentPosts(postLimit),

            this.getRecentActivity(activityLimit),
        ]);

        return {
            stats: {
                totalPosts,
                draftPosts,
                pendingApprovals,
                scheduledPosts,
                publishedPosts,
                failedPublishingJobs,
            },
            recentPosts,
            recentActivity,
        };
    }

    private async getRecentPosts(limit: number) {
        const posts = await this.postRepository
            .createQueryBuilder('posts')
            .leftJoinAndSelect('posts.business', 'business')
            .orderBy('posts.createdAt', 'DESC')
            .take(limit)
            .getMany();

        return posts.map((post) => {
            const { business, ...postData } = post;

            return {
                ...postData,
                businessName: business?.name ?? 'Unknown Business',
            };
        });
    }

    private async getRecentActivity(
        limit: number,
    ): Promise<DashboardActivity[]> {
        const [approvalEvents, scheduledEvents, publishingEvents] =
            await Promise.all([
                this.getApprovalEvents(limit),
                this.getScheduledEvents(limit),
                this.getPublishingEvents(limit),
            ]);

        return [...approvalEvents, ...scheduledEvents, ...publishingEvents]
            .sort(
                (a, b) =>
                    new Date(b.createdAt).getTime() -
                    new Date(a.createdAt).getTime(),
            )
            .slice(0, limit);
    }

    private async getApprovalEvents(
        limit: number,
    ): Promise<DashboardActivity[]> {
        const rows = await this.approvalRepository
            .createQueryBuilder('approval')
            .innerJoin('approval.post', 'post')
            .innerJoin('post.business', 'business')
            .select('approval.id', 'id')
            .addSelect('approval.action', 'action')
            .addSelect('approval.reason', 'reason')
            .addSelect('post.id', 'postId')
            .addSelect('post.topic', 'topic')
            .addSelect('business.name', 'businessName')
            .addSelect('approval.createdAt', 'createdAt')
            .orderBy('approval.createdAt', 'DESC')
            .take(limit)
            .getRawMany();

        return rows.map((row) => ({
            id: row.id,
            type: row.action,
            postId: row.postId,
            topic: row.topic,
            businessName: row.businessName,
            createdAt: new Date(row.createdAt).toISOString(),
            message:
                row.action === 'REJECTED'
                    ? row.reason || 'Post rejected'
                    : 'Post approved',
        }));
    }

    private async getScheduledEvents(
        limit: number,
    ): Promise<DashboardActivity[]> {
        const rows = await this.publishingJobRepository
            .createQueryBuilder('job')
            .innerJoin('job.post', 'post')
            .innerJoin('post.business', 'business')
            .select('job.id', 'id')
            .addSelect('post.id', 'postId')
            .addSelect('post.topic', 'topic')
            .addSelect('business.name', 'businessName')
            .addSelect('job.createdAt', 'createdAt')
            .addSelect('job.scheduledAt', 'scheduledAt')
            .where('job.scheduledAt IS NOT NULL')
            .orderBy('job.createdAt', 'DESC')
            .take(limit)
            .getRawMany();

        return rows.map((row) => ({
            id: row.id,
            type: 'SCHEDULED' as const,
            postId: row.postId,
            topic: row.topic,
            businessName: row.businessName,
            createdAt: new Date(row.createdAt).toISOString(),
            message: `Post scheduled for ${new Date(row.scheduledAt).toISOString()}`,
        }));
    }

    private async getPublishingEvents(
        limit: number,
    ): Promise<DashboardActivity[]> {
        const rows = await this.publishingHistoryRepository
            .createQueryBuilder('history')
            .innerJoin('history.job', 'job')
            .innerJoin('job.post', 'post')
            .innerJoin('post.business', 'business')
            .select('history.id', 'id')
            .addSelect('history.status', 'status')
            .addSelect('history.errorMessage', 'errorMessage')
            .addSelect('post.id', 'postId')
            .addSelect('post.topic', 'topic')
            .addSelect('business.name', 'businessName')
            .addSelect('history.createdAt', 'createdAt')
            .where('history.status IN (:...statuses)', {
                statuses: [
                    PlatformPublishingStatus.PUBLISHED,
                    PlatformPublishingStatus.FAILED,
                ],
            })
            .orderBy('history.createdAt', 'DESC')
            .take(limit)
            .getRawMany();

        return rows.map((row) => ({
            id: row.id,
            type: row.status,
            postId: row.postId,
            topic: row.topic,
            businessName: row.businessName,
            createdAt: new Date(row.createdAt).toISOString(),
            message:
                row.status === PlatformPublishingStatus.FAILED
                    ? row.errorMessage || 'Publishing failed'
                    : 'Post published successfully',
        }));
    }
}