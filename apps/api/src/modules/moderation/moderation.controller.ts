import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import { ModerationService } from './moderation.service';
import { CreateModerationCaseDto } from './dto/create-moderation-case.dto';
import { ModerationQueryDto } from './dto/moderation-query.dto';
import { ResolveModerationDto } from './dto/resolve-moderation.dto';

class AssignModeratorDto {
  @ApiProperty({ example: 'moderator-001' })
  @IsString()
  moderatorId!: string;
}

class AnalyzeVarianceDto {
  @ApiProperty({ example: 68 })
  markerAScore!: number;

  @ApiProperty({ example: 40 })
  markerBScore!: number;

  @ApiProperty({ example: 'Mathematics' })
  subject!: string;
}

@ApiTags('Moderation')
@Controller('moderation')
export class ModerationController {
  constructor(private readonly moderationService: ModerationService) {}

  @Post('cases')
  createCase(@Body() body: CreateModerationCaseDto) {
    return this.moderationService.createModerationCase(body);
  }

  @Post('analyze/:scriptId')
  @ApiBody({ type: AnalyzeVarianceDto })
  @ApiOperation({ summary: 'Analyze double-blind variance for a script.' })
  analyzeVariance(@Param('scriptId') scriptId: string, @Body() body: AnalyzeVarianceDto) {
    return this.moderationService.analyzeVariance(scriptId, body.markerAScore, body.markerBScore, body.subject);
  }

  @Get('dashboard')
  getDashboard(@Query('coordinatorId') coordinatorId = 'assessment-coordinator') {
    return this.moderationService.getModerationDashboard(coordinatorId);
  }

  @Get('cases')
  getCases(@Query() query: ModerationQueryDto) {
    return this.moderationService.getCases(query);
  }

  @Get('cases/:caseId')
  getCase(@Param('caseId') caseId: string) {
    return this.moderationService.getCase(caseId);
  }

  @Patch('cases/:caseId/assign')
  assignModerator(@Param('caseId') caseId: string, @Body() body: AssignModeratorDto) {
    return this.moderationService.assignModerator(caseId, body.moderatorId);
  }

  @Patch('cases/:caseId/resolve')
  resolveCase(@Param('caseId') caseId: string, @Body() body: ResolveModerationDto) {
    return this.moderationService.resolveCase(caseId, body);
  }

  @Get('analytics')
  getAnalytics(@Query() query: ModerationQueryDto) {
    return this.moderationService.getVarianceAnalytics(query);
  }
}
