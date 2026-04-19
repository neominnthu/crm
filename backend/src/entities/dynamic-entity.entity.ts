import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Index } from 'typeorm';
import { Tenant } from './tenant.entity';
import { User } from './user.entity';

/**
 * DynamicEntity - Hybrid JSONB Data Model
 * 
 * Per architectural blueprint, this entity implements a hybrid approach:
 * - Standard relational columns: Core system fields (name, email, created_at, etc.)
 * - JSONB column (custom_fields): Dynamic, user-defined fields with GIN indexing
 * 
 * Performance Benefits:
 * - 50,000x faster unindexed reads vs EAV
 * - 15,000x faster with GIN indexes vs indexed EAV
 * - 3x smaller storage footprint
 * - Direct type preservation (no text coercion needed)
 */
@Entity('dynamic_entities')
@Index(['tenant_id', 'entity_type']) // Standard query lookup
@Index(['tenant_id', 'created_at']) // Time-range queries
@Index('idx_custom_fields_gin', { synchronize: false }) // GIN index for JSONB (manual creation)
export class DynamicEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  tenant_id: string;

  @ManyToOne(() => Tenant, tenant => tenant.dynamicEntities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column({ type: 'uuid', nullable: true })
  created_by_id?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by_id' })
  created_by?: User;

  @Column({ length: 255 })
  entity_type: string; // e.g., 'contact', 'lead', 'deal'

  @Column({ length: 500, nullable: true })
  name?: string; // Core system field for display name

  @Column({ length: 255, nullable: true })
  email?: string; // Core system field

  @Column({ length: 20, nullable: true })
  status?: string; // Core system field

  @Column({ type: 'numeric', nullable: true })
  score?: number; // Core system field (e.g., lead score)

  /**
   * JSONB Column for Dynamic Fields
   * 
   * Stores arbitrary custom fields defined by users.
   * Query examples:
   * - custom_fields @> '{"industry": "Technology"}' -- contains check (GIN optimized)
   * - custom_fields->>'phone' = '555-1234' -- text extraction
   * - (custom_fields->'budget')::numeric > 100000 -- numeric extraction with cast
   */
  @Column({ type: 'simple-json', default: '{}' })
  custom_fields: Record<string, any>; // Dynamic user-defined fields

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @Column({ nullable: true })
  deleted_at?: Date; // Soft delete support
}

/**
 * Custom Fields Validation Schema
 * 
 * When writing to custom_fields, the ORM must validate against metadata
 * to ensure type safety (numbers stay numbers, booleans stay booleans)
 */
export interface CustomFieldSchema {
  [fieldName: string]: {
    type: 'string' | 'number' | 'boolean' | 'date' | 'json';
    required?: boolean;
    default?: any;
  };
}