import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateModerationCaseDto {
  @ApiProperty({ example: 'SCR-2025-000001' })
  @IsString()
  scriptId!: string;

  @ApiProperty({ example: 'exam-001' })
  @IsString()
  examinationId!: string;

  @ApiProperty({ example: 'Mathematics' })
  @IsString()
  subject!: string;

  @ApiProperty({ example: 28 })
  @IsNumber()
  @Min(0)
  variance!: number;

  @ApiProperty({ example: 28 })
  @IsNumber()
  @Min(0)
  percentageDifference!: number;

  @ApiProperty({ example: 68 })
  @IsNumber()
  @Min(0)
  markerAScore!: number;

  @ApiProperty({ example: 40 })
  @IsNumber()
  @Min(0)
  markerBScore!: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  threshold!: number;

  @ApiProperty({ example: 10 })
  @IsNumber()
  @Min(0)
  thresholdPercentage!: number;

  @ApiPropertyOptional({ example: 'assessment-coordinator' })
  @IsOptional()
  @IsString()
  coordinatorId?: string;
}
