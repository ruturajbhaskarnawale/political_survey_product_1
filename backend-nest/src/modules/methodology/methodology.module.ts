import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Campaign } from '../../database/entities/campaign.entity';
import { Survey } from '../../database/entities/survey.entity';
import { Classification } from '../../database/entities/classification.entity';
import { ReviewEvent } from '../../database/entities/review-event.entity';
import { Transcript } from '../../database/entities/transcript.entity';
import { FraudScore } from '../../database/entities/fraud-score.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { AccessLog } from '../../database/entities/access-log.entity';

import { StatisticsService } from './statistics.service';
import { ExportService } from './export.service';
import { MethodologyController } from './methodology.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Campaign,
      Survey,
      Classification,
      ReviewEvent,
      Transcript,
      FraudScore,
      AudioObject,
      AccessLog,
    ]),
  ],
  controllers: [MethodologyController],
  providers: [StatisticsService, ExportService],
  exports: [StatisticsService, ExportService],
})
export class MethodologyModule {}

