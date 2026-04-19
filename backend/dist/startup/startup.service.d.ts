import { Repository } from 'typeorm';
import { Tenant } from '../entities/tenant.entity';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
export declare class StartupService {
    private readonly tenantRepo;
    private readonly metadataEntityRepo;
    private readonly metadataFieldRepo;
    private readonly logger;
    constructor(tenantRepo: Repository<Tenant>, metadataEntityRepo: Repository<MetadataEntity>, metadataFieldRepo: Repository<MetadataField>);
    initializeDatabase(): Promise<void>;
    private ensureDefaultTenant;
    private ensureDefaultMetadata;
}
