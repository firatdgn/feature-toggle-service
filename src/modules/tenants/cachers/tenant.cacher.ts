import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { BaseCache } from 'src/shared/modules/redis/BaseCache';
import { TenantResponseDto } from '../dto/tenant-response.dto';

@Injectable()
export class TenantCacher extends BaseCache {
  private buildListKey(page: number, limit: number): string {
    return `tenant:list:${page}:${limit}`;
  }

  private buildSingleKey(id: string): string {
    return `tenant:${id}`;
  }

  async getTenants(
    page: number,
    limit: number,
  ): Promise<{ data: TenantResponseDto[]; total: number } | null> {
    const result = await this.get(this.buildListKey(page, limit));
    return result ? (JSON.parse(result) as { data: TenantResponseDto[]; total: number }) : null;
  }

  async setTenants(
    page: number,
    limit: number,
    data: TenantResponseDto[],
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
      throw new InternalServerErrorException('Failed to set tenants cache');
    }
  }

  async getTenant(id: string): Promise<TenantResponseDto | null> {
    const result = await this.get(this.buildSingleKey(id));
    return result ? (JSON.parse(result) as TenantResponseDto) : null;
  }

  async setTenant(id: string, data: TenantResponseDto): Promise<void> {
    try {
      await this.set(this.buildSingleKey(id), JSON.stringify(data), this.defaultTtl);
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to set tenant cache');
    }
  }

  async invalidateAll(): Promise<void> {
    try {
      await this.deleteByPattern('tenant:*');
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to invalidate tenant cache');
    }
  }
}
