import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('transcripts')
export class Transcript {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  transcript_id!: string;

  @Index('ix_transcripts_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_transcripts_survey_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  survey_id!: string;

  @Column({ type: 'varchar', length: 16 })
  language!: string;

  @Column({ type: 'text' })
  original_text!: string;

  @Column({ type: 'text', nullable: true })
  translated_text?: string | null;

  @Column({ type: 'text', nullable: true })
  redacted_text?: string | null;

  @Column({ type: 'jsonb' })
  segments!: Array<{
    start_ms: number;
    end_ms: number;
    text: string;
    speaker: string;
  }>;

  @Column({ type: 'varchar', length: 64 })
  model_name!: string;

  @Column({ type: 'varchar', length: 32 })
  model_version!: string;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

