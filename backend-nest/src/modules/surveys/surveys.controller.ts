import {
  Controller,
  Post,
  Put,
  Get,
  Param,
  Body,
  Query,
  Headers,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor } from '@nestjs/platform-express';

import { SurveysService } from './surveys.service';
import {
  SurveyCreateDto,
  SurveyResponseDto,
  AudioUploadReceiptDto,
  WithdrawalRequestDto,
} from './dto/survey.dto';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { UserContext } from '../../common/context/tenant-context.service';

@ApiTags('Surveys & Evidence')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('api/v1/surveys')
export class SurveysController {
  constructor(private readonly surveysService: SurveysService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create survey record with affirmative consent' })
  @ApiResponse({ status: 201, type: SurveyResponseDto })
  async createSurvey(
    @CurrentUser() user: UserContext,
    @Body() dto: SurveyCreateDto,
  ): Promise<SurveyResponseDto> {
    return this.surveysService.createSurvey(user, dto);
  }

  @Put(':survey_id/audio')
  @UseInterceptors(FileInterceptor('file'))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload tamper-evident audio recording' })
  @ApiResponse({ status: 200, type: AudioUploadReceiptDto })
  async uploadAudio(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
    @UploadedFile() file: Express.Multer.File,
    @Headers('x-content-sha256') xContentSha256?: string,
  ): Promise<AudioUploadReceiptDto> {
    return this.surveysService.uploadAudio(
      user,
      surveyId,
      file?.buffer || Buffer.alloc(0),
      file?.originalname,
      xContentSha256,
    );
  }

  @Get(':survey_id/clips/:segment_id')
  @ApiOperation({ summary: 'Generate signed URL for audio clip playback' })
  async getClipSignedUrl(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
    @Param('segment_id') segmentId: string,
  ): Promise<{ signed_url: string; expires_in_seconds: number }> {
    return this.surveysService.getClipSignedUrl(user, surveyId, segmentId);
  }

  @Get()
  @ApiOperation({ summary: 'List surveys with pagination & filters' })
  async getSurveys(
    @CurrentUser() user: UserContext,
    @Query('campaign_id') campaignId?: string,
    @Query('page') page?: string,
    @Query('page_size') pageSize?: string,
    @Query('booth_id') boothId?: string,
    @Query('risk_level') riskLevel?: string,
    @Query('review_status') reviewStatus?: string,
    @Query('language') language?: string,
  ) {
    return this.surveysService.listSurveys(
      user,
      campaignId,
      page ? parseInt(page, 10) : 1,
      pageSize ? parseInt(pageSize, 10) : 25,
      {
        booth_id: boothId,
        risk_level: riskLevel,
        review_status: reviewStatus,
        language: language,
      },
    );
  }

  @Get(':survey_id/detail')
  @ApiOperation({ summary: 'Get survey details and evidence' })
  async getSurveyDetail(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
  ) {
    return this.surveysService.getSurveyDetail(user, surveyId);
  }

  @Post(':survey_id/withdraw')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'One-tap DPDP consent withdrawal & physical audio purge' })
  async withdrawConsent(
    @CurrentUser() user: UserContext,
    @Param('survey_id') surveyId: string,
    @Body() dto: WithdrawalRequestDto,
  ): Promise<{ status: string; message: string }> {
    return this.surveysService.withdrawConsent(user, surveyId, dto);
  }
}

@ApiTags('Surveyors')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('api/v1/surveyors')
export class SurveyorsController {
  @Get()
  @ApiOperation({ summary: 'List field surveyors' })
  async listSurveyors(@CurrentUser() user: UserContext): Promise<any[]> {
    return [];
  }
}

