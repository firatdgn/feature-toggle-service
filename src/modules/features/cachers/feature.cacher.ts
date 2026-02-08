import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { BaseCache } from 'src/shared/modules/redis/BaseCache';
import { FeatureResponseDto } from '../dto/feature-response.dto';

@Injectable()
export class FeatureCacher extends BaseCache {
  private buildListKey(page: number, limit: number): string {
    return `feature:list:${page}:${limit}`;
  }

  private buildSingleKey(id: string): string {
    return `feature:${id}`;
  }

  async getFeatures(
    page: number,
    limit: number,
  ): Promise<{ data: FeatureResponseDto[]; total: number } | null> {
    const result = await this.get(this.buildListKey(page, limit));
    return result ? (JSON.parse(result) as { data: FeatureResponseDto[]; total: number }) : null;
  }

  async setFeatures(
    page: number,
    limit: number,
    data: FeatureResponseDto[],
    total: number,
  ): Promise<void> {
    try {
      await this.set(
        this.buildListKey(page, limit),
        JSON.stringify({ data, total }),
        this.defaultTtl,
      );
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to set features cache');
    }
  }

  async getFeature(id: string): Promise<FeatureResponseDto | null> {
    const result = await this.get(this.buildSingleKey(id));
    return result ? (JSON.parse(result) as FeatureResponseDto) : null;
  }

  async setFeature(id: string, data: FeatureResponseDto): Promise<void> {
    try {
      await this.set(this.buildSingleKey(id), JSON.stringify(data), this.defaultTtl);
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to set feature cache');
    }
  }

  async invalidateAll(): Promise<void> {
    try {
      await this.deleteByPattern('feature:*');
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to invalidate feature cache');
    }
  }
}
