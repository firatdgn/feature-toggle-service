import { Exclude } from 'class-transformer';
import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity()
export class AdminUser {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  name: string;

  @Column({
    unique: true,
  })
  email: string;

  @Exclude()
  @Column({ nullable: true })
  password: string;

  @Column({ default: false })
  isAdmin: boolean;

  @CreateDateColumn({
    default: () => 'now()',
  })
  createdAt: Date;

  @UpdateDateColumn({
    default: () => 'now()',
  })
  updatedAt: Date;
}
