import { Env } from 'src/modules/core/enums/env.enums';
import { UserLimit } from '../interfaces/user-limit.interface';
import { PercentageLimit } from '../interfaces/percentage-limit.interface';

export interface FeatureFlagSnapshot {
  id: string;
  featureId: string;
  featureName: string;
  env: Env;
  enabled: boolean;
  limit: (UserLimit | PercentageLimit)[];
  createdAt: Date;
  updatedAt: Date;
}

export interface FieldDiff<T> {
  from: T;
  to: T;
}

export interface FeatureFlagDiff {
  enabled?: FieldDiff<boolean>;
  limit?: FieldDiff<(UserLimit | PercentageLimit)[]>;
}

export interface ConflictItem {
  featureId: string;
  featureName: string;
  source: FeatureFlagSnapshot;
  target: FeatureFlagSnapshot;
  diff: FeatureFlagDiff;
}

export interface PromoteItem {
  featureId: string;
  featureName: string;
  source: FeatureFlagSnapshot;
}

export class PromoteFeatureFlagsDryRunResponseDto {
  dryRun: true;
  sourceEnv: Env;
  targetEnv: Env;
  conflicts: ConflictItem[];
  toCreate: PromoteItem[];
  toUpdate: PromoteItem[];
  toSkip: PromoteItem[];
}

export class PromoteFeatureFlagsExecuteResponseDto {
  dryRun: false;
  sourceEnv: Env;
  targetEnv: Env;
  created: PromoteItem[];
  updated: PromoteItem[];
  skipped: PromoteItem[];
}

export type PromoteFeatureFlagsResponseDto =
  | PromoteFeatureFlagsDryRunResponseDto
  | PromoteFeatureFlagsExecuteResponseDto;
