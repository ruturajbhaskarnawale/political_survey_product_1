import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  NotFoundException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';
import { UserRole } from '../../common/enums/user-role.enum';
import { FraudService } from './fraud.service';
import { CallbacksService } from './callbacks.service';
import { PrivacyService } from '../privacy/privacy.service';
import { Transcript } from '../../database/entities/transcript.entity';

@ApiTags('Integrity & Privacy Tooling')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('api/v1/integrity')
export class IntegrityController {
  constructor(
    private readonly fraudService: FraudService,
    private readonly callbacksService: CallbacksService,
    private readonly privacyService: PrivacyService,
    @InjectRepository(Transcript)
    private readonly transcriptRepository: Repository<Transcript>,
  ) {}

  @Post('surveys/:survey_id/fraud-evaluate')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Run multi-signal fraud evaluation' })
  async evaluateFraud(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ): Promise<any> {
    const res = await this.fraudService.evaluateSurvey(user.tenant_id, surveyId);
    return {
      survey_id: surveyId,
      level: res.level,
      composite_score: res.composite_score,
      signals: res.signals,
      reasons: res.reasons,
    };
  }

  @Get('surveys/:survey_id/fraud-score')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get fraud score (Restricted from surveyors)' })
  async getFraudScore(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ): Promise<any> {
    const score = await this.fraudService.getFraudScore(user.tenant_id, surveyId);
    return {
      survey_id: score.survey_id,
      level: score.level,
      reasons: score.reasons,
      calibration_version: score.calibration_version,
      computed_at: score.computed_at.toISOString(),
    };
  }

  @Get('fraud-clusters')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get acoustic and anomaly clusters' })
  async getFraudClusters(
    @CurrentUser() user: UserContext,
    @Query('campaign_id') campaignId?: string,
  ): Promise<any[]> {
    return this.fraudService.getAnomalyClusters(user.tenant_id, campaignId);
  }

  @Post('callbacks/sample')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Generate stratified verification callback sample' })
  async generateCallbackSample(
    @CurrentUser() user: UserContext,
    @Body() body: { campaign_id: string; sample_percentage?: number },
  ): Promise<any> {
    const callbacks = await this.callbacksService.generateStratifiedSample(
      user.tenant_id,
      body.campaign_id,
      body.sample_percentage ?? 0.1,
    );
    return {
      campaign_id: body.campaign_id,
      sampled_count: callbacks.length,
      callbacks: callbacks.map((c) => ({
        callback_id: c.callback_id,
        survey_id: c.survey_id,
        status: c.status,
        sampling_reason: c.sampling_reason,
      })),
    };
  }

  @Get('callbacks')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'List verification callbacks' })
  async listCallbacks(@CurrentUser() user: UserContext): Promise<any[]> {
    const list = await this.callbacksService.listCallbacks(user.tenant_id);
    return list.map((c) => ({
      callback_id: c.callback_id,
      survey_id: c.survey_id,
      status: c.status,
      sampling_reason: c.sampling_reason,
      outcome_notes: c.outcome_notes,
      completed_at: c.completed_at ? c.completed_at.toISOString() : null,
    }));
  }

  @Post('callbacks/:callback_id/outcome')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Log verification callback outcome' })
  async logCallbackOutcome(
    @CurrentUser() user: UserContext,
    @Param('callback_id') callbackId: string,
    @Body() body: { status: string; notes?: string },
  ): Promise<any> {
    const updated = await this.callbacksService.logOutcome(
      user.tenant_id,
      callbackId,
      user.user_id,
      body.status,
      body.notes,
    );
    return {
      callback_id: updated.callback_id,
      status: updated.status,
      outcome_notes: updated.outcome_notes,
      completed_at: updated.completed_at ? updated.completed_at.toISOString() : null,
    };
  }

  @Post('surveys/:survey_id/redact-pii')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Redact direct personal identifiers from speech transcript' })
  async redactTranscript(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ): Promise<any> {
    const tr = await this.transcriptRepository.findOne({
      where: { survey_id: surveyId, tenant_id: user.tenant_id },
    });
    if (!tr) {
      throw new NotFoundException(`Transcript for survey ${surveyId} not found`);
    }

    const { redactedText, log } = this.privacyService.redactText(tr.original_text);
    const redactedSegments = this.privacyService.redactSegments(tr.segments || []);

    tr.redacted_text = redactedText;
    tr.segments = redactedSegments as any;
    await this.transcriptRepository.save(tr);

    return {
      survey_id: surveyId,
      original_length: tr.original_text.length,
      redacted_length: redactedText.length,
      redaction_count: log.length,
      redacted_text: redactedText,
    };
  }
}

