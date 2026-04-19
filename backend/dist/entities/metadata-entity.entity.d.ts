import { Tenant } from './tenant.entity';
import { MetadataField } from './metadata-field.entity';
export declare class MetadataEntity {
    id: string;
    tenant_id: string;
    tenant: Tenant;
    name: string;
    description: string;
    is_active: boolean;
    is_custom: boolean;
    created_at: Date;
    updated_at: Date;
    fields: MetadataField[];
}
