import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { PaginatedResponseDto } from '../../shared/dto/paginated-response.dto';
import { FeatureFlagAuditLogCacher } from './cachers/feature-flag-audit-log.cacher';
import { FeatureFlagCacher } from './cachers/feature-flag.cacher';
import { FeatureFlagResponseDto } from './dto/feature-flag-response.dto';
import { Env } from '../core/enums/env.enums';

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(FeatureFlagAuditLog)
    private readonly auditLogRepository: Repository<FeatureFlagAuditLog>,
    @InjectRepository(FeatureFlag)
    private readonly featureFlagRepository: Repository<FeatureFlag>,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
    private readonly featureFlagCacher: FeatureFlagCacher,
  ) { }

  async getFeatureFlags(
    page: number,
    limit: number,
    tenantId?: string,
    env?: Env,
  ): Promise<PaginatedResponseDto<FeatureFlagResponseDto>> {
    const cachedFeatureFlags = await this.featureFlagCacher.getFeatureFlags(
      page,
      limit,
      tenantId,
      env,
    );
    if (cachedFeatureFlags) {
      return new PaginatedResponseDto(
        cachedFeatureFlags,
        cachedFeatureFlags.length,
        page,
        limit,
      );
    }

    const queryBuilder = this.featureFlagRepository
      .createQueryBuilder('featureFlag')
      .leftJoinAndSelect('featureFlag.feature', 'feature')
      .leftJoinAndSelect('featureFlag.tenant', 'tenant')
      .orderBy('featureFlag.createdAt', 'DESC');

    if (tenantId) {
      queryBuilder.andWhere('tenant.id = :tenantId', { tenantId });
    }

    if (env) {
      queryBuilder.andWhere('featureFlag.env = :env', { env });
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [entities, total] = await queryBuilder.getManyAndCount();
    const data = entities.map(FeatureFlagResponseDto.fromEntity);

    await this.featureFlagCacher.setFeatureFlags(page, limit, data, tenantId, env);

    return new PaginatedResponseDto(data, total, page, limit);
  }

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
