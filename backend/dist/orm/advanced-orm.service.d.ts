import { Repository } from 'typeorm';
import { DynamicEntity } from '../entities/dynamic-entity.entity';
import { EventBusService } from '../events/event-bus.service';
import { MetadataRegistryService } from './metadata-registry.service';
export declare class RecordSet {
    readonly ids: string[];
    readonly entityType: string;
    readonly tenantId: string;
    private readonly orm;
    private cache;
    private prefetchedData;
    constructor(ids: string[], entityType: string, tenantId: string, orm: AdvancedOrmService);
    fetch(...fieldNames: string[]): Promise<DynamicEntity[]>;
    exists(): Promise<boolean>;
    ensure_one(): Promise<DynamicEntity>;
    filter(domain: any[][]): Promise<RecordSet>;
    union(other: RecordSet): RecordSet;
    intersection(other: RecordSet): RecordSet;
    difference(other: RecordSet): RecordSet;
    write(values: Record<string, any>): Promise<void>;
    unlink(): Promise<void>;
    map<T>(callback: (record: DynamicEntity) => T): Promise<T[]>;
    filterAsync(callback: (record: DynamicEntity) => Promise<boolean>): Promise<RecordSet>;
}
export declare class AdvancedOrmService {
    private readonly dynamicEntityRepo;
    private readonly eventBus;
    private readonly metadataRegistry;
    private readonly logger;
    private readonly recordCache;
    private readonly fieldCache;
    constructor(dynamicEntityRepo: Repository<DynamicEntity>, eventBus: EventBusService, metadataRegistry: MetadataRegistryService);
    search(entityType: string, domain: any[][], tenantId: string, scopeIds?: string[]): Promise<string[]>;
    fetchRecords(entityType: string, ids: string[], _fieldNames: string[], tenantId: string): Promise<DynamicEntity[]>;
    countRecords(entityType: string, ids: string[], tenantId: string): Promise<number>;
    updateRecords(entityType: string, ids: string[], values: Record<string, any>, tenantId: string): Promise<void>;
    deleteRecords(entityType: string, ids: string[], tenantId: string): Promise<void>;
    private applyDomainFilter;
    clearCache(entityType: string): void;
    getCacheStats(): any;
}
