import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('consents')
export class Consent {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  consent_id!: string;

  @Index('ix_consents_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_consents_survey_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  survey_id!: string;

  @Column({ type: 'varchar', length: 32 })
  notice_version!: string;

  @Column({ type: 'varchar', length: 16 })
  language!: string;

  @Column({ type: 'varchar', length: 32 })
  method!: string; // 'tap' or 'verbal_yes'

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  granted_at!: Date;

  @Column({ type: 'timestamptz', nullable: true })
  withdrawn_at?: Date | null;
}

