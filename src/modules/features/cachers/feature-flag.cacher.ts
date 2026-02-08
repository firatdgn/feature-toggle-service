import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { BaseCache } from 'src/shared/modules/redis/BaseCache';
import { FeatureFlagResponseDto } from '../dto/feature-flag-response.dto';
import { Env } from '../../core/enums/env.enums';

@Injectable()
export class FeatureFlagCacher extends BaseCache {
  private buildKey(page: number, limit: number, tenantId?: string, env?: Env): string {
    return `feature-flag:${tenantId ?? 'all'}:${env ?? 'all'}:${page}:${limit}`;
  }

  async getFeatureFlags(
    page: number,
    limit: number,
    tenantId?: string,
    env?: Env,
  ): Promise<FeatureFlagResponseDto[] | null> {
    const result = await this.get(this.buildKey(page, limit, tenantId, env));
    return result ? (JSON.parse(result) as FeatureFlagResponseDto[]) : null;
  }

  async setFeatureFlags(
    page: number,
    limit: number,
    data: FeatureFlagResponseDto[],
    tenantId?: string,
    env?: Env,
  ): Promise<void> {
    try {
      await this.set(
        this.buildKey(page, limit, tenantId, env),
        JSON.stringify(data),
        this.defaultTtl,
      );
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to set feature flags cache');
    }
  }

  async deleteFeatureFlags(
    page: number,
    limit: number,
    tenantId?: string,
    env?: Env,
  ): Promise<void> {
    try {
      await this.delete(this.buildKey(page, limit, tenantId, env));
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to delete feature flags cache');
    }
  }

  async deleteByTenantAndEnv(tenantId?: string, env?: Env): Promise<number> {
    try {
      const tenantPart = tenantId ?? '*';
      const envPart = env ?? '*';
      const pattern = `feature-flag:${tenantPart}:${envPart}:*`;
      return await this.deleteByPattern(pattern);
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to delete feature flags cache by pattern');
    }
  }
}
