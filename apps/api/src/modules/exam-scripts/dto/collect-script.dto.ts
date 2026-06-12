import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CollectScriptDto {
  @ApiProperty({ example: 'user-inv-002', description: 'User identifier of the officer who collected the script.' })
  @IsString()
  collectedBy!: string;

  @ApiPropertyOptional({ example: 'Room A2' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ example: 'Collected directly from invigilator desk.' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
