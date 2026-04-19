import { MetadataService } from '../services/metadata.service';
import { Repository } from 'typeorm';
import { MetadataEntity } from '../entities/metadata-entity.entity';
import { MetadataField } from '../entities/metadata-field.entity';
import { MetadataRelationship } from '../entities/metadata-relationship.entity';
import { CreateEntityDto } from '../dtos/create-entity.dto';
import { CreateFieldDto } from '../dtos/create-field.dto';
import { CreateRelationshipDto } from '../dtos/create-relationship.dto';
export declare class MetadataController {
    private readonly metadataService;
    private readonly metadataEntityRepo;
    private readonly metadataFieldRepo;
    private readonly metadataRelationshipRepo;
    constructor(metadataService: MetadataService, metadataEntityRepo: Repository<MetadataEntity>, metadataFieldRepo: Repository<MetadataField>, metadataRelationshipRepo: Repository<MetadataRelationship>);
    getEntities(req: any): Promise<import("../services/metadata.service").EntityMetadata[]>;
    getEntity(entityIdentifier: string, req: any): Promise<import("../services/metadata.service").EntityMetadata>;
    createEntity(data: CreateEntityDto, req: any): Promise<MetadataEntity>;
    createField(entityId: string, data: CreateFieldDto, req: any): Promise<MetadataField>;
    createRelationship(data: CreateRelationshipDto, req: any): Promise<MetadataRelationship>;
}
