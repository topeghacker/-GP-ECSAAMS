import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsIn, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';

class AttendanceUpdateDto {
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

  @ApiProperty()
  @IsString()
  @IsOptional()
  roomId?: string;

  @ApiProperty()
  @IsString()
  @IsOptional()
  notes?: string;
}

export class BulkAttendanceDto {
  @ApiProperty({ type: [AttendanceUpdateDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttendanceUpdateDto)
  updates!: AttendanceUpdateDto[];
}
