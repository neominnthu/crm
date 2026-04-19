// File: backend/src/studio/dtos/entity-schema.dto.ts
// Purpose: Data Transfer Objects for Entity Schema Design
//
// Supports:
// - Entity type creation and modification
// - Field management (add/remove/update)
// - Relationship management
// - View inheritance and patches

import { PartialType } from '@nestjs/mapped-types';

export class CreateEntitySchemaDto {
  entityType: string; // e.g., 'contact', 'lead', 'opportunity'
  label: string; // Display name
  description?: string;
  icon?: string; // Icon name for UI
  color?: string; // Color for UI
  inheritsFrom?: string; // Base entity type for inheritance
}

export class UpdateEntitySchemaDto {
  label?: string;
  description?: string;
  icon?: string;
  color?: string;
}

export class FieldDefinitionDto {
  name: string; // Field name (snake_case)
  label: string; // Display name
  type: 'text' | 'email' | 'number' | 'decimal' | 'boolean' | 'date' | 'datetime' | 'selection' | 'relationship' | 'many2many' | 'json';
  required?: boolean;
  readonly?: boolean;
  helpText?: string;
  placeholder?: string;
  default?: any;
  
  // For selection fields
  selection?: { value: string; label: string }[];
  
  // For number fields
  min?: number;
  max?: number;
  
  // For text fields
  maxLength?: number;
  pattern?: string; // Regex validation
  
  // For relationship fields
  relationshipEntityType?: string;
  relationshipType?: 'many2one' | 'one2many' | 'many2many';
  reverseFieldName?: string;
}

export class CreateFieldDto extends FieldDefinitionDto {}
export class UpdateFieldDto extends PartialType(FieldDefinitionDto) {}

export class RelationshipDefinitionDto {
  name: string;
  fromEntity: string;
  toEntity: string;
  type: 'many2one' | 'one2many' | 'many2many';
  fromFieldName: string;
  toFieldName: string;
  cascadeDelete?: boolean;
}

export class ViewPatchDto {
  // RFC 6902 JSON Patch operations
  operations: JsonPatchOperation[];
}

export interface JsonPatchOperation {
  op: 'add' | 'remove' | 'replace' | 'move' | 'copy' | 'test';
  path: string;
  value?: any;
  from?: string;
}

export class ViewInheritanceDto {
  baseEntityType: string;
  patches: JsonPatchOperation[];
}

export class BulkFieldOperationDto {
  create?: FieldDefinitionDto[];
  update?: Record<string, Partial<FieldDefinitionDto>>;
  delete?: string[]; // Field names to delete
}