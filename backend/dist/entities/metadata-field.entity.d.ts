import { MetadataEntity } from './metadata-entity.entity';
export declare class MetadataField {
    id: string;
    entity_id: string;
    entity: MetadataEntity;
    name: string;
    type: string;
    required: boolean;
    default_value: any;
    validation_rules: any;
    display_order: number;
    is_active: boolean;
    is_custom: boolean;
    created_at: Date;
    updated_at: Date;
}
