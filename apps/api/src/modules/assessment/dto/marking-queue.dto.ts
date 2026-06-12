import { ApiProperty } from '@nestjs/swagger';
import { AnonymousScriptDto } from './anonymous-script.dto';

export class MarkingQueueDto extends AnonymousScriptDto {
  @ApiProperty({ example: 'MarkerA', enum: ['MarkerA', 'MarkerB'] })
  assignmentRole!: 'MarkerA' | 'MarkerB';

  @ApiProperty({ example: 'Assigned', enum: ['Assigned', 'Completed'] })
  assignmentStatus!: 'Assigned' | 'Completed';

  @ApiProperty({ example: '4 of 12 scripts marked' })
  progress!: string;
}
