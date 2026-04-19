"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.StudioDesignerController = void 0;
const common_1 = require("@nestjs/common");
const jwt_auth_guard_1 = require("../../auth/jwt-auth.guard");
const roles_guard_1 = require("../../auth/roles.guard");
const roles_decorator_1 = require("../../auth/roles.decorator");
const studio_designer_service_1 = require("../services/studio-designer.service");
const entity_schema_dto_1 = require("../dtos/entity-schema.dto");
let StudioDesignerController = class StudioDesignerController {
    constructor(designerService) {
        this.designerService = designerService;
    }
    async createEntity(dto, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.createEntitySchema(tenantId, dto);
    }
    async listEntities(req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.listEntitySchemas(tenantId);
    }
    async getEntity(entityType, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.getEntitySchema(tenantId, entityType);
    }
    async updateEntity(entityType, dto, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.updateEntitySchema(tenantId, entityType, dto);
    }
    async deleteEntity(entityType, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        await this.designerService.deleteEntitySchema(tenantId, entityType);
    }
    async addField(entityType, dto, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.addField(tenantId, entityType, dto);
    }
    async getFields(entityType, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const entity = await this.designerService.getEntitySchema(tenantId, entityType);
        return entity.fields || [];
    }
    async updateField(entityType, fieldName, dto, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.updateField(tenantId, entityType, fieldName, dto);
    }
    async deleteField(entityType, fieldName, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        await this.designerService.removeField(tenantId, entityType, fieldName);
    }
    async createRelationship(dto, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.designerService.createRelationship(tenantId, dto);
    }
};
exports.StudioDesignerController = StudioDesignerController;
__decorate([
    (0, common_1.Post)('entities'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entity_schema_dto_1.CreateEntitySchemaDto, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "createEntity", null);
__decorate([
    (0, common_1.Get)('entities'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "listEntities", null);
__decorate([
    (0, common_1.Get)('entities/:entityType'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "getEntity", null);
__decorate([
    (0, common_1.Put)('entities/:entityType'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, entity_schema_dto_1.UpdateEntitySchemaDto, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "updateEntity", null);
__decorate([
    (0, common_1.Delete)('entities/:entityType'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "deleteEntity", null);
__decorate([
    (0, common_1.Post)('entities/:entityType/fields'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, entity_schema_dto_1.CreateFieldDto, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "addField", null);
__decorate([
    (0, common_1.Get)('entities/:entityType/fields'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "getFields", null);
__decorate([
    (0, common_1.Put)('entities/:entityType/fields/:fieldName'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('fieldName')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, entity_schema_dto_1.UpdateFieldDto, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "updateField", null);
__decorate([
    (0, common_1.Delete)('entities/:entityType/fields/:fieldName'),
    (0, common_1.HttpCode)(common_1.HttpStatus.NO_CONTENT),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('fieldName')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "deleteField", null);
__decorate([
    (0, common_1.Post)('relationships'),
    (0, common_1.HttpCode)(common_1.HttpStatus.CREATED),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [entity_schema_dto_1.RelationshipDefinitionDto, Object]),
    __metadata("design:returntype", Promise)
], StudioDesignerController.prototype, "createRelationship", null);
exports.StudioDesignerController = StudioDesignerController = __decorate([
    (0, common_1.Controller)('studio'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('admin'),
    __metadata("design:paramtypes", [studio_designer_service_1.StudioDesignerService])
], StudioDesignerController);
//# sourceMappingURL=studio-designer.controller.js.map