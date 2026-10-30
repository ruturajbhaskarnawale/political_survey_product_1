import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Classification } from '../../database/entities/classification.entity';
import { Survey } from '../../database/entities/survey.entity';
import { ReviewEvent } from '../../database/entities/review-event.entity';
import { RetentionPolicy } from '../../database/entities/retention-policy.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { SurveyState } from '../../common/enums/survey-state.enum';
import { StorageService } from '../storage/storage.service';

export interface ReviewCorrectionDto {
  field_changed: string;
  new_value: any;
  old_value?: any;
  reason: string;
}

@Injectable()
export class OversightService {
  constructor(
    @InjectRepository(Classification)
    private readonly classificationRepository: Repository<Classification>,
    @InjectRepository(Survey)
    private readonly surveyRepository: Repository<Survey>,
    @InjectRepository(ReviewEvent)
    private readonly reviewEventRepository: Repository<ReviewEvent>,
    @InjectRepository(RetentionPolicy)
    private readonly retentionPolicyRepository: Repository<RetentionPolicy>,
    @InjectRepository(AudioObject)
    private readonly audioRepository: Repository<AudioObject>,
    @InjectRepository(AccessLog)
    private readonly accessLogRepository: Repository<AccessLog>,
    private readonly storageService: StorageService,
  ) {}

  async getReviewQueue(tenantId: string): Promise<any[]> {
    const raw = await this.classificationRepository
      .createQueryBuilder('c')
      .innerJoin(Survey, 's', 's.survey_id = c.survey_id AND s.tenant_id = c.tenant_id')
      .where('c.tenant_id = :tenantId', { tenantId })
      .andWhere('s.state = :state', { state: SurveyState.PROCESSED })
      .andWhere('c.review_status IN (:...statuses)', { statuses: ['needs_review', 'pending'] })
      .orderBy('c.confidence', 'ASC')
      .select([
        'c.classification_id AS classification_id',
        'c.survey_id AS survey_id',
        'c.tenant_id AS tenant_id',
        'c.relevance AS relevance',
        'c.sentiment AS sentiment',
        'c.topic AS topic',
        'c.evidence_text AS evidence_text',
        'c.start_ms AS start_ms',
        'c.end_ms AS end_ms',
        'c.confidence AS confidence',
        'c.review_status AS review_status',
        'c.created_at AS created_at',
        's.surveyor_id AS surveyor_id',
      ])
      .getRawMany();

    return raw;
  }

  async correctClassification(
    tenantId: string,
    reviewerId: string,
    classificationId: string,
    dto: ReviewCorrectionDto,
  ): Promise<{ status: string; message: string; event_id: string }> {
    const classification = await this.classificationRepository.findOne({
      where: { classification_id: classificationId, tenant_id: tenantId },
    });
    if (!classification) {
      throw new NotFoundException('Classification record not found in tenant');
    }

    const event = this.reviewEventRepository.create({
      event_id: uuidv4(),
      tenant_id: tenantId,
      survey_id: classification.survey_id,
      reviewer_id: reviewerId,
      field_changed: dto.field_changed,
      old_value: dto.old_value !== undefined ? String(dto.old_value) : String((classification as any)[dto.field_changed] || ''),
      new_value: String(dto.new_value),
      reason: dto.reason,
      created_at: new Date(),
    });
    await this.reviewEventRepository.save(event);

    (classification as any)[dto.field_changed] = dto.new_value;
    classification.review_status = 'corrected';
    await this.classificationRepository.save(classification);

    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: tenantId,
      user_id: reviewerId,
      resource_type: 'classification',
      resource_id: classificationId,
      action: 'correct',
      reason: `Corrected ${dto.field_changed}: ${dto.reason}`,
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return {
      status: 'SUCCESS',
      message: 'Correction logged and applied',
      event_id: event.event_id,
    };
  }

  async runRetentionPurge(
    tenantId: string,
    userId: string,
  ): Promise<{ status: string; purged_audio_records: number; audio_retention_days: number }> {
    const policy = await this.retentionPolicyRepository.findOne({
      where: { tenant_id: tenantId },
    });
    const audioDays = policy?.audio_days ?? 30;
    const cutoffDate = new Date(Date.now() - audioDays * 24 * 60 * 60 * 1000);

    const expiredAudios = await this.audioRepository
      .createQueryBuilder('a')
      .where('a.tenant_id = :tenantId', { tenantId })
      .andWhere('a.created_at < :cutoff', { cutoff: cutoffDate })
      .getMany();

    let purgedCount = 0;
    for (const audio of expiredAudios) {
      await this.storageService.deleteAudio(audio.storage_path);
      await this.audioRepository.remove(audio);
      purgedCount++;
    }

    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: tenantId,
      user_id: userId,
      resource_type: 'retention',
      resource_id: tenantId,
      action: 'purge',
      reason: `Retention purge executed: ${purgedCount} audio files deleted (older than ${audioDays} days)`,
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return {
      status: 'SUCCESS',
      purged_audio_records: purgedCount,
      audio_retention_days: audioDays,
    };
  }
}

