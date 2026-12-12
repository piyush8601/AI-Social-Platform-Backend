
import {
    Injectable,
    NotFoundException,
    BadRequestException,
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsWhere } from 'typeorm';

import { CreatePostDto } from './dto/create-post.dto';
import { UpdatePostDto } from './dto/update-post.dto';
import { QueryPostDto } from './dto/query-post.dto';
import { PostStatus } from 'src/common/enums/post.enum';
import { Business } from 'src/database/models/business.entity';
import { Posts } from 'src/database/models/post.entity';

@Injectable()
export class PostsService {
    constructor(
        @InjectRepository(Posts)
        private readonly postRepository: Repository<Posts>,

        @InjectRepository(Business)
        private readonly businessRepository: Repository<Business>,
    ) { }

    async create(dto: CreatePostDto) {
        const business = await this.businessRepository.findOne({
            where: { id: dto.businessId },
        });

        if (!business) {
            throw new NotFoundException('Business not found');
        }

        const post = this.postRepository.create({
            ...dto,
            status: PostStatus.DRAFT,
        });

        return this.postRepository.save(post);
    }

    async findAll(query: QueryPostDto) {
        const where: FindOptionsWhere<Posts> = {};

        if (query.businessId) {
            where.businessId = query.businessId;
        }

        if (query.status) {
            where.status = query.status;
        }

        const queryBuilder = this.postRepository
            .createQueryBuilder('post')
            .where(where)
            .orderBy('post.createdAt', 'DESC');

        if (query.platform) {
            queryBuilder.andWhere(
                ':platform = ANY(post.platforms)',
                { platform: query.platform },
            );
        }

        return queryBuilder.getMany();
    }

    async findOne(id: string) {
        const post = await this.postRepository.findOne({
            where: { id },
            relations: ['business'],
        });

        if (!post) {
            throw new NotFoundException('Post not found');
        }

        return post;
    }

    async update(id: string, dto: UpdatePostDto) {
        const post = await this.findOne(id);

        if (
            ![PostStatus.DRAFT, PostStatus.REJECTED].includes(post.status)
        ) {
            throw new BadRequestException(
                'Only draft or rejected posts can be edited',
            );
        }

        if (dto.businessId && dto.businessId !== post.businessId) {
            throw new BadRequestException(
                'A post cannot be moved to another business',
            );
        }

        Object.assign(post, dto);

        return this.postRepository.save(post);
    }

    async remove(id: string) {
        const post = await this.findOne(id);

        if (post.status !== PostStatus.DRAFT) {
            throw new BadRequestException(
                'Only draft posts can be deleted',
            );
        }

        await this.postRepository.remove(post);

        return { message: 'Post deleted successfully' };
    }

    async submitForApproval(id: string) {
        const post = await this.findOne(id);

        if (
            ![PostStatus.DRAFT, PostStatus.REJECTED].includes(post.status)
        ) {
            throw new BadRequestException(
                'Only draft or rejected posts can be submitted',
            );
        }

        post.status = PostStatus.PENDING_APPROVAL;

        return this.postRepository.save(post);
    }
}
