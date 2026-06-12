import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AiGatewayModule } from './modules/ai-gateway/ai-gateway.module';
import { AssessmentModule } from './modules/assessment/assessment.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { DatabaseModule } from './modules/database/database.module';
import { ExamScriptsModule } from './modules/exam-scripts/exam-scripts.module';
import { ModerationModule } from './modules/moderation/moderation.module';
import { QrBarcodeModule } from './modules/qr-barcode/qr-barcode.module';
import { RoomsModule } from './modules/rooms/rooms.module';
import { SeatingModule } from './modules/seating/seating.module';
import { SecurityModule } from './modules/security/security.module';

const databaseEnabled = process.env.SKIP_DATABASE !== 'true';
const optionalInfrastructureModules = databaseEnabled ? [DatabaseModule] : [];
const optionalFeatureModules = databaseEnabled
  ? [ExamScriptsModule, ModerationModule, AssessmentModule, RoomsModule, SeatingModule, QrBarcodeModule, AttendanceModule]
  : [];

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      expandVariables: true,
    }),
    ...optionalInfrastructureModules,
    SecurityModule,
    AiGatewayModule,
    ...optionalFeatureModules,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
