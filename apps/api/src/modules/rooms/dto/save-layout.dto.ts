import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class SeatPositionDto {
  @ApiProperty({ example: 40 })
  @IsNumber()
  x!: number;

  @ApiProperty({ example: 120 })
  @IsNumber()
  y!: number;
}

export class SeatNodeDataDto {
  @ApiProperty({ example: 'A1' })
  @IsString()
  @IsNotEmpty()
  seatNumber!: string;

  @ApiProperty({ example: 'A' })
  @IsString()
  @IsNotEmpty()
  row!: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @Min(1)
  col!: number;

  @ApiProperty({ enum: ['active', 'disabled', 'reserved'] })
  @IsString()
  @IsIn(['active', 'disabled', 'reserved'])
  status!: 'active' | 'disabled' | 'reserved';

  @ApiProperty({ example: 'Seat A1' })
  @IsString()
  @IsNotEmpty()
  label!: string;
}

export class RoomLayoutNodeDto {
  @ApiProperty({ example: 'seat-A-1' })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ example: 'seat' })
  @IsString()
  @IsIn(['seat'])
  type!: 'seat';

  @ApiProperty({ type: SeatPositionDto })
  @ValidateNested()
  @Type(() => SeatPositionDto)
  position!: SeatPositionDto;

  @ApiProperty({ type: SeatNodeDataDto })
  @ValidateNested()
  @Type(() => SeatNodeDataDto)
  data!: SeatNodeDataDto;
}

export class RoomLayoutMetadataDto {
  @ApiProperty({ example: '6643c0b31e50d4f57b4f0199' })
  @IsString()
  @IsNotEmpty()
  roomId!: string;

  @ApiProperty({ example: 8 })
  @IsInt()
  @Min(1)
  rows!: number;

  @ApiProperty({ example: 12 })
  @IsInt()
  @Min(1)
  cols!: number;

  @ApiProperty({ example: 96 })
  @IsInt()
  @Min(0)
  seatCount!: number;

  @ApiPropertyOptional({ example: 'WAEC Standard Hall' })
  @IsOptional()
  @IsString()
  templateName?: string;
}

export class SaveLayoutDto {
  @ApiProperty({ type: [RoomLayoutNodeDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RoomLayoutNodeDto)
  nodes!: RoomLayoutNodeDto[];

  @ApiProperty({ example: [] })
  @IsArray()
  edges!: unknown[];

  @ApiProperty({ type: RoomLayoutMetadataDto })
  @ValidateNested()
  @Type(() => RoomLayoutMetadataDto)
  metadata!: RoomLayoutMetadataDto;
}
