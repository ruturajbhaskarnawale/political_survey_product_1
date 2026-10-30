import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';
import { SurveyState } from '../../common/enums/survey-state.enum';

@Entity('surveys')
export class Survey {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  survey_id!: string;

  @Index('ix_surveys_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_surveys_campaign_id')
  @Column({ type: 'varchar', length: 64 })
  campaign_id!: string;

  @Index('ix_surveys_surveyor_id')
  @Column({ type: 'varchar', length: 64 })
  surveyor_id!: string;

  @Index('ix_surveys_state')
  @Column({
    type: 'enum',
    enum: SurveyState,
    enumName: 'survey_state',
    default: SurveyState.DRAFT,
  })
  state!: SurveyState;

  @Index('ix_surveys_booth_id')
  @Column({ type: 'varchar', length: 64, nullable: true })
  booth_id?: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ward_id?: string | null;

  @Column({ type: 'jsonb', nullable: true })
  demographics?: Record<string, any> | null;

  @Column({ type: 'varchar', length: 128, nullable: true })
  device_id?: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  app_version?: string | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  uploaded_at?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  processed_at?: Date | null;
}

