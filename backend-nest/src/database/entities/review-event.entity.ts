import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('review_events')
export class ReviewEvent {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  event_id!: string;

  @Index('ix_review_events_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Index('ix_review_events_survey_id')
  @Column({ type: 'varchar', length: 64 })
  survey_id!: string;

  @Index('ix_review_events_reviewer_id')
  @Column({ type: 'varchar', length: 64 })
  reviewer_id!: string;

  @Column({ type: 'varchar', length: 128 })
  field_changed!: string;

  @Column({ type: 'text', nullable: true })
  old_value?: string | null;

  @Column({ type: 'text' })
  new_value!: string;

  @Column({ type: 'text' })
  reason!: string;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;
}

