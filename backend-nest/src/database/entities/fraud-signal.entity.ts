import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('fraud_signals')
export class FraudSignal {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  signal_id!: string;

  @Index('ix_fraud_signals_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_fraud_signals_survey_id')
  @Column({ type: 'varchar', length: 64 })
  survey_id!: string;

  @Column({ type: 'varchar', length: 64 })
  signal_type!: string;

  @Column({ type: 'float' })
  value!: number;

  @Column({ type: 'float' })
  weight!: number;

  @Column({ type: 'text', nullable: true })
  reason?: string | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  computed_at!: Date;
}

