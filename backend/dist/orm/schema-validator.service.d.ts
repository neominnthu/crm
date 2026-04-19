import { ZodSchema } from 'zod';
import { EntityMetadata, FieldMetadata } from './metadata-registry.service';
export interface ValidationResult {
    isValid: boolean;
    data?: any;
    errors?: Record<string, string[]>;
}
export declare class SchemaValidatorService {
    private readonly logger;
    private schemaCache;
    buildZodSchema(metadata: EntityMetadata): ZodSchema;
    private buildFieldSchema;
    private buildStringSchema;
    private buildNumberSchema;
    private buildEnumSchema;
    validate(metadata: EntityMetadata, data: any): ValidationResult;
    validateOrThrow(metadata: EntityMetadata, data: any): any;
    validatePartial(metadata: EntityMetadata, data: any): ValidationResult;
    validateField(field: FieldMetadata, value: any): ValidationResult;
    invalidateCache(tenantId: string, entityName: string): void;
    clearAllCache(): void;
    getCacheStats(): {
        size: number;
        keys: string[];
    };
}
