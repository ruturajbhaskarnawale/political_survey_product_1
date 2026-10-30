import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'node:crypto';

import { Campaign } from '../../database/entities/campaign.entity';
import { Survey } from '../../database/entities/survey.entity';
import { Transcript } from '../../database/entities/transcript.entity';
import { FraudScore } from '../../database/entities/fraud-score.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';

@Injectable()
export class ExportService {
  constructor(
    @InjectRepository(Campaign)
    private readonly campaignRepository: Repository<Campaign>,
    @InjectRepository(Survey)
    private readonly surveyRepository: Repository<Survey>,
    @InjectRepository(Transcript)
    private readonly transcriptRepository: Repository<Transcript>,
    @InjectRepository(FraudScore)
    private readonly fraudScoreRepository: Repository<FraudScore>,
    @InjectRepository(AudioObject)
    private readonly audioRepository: Repository<AudioObject>,
  ) {}

  checkPublicationBlackout(campaign: Campaign): void {
    const now = new Date();
    if (campaign.blackout_start && campaign.blackout_end) {
      const start = new Date(campaign.blackout_start);
      const end = new Date(campaign.blackout_end);
      if (now >= start && now <= end) {
        throw new ForbiddenException(
          `Export blocked: Active election silent period / publication blackout in effect until ${end.toISOString()}.`,
        );
      }
    }
  }

  async generateExport(
    tenantId: string,
    campaignId: string,
    formatType: string = 'csv',
  ): Promise<{ content: string; mimeType: string; sha256Hash: string }> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: tenantId },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    // F17 Publication Guardrail
    this.checkPublicationBlackout(campaign);

    const surveys = await this.surveyRepository.find({
      where: { tenant_id: tenantId, campaign_id: campaignId },
    });

    const rows: Array<{
      survey: Survey;
      transcript: Transcript | null;
      fraudScore: FraudScore | null;
      audio: AudioObject | null;
    }> = [];

    for (const survey of surveys) {
      const transcript = await this.transcriptRepository.findOne({
        where: { survey_id: survey.survey_id, tenant_id: tenantId },
      });
      const fraudScore = await this.fraudScoreRepository.findOne({
        where: { survey_id: survey.survey_id, tenant_id: tenantId },
      });
      const audio = await this.audioRepository.findOne({
        where: { survey_id: survey.survey_id, tenant_id: tenantId },
      });
      rows.push({ survey, transcript, fraudScore, audio });
    }

    let content: string;
    let mimeType: string;

    const fmt = (formatType || 'csv').toLowerCase();

    if (fmt === 'csv') {
      const lines: string[] = [];
      lines.push('survey_id,created_at,booth_id,surveyor_id,audio_sha256,language,redacted_transcript,fraud_level,fraud_reasons');

      for (const { survey, transcript, fraudScore, audio } of rows) {
        const sid = survey.survey_id;
        const cat = survey.created_at ? new Date(survey.created_at).toISOString() : '';
        const bid = survey.booth_id || 'unassigned';
        const surId = survey.surveyor_id || '';
        const aHash = audio?.sha256_hash || '';
        const lang = transcript?.language || '';
        const text = (transcript?.redacted_text || transcript?.original_text || '').replace(/"/g, '""');
        const fLevel = fraudScore?.level || 'unscored';
        const fReasons = (fraudScore?.reasons || []).join(';');

        lines.push(`"${sid}","${cat}","${bid}","${surId}","${aHash}","${lang}","${text}","${fLevel}","${fReasons}"`);
      }
      content = lines.join('\r\n') + '\r\n';
      mimeType = 'text/csv';
    } else if (fmt === 'odk') {
      const odkRecords = rows.map(({ survey, transcript, fraudScore, audio }) => ({
        form_id: `campaign_${campaignId}`,
        instance_id: survey.survey_id,
        submission_time: survey.created_at ? new Date(survey.created_at).toISOString() : '',
        enumerator_id: survey.surveyor_id,
        geostamp: survey.booth_id || '',
        audio_attachment_hash: audio?.sha256_hash || null,
        audit_meta: {
          fraud_level: fraudScore?.level || 'unscored',
          language: transcript?.language || 'unknown',
        },
        survey_content: {
          transcript: transcript?.redacted_text || transcript?.original_text || null,
        },
      }));
      content = JSON.stringify({ odk_submissions: odkRecords }, null, 2);
      mimeType = 'application/json';
    } else {
      // Standard JSON
      const jsonRecords = rows.map(({ survey, transcript, fraudScore, audio }) => ({
        survey_id: survey.survey_id,
        created_at: survey.created_at ? new Date(survey.created_at).toISOString() : '',
        booth_id: survey.booth_id,
        surveyor_id: survey.surveyor_id,
        state: survey.state,
        audio_sha256: audio?.sha256_hash || null,
        transcript: {
          language: transcript?.language || null,
          text: transcript?.redacted_text || transcript?.original_text || null,
        },
        fraud: {
          level: fraudScore?.level || 'unscored',
          reasons: fraudScore?.reasons || [],
        },
      }));
      content = JSON.stringify({ campaign_id: campaignId, surveys: jsonRecords }, null, 2);
      mimeType = 'application/json';
    }

    const sha256Hash = crypto.createHash('sha256').update(Buffer.from(content, 'utf-8')).digest('hex');
    return { content, mimeType, sha256Hash };
  }
}

