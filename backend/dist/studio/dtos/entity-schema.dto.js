"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BulkFieldOperationDto = exports.ViewInheritanceDto = exports.ViewPatchDto = exports.RelationshipDefinitionDto = exports.UpdateFieldDto = exports.CreateFieldDto = exports.FieldDefinitionDto = exports.UpdateEntitySchemaDto = exports.CreateEntitySchemaDto = void 0;
const mapped_types_1 = require("@nestjs/mapped-types");
class CreateEntitySchemaDto {
}
exports.CreateEntitySchemaDto = CreateEntitySchemaDto;
class UpdateEntitySchemaDto {
}
exports.UpdateEntitySchemaDto = UpdateEntitySchemaDto;
class FieldDefinitionDto {
}
exports.FieldDefinitionDto = FieldDefinitionDto;
class CreateFieldDto extends FieldDefinitionDto {
}
exports.CreateFieldDto = CreateFieldDto;
class UpdateFieldDto extends (0, mapped_types_1.PartialType)(FieldDefinitionDto) {
}
exports.UpdateFieldDto = UpdateFieldDto;
class RelationshipDefinitionDto {
}
exports.RelationshipDefinitionDto = RelationshipDefinitionDto;
class ViewPatchDto {
}
exports.ViewPatchDto = ViewPatchDto;
class ViewInheritanceDto {
}
exports.ViewInheritanceDto = ViewInheritanceDto;
class BulkFieldOperationDto {
}
exports.BulkFieldOperationDto = BulkFieldOperationDto;
//# sourceMappingURL=entity-schema.dto.js.map