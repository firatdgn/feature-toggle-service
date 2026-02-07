import { FeatureFlag } from 'src/modules/features/entities/feature-flag.entity';
import { TenantUser } from 'src/modules/users/entities/tenant-user.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @OneToMany(() => TenantUser, (tenantUser) => tenantUser.tenant)
  tenantUsers: TenantUser[];

  @OneToMany(() => FeatureFlag, (featureFlag) => featureFlag.tenant)
  featureFlags: FeatureFlag[];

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
