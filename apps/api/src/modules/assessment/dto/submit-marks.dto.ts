import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class SubmitMarksDto {
  @ApiProperty({ example: 'marker-a-001' })
  @IsString()
  markerId!: string;

  @ApiProperty({ example: 76 })
  @IsNumber()
  @Min(0)
  marks!: number;

  @ApiPropertyOptional({ example: 'Strong structure and sound working, but the final proof was incomplete.' })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  feedback?: string;
}
