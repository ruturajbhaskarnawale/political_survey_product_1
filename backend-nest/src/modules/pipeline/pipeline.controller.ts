import { Controller, Post, Get, Param, UseGuards, HttpStatus, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';

import { PipelineService } from './pipeline.service';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';

@ApiTags('AI Pipeline & Results')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('api/v1/surveys')
export class PipelineController {
  constructor(private readonly pipelineService: PipelineService) {}

  @Post(':survey_id/process')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Trigger AI transcription and evidence-linking pipeline' })
  async processSurvey(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ): Promise<{ status: string; message: string }> {
    return this.pipelineService.processSurvey(user.tenant_id, surveyId);
  }

  @Get(':survey_id/results')
  @ApiOperation({ summary: 'Retrieve structured results with timestamped clips and classifications' })
  async getSurveyResults(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ): Promise<any> {
    return this.pipelineService.getSurveyResults(user.tenant_id, surveyId);
  }
}

