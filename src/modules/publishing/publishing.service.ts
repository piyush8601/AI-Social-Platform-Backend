
import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ConflictException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { InjectQueue } from '@nestjs/bullmq';

import { Repository, DataSource } from 'typeorm';
import { Queue } from 'bullmq';

import { SchedulePostDto } from './dto/schedule-post.dto';
import { PostStatus } from 'src/common/enums/post.enum';
import { PublishingStatus, PlatformPublishingStatus } from 'src/common/enums/publishing.enum';
import { PublishingHistory } from 'src/database/models/publishing-history.entity';
import { PublishingJob } from 'src/database/models/publishing-job.entity';
import { Posts } from 'src/database/models/post.entity';

@Injectable()
export class PublishingService {
    constructor(
        private readonly dataSource: DataSource,

        @InjectRepository(Posts)
        private readonly postRepository: Repository<Posts>,

        @InjectRepository(PublishingJob)
        private readonly jobRepository: Repository<PublishingJob>,

        @InjectRepository(PublishingHistory)
        private readonly historyRepository: Repository<PublishingHistory>,

        @InjectQueue('publishing')
        private readonly publishingQueue: Queue,
    ) { }

    async publishNow(postId: string, idempotencyKey: string) {
        return this.createPublishingJob(
            postId,
            idempotencyKey,
            null,
        );
    }

    async schedule(
        postId: string,
        dto: SchedulePostDto,
        idempotencyKey: string,
    ) {
        const scheduledAt = new Date(dto.scheduledAt);
        return this.createPublishingJob(
            postId,
            idempotencyKey,
            scheduledAt,
        );
    }


    async getJobDetails(jobId: string) {
        const job = await this.jobRepository.findOne({
            where: { id: jobId },
            relations: ['post'],
        });

        if (!job) {
            throw new NotFoundException('Publishing job not found');
        }

        const history = await this.historyRepository.find({
            where: { jobId },
            order: { createdAt: 'ASC' },
        });

        return {
            ...job,
            platformResults: history,
        };
    }

    async getPostPublishingHistory(postId: string) {
        const post = await this.postRepository.findOne({
            where: { id: postId },
        });

        if (!post) {
            throw new NotFoundException('Post not found');
        }

        return this.jobRepository.find({
            where: { postId },
            order: { createdAt: 'DESC' },
        });
    }


    private async createPublishingJob(
        postId: string,
        idempotencyKey: string,
        scheduledAt: Date | null,
    ) {
        if (!idempotencyKey?.trim()) {
            throw new BadRequestException(
                'Idempotency-Key header is required',
            );
        }

        if (idempotencyKey.length > 200) {
            throw new BadRequestException(
                'Idempotency-Key is too long',
            );
        }

        const existing = await this.jobRepository.findOne({
            where: { idempotencyKey },
        });

        if (existing) {
            if (existing.postId !== postId) {
                throw new ConflictException(
                    'Idempotency key already belongs to another post',
                );
            }

            if (
                existing.status === PublishingStatus.FAILED &&
                existing.errorMessage?.startsWith('Queue enqueue failed:')
            ) {
                await this.retryQueueEnqueue(existing);
            }

            return this.jobRepository.findOneByOrFail({ id: existing.id });
        }

        if (scheduledAt && scheduledAt.getTime() <= Date.now()) {
            throw new BadRequestException(
                'Scheduled time must be in the future',
            );
        }

        const job = await this.dataSource.transaction(
            async (manager) => {
                const post = await manager.findOne(Posts, {
                    where: { id: postId },
                    lock: { mode: 'pessimistic_write' },
                });

                if (!post) {
                    throw new NotFoundException('Post not found');
                }

                if (post.status !== PostStatus.APPROVED) {
                    throw new BadRequestException(
                        'Only explicitly approved posts can be published',
                    );
                }

                const newJob = manager.create(PublishingJob, {
                    postId,
                    idempotencyKey,
                    status: scheduledAt
                        ? PublishingStatus.SCHEDULED
                        : PublishingStatus.QUEUED,
                    scheduledAt,
                    contentSnapshot: {
                        caption: post.caption,
                        hashtags: post.hashtags,
                        cta: post.cta,
                    },
                });

                const savedJob = await manager.save(
                    PublishingJob,
                    newJob,
                );

                const histories = post.platforms.map((platform) =>
                    manager.create(PublishingHistory, {
                        jobId: savedJob.id,
                        platform,
                        status: PlatformPublishingStatus.PENDING,
                    }),
                );

                await manager.save(PublishingHistory, histories);

                post.status = scheduledAt
                    ? PostStatus.SCHEDULED
                    : PostStatus.QUEUED;

                await manager.save(Posts, post);

                return savedJob;
            },
        );

        try {
            await this.enqueuePublishingTasks(job.id, scheduledAt);

            return job;
        } catch (error) {
            // Keep the failed enqueue visible for investigation.
            await this.jobRepository.update(job.id, {
                status: PublishingStatus.FAILED,
                errorMessage: `Queue enqueue failed: ${error.message}`,
            });

            await this.postRepository.update(postId, {
                status: PostStatus.FAILED,
            });

            throw error;
        }
    }

    private async retryQueueEnqueue(job: PublishingJob) {
        const scheduledAt = job.scheduledAt;
        const postStatus = scheduledAt
            ? PostStatus.SCHEDULED
            : PostStatus.QUEUED;
        const jobStatus = scheduledAt
            ? PublishingStatus.SCHEDULED
            : PublishingStatus.QUEUED;

        await this.dataSource.transaction(async (manager) => {
            const post = await manager.findOne(Posts, {
                where: { id: job.postId },
                lock: { mode: 'pessimistic_write' },
            });
            if (!post) throw new NotFoundException('Post not found');

            await manager.update(PublishingJob, job.id, {
                status: jobStatus,
                errorMessage: null,
                startedAt: null,
                completedAt: null,
            });
            post.status = postStatus;
            await manager.save(Posts, post);
        });

        try {
            await this.enqueuePublishingTasks(job.id, scheduledAt);
        } catch (error) {
            await this.jobRepository.update(job.id, {
                status: PublishingStatus.FAILED,
                errorMessage: `Queue enqueue failed: ${error.message}`,
            });
            await this.postRepository.update(job.postId, {
                status: PostStatus.FAILED,
            });
            throw error;
        }
    }

    private async enqueuePublishingTasks(
        jobId: string,
        scheduledAt: Date | null,
    ) {
        const histories = await this.historyRepository.find({
            where: { jobId },
        });

        for (const history of histories) {
            if (history.status === PlatformPublishingStatus.PUBLISHED) continue;

            await this.publishingQueue.add(
                'publish-platform',
                {
                    jobId,
                    historyId: history.id,
                    platform: history.platform,
                },
                {
                    // BullMQ reserves ':' in custom job IDs.
                    jobId: `${jobId}-${history.platform.toLowerCase()}`,
                    delay: scheduledAt
                        ? Math.max(0, scheduledAt.getTime() - Date.now())
                        : 0,
                    attempts: 3,
                    backoff: {
                        type: 'exponential',
                        delay: 5000,
                    },
                    removeOnComplete: false,
                    removeOnFail: false,
                },
            );
        }
    }
}
