import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { ScriptStatus } from '../lifecycle-state-machine';

export class ScriptQueryDto {
  @ApiPropertyOptional({ enum: ScriptStatus })
  @IsOptional()
  @IsEnum(ScriptStatus)
  status?: ScriptStatus;

  @ApiPropertyOptional({ example: '2025-04-18T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({ example: '2025-04-30T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  toDate?: string;

  @ApiPropertyOptional({ example: 1, default: 1 })
  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({ example: 25, default: 25 })
  @Transform(({ value }) => Number(value))
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 25;

  @ApiPropertyOptional({ example: 'SCR-2025-000120' })
  @IsOptional()
  @IsString()
  search?: string;
}
