import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';

import { Campaign } from '../../database/entities/campaign.entity';
import { CampaignCreateDto } from './dto/campaign.dto';

@Injectable()
export class CampaignsService implements OnModuleInit {
  constructor(
    @InjectRepository(Campaign)
    private readonly campaignRepository: Repository<Campaign>,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      const existing = await this.campaignRepository.findOne({
        where: { campaign_id: 'camp-alpha-1', tenant_id: 'tenant-alpha' },
      });
      if (!existing) {
        const defaultQuotas: Record<string, number> = {};
        for (let i = 1; i <= 20; i++) {
          defaultQuotas[`Booth ${i}`] = 100;
        }
        const c = this.campaignRepository.create({
          campaign_id: 'camp-alpha-1',
          tenant_id: 'tenant-alpha',
          name: 'Maharashtra State Pilot 2026',
          target_area: 'Pune & Western Maharashtra',
          taxonomy_version: 'v1.0',
          quotas: defaultQuotas,
          is_active: true,
          created_at: new Date(),
        });
        await this.campaignRepository.save(c);
        console.log('[CampaignsService] Seeded default campaign: camp-alpha-1');
      }
    } catch (err) {
      console.error('[CampaignsService] Failed to seed default campaign:', err);
    }
  }

  async listCampaigns(tenantId: string): Promise<Campaign[]> {
    return this.campaignRepository.find({
      where: {
        tenant_id: tenantId,
        is_active: true,
      },
    });
  }

  async createCampaign(tenantId: string, dto: CampaignCreateDto): Promise<Campaign> {
    const campaign = this.campaignRepository.create({
      campaign_id: dto.campaign_id || uuidv4(),
      tenant_id: tenantId,
      name: dto.name,
      target_area: dto.target_area,
      survey_template: dto.survey_template,
      taxonomy_version: 'v1.0',
      is_active: true,
    });
    return this.campaignRepository.save(campaign);
  }
}

