import { Repository } from 'typeorm';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { MetadataService } from './metadata.service';
import { MetadataRegistryService } from '../orm/metadata-registry.service';
import { SchemaValidatorService } from '../orm/schema-validator.service';
import { DynamicOrmBuilderService } from '../orm/dynamic-orm-builder.service';
import { EventBusService } from '../events/event-bus.service';
export declare class DynamicEntityService {
    private readonly dynamicEntityRepo;
    private readonly metadataService;
    private readonly metadataRegistry;
    private readonly schemaValidator;
    private readonly ormBuilder;
    private readonly eventBus;
    private readonly logger;
    constructor(dynamicEntityRepo: Repository<DynamicEntity>, metadataService: MetadataService, metadataRegistry: MetadataRegistryService, schemaValidator: SchemaValidatorService, ormBuilder: DynamicOrmBuilderService, eventBus: EventBusService);
    createEntity(tenantId: string, entityType: string, data: any, userId?: string): Promise<DynamicEntity>;
    createEntities(tenantId: string, entityType: string, records: any[], userId?: string): Promise<DynamicEntity[]>;
    getEntities(tenantId: string, entityType: string, filters?: any): Promise<DynamicEntity[]>;
    getEntityById(tenantId: string, entityType: string, id: string): Promise<DynamicEntity>;
    updateEntity(tenantId: string, entityType: string, id: string, data: any, userId?: string): Promise<DynamicEntity>;
    private validateRelationships;
    deleteEntity(tenantId: string, entityType: string, id: string, userId?: string): Promise<void>;
}
