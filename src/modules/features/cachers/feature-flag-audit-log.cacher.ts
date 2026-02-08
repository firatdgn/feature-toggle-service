import { Injectable, InternalServerErrorException } from "@nestjs/common";
import { FeatureFlagAuditLog } from "../entities/feature-flag-audit-log.entity";
import { BaseCache } from "src/shared/modules/redis/BaseCache";

@Injectable()
export class FeatureFlagAuditLogCacher extends BaseCache {
  private buildKey(page: number, limit: number, tenantId?: string): string {
    return `feature-flag-audit-log:${tenantId ?? 'all'}:${page}:${limit}`;
  }

  async getAuditLogs(page: number, limit: number, tenantId?: string): Promise<FeatureFlagAuditLog[]> {
    const result = await this.get(this.buildKey(page, limit, tenantId));
    return result ? JSON.parse(result) as FeatureFlagAuditLog[] : [];
  }

  async setAuditLogs(page: number, limit: number, data: FeatureFlagAuditLog[], tenantId?: string): Promise<void> {
    try {
      // We are caching the page and limit for decreasing on the fly generation in the app server.
      // This tradeoff is selected because app server has higher priority than cache server.
      await this.set(this.buildKey(page, limit, tenantId), JSON.stringify({
        data,
        total: data.length,
        page,
        limit,
      }), this.defaultTtl);
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to set audit logs');
    }
  }


  async deleteByTenant(tenantId?: string): Promise<void> {
    try {
      const tenantPart = tenantId ?? 'all';
      const deletePatterns = [
        `feature-flag-audit-log:${tenantPart}:*`,
      ];
      if (tenantPart !== 'all') {
        deletePatterns.push(`feature-flag-audit-log:all:*`);
      }
      await Promise.all(deletePatterns.map((pattern) => this.deleteByPattern(pattern)));
    } catch (error) {
      this.logger.error(error);
      throw new InternalServerErrorException('Failed to delete audit logs cache by pattern');
    }
  }
}