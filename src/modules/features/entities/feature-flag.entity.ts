import { Tenant } from 'src/modules/tenants/entities/tenant.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Feature } from './feature.entity';
import { Env } from 'src/modules/core/enums/env.enums';
import { UserLimit } from '../interfaces/user-limit.interface';
import { PercentageLimit } from '../interfaces/percentage-limit.interface';

@Index(['tenant', 'env'])
@Entity()
export class FeatureFlag {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, (tenant) => tenant.featureFlags, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @ManyToOne(() => Feature, (feature) => feature.featureFlags, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'feature_id' })
  feature: Feature;

  @Column({
    type: 'enum',
    enum: Env,
  })
  env: Env;

  @Column()
  enabled: boolean;

  @Column({
    nullable: true,
    type: 'jsonb',
  })
  limit: (UserLimit | PercentageLimit)[];

  @CreateDateColumn({
    default: () => 'now()',
    name: 'created_at',
  })
  createdAt: Date;

  @UpdateDateColumn({
    default: () => 'now()',
    name: 'updated_at',
  })
  updatedAt: Date;
}
