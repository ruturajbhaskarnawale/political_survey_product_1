import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('access_logs')
export class AccessLog {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  log_id!: string;

  @Index('ix_access_logs_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_access_logs_user_id')
  @Column({ type: 'varchar', length: 64 })
  user_id!: string;

  @Column({ type: 'varchar', length: 64 })
  resource_type!: string; // 'audio', 'transcript', 'export', 'survey'

  @Column({ type: 'varchar', length: 64 })
  resource_id!: string;

  @Column({ type: 'varchar', length: 64 })
  action!: string; // 'listen', 'export', 'view', 'correct', 'withdraw'

  @Column({ type: 'varchar', length: 255, nullable: true })
  reason?: string | null;

  @Column({ type: 'varchar', length: 64, nullable: true })
  ip_address?: string | null;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

