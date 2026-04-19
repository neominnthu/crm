"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var DynamicOrmBuilderService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicOrmBuilderService = void 0;
const common_1 = require("@nestjs/common");
let DynamicOrmBuilderService = DynamicOrmBuilderService_1 = class DynamicOrmBuilderService {
    constructor() {
        this.logger = new common_1.Logger(DynamicOrmBuilderService_1.name);
        this.generatedEntities = new Map();
    }
    buildEntity(metadata) {
        const fieldSignature = JSON.stringify(metadata.fields || []);
        const cacheKey = `${metadata.tenantId}:${metadata.name}:${metadata.id}:${fieldSignature}`;
        if (this.generatedEntities.has(cacheKey)) {
            this.logger.debug(`Returning cached entity for ${cacheKey}`);
            return this.generatedEntities.get(cacheKey);
        }
        const className = this.toPascalCase(metadata.name);
        const EntityClass = class {
            constructor(data = {}) {
                this.id = data.id;
                this.tenant_id = data.tenant_id;
                this.entity_type = metadata.name;
                this.data = data.data || {};
                this.created_at = data.created_at;
                this.updated_at = data.updated_at;
            }
            getFieldValue(fieldName) {
                const field = metadata.fields.find((f) => f.name === fieldName);
                if (!field) {
                    return undefined;
                }
                if (['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(fieldName)) {
                    return this[fieldName];
                }
                return this.data[fieldName];
            }
            setFieldValue(fieldName, value) {
                const field = metadata.fields.find((f) => f.name === fieldName);
                if (!field) {
                    return;
                }
                if (['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(fieldName)) {
                    this[fieldName] = value;
                }
                else {
                    this.data[fieldName] = value;
                }
            }
            toFieldMap() {
                const fieldMap = {
                    id: this.id,
                    tenant_id: this.tenant_id,
                    entity_type: this.entity_type,
                    created_at: this.created_at,
                    updated_at: this.updated_at,
                };
                for (const field of metadata.fields) {
                    if (!['id', 'tenant_id', 'entity_type', 'created_at', 'updated_at'].includes(field.name)) {
                        fieldMap[field.name] = this.data[field.name];
                    }
                }
                return fieldMap;
            }
            toObject() {
                return {
                    id: this.id,
                    tenant_id: this.tenant_id,
                    entity_type: this.entity_type,
                    data: this.data,
                    created_at: this.created_at,
                    updated_at: this.updated_at,
                };
            }
        };
        Object.defineProperty(EntityClass, 'name', { value: className });
        EntityClass.__metadata = metadata;
        EntityClass.__cacheKey = cacheKey;
        this.logger.debug(`Generated entity class: ${className}`);
        this.generatedEntities.set(cacheKey, EntityClass);
        return EntityClass;
    }
    buildCreateDto(metadata) {
        const className = `Create${this.toPascalCase(metadata.name)}Dto`;
        const DtoClass = class {
            constructor(data = {}) {
                for (const field of metadata.fields) {
                    if (field.required && !(field.name in data)) {
                        throw new Error(`Required field ${field.name} is missing`);
                    }
                    this[field.name] = data[field.name];
                }
            }
        };
        Object.defineProperty(DtoClass, 'name', { value: className });
        DtoClass.__metadata = metadata;
        return DtoClass;
    }
    buildUpdateDto(metadata) {
        const className = `Update${this.toPascalCase(metadata.name)}Dto`;
        const DtoClass = class {
            constructor(data = {}) {
                for (const field of metadata.fields) {
                    this[field.name] = data[field.name];
                }
            }
        };
        Object.defineProperty(DtoClass, 'name', { value: className });
        DtoClass.__metadata = metadata;
        return DtoClass;
    }
    getGeneratedEntities() {
        return new Map(this.generatedEntities);
    }
    clearCache(tenantId, entityName) {
        if (tenantId && entityName) {
            const cacheKey = `${tenantId}:${entityName}`;
            this.generatedEntities.delete(cacheKey);
            this.logger.debug(`Cleared cache for ${cacheKey}`);
        }
        else if (tenantId) {
            for (const key of this.generatedEntities.keys()) {
                if (key.startsWith(`${tenantId}:`)) {
                    this.generatedEntities.delete(key);
                }
            }
            this.logger.debug(`Cleared all cache for tenant ${tenantId}`);
        }
        else {
            this.generatedEntities.clear();
            this.logger.debug('Cleared all entity cache');
        }
    }
    toPascalCase(str) {
        return str
            .split('_')
            .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join('');
    }
    buildQuery(metadata) {
        return {
            entityType: metadata.name,
            tenantId: metadata.tenantId,
            fields: metadata.fields,
            relationships: metadata.relationships,
        };
    }
    generateJsonbFilter(field, operator, value) {
        const params = [value];
        switch (operator) {
            case 'eq':
                return {
                    sql: `data->>'${field.name}' = $1`,
                    params,
                };
            case 'ne':
                return {
                    sql: `data->>'${field.name}' != $1`,
                    params,
                };
            case 'gt':
                return {
                    sql: `(data->>'${field.name}')::numeric > $1::numeric`,
                    params,
                };
            case 'gte':
                return {
                    sql: `(data->>'${field.name}')::numeric >= $1::numeric`,
                    params,
                };
            case 'lt':
                return {
                    sql: `(data->>'${field.name}')::numeric < $1::numeric`,
                    params,
                };
            case 'lte':
                return {
                    sql: `(data->>'${field.name}')::numeric <= $1::numeric`,
                    params,
                };
            case 'like':
                return {
                    sql: `data->>'${field.name}' LIKE $1`,
                    params: [`%${value}%`],
                };
            case 'in': {
                const placeholders = value
                    .map((_, i) => `$${i + 1}`)
                    .join(',');
                return {
                    sql: `data->>'${field.name}' IN (${placeholders})`,
                    params: value,
                };
            }
            default:
                return {
                    sql: `data->>'${field.name}' = $1`,
                    params,
                };
        }
    }
    getCacheStats() {
        return {
            size: this.generatedEntities.size,
            keys: Array.from(this.generatedEntities.keys()),
        };
    }
};
exports.DynamicOrmBuilderService = DynamicOrmBuilderService;
exports.DynamicOrmBuilderService = DynamicOrmBuilderService = DynamicOrmBuilderService_1 = __decorate([
    (0, common_1.Injectable)()
], DynamicOrmBuilderService);
//# sourceMappingURL=dynamic-orm-builder.service.js.map