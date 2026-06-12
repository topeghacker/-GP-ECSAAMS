import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsOptional, IsString, ValidateNested } from 'class-validator';
import { SeatingConstraintsDto } from './seating-constraints.dto';

export class GenerateSeatingDto {
  @ApiPropertyOptional({ example: '6643c0b31e50d4f57b4f0199' })
  @IsOptional()
  @IsString()
  roomId?: string;

  @ApiPropertyOptional({ type: SeatingConstraintsDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SeatingConstraintsDto)
  constraints?: SeatingConstraintsDto;
}
