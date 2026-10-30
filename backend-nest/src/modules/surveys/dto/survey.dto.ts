import { IsNotEmpty, IsOptional, IsString, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SurveyState } from '../../../common/enums/survey-state.enum';

export class ConsentCreateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  consent_id?: string;

  @ApiProperty({ example: 'v1.0' })
  @IsString()
  @IsNotEmpty()
  notice_version!: string;

  @ApiProperty({ example: 'mr' })
  @IsString()
  @IsNotEmpty()
  language!: string;

  @ApiProperty({ example: 'audio_affirmative' })
  @IsString()
  @IsNotEmpty()
  method!: string;

  @ApiPropertyOptional()
  @IsOptional()
  granted_at?: string;
}

export class GpsSampleDto {
  @ApiProperty({ example: 18.5204 })
  lat!: number;

  @ApiProperty({ example: 73.8567 })
  lng!: number;

  @ApiPropertyOptional({ example: 12.5 })
  @IsOptional()
  accuracy_m?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  is_mock?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  timestamp?: string;
}

export class EvidenceBundleCreateDto {
  @ApiPropertyOptional({ example: 'a1b2c3d4...' })
  @IsOptional()
  @IsString()
  audio_sha256?: string;

  @ApiPropertyOptional({ type: [GpsSampleDto] })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => GpsSampleDto)
  gps_samples?: GpsSampleDto[];

  @ApiPropertyOptional()
  @IsOptional()
  device_telemetry?: Record<string, any>;

  @ApiPropertyOptional()
  @IsOptional()
  session_events?: any[];
}

export class SurveyCreateDto {
  @ApiProperty({ example: 'srv-101' })
  @IsString()
  @IsNotEmpty()
  survey_id!: string;

  @ApiProperty({ example: 'cmp-001' })
  @IsString()
  @IsNotEmpty()
  campaign_id!: string;

  @ApiPropertyOptional({ example: 'dev-pixel-7' })
  @IsOptional()
  @IsString()
  device_id?: string;

  @ApiPropertyOptional({ example: '1.0.0' })
  @IsOptional()
  @IsString()
  app_version?: string;

  @ApiProperty({ type: ConsentCreateDto })
  @ValidateNested()
  @Type(() => ConsentCreateDto)
  consent!: ConsentCreateDto;

  @ApiProperty({ type: EvidenceBundleCreateDto })
  @ValidateNested()
  @Type(() => EvidenceBundleCreateDto)
  evidence!: EvidenceBundleCreateDto;
}

export class WithdrawalRequestDto {
  @ApiPropertyOptional({ example: 'Voter requested immediate data purge' })
  @IsOptional()
  @IsString()
  reason?: string;
}

export class SurveyResponseDto {
  @ApiProperty()
  survey_id!: string;

  @ApiProperty()
  tenant_id!: string;

  @ApiProperty()
  campaign_id!: string;

  @ApiProperty()
  surveyor_id!: string;

  @ApiProperty({ enum: SurveyState })
  state!: SurveyState;

  @ApiPropertyOptional()
  device_id?: string | null;

  @ApiPropertyOptional()
  app_version?: string | null;

  @ApiProperty()
  created_at!: Date;
}

export class AudioUploadReceiptDto {
  @ApiProperty()
  survey_id!: string;

  @ApiProperty()
  tenant_id!: string;

  @ApiProperty()
  sha256_hash!: string;

  @ApiProperty()
  file_size_bytes!: number;

  @ApiPropertyOptional()
  duration_seconds?: number | null;

  @ApiProperty()
  uploaded_at!: Date;

  @ApiProperty({ default: 'UPLOADED_VERIFIED' })
  status!: string;
}

