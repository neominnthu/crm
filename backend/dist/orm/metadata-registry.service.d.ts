import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
export interface FieldMetadata {
    id: string;
    name: string;
    type: 'string' | 'number' | 'boolean' | 'date' | 'enum' | 'relation' | 'jsonb';
    required: boolean;
    defaultValue?: any;
    validationRules?: Record<string, any>;
    displayOrder: number;
    isCustom?: boolean;
    enumValues?: string[];
    targetEntity?: string;
}
export interface RelationshipMetadata {
    id: string;
    fromEntityId: string;
    toEntityId: string;
    fromEntityName: string;
    toEntityName: string;
    type: 'many-to-one' | 'one-to-many' | 'many-to-many';
    foreignKeyName: string;
}
export interface EntityMetadata {
    id: string;
    tenantId: string;
    name: string;
    description: string;
    fields: FieldMetadata[];
    relationships: RelationshipMetadata[];
    isCustom: boolean;
    createdAt: Date;
}
export declare class MetadataRegistryService {
    private metadataEntityRepo;
    private metadataFieldRepo;
    private metadataRelationshipRepo;
    private readonly logger;
    private cache;
    constructor(metadataEntityRepo: Repository<MetadataEntity>, metadataFieldRepo: Repository<MetadataField>, metadataRelationshipRepo: Repository<MetadataRelationship>);
    getEntityMetadata(tenantId: string, entityName: string): Promise<EntityMetadata | null>;
    getAllEntities(tenantId: string): Promise<EntityMetadata[]>;
    invalidateCache(tenantId: string, entityName: string): void;
    invalidateTenantCache(tenantId: string): void;
    preloadMetadata(tenantId: string): Promise<void>;
    getCacheStats(): {
        size: number;
        keys: string[];
    };
    clearCache(): void;
    resolveRelationshipTarget(tenantId: string, relationship: RelationshipMetadata): Promise<EntityMetadata | null>;
}
