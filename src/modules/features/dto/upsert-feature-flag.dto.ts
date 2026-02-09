import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { Env } from '../../core/enums/env.enums';
import { ApiProperty } from '@nestjs/swagger';
import { UserLimit } from '../interfaces/user-limit.interface';
import { PercentageLimit } from '../interfaces/percentage-limit.interface';

export class UpsertFeatureFlagDto {
  @IsUUID()
  featureId: string;

  @IsUUID()
  tenantId: string;

  @IsEnum(Env, { message: 'Invalid environment. Valid values: dev, staging, production' })
  env: Env;

  @IsBoolean()
  enabled: boolean;

  @IsOptional()
  @IsArray()
  @ApiProperty({ example: [{ type: 'user', target: ['1', '2'] }, { type: 'percentage', rollout: 50 }] })
  limit?: (UserLimit | PercentageLimit)[];
}
