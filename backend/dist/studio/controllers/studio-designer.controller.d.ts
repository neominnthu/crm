import { StudioDesignerService } from '../services/studio-designer.service';
import { CreateEntitySchemaDto, UpdateEntitySchemaDto, CreateFieldDto, UpdateFieldDto, RelationshipDefinitionDto } from '../dtos/entity-schema.dto';
export declare class StudioDesignerController {
    private readonly designerService;
    constructor(designerService: StudioDesignerService);
    createEntity(dto: CreateEntitySchemaDto, req: any): Promise<import("../../entities/metadata-entity.entity").MetadataEntity>;
    listEntities(req: any): Promise<import("../../entities/metadata-entity.entity").MetadataEntity[]>;
    getEntity(entityType: string, req: any): Promise<import("../../entities/metadata-entity.entity").MetadataEntity>;
    updateEntity(entityType: string, dto: UpdateEntitySchemaDto, req: any): Promise<import("../../entities/metadata-entity.entity").MetadataEntity>;
    deleteEntity(entityType: string, req: any): Promise<void>;
    addField(entityType: string, dto: CreateFieldDto, req: any): Promise<import("../../entities/metadata-field.entity").MetadataField>;
    getFields(entityType: string, req: any): Promise<import("../../entities/metadata-field.entity").MetadataField[]>;
    updateField(entityType: string, fieldName: string, dto: UpdateFieldDto, req: any): Promise<import("../../entities/metadata-field.entity").MetadataField>;
    deleteField(entityType: string, fieldName: string, req: any): Promise<void>;
    createRelationship(dto: RelationshipDefinitionDto, req: any): Promise<import("../../entities/metadata-relationship.entity").MetadataRelationship>;
}
