
import {
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { RejectPostDto } from './dto/reject-post.dto';
import { PostStatus } from 'src/common/enums/post.enum';
import { Approval, ApprovalAction } from 'src/database/models/approval.entity';
import { Posts } from 'src/database/models/post.entity';

@Injectable()
export class ApprovalsService {
    constructor(
        private readonly dataSource: DataSource,

        @InjectRepository(Approval)
        private readonly approvalRepository: Repository<Approval>,

        @InjectRepository(Posts)
        private readonly postRepository: Repository<Posts>,
    ) { }

    async getPendingPosts() {
        return this.postRepository.find({
            where: {
                status: PostStatus.PENDING_APPROVAL,
            },
            relations: ['business'],
            order: {
                updatedAt: 'ASC',
            },
        });
    }

    async approve(postId: string) {
        return this.dataSource.transaction(async (manager) => {
            const post = await manager.findOne(Posts, {
                where: { id: postId },
                lock: { mode: 'pessimistic_write' },
            });

            if (!post) {
                throw new NotFoundException('Post not found');
            }

            if (post.status !== PostStatus.PENDING_APPROVAL) {
                throw new BadRequestException(
                    'Only pending posts can be approved',
                );
            }

            post.status = PostStatus.APPROVED;

            await manager.save(Posts, post);

            const approval = manager.create(Approval, {
                postId,
                action: ApprovalAction.APPROVED,
                reason: null,
            });

            return manager.save(Approval, approval);
        });
    }

    async reject(postId: string, dto: RejectPostDto) {
        return this.dataSource.transaction(async (manager) => {
            const post = await manager.findOne(Posts, {
                where: { id: postId },
                lock: { mode: 'pessimistic_write' },
            });

            if (!post) {
                throw new NotFoundException('Post not found');
            }

            if (post.status !== PostStatus.PENDING_APPROVAL) {
                throw new BadRequestException(
                    'Only pending posts can be rejected',
                );
            }

            post.status = PostStatus.REJECTED;

            await manager.save(Posts, post);

            const approval = manager.create(Approval, {
                postId,
                action: ApprovalAction.REJECTED,
                reason: dto.reason,
            });

            return manager.save(Approval, approval);
        });
    }

    async getPostHistory(postId: string) {
        const post = await this.postRepository.findOne({
            where: { id: postId },
        });

        if (!post) {
            throw new NotFoundException('Post not found');
        }

        return this.approvalRepository.find({
            where: { postId },
            order: { createdAt: 'DESC' },
        });
    }

    async getAllApprovals() {
        return this.approvalRepository.find({
            relations: ['post'],
            order: { createdAt: 'DESC' },
        });
    }
}
