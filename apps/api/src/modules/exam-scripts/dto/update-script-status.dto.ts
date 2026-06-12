import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { ScriptStatus } from '../lifecycle-state-machine';

export class UpdateScriptStatusDto {
  @ApiProperty({ enum: ScriptStatus, example: ScriptStatus.Distributed })
  @IsEnum(ScriptStatus)
  status!: ScriptStatus;

  @ApiPropertyOptional({ type: [String], description: 'One or more script identifiers for bulk operations.' })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  scriptIds?: string[];

  @ApiPropertyOptional({ example: 'room-b1' })
  @IsOptional()
  @IsString()
  roomId?: string;

  @ApiPropertyOptional({ example: 'user-inv-001' })
  @IsOptional()
  @IsString()
  invigilatorId?: string;

  @ApiPropertyOptional({ example: 'EX-2025-00412' })
  @IsOptional()
  @IsString()
  examNumber?: string;

  @ApiPropertyOptional({ example: 'user-collector-001' })
  @IsOptional()
  @IsString()
  changedBy?: string;

  @ApiPropertyOptional({ example: 'Main Hall - Desk 18' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 'Script wrapper sealed and collected successfully.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @ApiPropertyOptional({ example: 'Script not found during reconciliation.' })
  @IsOptional()
  @IsString()
  @MinLength(3)
  @MaxLength(500)
  reason?: string;
}
