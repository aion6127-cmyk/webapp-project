import { IsOptional, IsString, IsHexColor, IsInt, IsNumber } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsHexColor()
  color?: string;

  @IsOptional()
  @IsString()
  nickname?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsHexColor()
  colorHex?: string;

  @IsOptional()
  @IsInt()
  level?: number;

  @IsOptional()
  @IsInt()
  xp?: number;

  @IsOptional()
  @IsInt()
  territoriesCount?: number;

  @IsOptional()
  @IsNumber()
  territoriesArea?: number;

  @IsOptional()
  lastTerritories?: any;

  @IsOptional()
  shoes?: any;

  @IsOptional()
  integrations?: any;
}
