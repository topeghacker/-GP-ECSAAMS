import { Body, Controller, Get, Headers, Param, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { AnonymizationService } from './anonymization.service';
import { AssessmentService } from './assessment.service';
import { AssignMarkerDto } from './dto/assign-marker.dto';
import { SubmitMarksDto } from './dto/submit-marks.dto';
import { AnonymousAccessGuard } from './guards/anonymous-access.guard';

class ModerationQueryDto {
  @ApiPropertyOptional({ example: 'Pending' })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ example: 'Mathematics' })
  @IsOptional()
  @IsString()
  subject?: string;
}

class ResolveModerationBody {
  @ApiProperty({ example: 'moderator-001' })
  @IsString()
  moderatorId!: string;

  @ApiProperty({ example: 'ThirdMark' })
  @IsString()
  resolution!: string;

  @ApiPropertyOptional({ example: 78 })
  @IsOptional()
  @IsNumber()
  finalScore?: number;
}

@ApiTags('Assessment')
@Controller('assessment')
export class AssessmentController {
  constructor(
    private readonly assessmentService: AssessmentService,
    private readonly anonymizationService: AnonymizationService,
  ) {
    void this.anonymizationService;
  }

  @Post('assignments')
  @ApiOperation({ summary: 'Assign double-blind markers to scripts.' })
  assignMarkers(@Body() body: AssignMarkerDto) {
    return this.assessmentService.assignMarkers(body.scriptIds, body.markerAId, body.markerBId);
  }

  @Get('queue')
  @UseGuards(AnonymousAccessGuard)
  getMarkerQueue(@Headers('x-marker-id') markerId: string, @Query('markerId') queryMarkerId?: string) {
    return this.assessmentService.getMarkerQueue(markerId ?? queryMarkerId ?? '');
  }

  @Get('scripts/:scriptId')
  @UseGuards(AnonymousAccessGuard)
  getAnonymousScript(@Param('scriptId') scriptId: string, @Headers('x-marker-id') markerId: string, @Query('markerId') queryMarkerId?: string) {
    return this.assessmentService.getAnonymousScript(scriptId, markerId ?? queryMarkerId ?? '');
  }

  @Post('scripts/:scriptId/marks')
  @UseGuards(AnonymousAccessGuard)
  @ApiBody({ type: SubmitMarksDto })
  submitMarks(@Param('scriptId') scriptId: string, @Body() body: SubmitMarksDto, @Headers('x-marker-id') headerMarkerId?: string) {
    return this.assessmentService.submitMarks(scriptId, headerMarkerId ?? body.markerId, body.marks, body.feedback);
  }

  @Get('moderation-cases')
  getModerationCases(@Headers('x-coordinator-id') coordinatorId: string, @Query() query: ModerationQueryDto) {
    return this.assessmentService.getModerationCases(coordinatorId ?? 'assessment-coordinator', query);
  }

  @Post('moderation-cases/:caseId/resolve')
  resolveModeration(@Param('caseId') caseId: string, @Body() body: ResolveModerationBody) {
    return this.assessmentService.resolveModeration(caseId, body.finalScore, body.resolution, body.moderatorId);
  }
}
