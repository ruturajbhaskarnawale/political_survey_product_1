import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CampaignCreateDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  campaign_id?: string;

  @ApiProperty({ example: 'Ward 45 Civic Survey' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiPropertyOptional({ example: 'Ward 45' })
  @IsOptional()
  @IsString()
  target_area?: string;

  @ApiPropertyOptional()
  @IsOptional()
  survey_template?: Record<string, any>;
}

export class CampaignResponseDto {
  @ApiProperty()
  campaign_id!: string;

  @ApiProperty()
  tenant_id!: string;

  @ApiProperty()
  name!: string;

  @ApiPropertyOptional()
  target_area?: string | null;

  @ApiPropertyOptional()
  survey_template?: Record<string, any> | null;
}

