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
exports.MetadataController = void 0;
const common_1 = require("@nestjs/common");
const metadata_service_1 = require("../services/metadata.service");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../entities/metadata-relationship.entity");
const jwt_auth_guard_1 = require("../auth/jwt-auth.guard");
const roles_guard_1 = require("../auth/roles.guard");
const roles_decorator_1 = require("../auth/roles.decorator");
const create_entity_dto_1 = require("../dtos/create-entity.dto");
const create_field_dto_1 = require("../dtos/create-field.dto");
const create_relationship_dto_1 = require("../dtos/create-relationship.dto");
let MetadataController = class MetadataController {
    constructor(metadataService, metadataEntityRepo, metadataFieldRepo, metadataRelationshipRepo) {
        this.metadataService = metadataService;
        this.metadataEntityRepo = metadataEntityRepo;
        this.metadataFieldRepo = metadataFieldRepo;
        this.metadataRelationshipRepo = metadataRelationshipRepo;
    }
    async getEntities(req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        return this.metadataService.loadMetadataForTenant(tenantId);
    }
    async getEntity(entityIdentifier, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const metadata = await this.metadataService.getEntityMetadata(tenantId, entityIdentifier);
        if (!metadata) {
            throw new common_1.NotFoundException(`Entity metadata '${entityIdentifier}' not found for tenant ${tenantId}`);
        }
        return metadata;
    }
    async createEntity(data, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const entity = this.metadataEntityRepo.create({
            tenant_id: tenantId,
            name: data.name,
            description: data.description,
        });
        const saved = await this.metadataEntityRepo.save(entity);
        await this.metadataService.invalidateCache(tenantId);
        return saved;
    }
    async createField(entityId, data, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const metadataEntity = await this.metadataEntityRepo.findOne({
            where: { id: entityId, tenant_id: tenantId },
        });
        if (!metadataEntity) {
            throw new common_1.NotFoundException(`Metadata entity ${entityId} not found for tenant ${tenantId}`);
        }
        const field = this.metadataFieldRepo.create({
            entity_id: entityId,
            name: data.name,
            type: data.type,
            required: data.required || false,
            default_value: data.defaultValue,
            validation_rules: data.validationRules,
            display_order: data.displayOrder || 0,
        });
        const saved = await this.metadataFieldRepo.save(field);
        await this.metadataService.invalidateCache(tenantId);
        return saved;
    }
    async createRelationship(data, req) {
        const tenantId = req.user?.tenantId || req.tenantId;
        const fromEntity = await this.metadataEntityRepo.findOne({
            where: { id: data.fromEntityId, tenant_id: tenantId },
        });
        const toEntity = await this.metadataEntityRepo.findOne({
            where: { id: data.toEntityId, tenant_id: tenantId },
        });
        if (!fromEntity || !toEntity) {
            throw new common_1.NotFoundException('One or both metadata entities specified for the relationship were not found');
        }
        const relationship = this.metadataRelationshipRepo.create({
            tenant_id: tenantId,
            from_entity_id: data.fromEntityId,
            to_entity_id: data.toEntityId,
            relationship_type: data.relationshipType,
            foreign_key_name: data.foreignKeyName,
        });
        const saved = await this.metadataRelationshipRepo.save(relationship);
        await this.metadataService.invalidateCache(tenantId);
        return saved;
    }
};
exports.MetadataController = MetadataController;
__decorate([
    (0, common_1.Get)('entities'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], MetadataController.prototype, "getEntities", null);
__decorate([
    (0, common_1.Get)('entities/:entityIdentifier'),
    (0, roles_decorator_1.Roles)('admin', 'user'),
    __param(0, (0, common_1.Param)('entityIdentifier')),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", Promise)
], MetadataController.prototype, "getEntity", null);
__decorate([
    (0, common_1.Post)('entities'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_entity_dto_1.CreateEntityDto, Object]),
    __metadata("design:returntype", Promise)
], MetadataController.prototype, "createEntity", null);
__decorate([
    (0, common_1.Post)('entities/:entityId/fields'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Param)('entityId')),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, create_field_dto_1.CreateFieldDto, Object]),
    __metadata("design:returntype", Promise)
], MetadataController.prototype, "createField", null);
__decorate([
    (0, common_1.Post)('relationships'),
    (0, roles_decorator_1.Roles)('admin'),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Request)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [create_relationship_dto_1.CreateRelationshipDto, Object]),
    __metadata("design:returntype", Promise)
], MetadataController.prototype, "createRelationship", null);
exports.MetadataController = MetadataController = __decorate([
    (0, common_1.Controller)('metadata'),
    (0, common_1.UseGuards)(jwt_auth_guard_1.JwtAuthGuard, roles_guard_1.RolesGuard),
    __param(1, (0, typeorm_1.InjectRepository)(metadata_entity_entity_1.MetadataEntity)),
    __param(2, (0, typeorm_1.InjectRepository)(metadata_field_entity_1.MetadataField)),
    __param(3, (0, typeorm_1.InjectRepository)(metadata_relationship_entity_1.MetadataRelationship)),
    __metadata("design:paramtypes", [metadata_service_1.MetadataService,
        typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], MetadataController);
//# sourceMappingURL=metadata.controller.js.map