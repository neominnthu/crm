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
var MetadataService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetadataService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../entities/metadata-relationship.entity");
let MetadataService = MetadataService_1 = class MetadataService {
    constructor(metadataEntityRepo, metadataFieldRepo, metadataRelationshipRepo) {
        this.metadataEntityRepo = metadataEntityRepo;
        this.metadataFieldRepo = metadataFieldRepo;
        this.metadataRelationshipRepo = metadataRelationshipRepo;
        this.logger = new common_1.Logger(MetadataService_1.name);
        this.metadataCache = new Map();
    }
    async loadMetadataForTenant(tenantId) {
        this.logger.log(`Loading metadata for tenant ${tenantId}`);
        const entities = await this.metadataEntityRepo.find({
            where: { tenant_id: tenantId, is_active: true },
            relations: ['fields'],
        });
        const relationships = await this.metadataRelationshipRepo.find({
            where: { tenant_id: tenantId },
        });
        const entityMap = new Map();
        entities.forEach((entity) => entityMap.set(entity.id, entity));
        const entityMetadata = entities.map((entity) => ({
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
        entityMetadata.forEach((meta) => {
            this.metadataCache.set(`${tenantId}:${meta.name}`, meta);
            this.metadataCache.set(`${tenantId}:${meta.id}`, meta);
        });
        return entityMetadata;
    }
    async getEntityMetadata(tenantId, entityIdentifier) {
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
                const metadataObject = {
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
    isUuid(value) {
        return /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-5][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/.test(value);
    }
    async invalidateCache(tenantId) {
        this.logger.log(`Invalidating metadata cache for tenant ${tenantId}`);
        for (const key of this.metadataCache.keys()) {
            if (key.startsWith(`${tenantId}:`)) {
                this.metadataCache.delete(key);
            }
        }
    }
};
exports.MetadataService = MetadataService;
exports.MetadataService = MetadataService = MetadataService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(metadata_entity_entity_1.MetadataEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(metadata_field_entity_1.MetadataField)),
    __param(2, (0, typeorm_1.InjectRepository)(metadata_relationship_entity_1.MetadataRelationship)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MetadataService);
//# sourceMappingURL=metadata.service.js.map