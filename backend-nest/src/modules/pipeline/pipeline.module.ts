import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Survey } from '../../database/entities/survey.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { Transcript } from '../../database/entities/transcript.entity';
import { Classification } from '../../database/entities/classification.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { PipelineService } from './pipeline.service';
import { PipelineController } from './pipeline.controller';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Survey, AudioObject, Transcript, Classification, AccessLog]),
    StorageModule,
  ],
  controllers: [PipelineController],
  providers: [PipelineService],
  exports: [PipelineService],
})
export class PipelineModule {}

