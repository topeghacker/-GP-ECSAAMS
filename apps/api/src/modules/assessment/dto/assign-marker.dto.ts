import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString } from 'class-validator';

export class AssignMarkerDto {
  @ApiProperty({ type: [String], example: ['SCR-2025-000001', 'SCR-2025-000002'] })
  @IsArray()
  @IsString({ each: true })
  scriptIds!: string[];

  @ApiProperty({ example: 'marker-a-001' })
  @IsString()
  markerAId!: string;

  @ApiProperty({ example: 'marker-b-001' })
  @IsString()
  markerBId!: string;
}
