import { IsBoolean, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Env } from 'src/modules/core/enums/env.enums';
import { ConflictStrategy } from '../enums/conflict-strategy.enum';

export class PromoteFeatureFlagsDto {
  @IsOptional()
  @IsUUID()
  tenantId?: string;

  @IsEnum(Env)
  sourceEnv: Env;

  @IsEnum(Env)
  targetEnv: Env;

  @IsBoolean()
  dryRun: boolean;

  @IsEnum(ConflictStrategy)
  conflictStrategy: ConflictStrategy;
}
