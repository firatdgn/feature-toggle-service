import { Feature } from '../entities/feature.entity';

export class FeatureResponseDto {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;

  static fromEntity(entity: Feature): FeatureResponseDto {
    const dto = new FeatureResponseDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}
