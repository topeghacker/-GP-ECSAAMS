import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString } from 'class-validator';

export class AttendanceQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  roomId?: string;

  @ApiPropertyOptional({ enum: ['present', 'absent', 'late', 'excused'] })
  @IsOptional()
  @IsString()
  @IsIn(['present', 'absent', 'late', 'excused'])
  status?: string;
}
