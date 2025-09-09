import { ApiProperty } from '@nestjs/swagger';
import { IsNumber, IsOptional } from 'class-validator';

export class ClaimDto {
  @ApiProperty({ example: 54.7 })
  @IsNumber()
  lat!: number;

  @ApiProperty({ example: 25.2 })
  @IsNumber()
  lon!: number;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsNumber()
  value?: number = 1;
}










