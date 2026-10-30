import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  UseGuards,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';
import { UserRole } from '../../common/enums/user-role.enum';
import { OversightService, ReviewCorrectionDto } from './oversight.service';

@ApiTags('Supervisor Review & Data Rights')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('api/v1/oversight')
export class OversightController {
  constructor(private readonly oversightService: OversightService) {}

  @Get('review-queue')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get supervisor review queue' })
  async getReviewQueue(@CurrentUser() user: UserContext): Promise<any[]> {
    return this.oversightService.getReviewQueue(user.tenant_id);
  }

  @Post('review/:classification_id/correct')
  @Roles(UserRole.SUPERVISOR, UserRole.ADMIN)
  @ApiOperation({ summary: 'Log supervisor correction with reviewer ID and reason' })
  async correctClassification(
    @CurrentUser() user: UserContext,
    @Param('classification_id') classificationId: string,
    @Body() dto: ReviewCorrectionDto,
  ): Promise<any> {
    return this.oversightService.correctClassification(
      user.tenant_id,
      user.user_id,
      classificationId,
      dto,
    );
  }

  @Post('retention/run-purge')
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: 'Automated retention purging (Admin only)' })
  async runRetentionPurge(@CurrentUser() user: UserContext): Promise<any> {
    return this.oversightService.runRetentionPurge(user.tenant_id, user.user_id);
  }
}

