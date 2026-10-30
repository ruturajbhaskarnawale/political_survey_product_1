import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Survey } from '../../database/entities/survey.entity';
import { Consent } from '../../database/entities/consent.entity';
import { EvidenceBundle } from '../../database/entities/evidence-bundle.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { SurveysService } from './surveys.service';
import { SurveysController, SurveyorsController } from './surveys.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Survey, Consent, EvidenceBundle, AudioObject, AccessLog]),
    StorageModule,
  ],
  controllers: [SurveysController, SurveyorsController],
  providers: [SurveysService],
  exports: [SurveysService],
})
export class SurveysModule {}

