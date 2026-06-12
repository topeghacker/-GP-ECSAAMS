import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export enum ModerationResolutionType {
  AcceptMarkerA = 'AcceptMarkerA',
  AcceptMarkerB = 'AcceptMarkerB',
  UseAverage = 'UseAverage',
  ThirdMark = 'ThirdMark',
}

export class ResolveModerationDto {
  @ApiProperty({ enum: ModerationResolutionType })
  @IsEnum(ModerationResolutionType)
  resolutionType!: ModerationResolutionType | string;

  @ApiProperty({ example: 'moderator-001' })
  @IsString()
  moderatorId!: string;

  @ApiPropertyOptional({ example: 74, description: 'Required when resolutionType is ThirdMark.' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  finalScore?: number;

  @ApiPropertyOptional({ example: 'Third mark used after rubric review.' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
