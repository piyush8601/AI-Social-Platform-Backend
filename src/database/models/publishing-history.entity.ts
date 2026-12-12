
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    Index,
    Unique,
    UpdateDateColumn,
} from 'typeorm';

import { PublishingJob } from './publishing-job.entity';
import { SocialPlatform } from '../../common/enums/post.enum';
import { PlatformPublishingStatus } from '../../common/enums/publishing.enum';

@Entity('publishing_history')
@Index(['jobId', 'platform'])
@Unique(['jobId', 'platform'])
export class PublishingHistory {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    jobId: string;

    @ManyToOne(() => PublishingJob, {
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'jobId' })
    job: PublishingJob;

    @Column({
        type: 'enum',
        enum: SocialPlatform,
    })
    platform: SocialPlatform;

    @Column({
        type: 'enum',
        enum: PlatformPublishingStatus,
        default: PlatformPublishingStatus.PENDING,
    })
    status: PlatformPublishingStatus;

    @Column({ type: 'varchar', nullable: true })
    externalPostId: string | null;

    @Column({ type: 'text', nullable: true })
    errorMessage: string | null;

    @Column({ type: 'int', default: 0 })
    attempts: number;

    @Column({ type: 'jsonb', nullable: true })
    providerResponse: Record<string, any> | null;

    @UpdateDateColumn({
        type: 'timestamptz',
    })
    updatedAt: Date;

    @CreateDateColumn()
    createdAt: Date;
}
