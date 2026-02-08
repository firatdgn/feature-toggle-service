import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateFeatureDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  name?: string;
}
