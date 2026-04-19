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
exports.AdvancedOrmService = exports.RecordSet = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const dynamic_entity_entity_1 = require("../entities/dynamic-entity.entity");
const event_bus_service_1 = require("../events/event-bus.service");
const metadata_registry_service_1 = require("./metadata-registry.service");
class RecordSet {
    constructor(ids, entityType, tenantId, orm) {
        this.ids = ids;
        this.entityType = entityType;
        this.tenantId = tenantId;
        this.orm = orm;
        this.cache = new Map();
        this.prefetchedData = new Map();
    }
    async fetch(...fieldNames) {
        const missingIds = this.ids.filter(id => !this.cache.has(id));
        if (missingIds.length > 0) {
            const records = await this.orm.fetchRecords(this.entityType, missingIds, fieldNames, this.tenantId);
            for (const record of records) {
                this.cache.set(record.id, record);
            }
        }
        return this.ids
            .map(id => this.cache.get(id))
            .filter(record => record !== undefined);
    }
    async exists() {
        if (this.ids.length === 0) {
            return true;
        }
        const count = await this.orm.countRecords(this.entityType, this.ids, this.tenantId);
        return count === this.ids.length;
    }
    async ensure_one() {
        if (this.ids.length !== 1) {
            throw new Error(`Expected exactly 1 record, got ${this.ids.length}. ` +
                `Use ensure_one() only on filtered sets with single result.`);
        }
        const records = await this.fetch();
        return records[0];
    }
    async filter(domain) {
        const filteredIds = await this.orm.search(this.entityType, domain, this.tenantId, this.ids);
        return new RecordSet(filteredIds, this.entityType, this.tenantId, this.orm);
    }
    union(other) {
        const combined = Array.from(new Set([...this.ids, ...other.ids]));
        return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
    }
    intersection(other) {
        const otherSet = new Set(other.ids);
        const combined = this.ids.filter(id => otherSet.has(id));
        return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
    }
    difference(other) {
        const otherSet = new Set(other.ids);
        const combined = this.ids.filter(id => !otherSet.has(id));
        return new RecordSet(combined, this.entityType, this.tenantId, this.orm);
    }
    async write(values) {
        await this.orm.updateRecords(this.entityType, this.ids, values, this.tenantId);
        for (const id of this.ids) {
            this.cache.delete(id);
        }
    }
    async unlink() {
        await this.orm.deleteRecords(this.entityType, this.ids, this.tenantId);
        for (const id of this.ids) {
            this.cache.delete(id);
        }
    }
    async map(callback) {
        const records = await this.fetch();
        return records.map(callback);
    }
    async filterAsync(callback) {
        const records = await this.fetch();
        const filtered = await Promise.all(records.map(callback));
        const filteredIds = records
            .filter((_, i) => filtered[i])
            .map(r => r.id);
        return new RecordSet(filteredIds, this.entityType, this.tenantId, this.orm);
    }
}
exports.RecordSet = RecordSet;
let AdvancedOrmService = class AdvancedOrmService {
    constructor(dynamicEntityRepo, eventBus, metadataRegistry) {
        this.dynamicEntityRepo = dynamicEntityRepo;
        this.eventBus = eventBus;
        this.metadataRegistry = metadataRegistry;
        this.logger = new common_1.Logger('AdvancedOrmService');
        this.recordCache = new Map();
        this.fieldCache = new Map();
    }
    async search(entityType, domain = [], tenantId, scopeIds) {
        let query = this.dynamicEntityRepo
            .createQueryBuilder('de')
            .where('de.entity_type = :entityType', { entityType })
            .andWhere('de.tenant_id = :tenantId', { tenantId })
            .andWhere('de.deleted_at IS NULL');
        if (scopeIds && scopeIds.length > 0) {
            query = query.andWhere('de.id IN (:...scopeIds)', { scopeIds });
        }
        for (const [field, operator, value] of domain) {
            query = this.applyDomainFilter(query, field, operator, value);
        }
        const records = await query.select('de.id').getRawMany();
        return records.map(r => r.de_id);
    }
    async fetchRecords(entityType, ids, _fieldNames = [], tenantId) {
        if (ids.length === 0) {
            return [];
        }
        if (!this.recordCache.has(entityType)) {
            this.recordCache.set(entityType, new Map());
        }
        const cache = this.recordCache.get(entityType);
        const cachedRecords = [];
        const missingIds = [];
        for (const id of ids) {
            const cached = cache.get(id);
            if (cached) {
                cachedRecords.push(cached);
            }
            else {
                missingIds.push(id);
            }
        }
        if (missingIds.length > 0) {
            const records = await this.dynamicEntityRepo.findByIds ?
                await this.dynamicEntityRepo.findByIds(missingIds) :
                await this.dynamicEntityRepo.find({
                    where: {
                        entity_type: entityType,
                        tenant_id: tenantId,
                        id: missingIds,
                    },
                });
            for (const record of records) {
                cache.set(record.id, record);
            }
            cachedRecords.push(...records);
        }
        return cachedRecords;
    }
    async countRecords(entityType, ids, tenantId) {
        return await this.dynamicEntityRepo.count({
            where: {
                entity_type: entityType,
                tenant_id: tenantId,
                id: (0, typeorm_2.In)(ids),
                deleted_at: null,
            },
        });
    }
    async updateRecords(entityType, ids, values, tenantId) {
        if (ids.length === 0) {
            return;
        }
        await this.dynamicEntityRepo.update({
            entity_type: entityType,
            tenant_id: tenantId,
            id: ids,
        }, values);
        if (this.recordCache.has(entityType)) {
            const cache = this.recordCache.get(entityType);
            for (const id of ids) {
                cache.delete(id);
            }
        }
        for (const id of ids) {
            const event = {
                tenantId,
                userId: 'system',
                entityType,
                recordId: id,
                data: values,
                timestamp: new Date(),
            };
            this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_UPDATE, event);
        }
    }
    async deleteRecords(entityType, ids, tenantId) {
        if (ids.length === 0) {
            return;
        }
        await this.dynamicEntityRepo.update({
            entity_type: entityType,
            tenant_id: tenantId,
            id: ids,
        }, { deleted_at: new Date() });
        if (this.recordCache.has(entityType)) {
            const cache = this.recordCache.get(entityType);
            for (const id of ids) {
                cache.delete(id);
            }
        }
        for (const id of ids) {
            const event = {
                tenantId,
                userId: 'system',
                entityType,
                recordId: id,
                timestamp: new Date(),
            };
            this.eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_DELETE, event);
        }
    }
    applyDomainFilter(query, field, operator, value) {
        const paramName = `${field}_${Math.random().toString(36).substr(2, 9)}`;
        const isCustomField = !['id', 'name', 'email', 'status', 'score', 'created_at', 'updated_at'].includes(field);
        if (isCustomField) {
            switch (operator) {
                case '=':
                case '==':
                    return query.andWhere(`de.custom_fields @> :${paramName}`, { [paramName]: JSON.stringify({ [field]: value }) });
                case '!=':
                case '<>':
                    return query.andWhere(`NOT (de.custom_fields @> :${paramName})`, { [paramName]: JSON.stringify({ [field]: value }) });
                case '>':
                    return query.andWhere(`(de.custom_fields->>'${field}')::numeric > :${paramName}`, { [paramName]: value });
                case '>=':
                    return query.andWhere(`(de.custom_fields->>'${field}')::numeric >= :${paramName}`, { [paramName]: value });
                case '<':
                    return query.andWhere(`(de.custom_fields->>'${field}')::numeric < :${paramName}`, { [paramName]: value });
                case '<=':
                    return query.andWhere(`(de.custom_fields->>'${field}')::numeric <= :${paramName}`, { [paramName]: value });
                case 'like':
                    return query.andWhere(`de.custom_fields->>'${field}' LIKE :${paramName}`, { [paramName]: `%${value}%` });
                default:
                    throw new Error(`Unsupported operator for custom field: ${operator}`);
            }
        }
        else {
            switch (operator) {
                case '=':
                case '==':
                    return query.andWhere(`de.${field} = :${paramName}`, { [paramName]: value });
                case '!=':
                case '<>':
                    return query.andWhere(`de.${field} != :${paramName}`, { [paramName]: value });
                case '>':
                    return query.andWhere(`de.${field} > :${paramName}`, { [paramName]: value });
                case '>=':
                    return query.andWhere(`de.${field} >= :${paramName}`, { [paramName]: value });
                case '<':
                    return query.andWhere(`de.${field} < :${paramName}`, { [paramName]: value });
                case '<=':
                    return query.andWhere(`de.${field} <= :${paramName}`, { [paramName]: value });
                case 'in':
                    return query.andWhere(`de.${field} IN (:...${paramName})`, { [paramName]: value });
                case 'like':
                    return query.andWhere(`de.${field} LIKE :${paramName}`, { [paramName]: `%${value}%` });
                default:
                    throw new Error(`Unsupported operator: ${operator}`);
            }
        }
    }
    clearCache(entityType) {
        this.recordCache.delete(entityType);
        this.logger.log(`Cache cleared for entity type: ${entityType}`);
    }
    getCacheStats() {
        const stats = {};
        for (const [entityType, cache] of this.recordCache.entries()) {
            stats[entityType] = cache.size;
        }
        return stats;
    }
};
exports.AdvancedOrmService = AdvancedOrmService;
exports.AdvancedOrmService = AdvancedOrmService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(dynamic_entity_entity_1.DynamicEntity)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        event_bus_service_1.EventBusService,
        metadata_registry_service_1.MetadataRegistryService])
], AdvancedOrmService);
//# sourceMappingURL=advanced-orm.service.js.map