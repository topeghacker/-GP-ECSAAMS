import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { ExamScriptsController } from './exam-scripts.controller';
import { ExamScriptsRepository } from './exam-scripts.repository';
import { ExamScriptsService } from './exam-scripts.service';

@Module({
  imports: [DatabaseModule],
  controllers: [ExamScriptsController],
  providers: [ExamScriptsRepository, ExamScriptsService],
  exports: [ExamScriptsRepository, ExamScriptsService],
})
export class ExamScriptsModule {}
