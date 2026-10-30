import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Survey } from '../../database/entities/survey.entity';
import { EvidenceBundle } from '../../database/entities/evidence-bundle.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { FraudSignal } from '../../database/entities/fraud-signal.entity';
import { FraudScore } from '../../database/entities/fraud-score.entity';
import { VerificationCallback } from '../../database/entities/verification-callback.entity';
import { Transcript } from '../../database/entities/transcript.entity';

import { FraudService } from './fraud.service';
import { CallbacksService } from './callbacks.service';
import { IntegrityController } from './integrity.controller';
import { PrivacyModule } from '../privacy/privacy.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Survey,
      EvidenceBundle,
      AudioObject,
      FraudSignal,
      FraudScore,
      VerificationCallback,
      Transcript,
    ]),
    PrivacyModule,
  ],
  controllers: [IntegrityController],
  providers: [FraudService, CallbacksService],
  exports: [FraudService, CallbacksService],
})
export class IntegrityModule {}

