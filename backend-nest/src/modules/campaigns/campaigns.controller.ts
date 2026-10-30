import { Controller, Get, Post, Body, UseGuards, HttpStatus, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

import { CampaignsService } from './campaigns.service';
import { CampaignCreateDto, CampaignResponseDto } from './dto/campaign.dto';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';
import { UserRole } from '../../common/enums/user-role.enum';

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('api/v1/campaigns')
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  @ApiOperation({ summary: 'List all campaigns in tenant' })
  @ApiResponse({ status: 200, type: [CampaignResponseDto] })
  async listCampaigns(@CurrentUser() user: UserContext): Promise<CampaignResponseDto[]> {
    return this.campaignsService.listCampaigns(user.tenant_id);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @Roles(UserRole.ADMIN, UserRole.SUPERVISOR)
  @ApiOperation({ summary: 'Create campaign (Supervisor/Admin only)' })
  @ApiResponse({ status: 201, type: CampaignResponseDto })
  @ApiResponse({ status: 403, description: 'Forbidden for surveyor' })
  async createCampaign(
    @CurrentUser() user: UserContext,
    @Body() dto: CampaignCreateDto,
  ): Promise<CampaignResponseDto> {
    return this.campaignsService.createCampaign(user.tenant_id, dto);
  }
}

