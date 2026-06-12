import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { DatabaseModule } from '../database/database.module';
import { SecurityModule } from '../security/security.module';
import { SeatingController } from './seating.controller';
import { OrToolsClient } from './or-tools-client';
import { SeatingRepository } from './seating.repository';
import { SeatingService } from './seating.service';

@Module({
  imports: [DatabaseModule, SecurityModule, AuditModule],
  controllers: [SeatingController],
  providers: [SeatingService, SeatingRepository, OrToolsClient],
  exports: [SeatingService],
})
export class SeatingModule {}
