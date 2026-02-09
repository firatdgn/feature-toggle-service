import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tenant } from './entities/tenant.entity';
import { CreateTenantDto } from './dto/create-tenant.dto';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { TenantResponseDto } from './dto/tenant-response.dto';
import { TenantCacher } from './cachers/tenant.cacher';
import { PaginatedResponseDto } from '../../shared/dto/paginated-response.dto';
import { MetricsService } from '../../shared/modules/metrics/metrics.service';

@Injectable()
export class TenantsService {
  constructor(
    @InjectRepository(Tenant)
    private readonly tenantRepository: Repository<Tenant>,
    private readonly tenantCacher: TenantCacher,
    private readonly metricsService: MetricsService,
  ) { }

  async getTenants(
    page: number,
    limit: number,
  ): Promise<PaginatedResponseDto<TenantResponseDto>> {
    const cached = await this.tenantCacher.getTenants(page, limit);
    if (cached) {
      this.metricsService.incrementCacheHit('tenant');
      return new PaginatedResponseDto(cached.data, cached.total, page, limit);
    }

    this.metricsService.incrementCacheMiss('tenant');

    const skip = (page - 1) * limit;
    const [entities, total] = await this.tenantRepository.findAndCount({
      order: { createdAt: 'DESC' },
      skip,
      take: limit,
    });

    const data = entities.map(TenantResponseDto.fromEntity);
    await this.tenantCacher.setTenants(page, limit, data, total);

    return new PaginatedResponseDto(data, total, page, limit);
  }

  async getTenantById(id: string): Promise<TenantResponseDto> {
    const cached = await this.tenantCacher.getTenant(id);
    if (cached) {
      this.metricsService.incrementCacheHit('tenant');
      return cached;
    }

    this.metricsService.incrementCacheMiss('tenant');

    const tenant = await this.tenantRepository.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with id ${id} not found`);
    }

    const dto = TenantResponseDto.fromEntity(tenant);
    await this.tenantCacher.setTenant(id, dto);

    return dto;
  }

  async createTenant(dto: CreateTenantDto): Promise<TenantResponseDto> {
    const tenant = this.tenantRepository.create({
      name: dto.name,
    });

    const saved = await this.tenantRepository.save(tenant);
    await this.tenantCacher.invalidateAll();

    return TenantResponseDto.fromEntity(saved);
  }

  async updateTenant(id: string, dto: UpdateTenantDto): Promise<TenantResponseDto> {
    const tenant = await this.tenantRepository.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with id ${id} not found`);
    }

    if (dto.name !== undefined) {
      tenant.name = dto.name;
    }

    const saved = await this.tenantRepository.save(tenant);
    await this.tenantCacher.invalidateAll();

    return TenantResponseDto.fromEntity(saved);
  }

  async deleteTenant(id: string): Promise<TenantResponseDto> {
    const tenant = await this.tenantRepository.findOne({ where: { id } });
    if (!tenant) {
      throw new NotFoundException(`Tenant with id ${id} not found`);
    }

    const dto = TenantResponseDto.fromEntity(tenant);
    await this.tenantRepository.remove(tenant);
    await this.tenantCacher.invalidateAll();

    return dto;
  }
}
