import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FeatureFlagAuditLog } from '../entities/feature-flag-audit-log.entity';
import { FeatureFlag } from '../entities/feature-flag.entity';
import { Feature } from '../entities/feature.entity';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { FeatureFlagAuditLogCacher } from '../cachers/feature-flag-audit-log.cacher';
import { FeatureFlagCacher } from '../cachers/feature-flag.cacher';
import { FeatureFlagResponseDto } from '../dto/feature-flag-response.dto';
import { UpsertFeatureFlagDto } from '../dto/upsert-feature-flag.dto';
import { PromoteFeatureFlagsDto } from '../dto/promote-feature-flags.dto';
import {
  PromoteFeatureFlagsResponseDto,
  PromoteFeatureFlagsDryRunResponseDto,
  PromoteFeatureFlagsExecuteResponseDto,
  FeatureFlagSnapshot,
  ConflictItem,
  PromoteItem,
  FeatureFlagDiff,
} from '../dto/promote-feature-flags-response.dto';
import { Env } from '../../core/enums/env.enums';
import { ActorType } from '../enums/actor-type.enum';
import { AuditAction } from '../enums/audit-action.enum';
import { ConflictStrategy } from '../enums/conflict-strategy.enum';
import { MetricsService } from '../../../shared/modules/metrics/metrics.service';

@Injectable()
export class FeatureFlagsService {
  constructor(
    @InjectRepository(FeatureFlagAuditLog)
    private readonly auditLogRepository: Repository<FeatureFlagAuditLog>,
    @InjectRepository(FeatureFlag)
    private readonly featureFlagRepository: Repository<FeatureFlag>,
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    private readonly auditLogCacher: FeatureFlagAuditLogCacher,
    private readonly featureFlagCacher: FeatureFlagCacher,
    private readonly metricsService: MetricsService,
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
      this.metricsService.incrementCacheHit('feature-flag');
      return new PaginatedResponseDto(
        cachedFeatureFlags,
        cachedFeatureFlags.length,
        page,
        limit,
      );
    }

    this.metricsService.incrementCacheMiss('feature-flag');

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
      this.metricsService.incrementCacheHit('feature-flag-audit-log');
      return new PaginatedResponseDto(cachedAuditLogs, cachedAuditLogs.length, page, limit);
    }

    this.metricsService.incrementCacheMiss('feature-flag-audit-log');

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

  async upsertFeatureFlagWithBefore(
    dto: UpsertFeatureFlagDto,
  ): Promise<{ response: FeatureFlagResponseDto; before: Record<string, unknown> | null; isUpdate: boolean }> {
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
    let before: Record<string, unknown> | null = null;
    let isUpdate = false;

    if (existingFlag) {
      before = this.featureFlagToSnapshot(existingFlag);
      isUpdate = true;
      const result = await this.updateExistingFlag(existingFlag, dto);
      savedFlag = result.savedFlag;
    } else {
      const result = await this.createNewFlag(dto);
      savedFlag = result.savedFlag;
    }

    // Invalidate caches
    await this.invalidateFeatureFlagCaches(dto.tenantId, dto.env);

    return {
      response: FeatureFlagResponseDto.fromEntity(savedFlag),
      before,
      isUpdate,
    };
  }

  async upsertFeatureFlag(dto: UpsertFeatureFlagDto): Promise<FeatureFlagResponseDto> {
    const result = await this.upsertFeatureFlagWithBefore(dto);
    return result.response;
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

  async findFlagsByTenantAndEnv(
    tenantId: string,
    env: Env,
  ): Promise<FeatureFlag[]> {
    return this.featureFlagRepository.find({
      where: {
        tenant: { id: tenantId },
        env,
      },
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
    // Extract env from after snapshot (for CREATE/UPDATE) or before snapshot (for DELETE)
    const env = (after?.env ?? before?.env) as Env;

    const auditLog = this.auditLogRepository.create({
      featureFlagId,
      tenantId,
      env,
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

  // Promote feature flags

  async promoteFeatureFlags(
    dto: PromoteFeatureFlagsDto,
    tenantId: string,
  ): Promise<PromoteFeatureFlagsResponseDto> {
    // Validate source and target are different
    if (dto.sourceEnv === dto.targetEnv) {
      throw new BadRequestException('Source and target environments must be different');
    }

    // Fetch all flags from source environment
    const sourceFlags = await this.featureFlagRepository.find({
      where: {
        tenant: { id: tenantId },
        env: dto.sourceEnv,
      },
      relations: ['feature', 'tenant'],
    });

    if (sourceFlags.length === 0) {
      throw new NotFoundException(`No feature flags found in ${dto.sourceEnv} environment`);
    }

    // Categorize flags
    const conflicts: ConflictItem[] = [];
    const toCreate: PromoteItem[] = [];
    const toUpdate: PromoteItem[] = [];
    const toSkip: PromoteItem[] = [];

    for (const sourceFlag of sourceFlags) {
      const targetFlag = await this.findExistingFlag(
        sourceFlag.feature.id,
        tenantId,
        dto.targetEnv,
      );

      const sourceSnapshot = this.toFlagSnapshot(sourceFlag);
      const promoteItem: PromoteItem = {
        featureId: sourceFlag.feature.id,
        featureName: sourceFlag.feature.name,
        source: sourceSnapshot,
      };

      if (targetFlag) {
        // Conflict exists
        const targetSnapshot = this.toFlagSnapshot(targetFlag);
        const diff = this.computeDiff(sourceFlag, targetFlag);

        conflicts.push({
          featureId: sourceFlag.feature.id,
          featureName: sourceFlag.feature.name,
          source: sourceSnapshot,
          target: targetSnapshot,
          diff,
        });

        // Categorize based on conflict strategy
        if (dto.conflictStrategy === ConflictStrategy.OVERWRITE) {
          toUpdate.push(promoteItem);
        } else if (dto.conflictStrategy === ConflictStrategy.SKIP) {
          toSkip.push(promoteItem);
        }
        // FAIL strategy will be handled after categorization
      } else {
        toCreate.push(promoteItem);
      }
    }

    // Handle FAIL strategy
    if (dto.conflictStrategy === ConflictStrategy.FAIL && conflicts.length > 0) {
      throw new ConflictException({
        message: `${conflicts.length} conflict(s) found. Use 'overwrite' or 'skip' strategy to proceed.`,
        conflicts,
      });
    }

    // Dry-run mode: return preview
    if (dto.dryRun) {
      const response: PromoteFeatureFlagsDryRunResponseDto = {
        dryRun: true,
        sourceEnv: dto.sourceEnv,
        targetEnv: dto.targetEnv,
        conflicts,
        toCreate,
        toUpdate,
        toSkip,
      };
      return response;
    }

    // Execute mode: apply changes
    const created: PromoteItem[] = [];
    const updated: PromoteItem[] = [];
    const skipped: PromoteItem[] = [...toSkip];

    // Process flags to create (audit logging handled by interceptor)
    for (const item of toCreate) {
      const sourceFlag = sourceFlags.find((f) => f.feature.id === item.featureId)!;
      await this.upsertFeatureFlag({
        featureId: sourceFlag.feature.id,
        tenantId,
        env: dto.targetEnv,
        enabled: sourceFlag.enabled,
        limit: sourceFlag.limit,
      });
      created.push(item);
    }

    // Process flags to update (audit logging handled by interceptor)
    for (const item of toUpdate) {
      const sourceFlag = sourceFlags.find((f) => f.feature.id === item.featureId)!;
      await this.upsertFeatureFlag({
        featureId: sourceFlag.feature.id,
        tenantId,
        env: dto.targetEnv,
        enabled: sourceFlag.enabled,
        limit: sourceFlag.limit,
      });
      updated.push(item);
    }

    // Invalidate caches for target environment
    await this.invalidateFeatureFlagCaches(tenantId, dto.targetEnv);

    const response: PromoteFeatureFlagsExecuteResponseDto = {
      dryRun: false,
      sourceEnv: dto.sourceEnv,
      targetEnv: dto.targetEnv,
      created,
      updated,
      skipped,
    };
    return response;
  }

  private toFlagSnapshot(flag: FeatureFlag): FeatureFlagSnapshot {
    return {
      id: flag.id,
      featureId: flag.feature.id,
      featureName: flag.feature.name,
      env: flag.env,
      enabled: flag.enabled,
      limit: flag.limit ?? [],
      createdAt: flag.createdAt,
      updatedAt: flag.updatedAt,
    };
  }

  private computeDiff(source: FeatureFlag, target: FeatureFlag): FeatureFlagDiff {
    const diff: FeatureFlagDiff = {};

    if (source.enabled !== target.enabled) {
      diff.enabled = {
        from: target.enabled,
        to: source.enabled,
      };
    }

    const sourceLimit = JSON.stringify(source.limit ?? []);
    const targetLimit = JSON.stringify(target.limit ?? []);
    if (sourceLimit !== targetLimit) {
      diff.limit = {
        from: target.limit ?? [],
        to: source.limit ?? [],
      };
    }

    return diff;
  }
}
