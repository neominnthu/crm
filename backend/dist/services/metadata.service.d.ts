import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
export interface EntityMetadata {
    id: string;
    tenantId: string;
    name: string;
    description?: string;
    fields: FieldMetadata[];
    relationships: RelationshipMetadata[];
    isCustom: boolean;
    createdAt: Date;
}
export interface FieldMetadata {
    id: string;
    name: string;
    type: string;
    required: boolean;
    defaultValue?: any;
    validationRules?: any;
    displayOrder: number;
}
export interface RelationshipMetadata {
    id: string;
    fromEntityId: string;
    toEntityId: string;
    fromEntityName?: string;
    toEntityName?: string;
    type: string;
    foreignKeyName?: string;
}
export declare class MetadataService {
    private readonly metadataEntityRepo;
    private readonly metadataFieldRepo;
    private readonly metadataRelationshipRepo;
    private readonly logger;
    private readonly metadataCache;
    constructor(metadataEntityRepo: Repository<MetadataEntity>, metadataFieldRepo: Repository<MetadataField>, metadataRelationshipRepo: Repository<MetadataRelationship>);
    loadMetadataForTenant(tenantId: string): Promise<EntityMetadata[]>;
    getEntityMetadata(tenantId: string, entityIdentifier: string): Promise<EntityMetadata | undefined>;
    private isUuid;
    invalidateCache(tenantId: string): Promise<void>;
}
