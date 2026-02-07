import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TenantUser } from './entities/tenant-user.entity';
import { AdminUser } from './entities/admin-user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TenantUser, AdminUser])],
  providers: [UsersService],
  exports: [UsersService],
})
export class UsersModule {}
