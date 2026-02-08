import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureFlagAuditLog } from './entities/feature-flag-audit-log.entity';
import { FeatureFlag } from './entities/feature-flag.entity';
import { Feature } from './entities/feature.entity';
import { PaginatedResponseDto } from '../../shared/dto/paginated-response.dto';
import { FeatureFlagAuditLogCacher } from './cachers/feature-flag-audit-log.cacher';
import { FeatureFlagCacher } from './cachers/feature-flag.cacher';
import { FeatureCacher } from './cachers/feature.cacher';
import { FeatureFlagResponseDto } from './dto/feature-flag-response.dto';
import { FeatureResponseDto } from './dto/feature-response.dto';
import { UpsertFeatureFlagDto } from './dto/upsert-feature-flag.dto';
import { CreateFeatureDto } from './dto/create-feature.dto';
import { UpdateFeatureDto } from './dto/update-feature.dto';
import { Env } from '../core/enums/env.enums';
import { ActorType } from './enums/actor-type.enum';
import { AuditAction } from './enums/audit-action.enum';

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(FeatureFlagAuditLog)
    private readonly auditLogRepository: Repository<FeatureFlagAuditLog>,
    @InjectRepository(FeatureFlag)
    private readonly featureFlagRepository: Repository<FeatureFlag>,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
    private readonly featureFlagCacher: FeatureFlagCacher,
    private readonly featureCacher: FeatureCacher,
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
      .orderBy('auditLog.createdAt', 'DESC');

    if (tenantId) {
      queryBuilder.andWhere('auditLog.tenantId = :tenantId', { tenantId });
    }

    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    await this.auditLogCacher.setAuditLogs(page, limit, data, tenantId);

    return new PaginatedResponseDto(data, total, page, limit);
  }

  async upsertFeatureFlag(
    dto: UpsertFeatureFlagDto,
  ): Promise<FeatureFlagResponseDto> {
    // Verify feature exists
    const feature = await this.featureRepository.findOne({
      where: { id: dto.featureId },
    });
    if (!feature) {
      throw new NotFoundException(`Feature with id ${dto.featureId} not found`);
    }

    // Find existing feature flag by featureId + tenantId + env
    const existingFlag = await this.findExistingFlag(dto.featureId, dto.tenantId, dto.env);

    let savedFlag: FeatureFlag;

    if (existingFlag) {
      const result = await this.updateExistingFlag(existingFlag, dto);
      savedFlag = result.savedFlag;
    } else {
      const result = await this.createNewFlag(dto);
      savedFlag = result.savedFlag;
    }

    // Invalidate caches
    await this.invalidateFeatureFlagCaches(dto.tenantId, dto.env);

    return FeatureFlagResponseDto.fromEntity(savedFlag);
  }

  async findExistingFlag(
    featureId: string,
    tenantId: string,
    env: Env,
  ): Promise<FeatureFlag | null> {
    return this.featureFlagRepository.findOne({
      where: {
        feature: { id: featureId },
        tenant: { id: tenantId },
        env,
      },
      relations: ['feature', 'tenant'],
    });
  }

  async findFeatureFlagById(id: string): Promise<FeatureFlag | null> {
    return this.featureFlagRepository.findOne({
      where: { id },
      relations: ['feature', 'tenant'],
    });
  }

  private async updateExistingFlag(
    existingFlag: FeatureFlag,
    dto: UpsertFeatureFlagDto,
  ): Promise<{ savedFlag: FeatureFlag; before: Record<string, unknown>; action: AuditAction }> {
    const before = this.featureFlagToSnapshot(existingFlag);

    existingFlag.enabled = dto.enabled;
    existingFlag.limit = dto.limit ?? [];

    const savedFlag = await this.featureFlagRepository.save(existingFlag);

    return { savedFlag, before, action: AuditAction.UPDATE };
  }

  private async createNewFlag(
    dto: UpsertFeatureFlagDto,
  ): Promise<{ savedFlag: FeatureFlag; before: null; action: AuditAction }> {
    const newFlag = this.featureFlagRepository.create({
      feature: { id: dto.featureId },
      tenant: { id: dto.tenantId },
      env: dto.env,
      enabled: dto.enabled,
      limit: dto.limit ?? [],
    });

    const saved = await this.featureFlagRepository.save(newFlag);

    // Reload with relations
    const savedFlag = await this.featureFlagRepository.findOne({
      where: { id: saved.id },
      relations: ['feature', 'tenant'],
    });

    if (!savedFlag) {
      throw new NotFoundException('Failed to reload feature flag after creation');
    }

    return { savedFlag, before: null, action: AuditAction.CREATE };
  }

  featureFlagToSnapshot(flag: FeatureFlag): Record<string, unknown> {
    return {
      id: flag.id,
      featureId: flag.feature.id,
      featureName: flag.feature.name,
      tenantId: flag.tenant.id,
      tenantName: flag.tenant.name,
      env: flag.env,
      enabled: flag.enabled,
      limit: flag.limit,
      createdAt: flag.createdAt,
      updatedAt: flag.updatedAt,
    };
  }

  async createAuditLog(
    featureFlagId: string,
    tenantId: string,
    action: AuditAction,
    actorId: string,
    actorType: ActorType,
    before: Record<string, unknown> | null,
    after: Record<string, unknown> | null,
  ): Promise<void> {
    const auditLog = this.auditLogRepository.create({
      featureFlagId,
      tenantId,
      action,
      actorId,
      actorType,
      before: before ?? undefined,
      after,
    });
    await this.auditLogRepository.save(auditLog);
  }

  async deleteFeatureFlag(
    id: string,
    tenantId?: string,
  ): Promise<FeatureFlagResponseDto> {
    const featureFlag = await this.featureFlagRepository.findOne({
      where: { id },
      relations: ['feature', 'tenant'],
    });

    if (!featureFlag) {
      throw new NotFoundException(`Feature flag with id ${id} not found`);
    }

    // If tenantId provided (tenant user), verify flag belongs to that tenant
    if (tenantId && featureFlag.tenant.id !== tenantId) {
      throw new NotFoundException(`Feature flag with id ${id} not found`);
    }

    const response = FeatureFlagResponseDto.fromEntity(featureFlag);

    await this.featureFlagRepository.remove(featureFlag);

    // Invalidate caches
    await this.invalidateFeatureFlagCaches(featureFlag.tenant.id, featureFlag.env);

    return response;
  }

  private async invalidateFeatureFlagCaches(
    tenantId: string,
    env: Env,
  ): Promise<void> {
    // Invalidate all caches matching tenant and/or env using wildcard pattern
    await this.featureFlagCacher.deleteByTenantAndEnv(tenantId, env);
    await this.featureFlagCacher.deleteByTenantAndEnv(tenantId, undefined);
    await this.featureFlagCacher.deleteByTenantAndEnv(undefined, env);
    await this.featureFlagCacher.deleteByTenantAndEnv(undefined, undefined);
  }

  // Feature CRUD methods

  async getFeatures(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<FeatureResponseDto>> {
    const cached = await this.featureCacher.getFeatures(page, limit);
    if (cached) {
      return new PaginatedResponseDto(cached.data, cached.total, page, limit);
    }

    const skip = (page - 1) * limit;
    const [entities, total] = await this.featureRepository.findAndCount({
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const data = entities.map(FeatureResponseDto.fromEntity);
    await this.featureCacher.setFeatures(page, limit, data, total);

    return new PaginatedResponseDto(data, total, page, limit);
  }

  async getFeatureById(id: string): Promise<FeatureResponseDto> {
    const cached = await this.featureCacher.getFeature(id);
    if (cached) {
      return cached;
    }

    const feature = await this.featureRepository.findOne({ where: { id } });
    if (!feature) {
      throw new NotFoundException(`Feature with id ${id} not found`);
    }

    const dto = FeatureResponseDto.fromEntity(feature);
    await this.featureCacher.setFeature(id, dto);

    return dto;
  }

  async createFeature(dto: CreateFeatureDto): Promise<FeatureResponseDto> {
    const feature = this.featureRepository.create({
      name: dto.name,
    });

    const saved = await this.featureRepository.save(feature);
    await this.featureCacher.invalidateAll();

    return FeatureResponseDto.fromEntity(saved);
  }

  async updateFeature(id: string, dto: UpdateFeatureDto): Promise<FeatureResponseDto> {
    const feature = await this.featureRepository.findOne({ where: { id } });
    if (!feature) {
      throw new NotFoundException(`Feature with id ${id} not found`);
    }

    if (dto.name !== undefined) {
      feature.name = dto.name;
    }

    const saved = await this.featureRepository.save(feature);
    await this.featureCacher.invalidateAll();

    return FeatureResponseDto.fromEntity(saved);
  }

  async deleteFeature(id: string): Promise<FeatureResponseDto> {
    const feature = await this.featureRepository.findOne({ where: { id } });
    if (!feature) {
      throw new NotFoundException(`Feature with id ${id} not found`);
    }

    const dto = FeatureResponseDto.fromEntity(feature);
    await this.featureRepository.remove(feature);
    await this.featureCacher.invalidateAll();
    // Also invalidate feature flag caches since related flags are cascade deleted
    await this.featureFlagCacher.deleteByTenantAndEnv(undefined, undefined);

    return dto;
  }
}
