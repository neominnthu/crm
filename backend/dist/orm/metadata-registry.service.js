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
var MetadataRegistryService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetadataRegistryService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../entities/metadata-relationship.entity");
let MetadataRegistryService = MetadataRegistryService_1 = class MetadataRegistryService {
    constructor(metadataEntityRepo, metadataFieldRepo, metadataRelationshipRepo) {
        this.metadataEntityRepo = metadataEntityRepo;
        this.metadataFieldRepo = metadataFieldRepo;
        this.metadataRelationshipRepo = metadataRelationshipRepo;
        this.logger = new common_1.Logger(MetadataRegistryService_1.name);
        this.cache = new Map();
    }
    async getEntityMetadata(tenantId, entityName) {
        const cacheKey = `${tenantId}:${entityName}`;
        if (this.cache.has(cacheKey)) {
            this.logger.debug(`Cache hit for ${cacheKey}`);
            return this.cache.get(cacheKey);
        }
        const entity = await this.metadataEntityRepo.findOne({
            where: { tenant_id: tenantId, name: entityName },
        });
        if (!entity) {
            this.logger.warn(`Entity ${entityName} not found for tenant ${tenantId}`);
            return null;
        }
        const fields = await this.metadataFieldRepo.find({
            where: { entity_id: entity.id },
            order: { display_order: 'ASC' },
        });
        const relationships = await this.metadataRelationshipRepo.find({
            where: { from_entity_id: entity.id },
        });
        const relationshipsWithNames = await Promise.all(relationships.map(async (rel) => {
            const targetEntity = await this.metadataEntityRepo.findOne({
                where: { id: rel.to_entity_id },
            });
            return {
                id: rel.id,
                fromEntityId: rel.from_entity_id,
                toEntityId: rel.to_entity_id,
                fromEntityName: entity.name,
                toEntityName: targetEntity?.name || 'unknown',
                type: rel.relationship_type,
                foreignKeyName: rel.foreign_key_name,
            };
        }));
        const metadata = {
            id: entity.id,
            tenantId: entity.tenant_id,
            name: entity.name,
            description: entity.description,
            fields: fields.map((f) => ({
                id: f.id,
                name: f.name,
                type: f.type,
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
        this.cache.set(cacheKey, metadata);
        this.logger.debug(`Cached metadata for ${cacheKey}`);
        return metadata;
    }
    async getAllEntities(tenantId) {
        const entities = await this.metadataEntityRepo.find({
            where: { tenant_id: tenantId },
        });
        const metadataArray = [];
        for (const entity of entities) {
            const metadata = await this.getEntityMetadata(tenantId, entity.name);
            if (metadata) {
                metadataArray.push(metadata);
            }
        }
        return metadataArray;
    }
    invalidateCache(tenantId, entityName) {
        const cacheKey = `${tenantId}:${entityName}`;
        this.cache.delete(cacheKey);
        this.logger.debug(`Invalidated cache for ${cacheKey}`);
    }
    invalidateTenantCache(tenantId) {
        for (const key of this.cache.keys()) {
            if (key.startsWith(`${tenantId}:`)) {
                this.cache.delete(key);
            }
        }
        this.logger.debug(`Invalidated all cache for tenant ${tenantId}`);
    }
    async preloadMetadata(tenantId) {
        this.logger.log(`Preloading metadata for tenant ${tenantId}`);
        const entities = await this.getAllEntities(tenantId);
        this.logger.log(`Preloaded ${entities.length} entities for tenant ${tenantId}`);
    }
    getCacheStats() {
        return {
            size: this.cache.size,
            keys: Array.from(this.cache.keys()),
        };
    }
    clearCache() {
        this.cache.clear();
        this.logger.debug('Cleared all metadata cache');
    }
    async resolveRelationshipTarget(tenantId, relationship) {
        return this.getEntityMetadata(tenantId, relationship.toEntityName);
    }
};
exports.MetadataRegistryService = MetadataRegistryService;
exports.MetadataRegistryService = MetadataRegistryService = MetadataRegistryService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(metadata_entity_entity_1.MetadataEntity)),
    __param(1, (0, typeorm_1.InjectRepository)(metadata_field_entity_1.MetadataField)),
    __param(2, (0, typeorm_1.InjectRepository)(metadata_relationship_entity_1.MetadataRelationship)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MetadataRegistryService);
//# sourceMappingURL=metadata-registry.service.js.map