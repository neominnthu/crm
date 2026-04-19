import { User } from './user.entity';
import { MetadataEntity } from './metadata-entity.entity';
import { MetadataRelationship } from './metadata-relationship.entity';
import { DynamicEntity } from './dynamic-entity.entity';
export declare class Tenant {
    id: string;
    name: string;
    domain: string;
    created_at: Date;
    updated_at: Date;
    users: User[];
    metadataEntities: MetadataEntity[];
    metadataRelationships: MetadataRelationship[];
    dynamicEntities: DynamicEntity[];
}
