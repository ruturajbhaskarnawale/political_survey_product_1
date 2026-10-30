import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('verification_callbacks')
export class VerificationCallback {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  callback_id!: string;

  @Index('ix_verification_callbacks_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_verification_callbacks_survey_id')
  @Column({ type: 'varchar', length: 64 })
  survey_id!: string;

  @Index('ix_verification_callbacks_assigned_supervisor_id')
  @Column({ type: 'varchar', length: 64, nullable: true })
  assigned_supervisor_id?: string | null;

  @Column({ type: 'varchar', length: 32, nullable: true })
  contact_phone?: string | null;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status!: string; // 'pending', 'confirmed', 'disputed_ghost', 'wrong_person', 'unreachable'

  @Column({ type: 'text', nullable: true })
  outcome_notes?: string | null;

  @Column({ type: 'varchar', length: 64 })
  sampling_reason!: string; // 'random_sample', 'high_fraud_oversample', 'supervisor_flag'

  @Column({ type: 'timestamptz', nullable: true })
  completed_at?: Date | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

