"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const typeorm_1 = require("@nestjs/typeorm");
const dynamic_entity_service_1 = require("../src/services/dynamic-entity.service");
const metadata_service_1 = require("../src/services/metadata.service");
const dynamic_entity_entity_1 = require("../src/entities/dynamic-entity.entity");
const metadata_entity_entity_1 = require("../src/entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../src/entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../src/entities/metadata-relationship.entity");
const metadata_registry_service_1 = require("../src/orm/metadata-registry.service");
const schema_validator_service_1 = require("../src/orm/schema-validator.service");
const dynamic_orm_builder_service_1 = require("../src/orm/dynamic-orm-builder.service");
const event_bus_service_1 = require("../src/events/event-bus.service");
const mockDynamicEntityRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn().mockReturnValue({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn(),
    }),
};
const mockMetadataEntityRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
};
const mockMetadataFieldRepository = {
    find: jest.fn(),
};
const mockMetadataRelationshipRepository = {
    find: jest.fn(),
};
const mockMetadataRegistryService = {
    getEntityMetadata: jest.fn(),
};
const mockSchemaValidatorService = {
    validateOrThrow: jest.fn(),
};
const mockDynamicOrmBuilderService = {};
const mockEventBusService = {
    emit: jest.fn(),
};
describe('DynamicEntityService', () => {
    let service;
    let _metadataService;
    let dynamicEntityRepo;
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [
                dynamic_entity_service_1.DynamicEntityService,
                metadata_service_1.MetadataService,
                {
                    provide: (0, typeorm_1.getRepositoryToken)(dynamic_entity_entity_1.DynamicEntity),
                    useValue: mockDynamicEntityRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(metadata_entity_entity_1.MetadataEntity),
                    useValue: mockMetadataEntityRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(metadata_field_entity_1.MetadataField),
                    useValue: mockMetadataFieldRepository,
                },
                {
                    provide: (0, typeorm_1.getRepositoryToken)(metadata_relationship_entity_1.MetadataRelationship),
                    useValue: mockMetadataRelationshipRepository,
                },
                {
                    provide: metadata_registry_service_1.MetadataRegistryService,
                    useValue: mockMetadataRegistryService,
                },
                {
                    provide: schema_validator_service_1.SchemaValidatorService,
                    useValue: mockSchemaValidatorService,
                },
                {
                    provide: dynamic_orm_builder_service_1.DynamicOrmBuilderService,
                    useValue: mockDynamicOrmBuilderService,
                },
                {
                    provide: event_bus_service_1.EventBusService,
                    useValue: mockEventBusService,
                },
            ],
        }).compile();
        service = module.get(dynamic_entity_service_1.DynamicEntityService);
        metadataService = module.get(metadata_service_1.MetadataService);
        dynamicEntityRepo = module.get((0, typeorm_1.getRepositoryToken)(dynamic_entity_entity_1.DynamicEntity));
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    it('should be defined', () => {
        expect(service).toBeDefined();
    });
    describe('createEntity', () => {
        it('should create an entity successfully', async () => {
            const tenantId = 'tenant-1';
            const entityType = 'contact';
            const data = { name: 'John Doe', email: 'john@example.com' };
            mockMetadataRegistryService.getEntityMetadata.mockResolvedValue({
                id: 'entity-1',
                name: 'contact',
                fields: [
                    { id: 'field-1', name: 'name', type: 'string', required: true, displayOrder: 1 },
                    { id: 'field-2', name: 'email', type: 'string', required: true, displayOrder: 2 },
                ],
                relationships: [],
            });
            mockSchemaValidatorService.validateOrThrow.mockReturnValue(data);
            const mockEntity = { id: '1', tenant_id: tenantId, entity_type: entityType, custom_fields: data };
            mockDynamicEntityRepository.create.mockReturnValue(mockEntity);
            mockDynamicEntityRepository.save.mockResolvedValue(mockEntity);
            const result = await service.createEntity(tenantId, entityType, data);
            expect(result).toEqual(mockEntity);
        });
        it('should throw error for invalid entity type', async () => {
            mockMetadataRegistryService.getEntityMetadata.mockResolvedValue(null);
            await expect(service.createEntity('tenant-1', 'invalid', {})).rejects.toThrow('Entity type \'invalid\' not found');
        });
    });
    describe('getEntities', () => {
        it('should return entities for tenant and type', async () => {
            const tenantId = 'tenant-1';
            const entityType = 'contact';
            const entities = [{ id: '1', tenant_id: tenantId, entity_type: entityType, custom_fields: {} }];
            mockMetadataRegistryService.getEntityMetadata.mockResolvedValue({
                id: 'entity-1',
                name: 'contact',
                fields: [],
                relationships: [],
            });
            const mockQueryBuilder = {
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getMany: jest.fn().mockResolvedValue(entities),
            };
            mockDynamicEntityRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
            jest.spyOn(dynamicEntityRepo, 'createQueryBuilder').mockReturnValue({
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                getMany: jest.fn().mockResolvedValue(entities),
            });
            const result = await service.getEntities(tenantId, entityType);
            expect(result).toEqual(entities);
        });
    });
    describe('getEntityById', () => {
        it('should return entity if found', async () => {
            const entity = { id: '1', tenant_id: 'tenant-1', entity_type: 'contact', custom_fields: {} };
            mockDynamicEntityRepository.findOne.mockResolvedValue(entity);
            const result = await service.getEntityById('tenant-1', 'contact', '1');
            expect(result).toEqual(entity);
        });
        it('should throw error if not found', async () => {
            mockDynamicEntityRepository.findOne.mockResolvedValue(null);
            await expect(service.getEntityById('tenant-1', 'contact', '1')).rejects.toThrow('Entity contact with id 1 not found');
        });
    });
    describe('updateEntity', () => {
        it('should update entity successfully', async () => {
            const entity = { id: '1', tenant_id: 'tenant-1', entity_type: 'contact', custom_fields: { name: 'Old' } };
            jest.spyOn(service, 'getEntityById').mockResolvedValue(entity);
            mockMetadataRegistryService.getEntityMetadata.mockResolvedValue({
                id: 'entity-1',
                name: 'contact',
                fields: [{ id: 'field-1', name: 'name', type: 'string', required: true, displayOrder: 1 }],
                relationships: [],
            });
            mockSchemaValidatorService.validateOrThrow.mockReturnValue({ name: 'New' });
            mockDynamicEntityRepository.save.mockResolvedValue({ ...entity, custom_fields: { name: 'New' } });
            const result = await service.updateEntity('tenant-1', 'contact', '1', { name: 'New' });
            expect(result.custom_fields.name).toBe('New');
        });
    });
    describe('deleteEntity', () => {
        it('should delete entity successfully', async () => {
            const entity = { id: '1', tenant_id: 'tenant-1', entity_type: 'contact', custom_fields: {} };
            jest.spyOn(service, 'getEntityById').mockResolvedValue(entity);
            mockDynamicEntityRepository.remove.mockResolvedValue(entity);
            await expect(service.deleteEntity('tenant-1', 'contact', '1')).resolves.toBeUndefined();
        });
    });
});
//# sourceMappingURL=dynamic-entity.service.spec.js.map