import { Env } from '../../core/enums/env.enums';
import { UserLimit } from '../interfaces/user-limit.interface';
import { PercentageLimit } from '../interfaces/percentage-limit.interface';
import { FeatureFlag } from '../entities/feature-flag.entity';

export class FeatureFlagResponseDto {
  id: string;
  featureId: string;
  featureName: string;
  tenantId: string;
  tenantName: string;
  env: Env;
  enabled: boolean;
  limit: (UserLimit | PercentageLimit)[];
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: FeatureFlag): FeatureFlagResponseDto {
    const dto = new FeatureFlagResponseDto();
    dto.id = entity.id;
    dto.featureId = entity.feature.id;
    dto.featureName = entity.feature.name;
    dto.tenantId = entity.tenant.id;
    dto.tenantName = entity.tenant.name;
    dto.env = entity.env;
    dto.enabled = entity.enabled;
    dto.limit = entity.limit;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}
