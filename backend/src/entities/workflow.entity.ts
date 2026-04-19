import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Tenant } from './tenant.entity';

@Entity('workflows')
export class Workflow {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { nullable: false, onDelete: 'CASCADE' })
  tenant: Tenant;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ length: 255 })
  entity_type: string;

  @Column({ length: 50 })
  trigger_type: string;

  @Column({ type: 'simple-json', nullable: true })
  trigger_config?: Record<string, any>;

  @Column({ type: 'simple-json', nullable: true })
  conditions?: any[];

  @Column({ type: 'simple-json', nullable: true })
  actions?: any[];

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: 0 })
  priority: number;

  @Column({ length: 50, default: 'continue' })
  error_handling: string;

  @Column({ default: 3 })
  max_retries: number;

  @Column({ type: 'uuid', nullable: true })
  created_by?: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
