import { Module } from '@nestjs/common';
import { PropertyController } from './property.controller';
import { PropertyService } from './property.service';
import { PrismaService } from '../prisma/prisma.service';
import { PhotoController } from './photo.controller';
import { PhotoService } from './photo.service';
import { S3Module } from '../s3/s3.module';
import { StepFunctionsModule } from '../step-functions/step-functions.module';

@Module({
  imports: [S3Module, StepFunctionsModule],
  controllers: [PropertyController, PhotoController],
  providers: [PropertyService, PrismaService, PhotoService],
})
export class PropertyModule {}
