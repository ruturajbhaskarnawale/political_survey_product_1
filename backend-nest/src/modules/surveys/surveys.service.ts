import {
  Injectable,
  NotFoundException,
  BadRequestException,
  PayloadTooLargeException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as crypto from 'node:crypto';
import { v4 as uuidv4 } from 'uuid';
import { ConfigService } from '@nestjs/config';

import { Survey } from '../../database/entities/survey.entity';
import { Consent } from '../../database/entities/consent.entity';
import { EvidenceBundle } from '../../database/entities/evidence-bundle.entity';
import { AudioObject } from '../../database/entities/audio-object.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { SurveyState } from '../../common/enums/survey-state.enum';
import { UserContext } from '../../common/context/tenant-context.service';
import { StorageService } from '../storage/storage.service';
import {
  SurveyCreateDto,
  SurveyResponseDto,
  AudioUploadReceiptDto,
  WithdrawalRequestDto,
} from './dto/survey.dto';

@Injectable()
export class SurveysService {
  private readonly maxAudioBytes: number;

  constructor(
    @InjectRepository(Survey)
    private readonly surveyRepository: Repository<Survey>,
    @InjectRepository(Consent)
    private readonly consentRepository: Repository<Consent>,
    @InjectRepository(EvidenceBundle)
    private readonly evidenceRepository: Repository<EvidenceBundle>,
    @InjectRepository(AudioObject)
    private readonly audioRepository: Repository<AudioObject>,
    @InjectRepository(AccessLog)
    private readonly accessLogRepository: Repository<AccessLog>,
    private readonly storageService: StorageService,
    private readonly configService: ConfigService,
  ) {
    this.maxAudioBytes = this.configService.get<number>('MAX_AUDIO_BYTES') || 25 * 1024 * 1024;
  }

  async createSurvey(user: UserContext, dto: SurveyCreateDto): Promise<SurveyResponseDto> {
    // 1. Idempotency check: if survey already exists for this tenant, return it
    const existing = await this.surveyRepository.findOne({
      where: {
        survey_id: dto.survey_id,
        tenant_id: user.tenant_id,
      },
    });
    if (existing) {
      return existing;
    }

    // 2. Consent Gate (DPDP Act 2023 / Rules 2025): Affirmative consent is mandatory
    if (!dto.consent || !dto.consent.notice_version || !dto.consent.language) {
      throw new BadRequestException(
        'Consent record mandatory under DPDP rules before survey capture can be initialized',
      );
    }

    // 3. Create Survey Record
    const newSurvey = this.surveyRepository.create({
      survey_id: dto.survey_id,
      tenant_id: user.tenant_id,
      campaign_id: dto.campaign_id,
      surveyor_id: user.user_id,
      state: SurveyState.QUEUED,
      device_id: dto.device_id,
      app_version: dto.app_version,
      created_at: new Date(),
    });
    await this.surveyRepository.save(newSurvey);

    // 4. Create Consent Record
    const consent = this.consentRepository.create({
      consent_id: dto.consent.consent_id || uuidv4(),
      tenant_id: user.tenant_id,
      survey_id: dto.survey_id,
      notice_version: dto.consent.notice_version,
      language: dto.consent.language,
      method: dto.consent.method,
      granted_at: dto.consent.granted_at ? new Date(dto.consent.granted_at) : new Date(),
    });
    await this.consentRepository.save(consent);

    // 5. Create Evidence Bundle
    const bundle = this.evidenceRepository.create({
      bundle_id: uuidv4(),
      tenant_id: user.tenant_id,
      survey_id: dto.survey_id,
      audio_sha256: dto.evidence.audio_sha256,
      gps_samples: dto.evidence.gps_samples || [],
      device_telemetry: dto.evidence.device_telemetry || {},
      session_events: dto.evidence.session_events || [],
      created_at: new Date(),
    });
    await this.evidenceRepository.save(bundle);

    return newSurvey;
  }

  async uploadAudio(
    user: UserContext,
    surveyId: string,
    fileBuffer: Buffer,
    originalFilename: string,
    xContentSha256?: string,
  ): Promise<AudioUploadReceiptDto> {
    // 1. Verify survey exists and belongs strictly to the caller's tenant
    const survey = await this.surveyRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (!survey) {
      throw new NotFoundException('Survey not found in tenant scope');
    }

    // 2. Enforce size limit
    if (fileBuffer.length > this.maxAudioBytes) {
      const maxMb = Math.floor(this.maxAudioBytes / (1024 * 1024));
      throw new PayloadTooLargeException(`Audio exceeds maximum permitted size of ${maxMb} MB`);
    }

    // 3. Magic-byte verification
    const detectedMime = this.storageService.validateAudioContent(fileBuffer);

    // 4. SHA-256 integrity verification
    const computedHash = crypto.createHash('sha256').update(fileBuffer).digest('hex');
    if (xContentSha256 && xContentSha256.toLowerCase() !== computedHash.toLowerCase()) {
      throw new BadRequestException(
        `Integrity check failed: Computed SHA-256 (${computedHash}) does not match header (${xContentSha256})`,
      );
    }

    // 5. Check against registered Evidence Bundle hash
    const bundle = await this.evidenceRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (bundle && bundle.audio_sha256 && bundle.audio_sha256.toLowerCase() !== computedHash.toLowerCase()) {
      throw new BadRequestException(
        'Integrity violation: Uploaded audio hash does not match pre-registered evidence bundle hash',
      );
    }

    // 6. Save in tenant-scoped storage
    const storagePath = await this.storageService.saveAudio(
      user.tenant_id,
      surveyId,
      fileBuffer,
      originalFilename || `${surveyId}.wav`,
    );

    // 7. Record AudioObject in database
    const audioObj = this.audioRepository.create({
      audio_id: uuidv4(),
      tenant_id: user.tenant_id,
      survey_id: surveyId,
      storage_path: storagePath,
      sha256_hash: computedHash,
      file_size_bytes: fileBuffer.length,
      mime_type: detectedMime,
      created_at: new Date(),
    });
    await this.audioRepository.save(audioObj);

    // 8. Update Survey state to UPLOADED
    survey.state = SurveyState.UPLOADED;
    survey.uploaded_at = new Date();
    await this.surveyRepository.save(survey);

    // 9. Audit log upload
    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: user.tenant_id,
      user_id: user.user_id,
      resource_type: 'audio',
      resource_id: surveyId,
      action: 'upload',
      reason: 'Field surveyor submitted verified audio recording',
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return {
      survey_id: surveyId,
      tenant_id: user.tenant_id,
      sha256_hash: computedHash,
      file_size_bytes: fileBuffer.length,
      duration_seconds: null,
      uploaded_at: survey.uploaded_at,
      status: 'UPLOADED_VERIFIED',
    };
  }

  async getClipSignedUrl(
    user: UserContext,
    surveyId: string,
    segmentId: string,
  ): Promise<{ signed_url: string; expires_in_seconds: number }> {
    const audio = await this.audioRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (!audio) {
      throw new NotFoundException('Audio resource not found in tenant scope');
    }

    const signedUrl = await this.storageService.generateSignedUrl(audio.storage_path, 300);

    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: user.tenant_id,
      user_id: user.user_id,
      resource_type: 'audio_clip',
      resource_id: `${surveyId}:${segmentId}`,
      action: 'listen',
      reason: 'Evidence clip playback requested by authorized user',
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return { signed_url: signedUrl, expires_in_seconds: 300 };
  }

  async withdrawConsent(
    user: UserContext,
    surveyId: string,
    dto: WithdrawalRequestDto,
  ): Promise<{ status: string; message: string }> {
    const survey = await this.surveyRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (!survey) {
      throw new NotFoundException('Survey not found in tenant scope');
    }

    // Update consent record
    const consent = await this.consentRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (consent) {
      consent.withdrawn_at = new Date();
      await this.consentRepository.save(consent);
    }

    // Purge physical audio
    const audio = await this.audioRepository.findOne({
      where: {
        survey_id: surveyId,
        tenant_id: user.tenant_id,
      },
    });
    if (audio) {
      await this.storageService.deleteAudio(audio.storage_path);
      await this.audioRepository.remove(audio);
    }

    // Transition survey state to WITHDRAWN
    survey.state = SurveyState.WITHDRAWN;
    await this.surveyRepository.save(survey);

    // Audit log withdrawal event
    const log = this.accessLogRepository.create({
      log_id: uuidv4(),
      tenant_id: user.tenant_id,
      user_id: user.user_id,
      resource_type: 'survey',
      resource_id: surveyId,
      action: 'withdraw',
      reason: dto?.reason || 'DPDP Consent Withdrawal',
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    return {
      status: 'SUCCESS',
      message: 'Consent withdrawn, audio purged, survey marked WITHDRAWN',
    };
  }

  async listSurveys(
    user: UserContext,
    campaignId?: string,
    page: number = 1,
    pageSize: number = 25,
    filter?: { booth_id?: string; risk_level?: string; review_status?: string; language?: string },
  ): Promise<{ items: any[]; total: number; page: number; page_size: number; total_pages: number }> {
    const where: any = { tenant_id: user.tenant_id };
    if (campaignId) where.campaign_id = campaignId;
    if (filter?.booth_id) where.booth_id = filter.booth_id;

    const [surveys, total] = await this.surveyRepository.findAndCount({
      where,
      skip: (page - 1) * pageSize,
      take: pageSize,
      order: { created_at: 'DESC' },
    });

    const items = await Promise.all(
      surveys.map(async (s) => {
        const consent = await this.consentRepository.findOne({
          where: { survey_id: s.survey_id, tenant_id: user.tenant_id },
        });
        return {
          survey_id: s.survey_id,
          campaign_id: s.campaign_id,
          surveyor_id: s.surveyor_id,
          surveyor_name: s.surveyor_id || 'Field Agent',
          booth_id: s.booth_id || 'NA',
          created_at: s.created_at ? s.created_at.toISOString() : new Date().toISOString(),
          duration_seconds: 0,
          language: consent?.language || 'mr',
          topics: [],
          sentiment: 'neutral',
          relevance: 'medium',
          confidence: 0,
          fraud_risk: 'low',
          review_status: s.state === SurveyState.WITHDRAWN ? 'disputed' : 'needs_review',
          has_consent: !!consent && !consent.withdrawn_at,
        };
      }),
    );

    return {
      items,
      total,
      page,
      page_size: pageSize,
      total_pages: Math.max(1, Math.ceil(total / pageSize)),
    };
  }

  async getSurveyDetail(user: UserContext, surveyId: string): Promise<any> {
    const survey = await this.surveyRepository.findOne({
      where: { survey_id: surveyId, tenant_id: user.tenant_id },
    });
    if (!survey) {
      throw new NotFoundException(`Survey ${surveyId} not found in tenant scope`);
    }
    const consent = await this.consentRepository.findOne({
      where: { survey_id: surveyId, tenant_id: user.tenant_id },
    });
    const bundle = await this.evidenceRepository.findOne({
      where: { survey_id: surveyId, tenant_id: user.tenant_id },
    });
    const audio = await this.audioRepository.findOne({
      where: { survey_id: surveyId, tenant_id: user.tenant_id },
    });

    return {
      survey_id: survey.survey_id,
      campaign_id: survey.campaign_id,
      surveyor_id: survey.surveyor_id,
      booth_id: survey.booth_id || 'NA',
      created_at: survey.created_at ? survey.created_at.toISOString() : new Date().toISOString(),
      language: consent?.language || 'mr',
      audio: {
        stream_url: audio ? `/api/v1/surveys/${surveyId}/clips/full` : '',
        duration_seconds: 0,
        sha256_hash: audio?.sha256_hash || bundle?.audio_sha256 || 'NA',
      },
      transcript_turns: [],
      telemetry: {
        latitude: bundle?.gps_samples?.[0]?.lat ?? 0,
        longitude: bundle?.gps_samples?.[0]?.lng ?? 0,
        accuracy_radius_meters: bundle?.gps_samples?.[0]?.accuracy_m ?? 0,
        device_model: survey.device_id || 'Android Handheld',
        app_version: survey.app_version || '1.0.0',
        is_mock_location: false,
      },
      consent: {
        consent_id: consent?.consent_id || 'NA',
        notice_version: consent?.notice_version || 'v2.1',
        has_recontact_consent: false,
        status: consent?.withdrawn_at ? 'WITHDRAWN' : 'ACTIVE',
      },
      fraud_reasons: [],
      review_history: [],
    };
  }
}
