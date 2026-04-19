"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudioModule = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../entities/metadata-relationship.entity");
const studio_designer_service_1 = require("./services/studio-designer.service");
const studio_designer_controller_1 = require("./controllers/studio-designer.controller");
const orm_module_1 = require("../orm/orm.module");
const events_module_1 = require("../events/events.module");
let StudioModule = class StudioModule {
};
exports.StudioModule = StudioModule;
exports.StudioModule = StudioModule = __decorate([
    (0, common_1.Module)({
        imports: [
            typeorm_1.TypeOrmModule.forFeature([metadata_entity_entity_1.MetadataEntity, metadata_field_entity_1.MetadataField, metadata_relationship_entity_1.MetadataRelationship]),
            orm_module_1.OrmModule,
            events_module_1.EventsModule,
        ],
        controllers: [studio_designer_controller_1.StudioDesignerController],
        providers: [studio_designer_service_1.StudioDesignerService],
        exports: [studio_designer_service_1.StudioDesignerService],
    })
], StudioModule);
//# sourceMappingURL=studio.module.js.map