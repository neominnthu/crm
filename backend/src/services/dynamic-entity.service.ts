import { Injectable, Logger, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { MetadataService, EntityMetadata } from './metadata.service';
import { MetadataRegistryService } from '../orm/metadata-registry.service';
import { SchemaValidatorService } from '../orm/schema-validator.service';
import { DynamicOrmBuilderService } from '../orm/dynamic-orm-builder.service';
import { EventBusService, LifecycleEvent } from '../events/event-bus.service';

@Injectable()
export class DynamicEntityService {
  private readonly logger = new Logger(DynamicEntityService.name);

  constructor(
    @InjectRepository(DynamicEntity)
    private readonly dynamicEntityRepo: Repository<DynamicEntity>,
    private readonly metadataService: MetadataService,
    private readonly metadataRegistry: MetadataRegistryService,
    private readonly schemaValidator: SchemaValidatorService,
    private readonly ormBuilder: DynamicOrmBuilderService,
    private readonly eventBus: EventBusService,
  ) {}

  async createEntity(tenantId: string, entityType: string, data: any, userId?: string): Promise<DynamicEntity> {
    this.logger.log(`Creating ${entityType} for tenant ${tenantId}`);

    // Get metadata from registry (with caching)
    const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
    }

    // Emit BEFORE_CREATE event
    await this.eventBus.emit(LifecycleEvent.BEFORE_CREATE, {
      tenantId,
      entityType,
      data,
      userId,
      timestamp: new Date(),
    });

    // Validate relationships
    await this.validateRelationships(tenantId, metadata, data);

    // Validate data using Zod schema validator
    const validatedData = this.schemaValidator.validateOrThrow(metadata, data);

    // Apply default values
    for (const field of metadata.fields) {
      if (field.defaultValue !== undefined && validatedData[field.name] === undefined) {
        validatedData[field.name] = field.defaultValue;
      }
    }

    const entity = this.dynamicEntityRepo.create({
      tenant_id: tenantId,
      entity_type: entityType,
      custom_fields: validatedData,
    });

    const saved = await this.dynamicEntityRepo.save(entity);
    this.logger.log(`Created ${entityType} with id ${saved.id}`);

    // Emit AFTER_CREATE event
    await this.eventBus.emit(LifecycleEvent.AFTER_CREATE, {
      tenantId,
      entityType,
      recordId: saved.id,
      data: saved.custom_fields,
      userId,
      timestamp: new Date(),
    });

    return saved;
  }

  async createEntities(
    tenantId: string,
    entityType: string,
    records: any[],
    userId?: string,
  ): Promise<DynamicEntity[]> {
    if (!Array.isArray(records)) {
      throw new BadRequestException('Bulk create payload must be an array');
    }

    const createdRecords = await Promise.all(
      records.map((record) =>
        this.createEntity(tenantId, entityType, record, userId),
      ),
    );

    return createdRecords;
  }

  async getEntities(tenantId: string, entityType: string, filters?: any): Promise<DynamicEntity[]> {
    const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
    }

    const query = this.dynamicEntityRepo
      .createQueryBuilder('entity')
      .where('entity.tenant_id = :tenantId', { tenantId })
      .andWhere('entity.entity_type = :entityType', { entityType });

    if (filters) {
      // Apply JSONB filters with parameterized identifiers to prevent SQL injection
      let filterIndex = 0;
      for (const [key, value] of Object.entries(filters)) {
        // Validate filter key to prevent SQL injection (only alphanumeric and underscore)
        if (!/^[a-zA-Z0-9_]+$/.test(key)) {
          this.logger.warn(`Invalid filter key '${key}' - contains disallowed characters`);
          continue;
        }
        // Use JSON operator with parameterized value (not key)
        // The key is validated above, making it safe to use in the query
        const filterParam = `filterValue${filterIndex}`;
        query.andWhere(`entity.custom_fields ->> :filterKey${filterIndex} = :${filterParam}`, {
          [`filterKey${filterIndex}`]: key,
          [filterParam]: String(value),
        });
        filterIndex++;
      }
    }

    return query.getMany();
  }

  async getEntityById(tenantId: string, entityType: string, id: string): Promise<DynamicEntity> {
    const entity = await this.dynamicEntityRepo.findOne({
      where: { id, tenant_id: tenantId, entity_type: entityType },
    });

    if (!entity) {
      throw new NotFoundException(`Entity ${entityType} with id ${id} not found`);
    }

    return entity;
  }

  async updateEntity(tenantId: string, entityType: string, id: string, data: any, userId?: string): Promise<DynamicEntity> {
    this.logger.log(`Updating ${entityType} ${id} for tenant ${tenantId}`);

    const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
    if (!metadata) {
      throw new NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
    }

    const entity = await this.getEntityById(tenantId, entityType, id);
    const oldData = { ...entity.custom_fields };

    // Emit BEFORE_UPDATE event
    await this.eventBus.emit(LifecycleEvent.BEFORE_UPDATE, {
      tenantId,
      entityType,
      recordId: id,
      data,
      oldData,
      userId,
      timestamp: new Date(),
    });

    // Validate relationships
    await this.validateRelationships(tenantId, metadata, data);

    // Merge and validate data using partial schema
    const mergedData = { ...entity.custom_fields, ...data };
    const validatedData = this.schemaValidator.validateOrThrow(metadata, mergedData);

    entity.custom_fields = validatedData;
    const saved = await this.dynamicEntityRepo.save(entity);

    // Emit AFTER_UPDATE event
    await this.eventBus.emit(LifecycleEvent.AFTER_UPDATE, {
      tenantId,
      entityType,
      recordId: id,
      data: saved.custom_fields,
      oldData,
      userId,
      timestamp: new Date(),
    });

    return saved;
  }

  private async validateRelationships(tenantId: string, metadata: EntityMetadata, data: any): Promise<void> {
    for (const relationship of metadata.relationships) {
      const targetEntityName = relationship.toEntityName;
      if (!targetEntityName) {
        throw new BadRequestException(`Unable to resolve target entity for relationship ${relationship.id}`);
      }

      const foreignKeyName = relationship.foreignKeyName || `${targetEntityName}_id`;
      const referencedId = data[foreignKeyName];

      if (referencedId) {
        const referencedEntity = await this.dynamicEntityRepo.findOne({
          where: { id: referencedId, tenant_id: tenantId, entity_type: targetEntityName },
        });

        if (!referencedEntity) {
          throw new BadRequestException(`Referenced ${targetEntityName} with id ${referencedId} does not exist`);
        }
      }
    }
  }

  async deleteEntity(tenantId: string, entityType: string, id: string, userId?: string): Promise<void> {
    this.logger.log(`Deleting ${entityType} ${id} for tenant ${tenantId}`);

    const entity = await this.getEntityById(tenantId, entityType, id);
    const oldData = { ...entity.custom_fields };

    // Emit BEFORE_DELETE event
    await this.eventBus.emit(LifecycleEvent.BEFORE_DELETE, {
      tenantId,
      entityType,
      recordId: id,
      oldData,
      userId,
      timestamp: new Date(),
    });

    await this.dynamicEntityRepo.remove(entity);

    // Emit AFTER_DELETE event
    await this.eventBus.emit(LifecycleEvent.AFTER_DELETE, {
      tenantId,
      entityType,
      recordId: id,
      oldData,
      userId,
      timestamp: new Date(),
    });
  }
}