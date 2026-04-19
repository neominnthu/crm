import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';

export interface EntityMetadata {
  id: string;
  tenantId: string;
  name: string;
  description?: string;
  fields: FieldMetadata[];
  relationships: RelationshipMetadata[];
  isCustom: boolean;
  createdAt: Date;
}

export interface FieldMetadata {
  id: string;
  name: string;
  type: string;
  required: boolean;
  defaultValue?: any;
  validationRules?: any;
  displayOrder: number;
}

export interface RelationshipMetadata {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  fromEntityName?: string;
  toEntityName?: string;
  type: string;
  foreignKeyName?: string;
}

@Injectable()
export class MetadataService {
  private readonly logger = new Logger(MetadataService.name);
  private readonly metadataCache: Map<string, EntityMetadata> = new Map();

  constructor(
    @InjectRepository(MetadataEntity)
    private readonly metadataEntityRepo: Repository<MetadataEntity>,
    @InjectRepository(MetadataField)
    private readonly metadataFieldRepo: Repository<MetadataField>,
    @InjectRepository(MetadataRelationship)
    private readonly metadataRelationshipRepo: Repository<MetadataRelationship>,
  ) {}

  async loadMetadataForTenant(tenantId: string): Promise<EntityMetadata[]> {
    this.logger.log(`Loading metadata for tenant ${tenantId}`);

    const entities = await this.metadataEntityRepo.find({
      where: { tenant_id: tenantId, is_active: true },
      relations: ['fields'],
    });

    const relationships = await this.metadataRelationshipRepo.find({
      where: { tenant_id: tenantId },
    });

    const entityMap = new Map<string, MetadataEntity>();
    entities.forEach((entity) => entityMap.set(entity.id, entity));

    const entityMetadata: EntityMetadata[] = entities.map((entity) => ({
      id: entity.id,
      tenantId: entity.tenant_id,
      name: entity.name,
      description: entity.description,
      isCustom: entity.is_custom,
      createdAt: entity.created_at,
      fields: entity.fields
        .filter((field) => field.is_active)
        .sort((a, b) => a.display_order - b.display_order)
        .map((field) => ({
          id: field.id,
          name: field.name,
          type: field.type,
          required: field.required,
          defaultValue: field.default_value,
          validationRules: field.validation_rules,
          displayOrder: field.display_order,
        })),
      relationships: relationships
        .filter((rel) => rel.from_entity_id === entity.id)
        .map((rel) => ({
          id: rel.id,
          fromEntityId: rel.from_entity_id,
          toEntityId: rel.to_entity_id,
          fromEntityName: entity.name,
          toEntityName: entityMap.get(rel.to_entity_id)?.name,
          type: rel.relationship_type,
          foreignKeyName: rel.foreign_key_name,
        })),
    }));

    // Cache the metadata by both name and ID for fast lookup
    entityMetadata.forEach((meta) => {
      this.metadataCache.set(`${tenantId}:${meta.name}`, meta);
      this.metadataCache.set(`${tenantId}:${meta.id}`, meta);
    });

    return entityMetadata;
  }

  async getEntityMetadata(tenantId: string, entityIdentifier: string): Promise<EntityMetadata | undefined> {
    const cacheKey = `${tenantId}:${entityIdentifier}`;
    let metadata = this.metadataCache.get(cacheKey);

    if (!metadata) {
      await this.loadMetadataForTenant(tenantId);
      metadata = this.metadataCache.get(cacheKey);
    }

    if (!metadata && this.isUuid(entityIdentifier)) {
      const entity = await this.metadataEntityRepo.findOne({
        where: { tenant_id: tenantId, id: entityIdentifier },
        relations: ['fields'],
      });

      if (entity) {
        const relationships = await this.metadataRelationshipRepo.find({
          where: { from_entity_id: entity.id },
        });

        const metadataObject: EntityMetadata = {
          id: entity.id,
          tenantId: entity.tenant_id,
          name: entity.name,
          description: entity.description,
          fields: entity.fields
            .filter((field) => field.is_active)
            .sort((a, b) => a.display_order - b.display_order)
            .map((field) => ({
              id: field.id,
              name: field.name,
              type: field.type,
              required: field.required,
              defaultValue: field.default_value,
              validationRules: field.validation_rules,
              displayOrder: field.display_order,
            })),
          relationships: relationships.map((rel) => ({
            id: rel.id,
            fromEntityId: rel.from_entity_id,
            toEntityId: rel.to_entity_id,
            fromEntityName: entity.name,
            toEntityName: '',
            type: rel.relationship_type,
            foreignKeyName: rel.foreign_key_name,
          })),
          isCustom: entity.is_custom,
          createdAt: entity.created_at,
        };

        this.metadataCache.set(`${tenantId}:${entity.name}`, metadataObject);
        this.metadataCache.set(cacheKey, metadataObject);
        metadata = metadataObject;
      }
    }

    return metadata;
  }

  private isUuid(value: string): boolean {
    return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(value);
  }

  async invalidateCache(tenantId: string): Promise<void> {
    this.logger.log(`Invalidating metadata cache for tenant ${tenantId}`);
    // Remove all entries for this tenant
    for (const key of this.metadataCache.keys()) {
      if (key.startsWith(`${tenantId}:`)) {
        this.metadataCache.delete(key);
      }
    }
  }
}