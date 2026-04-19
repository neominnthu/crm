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
Object.defineProperty(exports, "__esModule", { value: true });
exports.MetadataRelationship = void 0;
const typeorm_1 = require("typeorm");
const tenant_entity_1 = require("./tenant.entity");
const metadata_entity_entity_1 = require("./metadata-entity.entity");
let MetadataRelationship = class MetadataRelationship {
};
exports.MetadataRelationship = MetadataRelationship;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)('uuid'),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "tenant_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => tenant_entity_1.Tenant, tenant => tenant.metadataRelationships, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'tenant_id' }),
    __metadata("design:type", tenant_entity_1.Tenant)
], MetadataRelationship.prototype, "tenant", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "from_entity_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => metadata_entity_entity_1.MetadataEntity, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'from_entity_id' }),
    __metadata("design:type", metadata_entity_entity_1.MetadataEntity)
], MetadataRelationship.prototype, "fromEntity", void 0);
__decorate([
    (0, typeorm_1.Column)('uuid'),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "to_entity_id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => metadata_entity_entity_1.MetadataEntity, { onDelete: 'CASCADE' }),
    (0, typeorm_1.JoinColumn)({ name: 'to_entity_id' }),
    __metadata("design:type", metadata_entity_entity_1.MetadataEntity)
], MetadataRelationship.prototype, "toEntity", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 50 }),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "relationship_type", void 0);
__decorate([
    (0, typeorm_1.Column)({ length: 255, nullable: true }),
    __metadata("design:type", String)
], MetadataRelationship.prototype, "foreign_key_name", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], MetadataRelationship.prototype, "created_at", void 0);
exports.MetadataRelationship = MetadataRelationship = __decorate([
    (0, typeorm_1.Entity)('metadata_relationships'),
    (0, typeorm_1.Unique)(['from_entity_id', 'to_entity_id', 'relationship_type'])
], MetadataRelationship);
//# sourceMappingURL=metadata-relationship.entity.js.map