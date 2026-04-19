import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { MetadataEntity } from './metadata-entity.entity';

@Entity('metadata_fields')
@Unique(['entity_id', 'name'])
export class MetadataField {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  entity_id: string;

  @ManyToOne(() => MetadataEntity, entity => entity.fields, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'entity_id' })
  entity: MetadataEntity;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 50 })
  type: string; // string, number, date, boolean, jsonb, etc.

  @Column({ default: false })
  required: boolean;

  @Column({ type: 'simple-json', nullable: true })
  default_value: any;

  @Column({ type: 'simple-json', nullable: true })
  validation_rules: any; // e.g., { min: 0, max: 100 }

  @Column({ type: 'integer', default: 0 })
  display_order: number;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: false })
  is_custom: boolean;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}