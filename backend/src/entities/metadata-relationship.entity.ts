import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { Tenant } from './tenant.entity';
import { MetadataEntity } from './metadata-entity.entity';

@Entity('metadata_relationships')
@Unique(['from_entity_id', 'to_entity_id', 'relationship_type'])
export class MetadataRelationship {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column('uuid')
  tenant_id: string;

  @ManyToOne(() => Tenant, tenant => tenant.metadataRelationships, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tenant_id' })
  tenant: Tenant;

  @Column('uuid')
  from_entity_id: string;

  @ManyToOne(() => MetadataEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'from_entity_id' })
  fromEntity: MetadataEntity;

  @Column('uuid')
  to_entity_id: string;

  @ManyToOne(() => MetadataEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'to_entity_id' })
  toEntity: MetadataEntity;

  @Column({ length: 50 })
  relationship_type: string; // one-to-one, one-to-many, many-to-many

  @Column({ length: 255, nullable: true })
  foreign_key_name: string;

  @CreateDateColumn()
  created_at: Date;
}