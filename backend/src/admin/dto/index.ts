import { IsEmail, IsOptional, IsString, IsEnum, MinLength, IsInt, IsNumber } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  role?: string;
  
  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;
  
  @IsOptional()
  @IsString()
  color?: string;
}

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  nickname?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  status?: string;

  @IsOptional()
  @IsString()
  color?: string;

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
}

export class SetPasswordDto {
  @IsString()
  @MinLength(6)
  password!: string;
}

export class CreateRouteDto {
  @IsString()
  name!: string;
}
