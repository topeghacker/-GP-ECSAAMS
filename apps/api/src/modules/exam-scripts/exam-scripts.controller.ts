import { Body, Controller, Get, Headers, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { CollectScriptDto } from './dto/collect-script.dto';
import { CreateScriptDto } from './dto/create-script.dto';
import { ScriptQueryDto } from './dto/script-query.dto';
import { UpdateScriptStatusDto } from './dto/update-script-status.dto';
import { ScriptStatus } from './lifecycle-state-machine';
import { ExamScriptsService } from './exam-scripts.service';

class IssueScriptsBody {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  scriptIds!: string[];

  @ApiProperty({ example: 'room-a1' })
  @IsString()
  roomId!: string;

  @ApiProperty({ example: 'user-inv-001' })
  @IsString()
  invigilatorId!: string;
}

class DistributeScriptBody {
  @ApiProperty({ example: 'EX-2025-00412' })
  @IsString()
  examNumber!: string;

  @ApiProperty({ example: 'user-inv-001' })
  @IsOptional()
  @IsString()
  changedBy?: string;
}

class ScanScriptBody {
  @ApiProperty({ example: 'user-scan-001' })
  @IsString()
  scannedBy!: string;

  @ApiProperty({ example: 'Central scanning desk' })
  @IsOptional()
  @IsString()
  notes?: string;
}

class EmergencyFlagBody {
  @ApiProperty({ example: 'Script envelope missing during reconciliation.' })
  @IsString()
  reason!: string;
}

@ApiTags('Exam Scripts')
@Controller('exam-scripts')
export class ExamScriptsController {
  constructor(private readonly examScriptsService: ExamScriptsService) {}

  @Post(':examinationId/batch')
  @ApiOperation({ summary: 'Create a batch of scripts for an examination.' })
  createBatch(@Param('examinationId') examinationId: string, @Body() body: CreateScriptDto) {
    return this.examScriptsService.batchCreateScripts(examinationId, body.count);
  }

  @Post('issue')
  @ApiBody({ type: IssueScriptsBody })
  @ApiOperation({ summary: 'Bulk-issue scripts to a room and invigilator.' })
  issueScripts(@Body() body: IssueScriptsBody) {
    return this.examScriptsService.issueScripts(body.scriptIds, body.roomId, body.invigilatorId);
  }

  @Post(':scriptId/distribute')
  @ApiBody({ type: DistributeScriptBody })
  distributeScript(@Param('scriptId') scriptId: string, @Body() body: DistributeScriptBody) {
    return this.examScriptsService.distributeScript(scriptId, body.examNumber, body.changedBy);
  }

  @Post(':scriptId/collect')
  collectScript(@Param('scriptId') scriptId: string, @Body() body: CollectScriptDto) {
    return this.examScriptsService.collectScript(scriptId, body.collectedBy, body.location, body.notes);
  }

  @Post(':scriptId/scan')
  @ApiBody({ type: ScanScriptBody })
  scanScript(@Param('scriptId') scriptId: string, @Body() body: ScanScriptBody) {
    return this.examScriptsService.scanScript(scriptId, body.scannedBy, body.notes);
  }

  @Get('dashboard/overview')
  getDashboardOverview(@Query() query: ScriptQueryDto) {
    return this.examScriptsService.getDashboardOverview(query);
  }

  @Get('examinations/:examinationId')
  @ApiOkResponse({ description: 'Returns paginated scripts for a single examination with lifecycle stats.' })
  getScriptsByExamination(@Param('examinationId') examinationId: string, @Query() query: ScriptQueryDto) {
    return this.examScriptsService.getScriptsByExamination(examinationId, query);
  }

  @Get('examinations/:examinationId/missing')
  detectMissingScripts(@Param('examinationId') examinationId: string) {
    return this.examScriptsService.detectMissingScripts(examinationId);
  }

  @Get(':scriptId/custody')
  getChainOfCustody(@Param('scriptId') scriptId: string) {
    return this.examScriptsService.getChainOfCustody(scriptId);
  }

  @Patch(':scriptId/status')
  updateScriptStatus(@Param('scriptId') scriptId: string, @Body() body: UpdateScriptStatusDto, @Headers('x-user-id') userId?: string) {
    return this.examScriptsService.updateScriptStatus(scriptId, {
      ...body,
      changedBy: body.changedBy ?? userId ?? 'system',
      status: body.status ?? ScriptStatus.Created,
    });
  }

  @Post(':scriptId/emergency-flag')
  @ApiBody({ type: EmergencyFlagBody })
  emergencyFlag(@Param('scriptId') scriptId: string, @Body() body: EmergencyFlagBody) {
    return this.examScriptsService.emergencyFlag(scriptId, body.reason);
  }
}
