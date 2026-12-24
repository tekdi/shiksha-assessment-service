import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { AttemptsController } from './attempts.controller';
import { InternalUserResultController } from './internal-user-result.controller';
import { AttemptsService } from './attempts.service';
import { SubmitEmailHelper } from './helpers/submit-email.helper';
import { TestAttempt } from '../tests/entities/test-attempt.entity';
import { TestUserAnswer } from '../tests/entities/test-user-answer.entity';
import { Test } from '../tests/entities/test.entity';
import { TestQuestion } from '../tests/entities/test-question.entity';
import { TestRule } from '../tests/entities/test-rule.entity';
import { TestSection } from '../tests/entities/test-section.entity';
import { Question } from '../questions/entities/question.entity';
import { QuestionOption } from '../questions/entities/question-option.entity';
import { OptionQuestion } from '../questions/entities/option-question.entity';
import { PluginModule } from '../plugins/plugin.module';
import { TestsModule } from '../tests/tests.module';
import { AiFeedbackModule } from '../ai-feedback/ai-feedback.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TestAttempt,
      TestUserAnswer,
      Test,
      TestQuestion,
      TestRule,
      TestSection,
      Question,
      QuestionOption,
      OptionQuestion,
    ]),
    ConfigModule,
    PluginModule,
    TestsModule,
    AiFeedbackModule,
  ],
  controllers: [AttemptsController, InternalUserResultController],
  providers: [AttemptsService, SubmitEmailHelper],
  exports: [AttemptsService],
})
export class AttemptsModule {} 