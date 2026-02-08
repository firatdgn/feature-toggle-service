import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Feature } from './entities/feature.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { FeaturesController } from './features.controller';
import { FeaturesService } from './features.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Feature, FeatureFlag, FeatureFlagAuditLog]),
  ],
  controllers: [FeaturesController],
  providers: [FeaturesService],
  exports: [FeaturesService],
})
export class FeaturesModule { }
