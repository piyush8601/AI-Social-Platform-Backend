
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';

import { Posts } from './post.entity';
import { PublishingStatus } from '../../common/enums/publishing.enum';

@Entity('publishing_jobs')
@Index(['postId'])
@Index(['status', 'scheduledAt'])
export class PublishingJob {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    postId: string;

    @ManyToOne(() => Posts, {
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'postId' })
    post: Posts;

    @Column({ unique: true })
    idempotencyKey: string;

    @Column({
        type: 'enum',
        enum: PublishingStatus,
        default: PublishingStatus.QUEUED,
    })
    status: PublishingStatus;

    @Column({ type: 'timestamptz', nullable: true })
    scheduledAt: Date | null;

    @Column({ type: 'int', default: 0 })
    attempts: number;

    @Column({ type: 'text', nullable: true })
    errorMessage: string | null;

    @Column({ type: 'jsonb' })
    contentSnapshot: {
        caption: string;
        hashtags: string[];
        cta: string | null;
    };

    @Column({ type: 'timestamptz', nullable: true })
    startedAt: Date | null;

    @Column({ type: 'timestamptz', nullable: true })
    completedAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
