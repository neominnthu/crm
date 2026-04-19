import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, Index } from 'typeorm';
import { Tenant } from './tenant.entity';
import { Workflow } from './workflow.entity';

@Entity('workflow_executions')
@Index(['tenant', 'workflow', 'entity_id'])
export class WorkflowExecution {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Tenant, { nullable: false, onDelete: 'CASCADE' })
  tenant: Tenant;

  @ManyToOne(() => Workflow, { nullable: false, onDelete: 'CASCADE' })
  workflow: Workflow;

  @Column({ type: 'uuid' })
  entity_id: string;

  @CreateDateColumn()
  triggered_at: Date;

  @Column({ nullable: true })
  started_at?: Date;

  @Column({ nullable: true })
  completed_at?: Date;

  @Column({ length: 50, default: 'queued' })
  status: string;

  @Column({ type: 'text', nullable: true })
  error_message?: string;

  @Column({ type: 'simple-json', nullable: true })
  execution_log?: any[];
}
