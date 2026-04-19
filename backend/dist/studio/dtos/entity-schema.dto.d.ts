export declare class CreateEntitySchemaDto {
    entityType: string;
    label: string;
    description?: string;
    icon?: string;
    color?: string;
    inheritsFrom?: string;
}
export declare class UpdateEntitySchemaDto {
    label?: string;
    description?: string;
    icon?: string;
    color?: string;
}
export declare class FieldDefinitionDto {
    name: string;
    label: string;
    type: 'text' | 'email' | 'number' | 'decimal' | 'boolean' | 'date' | 'datetime' | 'selection' | 'relationship' | 'many2many' | 'json';
    required?: boolean;
    readonly?: boolean;
    helpText?: string;
    placeholder?: string;
    default?: any;
    selection?: {
        value: string;
        label: string;
    }[];
    min?: number;
    max?: number;
    maxLength?: number;
    pattern?: string;
    relationshipEntityType?: string;
    relationshipType?: 'many2one' | 'one2many' | 'many2many';
    reverseFieldName?: string;
}
export declare class CreateFieldDto extends FieldDefinitionDto {
}
declare const UpdateFieldDto_base: import("@nestjs/mapped-types").MappedType<Partial<FieldDefinitionDto>>;
export declare class UpdateFieldDto extends UpdateFieldDto_base {
}
export declare class RelationshipDefinitionDto {
    name: string;
    fromEntity: string;
    toEntity: string;
    type: 'many2one' | 'one2many' | 'many2many';
    fromFieldName: string;
    toFieldName: string;
    cascadeDelete?: boolean;
}
export declare class ViewPatchDto {
    operations: JsonPatchOperation[];
}
export interface JsonPatchOperation {
    op: 'add' | 'remove' | 'replace' | 'move' | 'copy' | 'test';
    path: string;
    value?: any;
    from?: string;
}
export declare class ViewInheritanceDto {
    baseEntityType: string;
    patches: JsonPatchOperation[];
}
export declare class BulkFieldOperationDto {
    create?: FieldDefinitionDto[];
    update?: Record<string, Partial<FieldDefinitionDto>>;
    delete?: string[];
}
export {};
