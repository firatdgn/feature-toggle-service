import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Feature } from './entities/feature.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { FeaturesController } from './features.controller';
import { FeaturesService } from './features.service';
import { FeatureFlagAuditLogCacher } from './cachers/feature-flag-audit-log.cacher';
import { FeatureFlagCacher } from './cachers/feature-flag.cacher';
import { FeatureCacher } from './cachers/feature.cacher';
import { FeatureFlagAuditInterceptor } from './interceptors/feature-flag-audit.interceptor';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Feature, FeatureFlag, FeatureFlagAuditLog]),
    AuthModule,
  ],
  controllers: [FeaturesController],
  providers: [
    FeaturesService,
    FeatureFlagAuditLogCacher,
    FeatureFlagCacher,
    FeatureCacher,
    FeatureFlagAuditInterceptor,
  ],
  exports: [FeaturesService],
})
export class FeaturesModule { }
