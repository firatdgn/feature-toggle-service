import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FeatureFlag } from './feature-flag.entity';

@Entity()
export class Feature {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @OneToMany(() => FeatureFlag, (featureFlag) => featureFlag.feature)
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
