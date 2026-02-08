import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Env } from '../../core/enums/env.enums';
import { ApiProperty } from '@nestjs/swagger';

class UserLimitDto {
  type: 'user';

  @IsArray()
  target: string[];
}

class PercentageLimitDto {
  type: 'percentage';

  rollout: number;
}

export class UpsertFeatureFlagDto {
  @IsUUID()
  featureId: string;

  @IsUUID()
  tenantId: string;

  @IsEnum(Env)
  env: Env;

  @IsBoolean()
  enabled: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => Object)
  @ApiProperty({ example: [{ type: 'user', target: ['1', '2'] }, { type: 'percentage', rollout: 50 }] })
  limit?: (UserLimitDto | PercentageLimitDto)[];
}
