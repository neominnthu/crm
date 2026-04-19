import { EntityMetadata, FieldMetadata } from './metadata-registry.service';
export declare class DynamicOrmBuilderService {
    private readonly logger;
    private generatedEntities;
    buildEntity(metadata: EntityMetadata): any;
    buildCreateDto(metadata: EntityMetadata): any;
    buildUpdateDto(metadata: EntityMetadata): any;
    getGeneratedEntities(): Map<string, any>;
    clearCache(tenantId?: string, entityName?: string): void;
    private toPascalCase;
    buildQuery(metadata: EntityMetadata): QueryBuilderConfig;
    generateJsonbFilter(field: FieldMetadata, operator: string, value: any): {
        sql: string;
        params: any[];
    };
    getCacheStats(): {
        size: number;
        keys: string[];
    };
}
export interface QueryBuilderConfig {
    entityType: string;
    tenantId: string;
    fields: FieldMetadata[];
    relationships: any[];
}
