import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class GenerateBarcodeDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  data!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  label?: string;
}
