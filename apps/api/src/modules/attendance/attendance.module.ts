import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { DatabaseModule } from '../database/database.module';
import { QrBarcodeModule } from '../qr-barcode/qr-barcode.module';
import { SecurityModule } from '../security/security.module';
import { AttendanceController } from './attendance.controller';
import { AttendanceRepository } from './attendance.repository';
import { AttendanceService } from './attendance.service';
import { BarcodeScanner } from './barcode-scanner';
import { QrScanner } from './qr-scanner';

@Module({
  imports: [DatabaseModule, SecurityModule, AuditModule, QrBarcodeModule],
  controllers: [AttendanceController],
  providers: [AttendanceService, AttendanceRepository, QrScanner, BarcodeScanner],
  exports: [AttendanceService],
})
export class AttendanceModule {}
