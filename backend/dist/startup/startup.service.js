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
var StartupService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StartupService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const tenant_entity_1 = require("../entities/tenant.entity");
const metadata_entity_entity_1 = require("../entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../entities/metadata-field.entity");
let StartupService = StartupService_1 = class StartupService {
    constructor(tenantRepo, metadataEntityRepo, metadataFieldRepo) {
        this.tenantRepo = tenantRepo;
        this.metadataEntityRepo = metadataEntityRepo;
        this.metadataFieldRepo = metadataFieldRepo;
        this.logger = new common_1.Logger(StartupService_1.name);
    }
    async initializeDatabase() {
        this.logger.log('Initializing database...');
        try {
            await this.ensureDefaultTenant();
            await this.ensureDefaultMetadata();
            this.logger.log('Database initialization completed');
        }
        catch (error) {
            this.logger.error(`Database initialization failed: ${error.message}`);
            throw error;
        }
    }
    async ensureDefaultTenant() {
        const defaultTenant = await this.tenantRepo.findOne({
            where: { name: 'default' },
        });
        if (!defaultTenant) {
            this.logger.log('Creating default tenant...');
            const tenant = this.tenantRepo.create({
                name: 'default',
            });
            await this.tenantRepo.save(tenant);
            this.logger.log('Default tenant created');
        }
    }
    async ensureDefaultMetadata() {
        const defaultTenant = await this.tenantRepo.findOne({
            where: { name: 'default' },
        });
        if (!defaultTenant) {
            throw new Error('Default tenant not found');
        }
        const contactEntity = await this.metadataEntityRepo.findOne({
            where: { tenant_id: defaultTenant.id, name: 'contact' },
        });
        if (!contactEntity) {
            this.logger.log('Creating default contact entity metadata...');
            const entity = this.metadataEntityRepo.create({
                tenant_id: defaultTenant.id,
                name: 'contact',
                description: 'Contact entity for CRM',
                is_custom: false,
            });
            const savedEntity = await this.metadataEntityRepo.save(entity);
            const fields = [
                {
                    entity_id: savedEntity.id,
                    name: 'first_name',
                    type: 'string',
                    required: true,
                    display_order: 1,
                },
                {
                    entity_id: savedEntity.id,
                    name: 'last_name',
                    type: 'string',
                    required: true,
                    display_order: 2,
                },
                {
                    entity_id: savedEntity.id,
                    name: 'email',
                    type: 'string',
                    required: false,
                    display_order: 3,
                },
                {
                    entity_id: savedEntity.id,
                    name: 'phone',
                    type: 'string',
                    required: false,
                    display_order: 4,
                },
                {
                    entity_id: savedEntity.id,
                    name: 'company',
                    type: 'string',
                    required: false,
                    display_order: 5,
                },
            ];
            for (const fieldData of fields) {
                const field = this.metadataFieldRepo.create(fieldData);
                await this.metadataFieldRepo.save(field);
            }
            this.logger.log('Default contact entity metadata created');
        }
    }
};
exports.StartupService = StartupService;
exports.StartupService = StartupService = StartupService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, typeorm_1.InjectRepository)(tenant_entity_1.Tenant)),
    __param(1, (0, typeorm_1.InjectRepository)(metadata_entity_entity_1.MetadataEntity)),
    __param(2, (0, typeorm_1.InjectRepository)(metadata_field_entity_1.MetadataField)),
    __metadata("design:paramtypes", [typeorm_2.Repository,
        typeorm_2.Repository,
        typeorm_2.Repository])
], StartupService);
//# sourceMappingURL=startup.service.js.map