import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('retention_policies')
export class RetentionPolicy {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  policy_id!: string;

  @Index('ix_retention_policies_tenant_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 64, nullable: true })
  campaign_id?: string | null;

  @Column({ type: 'integer', default: 30 })
  audio_days!: number;

  @Column({ type: 'integer', default: 180 })
  transcript_days!: number;

  @Column({ type: 'boolean', default: true })
  auto_delete_enabled!: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  last_run_at?: Date | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

