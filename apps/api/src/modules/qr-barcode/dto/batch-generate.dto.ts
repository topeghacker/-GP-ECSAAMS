import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';

class BatchBarcodeEntityDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  data!: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  label!: string;
}

export class BatchGenerateStudentQrDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  studentIds!: string[];
}

export class BatchGenerateBarcodeDto {
  @ApiProperty({ type: [BatchBarcodeEntityDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BatchBarcodeEntityDto)
  entities!: BatchBarcodeEntityDto[];
}

export class GeneratePrintTemplateDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  studentIds!: string[];

  @ApiProperty({ example: 'student-card' })
  @IsString()
  @IsOptional()
  template?: string;
}
