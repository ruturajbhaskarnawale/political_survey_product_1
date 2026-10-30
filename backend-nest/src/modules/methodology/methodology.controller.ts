import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Res,
  UseGuards,
  NotFoundException,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';
import { UserRole } from '../../common/enums/user-role.enum';
import { StatisticsService } from './statistics.service';
import { ExportService } from './export.service';
import { Campaign } from '../../database/entities/campaign.entity';
import { AccessLog } from '../../database/entities/access-log.entity';
import { v4 as uuidv4 } from 'uuid';

@ApiTags('Survey Methodology & Governance')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('api/v1/methodology')
export class MethodologyController {
  constructor(
    private readonly statisticsService: StatisticsService,
    private readonly exportService: ExportService,
    @InjectRepository(Campaign)
    private readonly campaignRepository: Repository<Campaign>,
    @InjectRepository(AccessLog)
    private readonly accessLogRepository: Repository<AccessLog>,
  ) {}

  @Get('accuracy-metrics')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST)
  @ApiOperation({ summary: 'Get model accuracy metrics and latency benchmarks' })
  async getAccuracyMetrics(@CurrentUser() user: UserContext): Promise<any> {
    return this.statisticsService.computeAccuracyMetrics(user.tenant_id);
  }

  @Post('campaigns/:campaign_id/glossary')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update campaign vernacular glossary' })
  async updateGlossary(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
    @Body() body: { terms: Record<string, string> },
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    campaign.glossary = body.terms;
    await this.campaignRepository.save(campaign);

    return {
      campaign_id: campaignId,
      glossary_terms_count: Object.keys(body.terms).length,
      terms: body.terms,
    };
  }

  @Get('campaigns/:campaign_id/glossary')
  @ApiOperation({ summary: 'Get campaign vernacular glossary' })
  async getGlossary(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return {
      campaign_id: campaignId,
      glossary: campaign.glossary || {},
    };
  }

  @Post('campaigns/:campaign_id/taxonomy')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update versioned civic issue taxonomy' })
  async updateTaxonomy(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
    @Body() body: { taxonomy_version: string; categories: string[] },
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    campaign.taxonomy_version = body.taxonomy_version;
    campaign.custom_taxonomy = body.categories;
    await this.campaignRepository.save(campaign);

    return {
      campaign_id: campaignId,
      taxonomy_version: campaign.taxonomy_version,
      categories: campaign.custom_taxonomy,
    };
  }

  @Get('campaigns/:campaign_id/taxonomy')
  @ApiOperation({ summary: 'Get current issue taxonomy' })
  async getTaxonomy(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    return {
      campaign_id: campaignId,
      taxonomy_version: campaign.taxonomy_version,
      categories: campaign.custom_taxonomy || [
        'Roads',
        'Water Supply',
        'Electricity',
        'Sanitation',
        'Healthcare',
        'Education',
      ],
    };
  }

  @Post('campaigns/:campaign_id/quotas')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Configure booth/ward sampling quotas' })
  async setQuotas(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
    @Body() body: { quotas: Record<string, number> },
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    campaign.quotas = body.quotas;
    await this.campaignRepository.save(campaign);

    return {
      campaign_id: campaignId,
      quotas: campaign.quotas,
    };
  }

  @Get('campaigns/:campaign_id/sampling-analysis')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST)
  @ApiOperation({ summary: 'Get sampling quota and statistical weighting analysis' })
  async getSamplingAnalysis(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
  ): Promise<any> {
    return this.statisticsService.computeSamplingAnalysis(user.tenant_id, campaignId);
  }

  @Post('campaigns/:campaign_id/blackout')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Set publication blackout window (election silent period)' })
  async setBlackout(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
    @Body() body: { blackout_start?: string; blackout_end?: string },
  ): Promise<any> {
    const campaign = await this.campaignRepository.findOne({
      where: { campaign_id: campaignId, tenant_id: user.tenant_id },
    });
    if (!campaign) {
      throw new NotFoundException(`Campaign ${campaignId} not found`);
    }

    campaign.blackout_start = body.blackout_start ? new Date(body.blackout_start) : null;
    campaign.blackout_end = body.blackout_end ? new Date(body.blackout_end) : null;
    await this.campaignRepository.save(campaign);

    return {
      campaign_id: campaignId,
      blackout_start: campaign.blackout_start ? campaign.blackout_start.toISOString() : null,
      blackout_end: campaign.blackout_end ? campaign.blackout_end.toISOString() : null,
    };
  }

  @Get('campaigns/:campaign_id/export')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN, UserRole.ANALYST)
  @ApiOperation({ summary: 'Export survey data with SHA-256 manifest (Blocked during blackout)' })
  async exportCampaign(
    @CurrentUser() user: UserContext,
    @Param('campaign_id') campaignId: string,
    @Query('format') format: string = 'csv',
    @Res() res: Response,
  ): Promise<void> {
    const { content, mimeType, sha256Hash } = await this.exportService.generateExport(
      user.tenant_id,
      campaignId,
      format,
    );

    const log = this.accessLogRepository.create({
      log_id: `log_${campaignId.slice(0, 8)}_${uuidv4().replace(/-/g, '').slice(0, 12)}`,
      tenant_id: user.tenant_id,
      user_id: user.user_id,
      resource_type: 'campaign_data',
      resource_id: campaignId,
      action: 'export',
      reason: `Export format: ${format}, SHA256: ${sha256Hash}`,
      created_at: new Date(),
    });
    await this.accessLogRepository.save(log);

    const ext = format.toLowerCase() === 'csv' ? 'csv' : 'json';
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Disposition', `attachment; filename=survey_export_${campaignId}.${ext}`);
    res.setHeader('X-Export-SHA256', sha256Hash);
    res.send(content);
  }
}

