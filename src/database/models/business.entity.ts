
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
} from 'typeorm';

@Entity('businesses')
export class Business {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ length: 150 })
    name?: string;

    @Column({ length: 100 })
    industry?: string;

    @Column({ type: 'text' })
    description?: string;

    @Column({ type: 'varchar', nullable: true })
    website?: string | null;

    @Column({ type: 'jsonb', default: [] })
    productsServices?: string[];

    @Column({ type: 'text' })
    targetAudience?: string;

    @Column({ length: 50, default: 'Professional' })
    preferredTone?: string;

    @Column({ type: 'jsonb', default: [] })
    verifiedFacts?: string[];

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
