"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var SchemaValidatorService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaValidatorService = void 0;
const common_1 = require("@nestjs/common");
const zod_1 = require("zod");
let SchemaValidatorService = SchemaValidatorService_1 = class SchemaValidatorService {
    constructor() {
        this.logger = new common_1.Logger(SchemaValidatorService_1.name);
        this.schemaCache = new Map();
    }
    buildZodSchema(metadata) {
        const fieldSignature = JSON.stringify(metadata.fields || []);
        const cacheKey = `${metadata.tenantId}:${metadata.name}:${metadata.id}:${fieldSignature}`;
        if (this.schemaCache.has(cacheKey)) {
            return this.schemaCache.get(cacheKey);
        }
        const fieldSchemas = {};
        for (const field of metadata.fields) {
            fieldSchemas[field.name] = this.buildFieldSchema(field);
        }
        const schema = zod_1.z.object(fieldSchemas);
        this.schemaCache.set(cacheKey, schema);
        return schema;
    }
    buildFieldSchema(field) {
        let schema;
        switch (field.type) {
            case 'string':
                schema = this.buildStringSchema(field);
                break;
            case 'number':
                schema = this.buildNumberSchema(field);
                break;
            case 'boolean':
                schema = zod_1.z.boolean();
                break;
            case 'date':
                schema = zod_1.z.string().datetime().or(zod_1.z.date());
                break;
            case 'enum':
                schema = this.buildEnumSchema(field);
                break;
            case 'relation':
                schema = zod_1.z.string().uuid();
                break;
            case 'jsonb':
                schema = zod_1.z.record(zod_1.z.any());
                break;
            default:
                schema = zod_1.z.any();
        }
        if (!field.required) {
            schema = schema.optional();
        }
        if (field.defaultValue !== undefined && field.defaultValue !== null) {
            schema = schema.default(field.defaultValue);
        }
        return schema;
    }
    buildStringSchema(field) {
        let schema = zod_1.z.string();
        const rules = field.validationRules || {};
        if (rules.min_length) {
            schema = schema.min(rules.min_length);
        }
        if (rules.max_length) {
            schema = schema.max(rules.max_length);
        }
        if (field.name.toLowerCase().includes('email')) {
            schema = schema.email();
        }
        if (field.name.toLowerCase().includes('url')) {
            schema = schema.url();
        }
        if (rules.pattern) {
            schema = schema.regex(new RegExp(rules.pattern));
        }
        return schema;
    }
    buildNumberSchema(field) {
        let schema = zod_1.z.number();
        const rules = field.validationRules || {};
        if (rules.min !== undefined) {
            schema = schema.min(rules.min);
        }
        if (rules.max !== undefined) {
            schema = schema.max(rules.max);
        }
        if (rules.step) {
            schema = schema.step(rules.step);
        }
        return schema;
    }
    buildEnumSchema(field) {
        const values = field.enumValues || field.validationRules?.values || [];
        if (values.length === 0) {
            return zod_1.z.string();
        }
        return zod_1.z.enum(values);
    }
    validate(metadata, data) {
        const schema = this.buildZodSchema(metadata);
        try {
            const result = schema.parse(data);
            return { isValid: true, data: result };
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const errors = {};
                for (const issue of error.issues) {
                    const path = issue.path.join('.');
                    if (!errors[path]) {
                        errors[path] = [];
                    }
                    errors[path].push(issue.message);
                }
                return { isValid: false, errors };
            }
            throw error;
        }
    }
    validateOrThrow(metadata, data) {
        const result = this.validate(metadata, data);
        if (!result.isValid) {
            const errorMessage = Object.entries(result.errors || {})
                .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
                .join('; ');
            throw new common_1.BadRequestException(`Validation failed: ${errorMessage}`);
        }
        return result.data;
    }
    validatePartial(metadata, data) {
        const schema = this.buildZodSchema(metadata);
        const partialSchema = schema.partial();
        try {
            const result = partialSchema.parse(data);
            return { isValid: true, data: result };
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const errors = {};
                for (const issue of error.issues) {
                    const path = issue.path.join('.');
                    if (!errors[path]) {
                        errors[path] = [];
                    }
                    errors[path].push(issue.message);
                }
                return { isValid: false, errors };
            }
            throw error;
        }
    }
    validateField(field, value) {
        const schema = this.buildFieldSchema(field);
        try {
            const result = schema.parse(value);
            return { isValid: true, data: result };
        }
        catch (error) {
            if (error instanceof zod_1.ZodError) {
                const errors = {};
                for (const issue of error.issues) {
                    errors[field.name] = [issue.message];
                }
                return { isValid: false, errors };
            }
            throw error;
        }
    }
    invalidateCache(tenantId, entityName) {
        const prefix = `${tenantId}:${entityName}:`;
        for (const key of Array.from(this.schemaCache.keys())) {
            if (key.startsWith(prefix)) {
                this.schemaCache.delete(key);
                this.logger.debug(`Invalidated schema cache for ${key}`);
            }
        }
    }
    clearAllCache() {
        this.schemaCache.clear();
        this.logger.debug('Cleared all schema cache');
    }
    getCacheStats() {
        return {
            size: this.schemaCache.size,
            keys: Array.from(this.schemaCache.keys()),
        };
    }
};
exports.SchemaValidatorService = SchemaValidatorService;
exports.SchemaValidatorService = SchemaValidatorService = SchemaValidatorService_1 = __decorate([
    (0, common_1.Injectable)()
], SchemaValidatorService);
//# sourceMappingURL=schema-validator.service.js.map