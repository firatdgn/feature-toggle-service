import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Tenant } from './entities/tenant.entity';
import { TenantsController } from './tenants.controller';
import { TenantsService } from './tenants.service';
import { TenantCacher } from './cachers/tenant.cacher';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Tenant]),
    AuthModule,
  ],
  controllers: [TenantsController],
  providers: [TenantsService, TenantCacher],
  exports: [TenantsService],
})
export class TenantsModule { }
