import { DynamicEntityService } from '../services/dynamic-entity.service';
import { MetadataService } from '../services/metadata.service';
export declare class DynamicEntityController {
    private readonly dynamicEntityService;
    private readonly metadataService;
    constructor(dynamicEntityService: DynamicEntityService, metadataService: MetadataService);
    createEntity(entityType: string, data: any, req: any): Promise<import("../entities/dynamic-entity.entity").DynamicEntity>;
    createEntities(entityType: string, records: any[], req: any): Promise<import("../entities/dynamic-entity.entity").DynamicEntity[]>;
    getEntities(entityType: string, filters: any, req: any): Promise<import("../entities/dynamic-entity.entity").DynamicEntity[]>;
    getEntityById(entityType: string, id: string, req: any): Promise<import("../entities/dynamic-entity.entity").DynamicEntity>;
    updateEntity(entityType: string, id: string, data: any, req: any): Promise<import("../entities/dynamic-entity.entity").DynamicEntity>;
    deleteEntity(entityType: string, id: string, req: any): Promise<{
        message: string;
    }>;
}
