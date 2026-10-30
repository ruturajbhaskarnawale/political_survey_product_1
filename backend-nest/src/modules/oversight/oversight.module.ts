import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Classification } from '../../database/entities/classification.entity';
import { Survey } from '../../database/entities/survey.entity';
import { ReviewEvent } from '../../database/entities/review-event.entity';
import { RetentionPolicy } from '../../database/entities/retention-policy.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { AccessLog } from '../../database/entities/access-log.entity';

import { OversightService } from './oversight.service';
import { OversightController } from './oversight.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Classification,
      Survey,
      ReviewEvent,
      RetentionPolicy,
      AudioObject,
      AccessLog,
    ]),
    StorageModule,
  ],
  controllers: [OversightController],
  providers: [OversightService],
  exports: [OversightService],
})
export class OversightModule {}

