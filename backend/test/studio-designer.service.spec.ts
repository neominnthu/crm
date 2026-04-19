// File: backend/test/studio-designer.service.spec.ts
// Purpose: Test suite for Studio Designer Service
//
// Tests:
// - Entity schema CRUD
// - Field management
// - Relationship creation
// - JSON Patch operations
// - Validation and error handling

import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { StudioDesignerService } from '../src/studio/services/studio-designer.service';
import { MetadataEntity } from '../src/entities/metadata-entity.entity';
import { MetadataField } from '../src/entities/metadata-field.entity';
import { MetadataRelationship } from '../src/entities/metadata-relationship.entity';
import { MetadataRegistryService } from '../src/orm/metadata-registry.service';
import { EventBusService, LifecycleEvent } from '../src/events/event-bus.service';

describe('StudioDesignerService', () => {
  let service: StudioDesignerService;
  let metadataEntityRepo: Repository<MetadataEntity>;
  let metadataFieldRepo: Repository<MetadataField>;
  let metadataRelationshipRepo: Repository<MetadataRelationship>;
  let registryService: MetadataRegistryService;
  let eventBus: EventBusService;

  const mockEntity = {
    id: '1',
    name: 'contact',
    description: 'Contact entity',
    tenant_id: 'test-tenant',
    tenant: undefined as any,
    is_active: true,
    is_custom: true,
    fields: [],
    created_at: new Date(),
    updated_at: new Date(),
  } as MetadataEntity;

  const mockField = {
    id: '1',
    name: 'name',
    type: 'text',
    required: true,
    default_value: null,
    validation_rules: {},
    display_order: 0,
    entity_id: '1',
    entity: mockEntity,
    is_active: true,
    is_custom: false,
    created_at: new Date(),
    updated_at: new Date(),
  } as MetadataField;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StudioDesignerService,
        {
          provide: getRepositoryToken(MetadataEntity),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(MetadataField),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(MetadataRelationship),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
          },
        },
        {
          provide: MetadataRegistryService,
          useValue: {
            clearCache: jest.fn(),
            getEntitySchema: jest.fn(),
          },
        },
        {
          provide: EventBusService,
          useValue: {
            emit: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<StudioDesignerService>(StudioDesignerService);
    metadataEntityRepo = module.get<Repository<MetadataEntity>>(
      getRepositoryToken(MetadataEntity),
    );
    metadataFieldRepo = module.get<Repository<MetadataField>>(
      getRepositoryToken(MetadataField),
    );
    metadataRelationshipRepo = module.get<Repository<MetadataRelationship>>(
      getRepositoryToken(MetadataRelationship),
    );
    registryService = module.get<MetadataRegistryService>(MetadataRegistryService);
    eventBus = module.get<EventBusService>(EventBusService);
  });

  describe('createEntitySchema', () => {
    it('should create a new entity schema', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(metadataEntityRepo, 'create').mockReturnValue(mockEntity);
      jest.spyOn(metadataEntityRepo, 'save').mockResolvedValue(mockEntity);
      jest.spyOn(eventBus, 'emit').mockResolvedValue(undefined);

      const result = await service.createEntitySchema('test-tenant', {
        entityType: 'contact',
        label: 'Contact',
      });

      expect(result).toEqual(mockEntity);
      expect(metadataEntityRepo.create).toHaveBeenCalled();
      expect(metadataEntityRepo.save).toHaveBeenCalled();
      expect(eventBus.emit).toHaveBeenCalledWith(
        LifecycleEvent.AFTER_CREATE,
        expect.any(Object),
      );
    });

    it('should throw error if entity already exists', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);

      await expect(
        service.createEntitySchema('test-tenant', {
          entityType: 'contact',
          label: 'Contact',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject invalid entity names', async () => {
      await expect(
        service.createEntitySchema('test-tenant', {
          entityType: 'Contact', // Invalid: starts with uppercase
          label: 'Contact',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('getEntitySchema', () => {
    it('should retrieve entity schema with relations', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);

      const result = await service.getEntitySchema('test-tenant', 'contact');

      expect(result).toEqual(mockEntity);
      expect(metadataEntityRepo.findOne).toHaveBeenCalledWith({
        where: { name: 'contact', tenant_id: 'test-tenant' },
        relations: ['fields'],
      });
    });

    it('should throw error if entity not found', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(null);

      await expect(
        service.getEntitySchema('test-tenant', 'nonexistent'),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('addField', () => {
    it('should add field to entity', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(metadataFieldRepo, 'create').mockReturnValue(mockField);
      jest.spyOn(metadataFieldRepo, 'save').mockResolvedValue(mockField);
      jest.spyOn(registryService, 'clearCache').mockReturnValue(undefined);

      const result = await service.addField('test-tenant', 'contact', {
        name: 'name',
        label: 'Name',
        type: 'text',
      });

      expect(result).toEqual(mockField);
      expect(metadataFieldRepo.create).toHaveBeenCalled();
      expect(registryService.clearCache).toHaveBeenCalled();
    });

    it('should reject if field already exists', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(mockField);

      await expect(
        service.addField('test-tenant', 'contact', {
          name: 'name',
          label: 'Name',
          type: 'text',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject invalid field names', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);

      await expect(
        service.addField('test-tenant', 'contact', {
          name: 'Name', // Invalid: starts with uppercase
          label: 'Name',
          type: 'text',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('updateField', () => {
    it('should update field properties', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(mockField);
      jest.spyOn(metadataFieldRepo, 'save').mockResolvedValue(mockField);
      jest.spyOn(registryService, 'clearCache').mockReturnValue(undefined);

      const result = await service.updateField(
        'test-tenant',
        'contact',
        'name',
        { label: 'Full Name' },
      );

      expect(result).toEqual(mockField);
      expect(metadataFieldRepo.save).toHaveBeenCalled();
      expect(registryService.clearCache).toHaveBeenCalled();
    });

    it('should throw error if field not found', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(null);

      await expect(
        service.updateField('test-tenant', 'contact', 'nonexistent', {}),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('removeField', () => {
    it('should remove field from entity', async () => {
      jest.spyOn(metadataEntityRepo, 'findOne').mockResolvedValue(mockEntity);
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(mockField);
      jest.spyOn(metadataFieldRepo, 'remove').mockResolvedValue(mockField);
      jest.spyOn(registryService, 'clearCache').mockReturnValue(undefined);

      await service.removeField('test-tenant', 'contact', 'name');

      expect(metadataFieldRepo.remove).toHaveBeenCalled();
      expect(registryService.clearCache).toHaveBeenCalled();
    });
  });

  describe('JSON Patch Operations', () => {
    it('should apply add patch operation', () => {
      const baseView = { name: 'Test' };
      const patches = [{ op: 'add' as const, path: '/age', value: 30 }];

      const result = service.applyViewPatches(baseView, patches);

      expect(result).toEqual({ name: 'Test', age: 30 });
    });

    it('should apply remove patch operation', () => {
      const baseView = { name: 'Test', age: 30 };
      const patches = [{ op: 'remove' as const, path: '/age' }];

      const result = service.applyViewPatches(baseView, patches);

      expect(result).toEqual({ name: 'Test' });
    });

    it('should apply replace patch operation', () => {
      const baseView = { name: 'Test', age: 30 };
      const patches = [{ op: 'replace' as const, path: '/age', value: 31 }];

      const result = service.applyViewPatches(baseView, patches);

      expect(result).toEqual({ name: 'Test', age: 31 });
    });

    it('should apply multiple patches in sequence', () => {
      const baseView = { name: 'Test', age: 30 };
      const patches = [
        { op: 'add' as const, path: '/city', value: 'NYC' },
        { op: 'replace' as const, path: '/age', value: 31 },
        { op: 'add' as const, path: '/email', value: 'test@example.com' },
      ];

      const result = service.applyViewPatches(baseView, patches);

      expect(result).toEqual({
        name: 'Test',
        age: 31,
        city: 'NYC',
        email: 'test@example.com',
      });
    });
  });

  describe('createRelationship', () => {
    it('should create many2one relationship', async () => {
      const mockToEntity = { ...mockEntity, id: '2', name: 'customer' } as MetadataEntity;
      const mockRelationship = {
        id: '1',
        from_entity_id: '1',
        to_entity_id: '2',
        tenant_id: 'test-tenant',
        tenant: undefined as any,
        fromEntity: mockEntity,
        toEntity: mockToEntity,
        relationship_type: 'many2one',
        foreign_key_name: null,
        created_at: new Date(),
      } as MetadataRelationship;

      // Setup separate mocks for each call - need 3 calls total:
      // 1. fromEntity lookup, 2. toEntity lookup, 3. fromEntity lookup in addField
      const findOneSpy = jest.spyOn(metadataEntityRepo, 'findOne');
      findOneSpy.mockResolvedValueOnce(mockEntity); // First call for fromEntity
      findOneSpy.mockResolvedValueOnce(mockToEntity); // Second call for toEntity
      findOneSpy.mockResolvedValueOnce(mockEntity); // Third call in addField for fromEntity again
      
      jest.spyOn(metadataFieldRepo, 'findOne').mockResolvedValue(null);
      jest.spyOn(metadataFieldRepo, 'create').mockReturnValue(mockField);
      jest.spyOn(metadataFieldRepo, 'save').mockResolvedValue(mockField);
      jest.spyOn(metadataRelationshipRepo, 'create').mockReturnValue(mockRelationship);
      jest.spyOn(metadataRelationshipRepo, 'save').mockResolvedValue(mockRelationship);

      const result = await service.createRelationship('test-tenant', {
        name: 'customer',
        fromEntity: 'contact',
        toEntity: 'customer',
        type: 'many2one',
        fromFieldName: 'customer',
        toFieldName: 'contact_ids',
      });

      expect(result).toEqual(mockRelationship);
      expect(metadataRelationshipRepo.save).toHaveBeenCalled();
    });
  });

  describe('listEntitySchemas', () => {
    it('should list all entities for tenant', async () => {
      const entities = [mockEntity];
      jest.spyOn(metadataEntityRepo, 'find').mockResolvedValue(entities);

      const result = await service.listEntitySchemas('test-tenant');

      expect(result).toEqual(entities);
      expect(metadataEntityRepo.find).toHaveBeenCalledWith({
        where: { tenant_id: 'test-tenant' },
        relations: ['fields'],
        order: { created_at: 'DESC' },
      });
    });
  });
});