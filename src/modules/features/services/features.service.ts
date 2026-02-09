import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Feature } from '../entities/feature.entity';
import { PaginatedResponseDto } from '../../../shared/dto/paginated-response.dto';
import { FeatureCacher } from '../cachers/feature.cacher';
import { FeatureFlagCacher } from '../cachers/feature-flag.cacher';
import { FeatureResponseDto } from '../dto/feature-response.dto';
import { CreateFeatureDto } from '../dto/create-feature.dto';
import { UpdateFeatureDto } from '../dto/update-feature.dto';
import { MetricsService } from '../../../shared/modules/metrics/metrics.service';

@Injectable()
export class FeaturesService {
  constructor(
    @InjectRepository(Feature)
    private readonly featureRepository: Repository<Feature>,
    private readonly featureCacher: FeatureCacher,
    private readonly featureFlagCacher: FeatureFlagCacher,
    private readonly metricsService: MetricsService,
  ) { }

  async getFeatures(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<FeatureResponseDto>> {
    const cached = await this.featureCacher.getFeatures(page, limit);
    if (cached) {
      this.metricsService.incrementCacheHit('feature');
      return new PaginatedResponseDto(cached.data, cached.total, page, limit);
    }

    this.metricsService.incrementCacheMiss('feature');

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
      this.metricsService.incrementCacheHit('feature');
      return cached;
    }

    this.metricsService.incrementCacheMiss('feature');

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
