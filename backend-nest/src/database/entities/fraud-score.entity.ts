import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('fraud_scores')
export class FraudScore {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  score_id!: string;

  @Index('ix_fraud_scores_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_fraud_scores_survey_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  survey_id!: string;

  @Column({ type: 'varchar', length: 16 })
  level!: string; // 'low', 'medium', 'high'

  @Column({ type: 'jsonb' })
  reasons!: string[];

  @Column({ type: 'varchar', length: 32, default: 'v1.0' })
  calibration_version!: string;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  computed_at!: Date;
}

