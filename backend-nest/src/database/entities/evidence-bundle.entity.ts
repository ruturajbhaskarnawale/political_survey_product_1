import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('evidence_bundles')
export class EvidenceBundle {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  bundle_id!: string;

  @Index('ix_evidence_bundles_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_evidence_bundles_survey_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  survey_id!: string;

  @Column({ type: 'varchar', length: 64 })
  audio_sha256!: string;

  @Column({ type: 'jsonb' })
  gps_samples!: Array<{
    lat: number;
    lng: number;
    accuracy_m: number;
    is_mock: boolean;
    timestamp: string;
  }>;

  @Column({ type: 'jsonb', nullable: true })
  device_telemetry?: Record<string, any> | null;

  @Column({ type: 'jsonb', nullable: true })
  session_events?: Record<string, any> | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

