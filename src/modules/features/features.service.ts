import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { PaginatedResponseDto } from '../../shared/dto/paginated-response.dto';
import { FeatureFlagAuditLogCacher } from './cachers/feature-flag-audit-log.cacher';

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(FeatureFlagAuditLog)
    private readonly auditLogRepository: Repository<FeatureFlagAuditLog>,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
  ) { }

  async getAuditLogs(
    page: number,
    limit: number,
    tenantId?: string,
  ): Promise<PaginatedResponseDto<FeatureFlagAuditLog>> {
    const cachedAuditLogs = await this.auditLogCacher.getAuditLogs(page, limit, tenantId);
    if (cachedAuditLogs.length > 0) {
      return new PaginatedResponseDto(cachedAuditLogs, cachedAuditLogs.length, page, limit);
    }

    const queryBuilder = this.auditLogRepository
      .createQueryBuilder('auditLog')
      .leftJoinAndSelect('auditLog.featureFlag', 'featureFlag')
      .leftJoinAndSelect('featureFlag.tenant', 'tenant')
      .orderBy('auditLog.createdAt', 'DESC');

    if (tenantId) {
      queryBuilder.andWhere('tenant.id = :tenantId', { tenantId });
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    await this.auditLogCacher.setAuditLogs(page, limit, data, tenantId);

    return new PaginatedResponseDto(data, total, page, limit);
  }
}
