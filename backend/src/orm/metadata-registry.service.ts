import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';

export interface FieldMetadata {
  id: string;
  name: string;
  type: 'string' | 'number' | 'boolean' | 'date' | 'enum' | 'relation' | 'jsonb';
  required: boolean;
  defaultValue?: any;
  validationRules?: Record<string, any>;
  displayOrder: number;
  isCustom?: boolean;
  enumValues?: string[];
  targetEntity?: string;
}

export interface RelationshipMetadata {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  fromEntityName: string;
  toEntityName: string;
  type: 'many-to-one' | 'one-to-many' | 'many-to-many';
  foreignKeyName: string;
}

export interface EntityMetadata {
  id: string;
  tenantId: string;
  name: string;
  description: string;
  fields: FieldMetadata[];
  relationships: RelationshipMetadata[];
  isCustom: boolean;
  createdAt: Date;
}

@Injectable()
export class MetadataRegistryService {
  private readonly logger = new Logger(MetadataRegistryService.name);
  private cache = new Map<string, EntityMetadata>();

  constructor(
    @InjectRepository(MetadataEntity)
    private metadataEntityRepo: Repository<MetadataEntity>,
    @InjectRepository(MetadataField)
    private metadataFieldRepo: Repository<MetadataField>,
    @InjectRepository(MetadataRelationship)
    private metadataRelationshipRepo: Repository<MetadataRelationship>,
  ) {}

  /**
   * Get metadata for a specific entity, with caching
   */
  async getEntityMetadata(
    tenantId: string,
    entityName: string,
  ): Promise<EntityMetadata | null> {
    const cacheKey = `${tenantId}:${entityName}`;

    // Check cache first
    if (this.cache.has(cacheKey)) {
      this.logger.debug(`Cache hit for ${cacheKey}`);
      return this.cache.get(cacheKey);
    }

    // Load from database
    const entity = await this.metadataEntityRepo.findOne({
      where: { tenant_id: tenantId, name: entityName },
    });

    if (!entity) {
      this.logger.warn(`Entity ${entityName} not found for tenant ${tenantId}`);
      return null;
    }

    // Load fields for this entity
    const fields = await this.metadataFieldRepo.find({
      where: { entity_id: entity.id },
      order: { display_order: 'ASC' },
    });

    // Load relationships for this entity
    const relationships = await this.metadataRelationshipRepo.find({
      where: { from_entity_id: entity.id },
    });

    // Resolve target entity names
    const relationshipsWithNames: RelationshipMetadata[] = await Promise.all(
      relationships.map(async (rel) => {
        const targetEntity = await this.metadataEntityRepo.findOne({
          where: { id: rel.to_entity_id },
        });
        return {
          id: rel.id,
          fromEntityId: rel.from_entity_id,
          toEntityId: rel.to_entity_id,
          fromEntityName: entity.name,
          toEntityName: targetEntity?.name || 'unknown',
          type: rel.relationship_type as any,
          foreignKeyName: rel.foreign_key_name,
        };
      }),
    );

    // Build metadata object
    const metadata: EntityMetadata = {
      id: entity.id,
      tenantId: entity.tenant_id,
      name: entity.name,
      description: entity.description,
      fields: fields.map((f) => ({
        id: f.id,
        name: f.name,
        type: f.type as any,
        required: f.required,
        defaultValue: f.default_value,
        validationRules: f.validation_rules,
        displayOrder: f.display_order,
        isCustom: f.is_custom,
        enumValues: f.type === 'enum' ? (f.validation_rules?.values || []) : undefined,
        targetEntity: f.type === 'relation' ? f.validation_rules?.target_entity : undefined,
      })),
      relationships: relationshipsWithNames,
      isCustom: entity.is_custom,
      createdAt: entity.created_at,
    };

    // Cache it
    this.cache.set(cacheKey, metadata);
    this.logger.debug(`Cached metadata for ${cacheKey}`);

    return metadata;
  }

  /**
   * Get all entities for a tenant
   */
  async getAllEntities(tenantId: string): Promise<EntityMetadata[]> {
    const entities = await this.metadataEntityRepo.find({
      where: { tenant_id: tenantId },
    });

    const metadataArray: EntityMetadata[] = [];
    for (const entity of entities) {
      const metadata = await this.getEntityMetadata(tenantId, entity.name);
      if (metadata) {
        metadataArray.push(metadata);
      }
    }

    return metadataArray;
  }

  /**
   * Invalidate cache for a specific entity
   */
  invalidateCache(tenantId: string, entityName: string): void {
    const cacheKey = `${tenantId}:${entityName}`;
    this.cache.delete(cacheKey);
    this.logger.debug(`Invalidated cache for ${cacheKey}`);
  }

  /**
   * Invalidate all cache for a tenant (use sparingly)
   */
  invalidateTenantCache(tenantId: string): void {
    for (const key of this.cache.keys()) {
      if (key.startsWith(`${tenantId}:`)) {
        this.cache.delete(key);
      }
    }
    this.logger.debug(`Invalidated all cache for tenant ${tenantId}`);
  }

  /**
   * Preload metadata for performance (call on app startup)
   */
  async preloadMetadata(tenantId: string): Promise<void> {
    this.logger.log(`Preloading metadata for tenant ${tenantId}`);
    const entities = await this.getAllEntities(tenantId);
    this.logger.log(`Preloaded ${entities.length} entities for tenant ${tenantId}`);
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }

  /**
   * Clear all cache
   */
  clearCache(): void {
    this.cache.clear();
    this.logger.debug('Cleared all metadata cache');
  }

  /**
   * Resolve relationship target entity
   */
  async resolveRelationshipTarget(
    tenantId: string,
    relationship: RelationshipMetadata,
  ): Promise<EntityMetadata | null> {
    return this.getEntityMetadata(tenantId, relationship.toEntityName);
  }
}
