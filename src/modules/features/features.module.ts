import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Feature } from './entities/feature.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { FeaturesController } from './features.controller';
import { FeaturesService } from './services/features.service';
import { FeatureFlagsService } from './services/feature-flags.service';
import { FeatureFlagAuditLogCacher } from './cachers/feature-flag-audit-log.cacher';
import { FeatureFlagCacher } from './cachers/feature-flag.cacher';
import { FeatureCacher } from './cachers/feature.cacher';
import { FeatureFlagAuditInterceptor } from './interceptors/feature-flag-audit.interceptor';
import { PromotionAuditInterceptor } from './interceptors/promotion-audit.interceptor';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Feature, FeatureFlag, FeatureFlagAuditLog]),
    AuthModule,
  ],
  controllers: [FeaturesController],
  providers: [
    FeaturesService,
    FeatureFlagsService,
    FeatureFlagAuditLogCacher,
    FeatureFlagCacher,
    FeatureCacher,
    FeatureFlagAuditInterceptor,
    PromotionAuditInterceptor,
  ],
  exports: [FeaturesService, FeatureFlagsService],
})
export class FeaturesModule { }
