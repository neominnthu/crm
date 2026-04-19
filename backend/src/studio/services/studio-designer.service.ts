// File: backend/src/studio/services/studio-designer.service.ts
// Purpose: Visual Entity Schema Designer Service
//
// Features:
// - Entity type CRUD operations
// - Field management (add/remove/update)
// - Relationship management
// - View inheritance with JSON Patch
// - Schema validation

import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MetadataEntity } from '../../entities/metadata-entity.entity';
import { MetadataField } from '../../entities/metadata-field.entity';
import { MetadataRelationship } from '../../entities/metadata-relationship.entity';
import { MetadataRegistryService } from '../../orm/metadata-registry.service';
import { EventBusService, LifecycleEvent } from '../../events/event-bus.service';
import {
  CreateEntitySchemaDto,
  UpdateEntitySchemaDto,
  FieldDefinitionDto,
  RelationshipDefinitionDto,
  JsonPatchOperation,
} from '../dtos/entity-schema.dto';

@Injectable()
export class StudioDesignerService {
  private readonly logger = new Logger('StudioDesignerService');

  constructor(
    @InjectRepository(MetadataEntity)
    private readonly metadataEntityRepo: Repository<MetadataEntity>,
    @InjectRepository(MetadataField)
    private readonly metadataFieldRepo: Repository<MetadataField>,
    @InjectRepository(MetadataRelationship)
    private readonly metadataRelationshipRepo: Repository<MetadataRelationship>,
    private readonly metadataRegistry: MetadataRegistryService,
    private readonly eventBus: EventBusService,
  ) {}

  /**
   * Create a new entity schema from scratch or inherit from existing
   */
  async createEntitySchema(
    tenantId: string,
    dto: CreateEntitySchemaDto,
  ): Promise<MetadataEntity> {
    try {
      // Validate entity type name
      this.validateEntityName(dto.entityType);

      // Check if entity already exists
      const existing = await this.metadataEntityRepo.findOne({
        where: { name: dto.entityType, tenant_id: tenantId },
      });

      if (existing) {
        throw new BadRequestException(
          `Entity type '${dto.entityType}' already exists`,
        );
      }

      // Create entity
      const entity = this.metadataEntityRepo.create({
        name: dto.entityType,
        description: dto.description,
        tenant_id: tenantId,
        is_custom: true,
        is_active: true,
      });

      const saved = await this.metadataEntityRepo.save(entity);

      // Emit event
      await this.eventBus.emit(LifecycleEvent.AFTER_CREATE, {
        tenantId,
        entityType: 'metadata_entity',
        recordId: saved.id,
        data: saved,
        timestamp: new Date(),
      });

      return saved;
    } catch (error) {
      this.logger.error('Failed to create entity schema', error);
      throw error;
    }
  }

  /**
   * Update entity schema properties
   */
  async updateEntitySchema(
    tenantId: string,
    entityType: string,
    dto: UpdateEntitySchemaDto,
  ): Promise<MetadataEntity> {
    const entity = await this.getEntitySchema(tenantId, entityType);

    if (dto.label) entity.name = dto.label;
    if (dto.description) entity.description = dto.description;
    
    const updated = await this.metadataEntityRepo.save(entity);

    // Invalidate registry cache
    this.metadataRegistry.clearCache();

    return updated;
  }

  /**
   * Delete entity schema and all its fields
   */
  async deleteEntitySchema(
    tenantId: string,
    entityType: string,
  ): Promise<void> {
    const entity = await this.getEntitySchema(tenantId, entityType);

    // Remove all fields for this entity
    await this.metadataFieldRepo.delete({ entity_id: entity.id });

    // Remove all relationships for this entity
    await this.metadataRelationshipRepo.delete({
      from_entity_id: entity.id,
    });
    await this.metadataRelationshipRepo.delete({
      to_entity_id: entity.id,
    });

    // Remove the entity itself
    await this.metadataEntityRepo.remove(entity);

    // Invalidate registry cache
    this.metadataRegistry.clearCache();

    // Emit event
    await this.eventBus.emit(LifecycleEvent.AFTER_DELETE, {
      tenantId,
      entityType: 'metadata_entity',
      recordId: entity.id,
      timestamp: new Date(),
    });
  }

  /**
   * Get entity schema with all fields and relationships
   */
  async getEntitySchema(
    tenantId: string,
    entityType: string,
  ): Promise<MetadataEntity> {
    const entity = await this.metadataEntityRepo.findOne({
      where: { name: entityType, tenant_id: tenantId },
      relations: ['fields'],
    });

    if (!entity) {
      throw new BadRequestException(
        `Entity type '${entityType}' not found`,
      );
    }

    return entity;
  }

  /**
   * List all entity schemas for tenant
   */
  async listEntitySchemas(tenantId: string): Promise<MetadataEntity[]> {
    return this.metadataEntityRepo.find({
      where: { tenant_id: tenantId },
      relations: ['fields'],
      order: { created_at: 'DESC' },
    });
  }

  /**
   * Add field to entity
   */
  async addField(
    tenantId: string,
    entityType: string,
    fieldDto: FieldDefinitionDto,
  ): Promise<MetadataField> {
    const entity = await this.getEntitySchema(tenantId, entityType);

    // Validate field name
    this.validateFieldName(fieldDto.name);

    // Check if field exists
    const existing = await this.metadataFieldRepo.findOne({
      where: {
        entity_id: entity.id,
        name: fieldDto.name,
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Field '${fieldDto.name}' already exists in entity '${entityType}'`,
      );
    }

    // Create field
    const field = this.metadataFieldRepo.create({
      name: fieldDto.name,
      type: fieldDto.type,
      required: fieldDto.required || false,
      entity_id: entity.id,
      default_value: fieldDto.default,
      validation_rules: {
        helpText: fieldDto.helpText,
        placeholder: fieldDto.placeholder,
        selection: fieldDto.selection,
        min: fieldDto.min,
        max: fieldDto.max,
        maxLength: fieldDto.maxLength,
        pattern: fieldDto.pattern,
        relationshipEntityType: fieldDto.relationshipEntityType,
        relationshipType: fieldDto.relationshipType,
        reverseFieldName: fieldDto.reverseFieldName,
      },
    });

    const saved = await this.metadataFieldRepo.save(field);

    // Invalidate cache
    this.metadataRegistry.clearCache();

    return saved;
  }

  /**
   * Update field properties
   */
  async updateField(
    tenantId: string,
    entityType: string,
    fieldName: string,
    updateDto: Partial<FieldDefinitionDto>,
  ): Promise<MetadataField> {
    const entity = await this.getEntitySchema(tenantId, entityType);

    const field = await this.metadataFieldRepo.findOne({
      where: {
        entity_id: entity.id,
        name: fieldName,
      },
    });

    if (!field) {
      throw new BadRequestException(
        `Field '${fieldName}' not found in entity '${entityType}'`,
      );
    }

    // Update properties
    if (updateDto.required !== undefined) field.required = updateDto.required;
    if (updateDto.default !== undefined) field.default_value = updateDto.default;

    // Update validation rules
    field.validation_rules = {
      ...field.validation_rules,
      helpText: updateDto.helpText,
      placeholder: updateDto.placeholder,
      selection: updateDto.selection,
      min: updateDto.min,
      max: updateDto.max,
      maxLength: updateDto.maxLength,
      pattern: updateDto.pattern,
    };

    const updated = await this.metadataFieldRepo.save(field);
    this.metadataRegistry.clearCache();

    return updated;
  }

  /**
   * Remove field from entity
   */
  async removeField(
    tenantId: string,
    entityType: string,
    fieldName: string,
  ): Promise<void> {
    const entity = await this.getEntitySchema(tenantId, entityType);

    const field = await this.metadataFieldRepo.findOne({
      where: {
        entity_id: entity.id,
        name: fieldName,
      },
    });

    if (!field) {
      throw new BadRequestException(
        `Field '${fieldName}' not found in entity '${entityType}'`,
      );
    }

    await this.metadataFieldRepo.remove(field);
    this.metadataRegistry.clearCache();
  }

  /**
   * Create relationship between entities
   */
  async createRelationship(
    tenantId: string,
    dto: RelationshipDefinitionDto,
  ): Promise<MetadataRelationship> {
    const fromEntity = await this.getEntitySchema(tenantId, dto.fromEntity);
    const toEntity = await this.getEntitySchema(tenantId, dto.toEntity);

    // For many2one, add field to source entity
    if (dto.type === 'many2one') {
      const fieldExists = await this.metadataFieldRepo.findOne({
        where: {
          entity_id: fromEntity.id,
          name: dto.fromFieldName,
        },
      });

      if (!fieldExists) {
        await this.addField(tenantId, dto.fromEntity, {
          name: dto.fromFieldName,
          label: dto.name,
          type: 'relationship',
          relationshipEntityType: dto.toEntity,
          relationshipType: 'many2one',
          reverseFieldName: dto.toFieldName,
        });
      }
    }

    // Create relationship record
    const relationship = this.metadataRelationshipRepo.create({
      from_entity_id: fromEntity.id,
      to_entity_id: toEntity.id,
      tenant_id: tenantId,
      relationship_type: dto.type,
    });

    return this.metadataRelationshipRepo.save(relationship);
  }

  /**
   * Apply JSON Patch operations to view
   * RFC 6902 compliant
   */
  applyViewPatches(
    baseView: Record<string, any>,
    patches: JsonPatchOperation[],
  ): Record<string, any> {
    let result = JSON.parse(JSON.stringify(baseView));

    for (const patch of patches) {
      try {
        result = this.applyPatchOperation(result, patch);
      } catch (error) {
        this.logger.error(`Failed to apply patch: ${patch.op}`, error);
        throw new BadRequestException(`Invalid JSON Patch operation: ${patch.op}`);
      }
    }

    return result;
  }

  /**
   * Apply single JSON Patch operation
   */
  private applyPatchOperation(
    doc: any,
    operation: JsonPatchOperation,
  ): any {
    const { op, path, value, from } = operation;
    const parts = path.split('/').filter(p => p);

    switch (op) {
      case 'add':
        return this.addAtPath(doc, parts, value);
      case 'remove':
        return this.removeAtPath(doc, parts);
      case 'replace':
        return this.replaceAtPath(doc, parts, value);
      case 'move':
        return this.moveAtPath(doc, parts, from?.split('/').filter(p => p));
      case 'copy':
        return this.copyAtPath(doc, parts, from?.split('/').filter(p => p));
      case 'test':
        return this.testAtPath(doc, parts, value) ? doc : null;
      default:
        throw new Error(`Unknown operation: ${op}`);
    }
  }

  private addAtPath(doc: any, path: string[], value: any): any {
    if (path.length === 0) return value;
    const [first, ...rest] = path;
    if (rest.length === 0) {
      doc[first] = value;
    } else {
      doc[first] = this.addAtPath(doc[first] || {}, rest, value);
    }
    return doc;
  }

  private removeAtPath(doc: any, path: string[]): any {
    if (path.length === 0) return null;
    const [first, ...rest] = path;
    if (rest.length === 0) {
      delete doc[first];
    } else {
      doc[first] = this.removeAtPath(doc[first], rest);
    }
    return doc;
  }

  private replaceAtPath(doc: any, path: string[], value: any): any {
    if (path.length === 0) return value;
    const [first, ...rest] = path;
    if (rest.length === 0) {
      doc[first] = value;
    } else {
      doc[first] = this.replaceAtPath(doc[first] || {}, rest, value);
    }
    return doc;
  }

  private moveAtPath(doc: any, path: string[], from?: string[]): any {
    if (!from) throw new Error('Move operation requires from path');
    const value = this.getAtPath(doc, from);
    doc = this.removeAtPath(doc, from);
    return this.addAtPath(doc, path, value);
  }

  private copyAtPath(doc: any, path: string[], from?: string[]): any {
    if (!from) throw new Error('Copy operation requires from path');
    const value = JSON.parse(JSON.stringify(this.getAtPath(doc, from)));
    return this.addAtPath(doc, path, value);
  }

  private testAtPath(doc: any, path: string[], value: any): boolean {
    return JSON.stringify(this.getAtPath(doc, path)) === JSON.stringify(value);
  }

  private getAtPath(doc: any, path: string[]): any {
    if (path.length === 0) return doc;
    const [first, ...rest] = path;
    return this.getAtPath(doc[first], rest);
  }

  /**
   * Validate entity type name (alphanumeric and underscore)
   */
  private validateEntityName(name: string): void {
    if (!/^[a-z][a-z0-9_]*$/.test(name)) {
      throw new BadRequestException(
        'Entity type must start with lowercase letter and contain only lowercase letters, numbers, and underscores',
      );
    }
  }

  /**
   * Validate field name
   */
  private validateFieldName(name: string): void {
    if (!/^[a-z][a-z0-9_]*$/.test(name)) {
      throw new BadRequestException(
        'Field name must start with lowercase letter and contain only lowercase letters, numbers, and underscores',
      );
    }
  }
}