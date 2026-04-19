import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, Index } from 'typeorm';
import { Tenant } from './tenant.entity';
import { User } from './user.entity';

@Entity('audit_logs')
@Index(['tenant', 'entity_type', 'entity_id'])
@Index(['tenant', 'user', 'created_at'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { nullable: false, onDelete: 'CASCADE' })
  tenant: Tenant;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  user: User;

  @Column({ length: 255 })
  entity_type: string;

  @Column({ type: 'uuid', nullable: true })
  entity_id?: string;

  @Column({ length: 50 })
  action: string;

  @Column({ type: 'simple-json', nullable: true })
  before_values?: Record<string, any>;

  @Column({ type: 'simple-json', nullable: true })
  after_values?: Record<string, any>;

  @Column({ type: 'simple-json', nullable: true })
  changed_fields?: string[];

  @Column({ type: 'text', nullable: true })
  comment?: string;

  @Column({ type: 'varchar', nullable: true })
  ip_address?: string;

  @Column({ type: 'text', nullable: true })
  user_agent?: string;

  @CreateDateColumn()
  created_at: Date;
}
