import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class GenerateQrDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  studentId!: string;
}
