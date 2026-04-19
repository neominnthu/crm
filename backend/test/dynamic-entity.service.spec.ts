import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DynamicEntityService } from '../src/services/dynamic-entity.service';
import { MetadataService } from '../src/services/metadata.service';
import { DynamicEntity } from '../src/entities/dynamic-entity.entity';
import { MetadataEntity } from '../src/entities/metadata-entity.entity';
import { MetadataField } from '../src/entities/metadata-field.entity';
import { MetadataRelationship } from '../src/entities/metadata-relationship.entity';
import { MetadataRegistryService } from '../src/orm/metadata-registry.service';
import { SchemaValidatorService } from '../src/orm/schema-validator.service';
import { DynamicOrmBuilderService } from '../src/orm/dynamic-orm-builder.service';
import { EventBusService } from '../src/events/event-bus.service';

// Mock repositories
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

// Mock services
const mockMetadataRegistryService = {
  getEntityMetadata: jest.fn(),
};

const mockSchemaValidatorService = {
  validateOrThrow: jest.fn(),
};

const mockDynamicOrmBuilderService = {
  // Add any methods if needed
};

const mockEventBusService = {
  emit: jest.fn(),
};

describe('DynamicEntityService', () => {
  let service: DynamicEntityService;
  let _metadataService: MetadataService;
  let dynamicEntityRepo: Repository<DynamicEntity>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DynamicEntityService,
        MetadataService,
        {
          provide: getRepositoryToken(DynamicEntity),
          useValue: mockDynamicEntityRepository,
        },
        {
          provide: getRepositoryToken(MetadataEntity),
          useValue: mockMetadataEntityRepository,
        },
        {
          provide: getRepositoryToken(MetadataField),
          useValue: mockMetadataFieldRepository,
        },
        {
          provide: getRepositoryToken(MetadataRelationship),
          useValue: mockMetadataRelationshipRepository,
        },
        {
          provide: MetadataRegistryService,
          useValue: mockMetadataRegistryService,
        },
        {
          provide: SchemaValidatorService,
          useValue: mockSchemaValidatorService,
        },
        {
          provide: DynamicOrmBuilderService,
          useValue: mockDynamicOrmBuilderService,
        },
        {
          provide: EventBusService,
          useValue: mockEventBusService,
        },
      ],
    }).compile();

    service = module.get<DynamicEntityService>(DynamicEntityService);
    metadataService = module.get<MetadataService>(MetadataService);
    dynamicEntityRepo = module.get<Repository<DynamicEntity>>(getRepositoryToken(DynamicEntity));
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

      // Mock metadata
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
      mockDynamicEntityRepository.create.mockReturnValue(mockEntity as any);
      mockDynamicEntityRepository.save.mockResolvedValue(mockEntity as any);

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
      } as any);

      const result = await service.getEntities(tenantId, entityType);
      expect(result).toEqual(entities);
    });
  });

  describe('getEntityById', () => {
    it('should return entity if found', async () => {
      const entity = { id: '1', tenant_id: 'tenant-1', entity_type: 'contact', custom_fields: {} };
      mockDynamicEntityRepository.findOne.mockResolvedValue(entity as any);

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
      jest.spyOn(service, 'getEntityById').mockResolvedValue(entity as any);
      mockMetadataRegistryService.getEntityMetadata.mockResolvedValue({
        id: 'entity-1',
        name: 'contact',
        fields: [{ id: 'field-1', name: 'name', type: 'string', required: true, displayOrder: 1 }],
        relationships: [],
      });
      mockSchemaValidatorService.validateOrThrow.mockReturnValue({ name: 'New' });
      mockDynamicEntityRepository.save.mockResolvedValue({ ...entity, custom_fields: { name: 'New' } } as any);

      const result = await service.updateEntity('tenant-1', 'contact', '1', { name: 'New' });
      expect(result.custom_fields.name).toBe('New');
    });
  });

  describe('deleteEntity', () => {
    it('should delete entity successfully', async () => {
      const entity = { id: '1', tenant_id: 'tenant-1', entity_type: 'contact', custom_fields: {} };
      jest.spyOn(service, 'getEntityById').mockResolvedValue(entity as any);
      mockDynamicEntityRepository.remove.mockResolvedValue(entity as any);

      await expect(service.deleteEntity('tenant-1', 'contact', '1')).resolves.toBeUndefined();
    });
  });
});