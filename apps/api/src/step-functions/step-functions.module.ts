import { Module } from '@nestjs/common';
import { StepFunctionsService } from './step-functions.service';

@Module({
  providers: [StepFunctionsService],
  exports: [StepFunctionsService],
})
export class StepFunctionsModule {}
