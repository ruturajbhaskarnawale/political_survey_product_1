import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('classifications')
export class Classification {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  classification_id!: string;

  @Index('ix_classifications_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_classifications_survey_id')
  @Column({ type: 'varchar', length: 64 })
  survey_id!: string;

  @Column({ type: 'varchar', length: 32 })
  relevance!: string; // 'relevant', 'off_topic', 'uncertain'

  @Column({ type: 'varchar', length: 32 })
  sentiment!: string; // 'positive', 'neutral', 'negative'

  @Column({ type: 'varchar', length: 128 })
  topic!: string;

  @Column({ type: 'text' })
  evidence_text!: string;

  @Column({ type: 'integer' })
  start_ms!: number;

  @Column({ type: 'integer' })
  end_ms!: number;

  @Column({ type: 'float' })
  confidence!: number;

  @Column({ type: 'varchar', length: 64 })
  model_version!: string;

  @Column({ type: 'varchar', length: 32 })
  prompt_version!: string;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  review_status!: string; // 'pending', 'approved', 'corrected', 'rejected'

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

