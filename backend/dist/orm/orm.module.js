"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OrmModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../entities/metadata-relationship.entity");
const dynamic_entity_entity_1 = require("../entities/dynamic-entity.entity");
const metadata_registry_service_1 = require("./metadata-registry.service");
const schema_validator_service_1 = require("./schema-validator.service");
const dynamic_orm_builder_service_1 = require("./dynamic-orm-builder.service");
const advanced_orm_service_1 = require("./advanced-orm.service");
let OrmModule = class OrmModule {
};
exports.OrmModule = OrmModule;
exports.OrmModule = OrmModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([
                metadata_entity_entity_1.MetadataEntity,
                metadata_field_entity_1.MetadataField,
                metadata_relationship_entity_1.MetadataRelationship,
                dynamic_entity_entity_1.DynamicEntity,
            ]),
        ],
        providers: [
            metadata_registry_service_1.MetadataRegistryService,
            schema_validator_service_1.SchemaValidatorService,
            dynamic_orm_builder_service_1.DynamicOrmBuilderService,
            advanced_orm_service_1.AdvancedOrmService,
        ],
        exports: [
            metadata_registry_service_1.MetadataRegistryService,
            schema_validator_service_1.SchemaValidatorService,
            dynamic_orm_builder_service_1.DynamicOrmBuilderService,
            advanced_orm_service_1.AdvancedOrmService,
        ],
    })
], OrmModule);
//# sourceMappingURL=orm.module.js.map