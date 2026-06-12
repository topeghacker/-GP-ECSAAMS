import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { DatabaseModule } from '../database/database.module';
import { SecurityModule } from '../security/security.module';
import { BarcodeGenerator } from './barcode-generator';
import { PrintTemplateService } from './print-template';
import { QrBarcodeController } from './qr-barcode.controller';
import { QrBarcodeService } from './qr-barcode.service';
import { QrGenerator } from './qr-generator';

@Module({
  imports: [DatabaseModule, SecurityModule, AuditModule],
  controllers: [QrBarcodeController],
  providers: [QrBarcodeService, QrGenerator, BarcodeGenerator, PrintTemplateService],
  exports: [QrBarcodeService, QrGenerator],
})
export class QrBarcodeModule {}
