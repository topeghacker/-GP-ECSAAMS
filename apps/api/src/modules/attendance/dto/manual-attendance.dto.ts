import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class ManualAttendanceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  examNumber!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  examinationId!: string;

  @ApiProperty({ enum: ['present', 'absent', 'late', 'excused'] })
  @IsString()
  @IsIn(['present', 'absent', 'late', 'excused'])
  status!: 'present' | 'absent' | 'late' | 'excused';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  notes?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roomId?: string;
}
