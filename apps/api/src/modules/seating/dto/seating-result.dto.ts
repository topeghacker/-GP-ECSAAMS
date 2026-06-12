import { ApiProperty } from '@nestjs/swagger';

class SeatingAssignmentDto {
  @ApiProperty()
  studentId!: string;

  @ApiProperty()
  examNumber!: string;

  @ApiProperty()
  seatId!: string;

  @ApiProperty()
  seatNumber!: string;

  @ApiProperty()
  row!: number;

  @ApiProperty()
  col!: number;
}

class SeatingStatsDto {
  @ApiProperty()
  utilization!: number;

  @ApiProperty()
  violations!: number;

  @ApiProperty()
  score!: number;
}

export class SeatingResultDto {
  @ApiProperty()
  planId!: string;

  @ApiProperty()
  examinationId!: string;

  @ApiProperty()
  roomId!: string;

  @ApiProperty({ type: [SeatingAssignmentDto] })
  assignments!: SeatingAssignmentDto[];

  @ApiProperty({ type: SeatingStatsDto })
  stats!: SeatingStatsDto;

  @ApiProperty()
  feasible!: boolean;
}
