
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

import { Business } from './business.entity';
import {
    SocialPlatform,
    PostStatus,
} from '../../common/enums/post.enum';

@Entity('posts')
@Index(['businessId', 'status'])
export class Posts {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    businessId: string;

    @ManyToOne(() => Business, {
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'businessId' })
    business: Business;

    @Column({ type: 'varchar', length: 250 })
    topic: string;

    @Column({ type: 'text' })
    caption: string;

    @Column({ type: 'jsonb', default: [] })
    hashtags: string[];

    @Column({ type: 'text', nullable: true })
    cta: string | null;

    @Column({
        type: 'enum',
        enum: SocialPlatform,
        array: true,
    })
    platforms: SocialPlatform[];

    @Column({
        type: 'text',
        nullable: true,
    })
    imageUrl: string | null;

    @Column({
        type: 'enum',
        enum: PostStatus,
        default: PostStatus.DRAFT,
    })
    status: PostStatus;

    @Column({ type: 'timestamptz', nullable: true })
    scheduledAt: Date | null;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
