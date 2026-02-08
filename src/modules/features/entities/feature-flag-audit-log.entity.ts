import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FeatureFlag } from './feature-flag.entity';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';

@Entity()
export class FeatureFlagAuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => FeatureFlag, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'feature_flag_id' })
  featureFlag: FeatureFlag;

  @Column({
    type: 'enum',
    enum: AuditAction,
  })
  action: AuditAction;

  @Column({ name: 'actor_id' })
  actorId: string;

  @Column({
    type: 'enum',
    enum: ActorType,
    name: 'actor_type',
  })
  actorType: ActorType;

  @Column({ type: 'jsonb', nullable: true })
  before: Record<string, unknown> | null;

  @Column({ type: 'jsonb', nullable: true })
  after: Record<string, unknown> | null;

  @CreateDateColumn({
    default: () => 'now()',
    name: 'created_at',
  })
  createdAt: Date;
}
