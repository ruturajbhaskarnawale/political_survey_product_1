import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Survey } from '../../database/entities/survey.entity';
import { FraudScore } from '../../database/entities/fraud-score.entity';
import { VerificationCallback } from '../../database/entities/verification-callback.entity';
import { SurveyState } from '../../common/enums/survey-state.enum';

function simpleHash(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  return Math.abs(hash);
}

@Injectable()
export class CallbacksService {
  constructor(
    @InjectRepository(Survey)
    private readonly surveyRepository: Repository<Survey>,
    @InjectRepository(FraudScore)
    private readonly scoreRepository: Repository<FraudScore>,
    @InjectRepository(VerificationCallback)
    private readonly callbackRepository: Repository<VerificationCallback>,
  ) {}

  async generateStratifiedSample(
    tenantId: string,
    campaignId: string,
    samplePercentage: number = 0.1,
  ): Promise<VerificationCallback[]> {
    const surveys = await this.surveyRepository
      .createQueryBuilder('s')
      .leftJoinAndSelect(FraudScore, 'fs', 'fs.survey_id = s.survey_id AND fs.tenant_id = s.tenant_id')
      .where('s.tenant_id = :tenantId', { tenantId })
      .andWhere('s.campaign_id = :campaignId', { campaignId })
      .andWhere('s.state != :withdrawn', { withdrawn: SurveyState.WITHDRAWN })
      .getRawAndEntities();

    const createdCallbacks: VerificationCallback[] = [];

    for (let i = 0; i < surveys.entities.length; i++) {
      const survey = surveys.entities[i];
      const raw = surveys.raw[i];

      // Check if callback already exists
      const existing = await this.callbackRepository.findOne({
        where: { tenant_id: tenantId, survey_id: survey.survey_id },
      });
      if (existing) {
        continue;
      }

      const fraudLevel = raw?.fs_level || 'low';
      let shouldSample = false;
      let reason = 'random_sample';

      if (fraudLevel === 'high') {
        shouldSample = true;
        reason = 'high_fraud_oversample';
      } else if (fraudLevel === 'medium') {
        shouldSample = true;
        reason = 'medium_fraud_oversample';
      } else {
        if (samplePercentage >= 1.0 || simpleHash(survey.survey_id) % 10 < Math.floor(samplePercentage * 10)) {
          shouldSample = true;
          reason = 'random_sample';
        }
      }

      if (shouldSample) {
        const cb = this.callbackRepository.create({
          callback_id: `cb_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
          tenant_id: tenantId,
          survey_id: survey.survey_id,
          status: 'pending',
          sampling_reason: reason,
        });
        await this.callbackRepository.save(cb);
        createdCallbacks.push(cb);
      }
    }

    return createdCallbacks;
  }

  async listCallbacks(tenantId: string): Promise<VerificationCallback[]> {
    return this.callbackRepository.find({
      where: { tenant_id: tenantId },
    });
  }

  async logOutcome(
    tenantId: string,
    callbackId: string,
    supervisorId: string,
    status: string,
    outcomeNotes?: string,
  ): Promise<VerificationCallback> {
    const cb = await this.callbackRepository.findOne({
      where: { callback_id: callbackId, tenant_id: tenantId },
    });
    if (!cb) {
      throw new NotFoundException(`Verification callback ${callbackId} not found in tenant`);
    }

    cb.status = status;
    cb.outcome_notes = outcomeNotes || null;
    cb.assigned_supervisor_id = supervisorId;
    cb.completed_at = new Date();

    return this.callbackRepository.save(cb);
  }
}
