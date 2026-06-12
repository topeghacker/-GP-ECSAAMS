import { ApiProperty } from '@nestjs/swagger';

export class AnonymousScriptDto {
  @ApiProperty({ example: 'SCR-2025-000001' })
  scriptId!: string;

  @ApiProperty({ example: 'EX-2025-00412' })
  examNumber!: string;

  @ApiProperty({ example: 'Mathematics' })
  subject!: string;

  @ApiProperty({ example: 100 })
  maxMarks!: number;
}
