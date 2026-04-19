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
exports.DynamicEntityController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const dynamic_entity_service_1 = require("../services/dynamic-entity.service");
const metadata_service_1 = require("../services/metadata.service");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const throttler_2 = require("@nestjs/throttler");
let DynamicEntityController = class DynamicEntityController {
    constructor(dynamicEntityService, metadataService) {
        this.dynamicEntityService = dynamicEntityService;
        this.metadataService = metadataService;
    }
    async createEntity(entityType, data, req) {
        if (!req.user?.tenantId) {
            throw new Error('SECURITY ERROR: Missing tenant context in JWT');
        }
        const tenantId = req.user.tenantId;
        const userId = req.user.sub;
        const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
        }
        return this.dynamicEntityService.createEntity(tenantId, entityType, data, userId);
    }
    async createEntities(entityType, records, req) {
        if (!req.user?.tenantId) {
            throw new Error('SECURITY ERROR: Missing tenant context in JWT');
        }
        const tenantId = req.user.tenantId;
        const userId = req.user.sub;
        const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
        }
        return this.dynamicEntityService.createEntities(tenantId, entityType, records, userId);
    }
    async getEntities(entityType, filters, req) {
        if (!req.user?.tenantId) {
            throw new Error('SECURITY ERROR: Missing tenant context in JWT');
        }
        const tenantId = req.user.tenantId;
        const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
        }
        return this.dynamicEntityService.getEntities(tenantId, entityType, filters);
    }
    async getEntityById(entityType, id, req) {
        if (!req.user?.tenantId) {
            throw new Error('SECURITY ERROR: Missing tenant context in JWT');
        }
        const tenantId = req.user.tenantId;
        const metadata = await this.metadataService.getEntityMetadata(tenantId, entityType);
        if (!metadata) {
            throw new Error(`Invalid entity type '${entityType}' for tenant ${tenantId}`);
        }
        return this.dynamicEntityService.getEntityById(tenantId, entityType, id);
    }
    async updateEntity(entityType, id, data, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const userId = req.user?.sub;
        return this.dynamicEntityService.updateEntity(tenantId, entityType, id, data, userId);
    }
    async deleteEntity(entityType, id, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const userId = req.user?.sub;
        await this.dynamicEntityService.deleteEntity(tenantId, entityType, id, userId);
        return { message: 'Entity deleted successfully' };
    }
};
exports.DynamicEntityController = DynamicEntityController;
__decorate([
    (0, common_1.Post)(),
    (0, throttler_1.Throttle)(50, 60),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "createEntity", null);
__decorate([
    (0, common_1.Post)('bulk'),
    (0, throttler_1.Throttle)(20, 60),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Array, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "createEntities", null);
__decorate([
    (0, common_1.Get)(),
    (0, throttler_1.Throttle)(100, 60),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Query)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "getEntities", null);
__decorate([
    (0, common_1.Get)(':id'),
    (0, throttler_1.Throttle)(100, 60),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "getEntityById", null);
__decorate([
    (0, common_1.Put)(':id'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Body)()),
    __param(3, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "updateEntity", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityType')),
    __param(1, (0, common_1.Param)('id')),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String, Object]),
    __metadata("design:returntype", Promise)
], DynamicEntityController.prototype, "deleteEntity", null);
exports.DynamicEntityController = DynamicEntityController = __decorate([
    (0, common_1.Controller)(':entityType'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard, throttler_2.ThrottlerGuard),
    __metadata("design:paramtypes", [dynamic_entity_service_1.DynamicEntityService,
        metadata_service_1.MetadataService])
], DynamicEntityController);
//# sourceMappingURL=dynamic-entity.controller.js.map