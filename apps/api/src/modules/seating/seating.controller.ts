import { Body, Controller, Get, Param, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RequirePermission } from '../security/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard';
import { PermissionsGuard } from '../security/guards/permissions.guard';
import { GenerateSeatingDto } from './dto/generate-seating.dto';
import { SeatingService } from './seating.service';

const auditActorFromRequest = (request: Request & { user?: { sub?: string; role?: string } }) => ({
  userId: request.user?.sub,
  userRole: request.user?.role,
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
});

@ApiTags('seating')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('seating')
export class SeatingController {
  constructor(private readonly seatingService: SeatingService) {}

  @Post('plans/:examinationId/generate')
  @RequirePermission('seatingPlans', 'generate')
  @ApiOperation({ summary: 'Generate seating plan using OR-Tools' })
  generate(
    @Param('examinationId') examinationId: string,
    @Body() dto: GenerateSeatingDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
  ) {
    return this.seatingService.generateSeatingPlan(examinationId, dto, auditActorFromRequest(request));
  }

  @Get('plans/:examinationId')
  @RequirePermission('seatingPlans', 'read')
  getPlan(@Param('examinationId') examinationId: string) {
    return this.seatingService.getSeatingPlan(examinationId);
  }

  @Post('plans/:examinationId/regenerate')
  @RequirePermission('seatingPlans', 'generate')
  regenerate(
    @Param('examinationId') examinationId: string,
    @Body() dto: GenerateSeatingDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
  ) {
    return this.seatingService.regeneratePlan(examinationId, dto, auditActorFromRequest(request));
  }

  @Get('plans/validate/:planId')
  @RequirePermission('seatingPlans', 'read')
  validate(@Param('planId') planId: string) {
    return this.seatingService.validatePlan(planId);
  }

  @Get('plans/:examinationId/occupancy-report')
  @RequirePermission('seatingPlans', 'read')
  occupancy(@Param('examinationId') examinationId: string) {
    return this.seatingService.getOccupancyReport(examinationId);
  }
}
