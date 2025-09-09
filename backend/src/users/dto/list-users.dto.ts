import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class ListUsersDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  pageSize: number = 10;

  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsEnum(['email', 'name', 'createdAt'] as any)
  sort: 'email' | 'name' | 'createdAt' = 'createdAt';

  @IsOptional()
  @IsEnum(['asc', 'desc'] as any)
  order: 'asc' | 'desc' = 'desc';

  @IsOptional()
  @IsEnum(['any', 'google', 'local', 'mixed'] as any)
  provider: 'any' | 'google' | 'local' | 'mixed' = 'any';
}
