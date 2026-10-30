import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('audio_objects')
export class AudioObject {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  audio_id!: string;

  @Index('ix_audio_objects_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_audio_objects_survey_id', { unique: true })
  @Column({ type: 'varchar', length: 64, unique: true })
  survey_id!: string;

  @Column({ type: 'varchar', length: 512 })
  storage_path!: string;

  @Column({ type: 'varchar', length: 64 })
  sha256_hash!: string;

  @Column({ type: 'integer' })
  file_size_bytes!: number;

  @Column({ type: 'float', nullable: true })
  duration_seconds?: number | null;

  @Column({ type: 'varchar', length: 64, default: 'audio/wav' })
  mime_type!: string;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

