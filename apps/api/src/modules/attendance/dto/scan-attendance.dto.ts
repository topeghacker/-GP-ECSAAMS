import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ScanAttendanceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  payload!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  examinationId!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  scannedBy?: string;
}
