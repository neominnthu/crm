import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { User } from './user.entity';
import { MetadataEntity } from './metadata-entity.entity';
import { MetadataRelationship } from './metadata-relationship.entity';
import { DynamicEntity } from './dynamic-entity.entity';

@Entity('tenants')
export class Tenant {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 255, unique: true, nullable: true })
  domain: string;

  @CreateDateColumn()
  created_at: Date;

  @UpdateDateColumn()
  updated_at: Date;

  @OneToMany(() => User, user => user.tenant)
  users: User[];

  @OneToMany(() => MetadataEntity, entity => entity.tenant)
  metadataEntities: MetadataEntity[];

  @OneToMany(() => MetadataRelationship, relationship => relationship.tenant)
  metadataRelationships: MetadataRelationship[];

  @OneToMany(() => DynamicEntity, entity => entity.tenant)
  dynamicEntities: DynamicEntity[];
}