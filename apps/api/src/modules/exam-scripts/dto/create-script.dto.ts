import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

export class CreateScriptDto {
  @ApiProperty({ example: 120, description: 'Number of exam scripts to create for the examination.' })
  @IsInt()
  @Min(1)
  @Max(10000)
  count!: number;
}
