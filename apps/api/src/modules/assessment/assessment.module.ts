import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ModerationModule } from '../moderation/moderation.module';
import { AnonymizationService } from './anonymization.service';
import { AssessmentController } from './assessment.controller';
import { AssessmentRepository } from './assessment.repository';
import { AssessmentService } from './assessment.service';
import { AnonymousAccessGuard } from './guards/anonymous-access.guard';
import { MarkingAssignmentService } from './marking-assignment.service';

@Module({
  imports: [DatabaseModule, ModerationModule],
  controllers: [AssessmentController],
  providers: [AssessmentRepository, AssessmentService, AnonymizationService, MarkingAssignmentService, AnonymousAccessGuard],
  exports: [AssessmentService, AnonymizationService],
})
export class AssessmentModule {}
