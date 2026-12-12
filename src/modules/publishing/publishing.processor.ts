
import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PostStatus } from 'src/common/enums/post.enum';
import { PlatformPublishingStatus, PublishingStatus } from 'src/common/enums/publishing.enum';
import { PublishingHistory } from 'src/database/models/publishing-history.entity';
import { PublishingJob } from 'src/database/models/publishing-job.entity';
import { MockPublishingProvider } from './providers/mock-publishing.provider';
import { Posts } from 'src/database/models/post.entity';

interface PublishingPayload {
    jobId: string;
    historyId: string;
    platform: string;
}

@Processor('publishing')
@Injectable()
export class PublishingProcessor extends WorkerHost {
    private readonly logger = new Logger(PublishingProcessor.name);

    constructor(
        @InjectRepository(PublishingJob)
        private readonly jobRepository: Repository<PublishingJob>,

        @InjectRepository(PublishingHistory)
        private readonly historyRepository: Repository<PublishingHistory>,

        @InjectRepository(Posts)
        private readonly postRepository: Repository<Posts>,

        private readonly provider: MockPublishingProvider,
    ) {
        super();
    }

    async process(job: Job<PublishingPayload>) {
        const { jobId, historyId } = job.data;

        const history = await this.historyRepository.findOne({
            where: { id: historyId },
        });

        const publishingJob = await this.jobRepository.findOne({
            where: { id: jobId },
        });

        if (!history || !publishingJob) {
            throw new Error('Publishing records not found');
        }

        // Idempotent worker guard: never publish an already
        // successfully published platform record again.
        if (history.status === PlatformPublishingStatus.PUBLISHED) {
            return { skipped: true };
        }

        history.status = PlatformPublishingStatus.PROCESSING;
        history.attempts += 1;

        await this.historyRepository.save(history);

        publishingJob.status = PublishingStatus.PROCESSING;
        publishingJob.startedAt ??= new Date();

        await this.jobRepository.save(publishingJob);

        try {
            const response = await this.provider.publish(
                history.platform,
                publishingJob.contentSnapshot,
            );

            history.status = PlatformPublishingStatus.PUBLISHED;
            history.externalPostId = response.externalPostId;
            history.providerResponse = response;
            history.errorMessage = null;

            await this.historyRepository.save(history);

            await this.updateOverallStatus(jobId);

            this.logger.log(
                `Published ${history.platform} for job ${jobId}`,
            );

            return response;
        } catch (error) {
            history.errorMessage = error.message;

            const maxAttempts = job.opts.attempts ?? 1;
            const isFinalAttempt = job.attemptsMade + 1 >= maxAttempts;

            if (isFinalAttempt) {
                history.status = PlatformPublishingStatus.FAILED;
                await this.historyRepository.save(history);
                await this.updateOverallStatus(jobId);
            } else {
                history.status = PlatformPublishingStatus.PENDING;
                await this.historyRepository.save(history);
            }

            throw error;
        }
    }

    private async updateOverallStatus(jobId: string) {
        const histories = await this.historyRepository.find({
            where: { jobId },
        });

        const allPublished = histories.every(
            (item) => item.status === PlatformPublishingStatus.PUBLISHED,
        );

        const hasFailed = histories.some(
            (item) => item.status === PlatformPublishingStatus.FAILED,
        );

        const stillProcessing = histories.some(
            (item) =>
                item.status === PlatformPublishingStatus.PENDING ||
                item.status === PlatformPublishingStatus.PROCESSING,
        );

        let status: PublishingStatus;

        if (allPublished) {
            status = PublishingStatus.PUBLISHED;
        } else if (stillProcessing) {
            status = PublishingStatus.PROCESSING;
        } else if (hasFailed) {
            status = PublishingStatus.FAILED;
        } else {
            return;
        }

        await this.jobRepository.update(jobId, {
            status,
            completedAt:
                status === PublishingStatus.PUBLISHED ||
                    status === PublishingStatus.FAILED
                    ? new Date()
                    : null,
        });

        const publishingJob = await this.jobRepository.findOne({
            where: { id: jobId },
        });

        if (publishingJob) {
            await this.postRepository.update(publishingJob.postId, {
                status:
                    status === PublishingStatus.PUBLISHED
                        ? PostStatus.PUBLISHED
                        : status === PublishingStatus.FAILED
                            ? PostStatus.FAILED
                            : PostStatus.PROCESSING,
            });
        }
    }
}
