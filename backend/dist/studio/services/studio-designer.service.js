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
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudioDesignerService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const metadata_entity_entity_1 = require("../../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../../entities/metadata-relationship.entity");
const metadata_registry_service_1 = require("../../orm/metadata-registry.service");
const event_bus_service_1 = require("../../events/event-bus.service");
let StudioDesignerService = class StudioDesignerService {
    constructor(metadataEntityRepo, metadataFieldRepo, metadataRelationshipRepo, metadataRegistry, eventBus) {
        this.metadataEntityRepo = metadataEntityRepo;
        this.metadataFieldRepo = metadataFieldRepo;
        this.metadataRelationshipRepo = metadataRelationshipRepo;
        this.metadataRegistry = metadataRegistry;
        this.eventBus = eventBus;
        this.logger = new common_1.Logger('StudioDesignerService');
    }
    async createEntitySchema(tenantId, dto) {
        try {
            this.validateEntityName(dto.entityType);
            const existing = await this.metadataEntityRepo.findOne({
                where: { name: dto.entityType, tenant_id: tenantId },
            });
            if (existing) {
                throw new common_1.BadRequestException(`Entity type '${dto.entityType}' already exists`);
            }
            const entity = this.metadataEntityRepo.create({
                name: dto.entityType,
                description: dto.description,
                tenant_id: tenantId,
                is_custom: true,
                is_active: true,
            });
            const saved = await this.metadataEntityRepo.save(entity);
            await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_CREATE, {
                tenantId,
                entityType: 'metadata_entity',
                recordId: saved.id,
                data: saved,
                timestamp: new Date(),
            });
            return saved;
        }
        catch (error) {
            this.logger.error('Failed to create entity schema', error);
            throw error;
        }
    }
    async updateEntitySchema(tenantId, entityType, dto) {
        const entity = await this.getEntitySchema(tenantId, entityType);
        if (dto.label)
            entity.name = dto.label;
        if (dto.description)
            entity.description = dto.description;
        const updated = await this.metadataEntityRepo.save(entity);
        this.metadataRegistry.clearCache();
        return updated;
    }
    async deleteEntitySchema(tenantId, entityType) {
        const entity = await this.getEntitySchema(tenantId, entityType);
        await this.metadataFieldRepo.delete({ entity_id: entity.id });
        await this.metadataRelationshipRepo.delete({
            from_entity_id: entity.id,
        });
        await this.metadataRelationshipRepo.delete({
            to_entity_id: entity.id,
        });
        await this.metadataEntityRepo.remove(entity);
        this.metadataRegistry.clearCache();
        await this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_DELETE, {
            tenantId,
            entityType: 'metadata_entity',
            recordId: entity.id,
            timestamp: new Date(),
        });
    }
    async getEntitySchema(tenantId, entityType) {
        const entity = await this.metadataEntityRepo.findOne({
            where: { name: entityType, tenant_id: tenantId },
            relations: ['fields'],
        });
        if (!entity) {
            throw new common_1.BadRequestException(`Entity type '${entityType}' not found`);
        }
        return entity;
    }
    async listEntitySchemas(tenantId) {
        return this.metadataEntityRepo.find({
            where: { tenant_id: tenantId },
            relations: ['fields'],
            order: { created_at: 'DESC' },
        });
    }
    async addField(tenantId, entityType, fieldDto) {
        const entity = await this.getEntitySchema(tenantId, entityType);
        this.validateFieldName(fieldDto.name);
        const existing = await this.metadataFieldRepo.findOne({
            where: {
                entity_id: entity.id,
                name: fieldDto.name,
            },
        });
        if (existing) {
            throw new common_1.BadRequestException(`Field '${fieldDto.name}' already exists in entity '${entityType}'`);
        }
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
        this.metadataRegistry.clearCache();
        return saved;
    }
    async updateField(tenantId, entityType, fieldName, updateDto) {
        const entity = await this.getEntitySchema(tenantId, entityType);
        const field = await this.metadataFieldRepo.findOne({
            where: {
                entity_id: entity.id,
                name: fieldName,
            },
        });
        if (!field) {
            throw new common_1.BadRequestException(`Field '${fieldName}' not found in entity '${entityType}'`);
        }
        if (updateDto.required !== undefined)
            field.required = updateDto.required;
        if (updateDto.default !== undefined)
            field.default_value = updateDto.default;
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
    async removeField(tenantId, entityType, fieldName) {
        const entity = await this.getEntitySchema(tenantId, entityType);
        const field = await this.metadataFieldRepo.findOne({
            where: {
                entity_id: entity.id,
                name: fieldName,
            },
        });
        if (!field) {
            throw new common_1.BadRequestException(`Field '${fieldName}' not found in entity '${entityType}'`);
        }
        await this.metadataFieldRepo.remove(field);
        this.metadataRegistry.clearCache();
    }
    async createRelationship(tenantId, dto) {
        const fromEntity = await this.getEntitySchema(tenantId, dto.fromEntity);
        const toEntity = await this.getEntitySchema(tenantId, dto.toEntity);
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
        const relationship = this.metadataRelationshipRepo.create({
            from_entity_id: fromEntity.id,
            to_entity_id: toEntity.id,
            tenant_id: tenantId,
            relationship_type: dto.type,
        });
        return this.metadataRelationshipRepo.save(relationship);
    }
    applyViewPatches(baseView, patches) {
        let result = JSON.parse(JSON.stringify(baseView));
        for (const patch of patches) {
            try {
                result = this.applyPatchOperation(result, patch);
            }
            catch (error) {
                this.logger.error(`Failed to apply patch: ${patch.op}`, error);
                throw new common_1.BadRequestException(`Invalid JSON Patch operation: ${patch.op}`);
            }
        }
        return result;
    }
    applyPatchOperation(doc, operation) {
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
    addAtPath(doc, path, value) {
        if (path.length === 0)
            return value;
        const [first, ...rest] = path;
        if (rest.length === 0) {
            doc[first] = value;
        }
        else {
            doc[first] = this.addAtPath(doc[first] || {}, rest, value);
        }
        return doc;
    }
    removeAtPath(doc, path) {
        if (path.length === 0)
            return null;
        const [first, ...rest] = path;
        if (rest.length === 0) {
            delete doc[first];
        }
        else {
            doc[first] = this.removeAtPath(doc[first], rest);
        }
        return doc;
    }
    replaceAtPath(doc, path, value) {
        if (path.length === 0)
            return value;
        const [first, ...rest] = path;
        if (rest.length === 0) {
            doc[first] = value;
        }
        else {
            doc[first] = this.replaceAtPath(doc[first] || {}, rest, value);
        }
        return doc;
    }
    moveAtPath(doc, path, from) {
        if (!from)
            throw new Error('Move operation requires from path');
        const value = this.getAtPath(doc, from);
        doc = this.removeAtPath(doc, from);
        return this.addAtPath(doc, path, value);
    }
    copyAtPath(doc, path, from) {
        if (!from)
            throw new Error('Copy operation requires from path');
        const value = JSON.parse(JSON.stringify(this.getAtPath(doc, from)));
        return this.addAtPath(doc, path, value);
    }
    testAtPath(doc, path, value) {
        return JSON.stringify(this.getAtPath(doc, path)) === JSON.stringify(value);
    }
    getAtPath(doc, path) {
        if (path.length === 0)
            return doc;
        const [first, ...rest] = path;
        return this.getAtPath(doc[first], rest);
    }
    validateEntityName(name) {
        if (!/^[a-z][a-z0-9_]*$/.test(name)) {
            throw new common_1.BadRequestException('Entity type must start with lowercase letter and contain only lowercase letters, numbers, and underscores');
        }
    }
    validateFieldName(name) {
        if (!/^[a-z][a-z0-9_]*$/.test(name)) {
            throw new common_1.BadRequestException('Field name must start with lowercase letter and contain only lowercase letters, numbers, and underscores');
        }
    }
};
exports.StudioDesignerService = StudioDesignerService;
exports.StudioDesignerService = StudioDesignerService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(metadata_entity_entity_1.MetadataEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(metadata_field_entity_1.MetadataField)),
    __param(2, (0, typeorm_1.InjectRepository)(metadata_relationship_entity_1.MetadataRelationship)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository,
        metadata_registry_service_1.MetadataRegistryService,
        event_bus_service_1.EventBusService])
], StudioDesignerService);
//# sourceMappingURL=studio-designer.service.js.map