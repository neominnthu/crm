"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var DynamicEntityService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicEntityService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const dynamic_entity_entity_1 = require("../entities/dynamic-entity.entity");
const metadata_service_1 = require("./metadata.service");
const metadata_registry_service_1 = require("../orm/metadata-registry.service");
const schema_validator_service_1 = require("../orm/schema-validator.service");
const dynamic_orm_builder_service_1 = require("../orm/dynamic-orm-builder.service");
const event_bus_service_1 = require("../events/event-bus.service");
let DynamicEntityService = DynamicEntityService_1 = class DynamicEntityService {
    constructor(dynamicEntityRepo, metadataService, metadataRegistry, schemaValidator, ormBuilder, eventBus) {
        this.dynamicEntityRepo = dynamicEntityRepo;
        this.metadataService = metadataService;
        this.metadataRegistry = metadataRegistry;
        this.schemaValidator = schemaValidator;
        this.ormBuilder = ormBuilder;
        this.eventBus = eventBus;
        this.logger = new common_1.Logger(DynamicEntityService_1.name);
    }
    async createEntity(tenantId, entityType, data, userId) {
        this.logger.log(`Creating ${entityType} for tenant ${tenantId}`);
        const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new common_1.NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
        }
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_CREATE, {
            tenantId,
            entityType,
            data,
            userId,
            timestamp: new Date(),
        });
        await this.validateRelationships(tenantId, metadata, data);
        const validatedData = this.schemaValidator.validateOrThrow(metadata, data);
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
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_CREATE, {
            tenantId,
            entityType,
            recordId: saved.id,
            data: saved.custom_fields,
            userId,
            timestamp: new Date(),
        });
        return saved;
    }
    async createEntities(tenantId, entityType, records, userId) {
        if (!Array.isArray(records)) {
            throw new common_1.BadRequestException('Bulk create payload must be an array');
        }
        const createdRecords = await Promise.all(records.map((record) => this.createEntity(tenantId, entityType, record, userId)));
        return createdRecords;
    }
    async getEntities(tenantId, entityType, filters) {
        const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new common_1.NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
        }
        const query = this.dynamicEntityRepo
            .createQueryBuilder('entity')
            .where('entity.tenant_id = :tenantId', { tenantId })
            .andWhere('entity.entity_type = :entityType', { entityType });
        if (filters) {
            let filterIndex = 0;
            for (const [key, value] of Object.entries(filters)) {
                if (!/^[a-zA-Z0-9_]+$/.test(key)) {
                    this.logger.warn(`Invalid filter key '${key}' - contains disallowed characters`);
                    continue;
                }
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
    async getEntityById(tenantId, entityType, id) {
        const entity = await this.dynamicEntityRepo.findOne({
            where: { id, tenant_id: tenantId, entity_type: entityType },
        });
        if (!entity) {
            throw new common_1.NotFoundException(`Entity ${entityType} with id ${id} not found`);
        }
        return entity;
    }
    async updateEntity(tenantId, entityType, id, data, userId) {
        this.logger.log(`Updating ${entityType} ${id} for tenant ${tenantId}`);
        const metadata = await this.metadataRegistry.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new common_1.NotFoundException(`Entity type '${entityType}' not found for tenant ${tenantId}`);
        }
        const entity = await this.getEntityById(tenantId, entityType, id);
        const oldData = { ...entity.custom_fields };
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_UPDATE, {
            tenantId,
            entityType,
            recordId: id,
            data,
            oldData,
            userId,
            timestamp: new Date(),
        });
        await this.validateRelationships(tenantId, metadata, data);
        const mergedData = { ...entity.custom_fields, ...data };
        const validatedData = this.schemaValidator.validateOrThrow(metadata, mergedData);
        entity.custom_fields = validatedData;
        const saved = await this.dynamicEntityRepo.save(entity);
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_UPDATE, {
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
    async validateRelationships(tenantId, metadata, data) {
        for (const relationship of metadata.relationships) {
            const targetEntityName = relationship.toEntityName;
            if (!targetEntityName) {
                throw new common_1.BadRequestException(`Unable to resolve target entity for relationship ${relationship.id}`);
            }
            const foreignKeyName = relationship.foreignKeyName || `${targetEntityName}_id`;
            const referencedId = data[foreignKeyName];
            if (referencedId) {
                const referencedEntity = await this.dynamicEntityRepo.findOne({
                    where: { id: referencedId, tenant_id: tenantId, entity_type: targetEntityName },
                });
                if (!referencedEntity) {
                    throw new common_1.BadRequestException(`Referenced ${targetEntityName} with id ${referencedId} does not exist`);
                }
            }
        }
    }
    async deleteEntity(tenantId, entityType, id, userId) {
        this.logger.log(`Deleting ${entityType} ${id} for tenant ${tenantId}`);
        const entity = await this.getEntityById(tenantId, entityType, id);
        const oldData = { ...entity.custom_fields };
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_DELETE, {
            tenantId,
            entityType,
            recordId: id,
            oldData,
            userId,
            timestamp: new Date(),
        });
        await this.dynamicEntityRepo.remove(entity);
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_DELETE, {
            tenantId,
            entityType,
            recordId: id,
            oldData,
            userId,
            timestamp: new Date(),
        });
    }
};
exports.DynamicEntityService = DynamicEntityService;
exports.DynamicEntityService = DynamicEntityService = DynamicEntityService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(dynamic_entity_entity_1.DynamicEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        metadata_service_1.MetadataService,
        metadata_registry_service_1.MetadataRegistryService,
        schema_validator_service_1.SchemaValidatorService,
        dynamic_orm_builder_service_1.DynamicOrmBuilderService,
        event_bus_service_1.EventBusService])
], DynamicEntityService);
//# sourceMappingURL=dynamic-entity.service.js.map