import { Tenant } from '../entities/tenant.entity';

export class TenantResponseDto {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: Tenant): TenantResponseDto {
    const dto = new TenantResponseDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}
