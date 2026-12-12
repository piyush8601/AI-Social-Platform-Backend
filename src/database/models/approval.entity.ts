
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    Index,
} from 'typeorm';

import { Posts } from './post.entity';

export enum ApprovalAction {
    APPROVED = 'APPROVED',
    REJECTED = 'REJECTED',
}

@Entity('approvals')
@Index(['postId', 'createdAt'])
export class Approval {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'uuid' })
    postId: string;

    @ManyToOne(() => Posts, {
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'postId' })
    post: Posts;

    @Column({
        type: 'enum',
        enum: ApprovalAction,
    })
    action: ApprovalAction;

    @Column({ type: 'text', nullable: true })
    reason: string | null;

    // Authentication is not implemented yet.
    // This will later contain the actual reviewer UUID.
    @Column({ type: 'uuid', nullable: true })
    reviewerId: string | null;

    @CreateDateColumn()
    createdAt: Date;
}
