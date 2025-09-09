import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, Matches, IsNumber, IsString, Min, Max } from 'class-validator';

// Формат bbox: "west,south,east,north"
export class SummaryQueryDto {
  @ApiPropertyOptional({ example: '25.10,54.60,25.40,54.80' })
  @IsOptional()
  @Matches(/^-?\d+(\.\d+)?,\-?\d+(\.\d+)?,\-?\d+(\.\d+)?,\-?\d+(\.\d+)?$/)
  bbox?: string;

  @ApiPropertyOptional({ example: 500, minimum: 1, maximum: 1000 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(1000)
  limit?: number;

  @ApiPropertyOptional({ example: 0.4, minimum: 0.1, maximum: 2.0 })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(2.0)
  cell?: number;

  @ApiPropertyOptional({ example: 0, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(100)
  min_score?: number;

  @ApiPropertyOptional({ example: 'ok,warn,fail' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: '2025-08-18T00:00:00.000Z' })
  @IsOptional()
  @IsString()
  date_from?: string;

  @ApiPropertyOptional({ example: '2025-08-18T23:59:59.999Z' })
  @IsOptional()
  @IsString()
  date_to?: string;
}

