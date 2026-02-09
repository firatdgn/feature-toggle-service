import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Env } from '../../core/enums/env.enums';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';

@Entity()
export class FeatureFlagAuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'feature_flag_id' })
  featureFlagId: string;

  @Column({ name: 'tenant_id' })
  tenantId: string;

  @Column({
    type: 'enum',
    enum: Env,
  })
  env: Env;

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
