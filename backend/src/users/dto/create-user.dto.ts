import { IsEmail, IsOptional, IsString, IsHexColor } from 'class-validator';

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  role?: string = 'USER';

  @IsOptional()
  @IsHexColor()
  color?: string = '#00BCD4';
}
