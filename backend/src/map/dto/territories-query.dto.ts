import { IsOptional, IsString, IsNumber, IsDateString } from 'class-validator';
import { Transform } from 'class-transformer';

export class TerritoriesQueryDto {
  /**
   * Bounding box в формате "minLon,minLat,maxLon,maxLat"
   * Например: "37.5,55.7,37.8,55.9"
   */
  @IsOptional()
  @IsString()
  bbox?: string;

  /**
   * Уровень зума для упрощения геометрии (от 1 до 20)
   */
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  zoom?: number;

  /**
   * Временная метка для получения изменений с определенного момента
   * В формате ISO string
   */
  @IsOptional()
  @IsDateString()
  since?: string;

  /**
   * ID пользователя для фильтрации территорий (опционально)
   */
  @IsOptional()
  @IsString()
  ownerId?: string;
}

