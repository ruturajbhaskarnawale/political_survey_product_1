import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('campaigns')
export class Campaign {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  campaign_id!: string;

  @Index('ix_campaigns_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 255 })
  name!: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  target_area?: string | null;

  @Column({ type: 'jsonb', nullable: true })
  survey_template?: Record<string, any> | null;

  @Column({ type: 'varchar', length: 32, default: 'v1.0' })
  taxonomy_version!: string;

  @Column({ type: 'jsonb', nullable: true })
  custom_taxonomy?: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  glossary?: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  quotas?: Record<string, any> | null;

  @Column({ type: 'timestamptz', nullable: true })
  blackout_start?: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  blackout_end?: Date | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;
}

