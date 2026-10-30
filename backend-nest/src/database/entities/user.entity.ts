import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  Unique,
  Index,
} from 'typeorm';
import { UserRole } from '../../common/enums/user-role.enum';

@Entity('users')
@Unique('uq_tenant_email', ['tenant_id', 'email'])
export class User {
  @PrimaryColumn({ type: 'varchar', length: 64 })
  user_id!: string;

  @Index('ix_users_tenant_id')
  @Column({ type: 'varchar', length: 64 })
  tenant_id!: string;

  @Column({ type: 'varchar', length: 255 })
  email!: string;

  @Column({ type: 'varchar', length: 255 })
  hashed_password!: string;

  @Column({ type: 'varchar', length: 255 })
  full_name!: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    enumName: 'user_role',
    default: UserRole.SURVEYOR,
  })
  role!: UserRole;

  @CreateDateColumn({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  created_at!: Date;

  @Column({ type: 'boolean', default: true })
  is_active!: boolean;
}

