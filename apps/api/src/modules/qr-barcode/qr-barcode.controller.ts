import { Body, Controller, Get, Param, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { RequirePermission } from '../security/decorators/require-permission.decorator';
import { JwtAuthGuard } from '../security/guards/jwt-auth.guard';
import { PermissionsGuard } from '../security/guards/permissions.guard';
import { BatchGenerateBarcodeDto, BatchGenerateStudentQrDto, GeneratePrintTemplateDto } from './dto/batch-generate.dto';
import { GenerateBarcodeDto } from './dto/generate-barcode.dto';
import { QrBarcodeService } from './qr-barcode.service';

const auditActorFromRequest = (request: Request & { user?: { sub?: string; role?: string } }) => ({
  userId: request.user?.sub,
  userRole: request.user?.role,
  ipAddress: request.ip,
  userAgent: request.headers['user-agent'],
});

@ApiTags('qr-barcode')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller('qr-barcode')
export class QrBarcodeController {
  constructor(private readonly qrBarcodeService: QrBarcodeService) {}

  @Get('students/:studentId/qr')
  @RequirePermission('students', 'generate')
  @ApiOperation({ summary: 'Generate encrypted student QR code' })
  generateStudentQr(@Param('studentId') studentId: string, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.qrBarcodeService.generateStudentQR(studentId, auditActorFromRequest(request));
  }

  @Get('scripts/:scriptId/qr')
  @RequirePermission('examScripts', 'generate')
  generateScriptQr(@Param('scriptId') scriptId: string, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.qrBarcodeService.generateScriptQR(scriptId, auditActorFromRequest(request));
  }

  @Post('barcodes')
  @RequirePermission('examScripts', 'generate')
  generateBarcode(@Body() dto: GenerateBarcodeDto, @Req() request: Request & { user?: { sub?: string; role?: string } }) {
    return this.qrBarcodeService.generateCode128Barcode(dto.data, dto.label, auditActorFromRequest(request));
  }

  @Post('students/batch-qr')
  @RequirePermission('students', 'generate')
  async batchQr(
    @Body() dto: BatchGenerateStudentQrDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
    @Res() response: Response,
  ) {
    const result = await this.qrBarcodeService.batchGenerateStudentQRs(dto.studentIds, auditActorFromRequest(request));
    response.setHeader('Content-Type', 'application/zip');
    response.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    response.send(result.zip);
  }

  @Post('barcodes/batch')
  @RequirePermission('examScripts', 'generate')
  async batchBarcodes(
    @Body() dto: BatchGenerateBarcodeDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
    @Res() response: Response,
  ) {
    const result = await this.qrBarcodeService.batchGenerateBarcodes(dto.entities, auditActorFromRequest(request));
    response.setHeader('Content-Type', 'application/zip');
    response.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    response.send(result.zip);
  }

  @Post('print-template')
  @RequirePermission('students', 'export')
  async printTemplate(
    @Body() dto: GeneratePrintTemplateDto,
    @Req() request: Request & { user?: { sub?: string; role?: string } },
    @Res() response: Response,
  ) {
    const result = await this.qrBarcodeService.generatePrintTemplate(dto.studentIds, dto.template, auditActorFromRequest(request));
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    response.send(result.pdf);
  }
}
