import { Tenant } from './tenant.entity';
import { MetadataEntity } from './metadata-entity.entity';
export declare class MetadataRelationship {
    id: string;
    tenant_id: string;
    tenant: Tenant;
    from_entity_id: string;
    fromEntity: MetadataEntity;
    to_entity_id: string;
    toEntity: MetadataEntity;
    relationship_type: string;
    foreign_key_name: string;
    created_at: Date;
}
