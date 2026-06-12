import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { RequirePermission } from '../security/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard';
import { PermissionsGuard } from '../security/guards/permissions.guard';
import { AttendanceService } from './attendance.service';
import { BulkAttendanceDto } from './dto/bulk-attendance.dto';
import { ManualAttendanceDto } from './dto/manual-attendance.dto';
import { ScanAttendanceDto } from './dto/scan-attendance.dto';

const auditActorFromRequest = (request: Request & { user?: { sub?: string; role?: string } }) => ({
  userId: request.user?.sub,
  userRole: request.user?.role,
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
});

@ApiTags('attendance')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post('scan/qr')
  @RequirePermission('attendance', 'create')
  scanQr(@Body() dto: ScanAttendanceDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.attendanceService.scanQR(dto.payload, dto.examinationId, dto.roomId, dto.scannedBy ?? request.user?.sub ?? 'system', auditActorFromRequest(request));
  }

  @Post('scan/barcode')
  @RequirePermission('attendance', 'create')
  scanBarcode(@Body() dto: ScanAttendanceDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.attendanceService.scanBarcode(dto.payload, dto.examinationId, dto.roomId, dto.scannedBy ?? request.user?.sub ?? 'system', auditActorFromRequest(request));
  }

  @Post('manual')
  @RequirePermission('attendance', 'update')
  markManual(@Body() dto: ManualAttendanceDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.attendanceService.markManual(
      dto.examNumber,
      dto.examinationId,
      dto.status,
      dto.notes,
      request.user?.sub ?? 'system',
      dto.roomId,
      auditActorFromRequest(request),
    );
  }

  @Post('bulk')
  @RequirePermission('attendance', 'update')
  bulkUpdate(@Body() dto: BulkAttendanceDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.attendanceService.bulkUpdateAttendance(
      dto.updates.map((update) => ({ ...update, markedBy: request.user?.sub ?? 'system' })),
      auditActorFromRequest(request),
    );
  }

  @Get('examinations/:examinationId')
  @RequirePermission('attendance', 'read')
  getExamAttendance(@Param('examinationId') examinationId: string) {
    return this.attendanceService.getExamAttendance(examinationId);
  }

  @Get('examinations/:examinationId/rooms/:roomId')
  @RequirePermission('attendance', 'read')
  getRoomAttendance(@Param('examinationId') examinationId: string, @Param('roomId') roomId: string) {
    return this.attendanceService.getRoomAttendance(examinationId, roomId);
  }

  @Get('students/:examNumber')
  @RequirePermission('attendance', 'read')
  getStudentAttendance(@Param('examNumber') examNumber: string, @Query('academicYear') academicYear: string) {
    return this.attendanceService.getStudentAttendance(examNumber, academicYear);
  }

  @Get('examinations/:examinationId/report')
  @RequirePermission('attendance', 'export')
  generateReport(@Param('examinationId') examinationId: string) {
    return this.attendanceService.generateAttendanceReport(examinationId);
  }
}
