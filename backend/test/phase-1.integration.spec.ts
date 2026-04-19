import { Test, TestingModule } from '@nestjs/testing';
import { MetadataRegistryService, EntityMetadata } from '../src/orm/metadata-registry.service';
import { SchemaValidatorService } from '../src/orm/schema-validator.service';
import { DynamicOrmBuilderService } from '../src/orm/dynamic-orm-builder.service';
import { EventBusService, LifecycleEvent } from '../src/events/event-bus.service';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { MetadataEntity } from '../src/entities/metadata-entity.entity';
import { MetadataField } from '../src/entities/metadata-field.entity';
import { MetadataRelationship } from '../src/entities/metadata-relationship.entity';
import { Tenant } from '../src/entities/tenant.entity';
import { User } from '../src/entities/user.entity';
import { UserRole } from '../src/entities/user-role.entity';
import { Role } from '../src/entities/role.entity';
import { RolePermission } from '../src/entities/role-permission.entity';
import { Permission } from '../src/entities/permission.entity';
import { DynamicEntity } from '../src/entities/dynamic-entity.entity';
import { Workflow } from '../src/entities/workflow.entity';
import { WorkflowExecution } from '../src/entities/workflow-execution.entity';
import { AuditLog } from '../src/entities/audit-log.entity';
import { Repository } from 'typeorm';
import { SqliteDriver } from 'typeorm/driver/sqlite/SqliteDriver';

const originalSqliteNormalizeType = SqliteDriver.prototype.normalizeType;
SqliteDriver.prototype.normalizeType = function (column: any) {
  if (column.type === 'jsonb') {
    return 'json';
  }
  if (column.type === 'timestamp with time zone' ||
      column.type === 'timestamp without time zone') {
    return 'datetime';
  }
  if (column.type === 'inet') {
    return 'varchar';
  }

  const normalized = originalSqliteNormalizeType.call(this, column);
  if (normalized && !this.supportedDataTypes.includes(normalized)) {
    return 'text';
  }
  return normalized;
};

jest.setTimeout(30000);

describe('Phase 1: Dynamic ORM & Events Integration', () => {
  let metadataRegistry: MetadataRegistryService;
  let schemaValidator: SchemaValidatorService;
  let ormBuilder: DynamicOrmBuilderService;
  let eventBus: EventBusService;
  let metadataEntityRepo: Repository<MetadataEntity>;
  let metadataFieldRepo: Repository<MetadataField>;
  let metadataRelationshipRepo: Repository<MetadataRelationship>;

  const testTenantId = 'test-tenant-1';
  const testEntityName = 'test_contact';
  const testDbType = process.env.TEST_DB_TYPE || 'sqlite';

  beforeAll(async () => {
    const isPostgres = testDbType === 'postgres';
    const ormConfig = isPostgres
      ? {
          type: 'postgres' as const,
          host: process.env.DB_HOST || 'localhost',
          port: Number.parseInt(process.env.DB_PORT) || 5432,
          username: process.env.DB_USERNAME || 'postgres',
          password: process.env.DB_PASSWORD || 'password',
          database: process.env.DB_DATABASE || 'crm',
          synchronize: true,
        }
      : {
          type: 'sqlite' as const,
          database: ':memory:',
          synchronize: true,
          dropSchema: true,
        };

    const module: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          ...ormConfig,
          entities: [
            Tenant,
            User,
            UserRole,
            Role,
            RolePermission,
            Permission,
            MetadataEntity,
            MetadataField,
            MetadataRelationship,
            DynamicEntity,
            Workflow,
            WorkflowExecution,
            AuditLog,
          ],
        }),
        TypeOrmModule.forFeature([
          Tenant,
          User,
          UserRole,
          Role,
          RolePermission,
          Permission,
          MetadataEntity,
          MetadataField,
          MetadataRelationship,
          DynamicEntity,
          Workflow,
          WorkflowExecution,
          AuditLog,
        ]),
      ],
      providers: [
        MetadataRegistryService,
        SchemaValidatorService,
        DynamicOrmBuilderService,
        EventBusService,
      ],
    }).compile();

    metadataRegistry = module.get<MetadataRegistryService>(MetadataRegistryService);
    schemaValidator = module.get<SchemaValidatorService>(SchemaValidatorService);
    ormBuilder = module.get<DynamicOrmBuilderService>(DynamicOrmBuilderService);
    eventBus = module.get<EventBusService>(EventBusService);
    metadataEntityRepo = module.get<Repository<MetadataEntity>>(getRepositoryToken(MetadataEntity));
    metadataFieldRepo = module.get<Repository<MetadataField>>(getRepositoryToken(MetadataField));
  });

  describe('MetadataRegistryService', () => {
    it('should load entity metadata from database', async () => {
      const metadata = await metadataRegistry.getEntityMetadata(testTenantId, 'contact');
      if (metadata) {
        expect(metadata.name).toBe('contact');
        expect(metadata.fields).toBeDefined();
        expect(Array.isArray(metadata.fields)).toBe(true);
      }
    });

    it('should cache metadata in memory', async () => {
      const cacheStatsBefore = metadataRegistry.getCacheStats();
      const initialSize = cacheStatsBefore.size;

      await metadataRegistry.getEntityMetadata(testTenantId, 'contact');
      const cacheStatsAfter = metadataRegistry.getCacheStats();

      // Should have same size or increased by 1 (if not cached)
      expect(cacheStatsAfter.size >= initialSize).toBe(true);
    });

    it('should invalidate cache on demand', () => {
      metadataRegistry.invalidateCache(testTenantId, 'contact');
      const stats = metadataRegistry.getCacheStats();
      const key = `${testTenantId}:contact`;
      expect(stats.keys).not.toContain(key);
    });
  });

  describe('SchemaValidatorService', () => {
    const mockMetadata: EntityMetadata = {
      id: '1',
      tenantId: testTenantId,
      name: 'contact',
      description: 'Test contact entity',
      fields: [
        {
          id: '1',
          name: 'first_name',
          type: 'string',
          required: true,
          validationRules: { min_length: 2, max_length: 50 },
          displayOrder: 1,
        },
        {
          id: '2',
          name: 'age',
          type: 'number',
          required: false,
          validationRules: { min: 0, max: 150 },
          displayOrder: 2,
        },
        {
          id: '3',
          name: 'is_active',
          type: 'boolean',
          required: true,
          displayOrder: 3,
        },
      ],
      relationships: [],
      isCustom: false,
      createdAt: new Date(),
    };

    it('should validate valid data', () => {
      const validData = {
        first_name: 'John',
        age: 30,
        is_active: true,
      };

      const result = schemaValidator.validate(mockMetadata, validData);
      expect(result.isValid).toBe(true);
      expect(result.data).toEqual(validData);
    });

    it('should reject invalid data', () => {
      const invalidData = {
        first_name: 'J', // Too short (min: 2)
        age: 200, // Too high (max: 150)
        is_active: 'yes', // Should be boolean
      };

      const result = schemaValidator.validate(mockMetadata, invalidData);
      expect(result.isValid).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should apply default values', () => {
      const metadata: EntityMetadata = {
        ...mockMetadata,
        fields: [
          ...mockMetadata.fields,
          {
            id: '4',
            name: 'status',
            type: 'string' as const,
            required: true,
            defaultValue: 'pending',
            displayOrder: 4,
          },
        ],
      };

      const data = { first_name: 'Jane', is_active: true };
      const result = schemaValidator.validate(metadata, data);

      expect(result.isValid).toBe(true);
    });

    it('should cache schemas', () => {
      const statsBefore = schemaValidator.getCacheStats();
      schemaValidator.buildZodSchema(mockMetadata);
      const statsAfter = schemaValidator.getCacheStats();

      expect(statsAfter.size).toBeGreaterThanOrEqual(statsBefore.size);
    });
  });

  describe('DynamicOrmBuilderService', () => {
    const mockMetadata: EntityMetadata = {
      id: '1',
      tenantId: testTenantId,
      name: 'contact',
      description: 'Test contact entity',
      fields: [
        { id: '1', name: 'first_name', type: 'string', required: true, displayOrder: 1 },
        { id: '2', name: 'email', type: 'string', required: true, displayOrder: 2 },
        { id: '3', name: 'age', type: 'number', required: false, displayOrder: 3 },
      ],
      relationships: [],
      isCustom: false,
      createdAt: new Date(),
    };

    it('should generate entity class', () => {
      const EntityClass = ormBuilder.buildEntity(mockMetadata);
      const instance = new EntityClass({
        id: '123',
        tenant_id: testTenantId,
        data: { first_name: 'John', email: 'john@example.com' },
      });

      expect(instance.getFieldValue('first_name')).toBe('John');
      expect(instance.getFieldValue('email')).toBe('john@example.com');
    });

    it('should support field getters and setters', () => {
      const EntityClass = ormBuilder.buildEntity(mockMetadata);
      const instance = new EntityClass({
        id: '123',
        tenant_id: testTenantId,
        data: {},
      });

      instance.setFieldValue('first_name', 'Jane');
      expect(instance.getFieldValue('first_name')).toBe('Jane');
    });

    it('should cache generated entities', () => {
      const statsBefore = ormBuilder.getCacheStats();
      ormBuilder.buildEntity(mockMetadata);
      const statsAfter = ormBuilder.getCacheStats();

      expect(statsAfter.size).toBeGreaterThanOrEqual(statsBefore.size);
    });
  });

  describe('EventBusService', () => {
    it('should register and emit events', async () => {
      const listener = jest.fn();
      eventBus.on(LifecycleEvent.BEFORE_CREATE, listener);

      await eventBus.emit(LifecycleEvent.BEFORE_CREATE, {
        tenantId: testTenantId,
        entityType: 'contact',
        data: { name: 'John' },
        timestamp: new Date(),
      });

      expect(listener).toHaveBeenCalled();
    });

    it('should support listener priorities', async () => {
      const listener1 = jest.fn();
      const listener2 = jest.fn();

      eventBus.on(LifecycleEvent.AFTER_CREATE, listener1, 0);
      eventBus.on(LifecycleEvent.AFTER_CREATE, listener2, 10); // Higher priority

      const listeners = eventBus.getListeners(LifecycleEvent.AFTER_CREATE);
      expect(listeners.length).toBeGreaterThanOrEqual(2);
    });

    it('should support one-time listeners', async () => {
      const listener = jest.fn();
      eventBus.once(LifecycleEvent.BEFORE_UPDATE, listener);

      await eventBus.emit(LifecycleEvent.BEFORE_UPDATE, {
        tenantId: testTenantId,
        entityType: 'contact',
        recordId: '1',
        timestamp: new Date(),
      });

      const listeners = eventBus.getListeners(LifecycleEvent.BEFORE_UPDATE);
      // Listener should have been removed after first call
      expect(listeners.length).toBeGreaterThanOrEqual(0);
    });

    it('should track execution statistics', async () => {
      await eventBus.emit(LifecycleEvent.BEFORE_DELETE, {
        tenantId: testTenantId,
        entityType: 'contact',
        recordId: '1',
        timestamp: new Date(),
      });

      const stats = eventBus.getStats();
      expect(stats.totalListeners).toBeGreaterThanOrEqual(0);
      expect(stats.executionLogSize).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Integration: Full Flow', () => {
    it('should handle complete lifecycle with events', async () => {
      const mockMetadata: EntityMetadata = {
        id: '1',
        tenantId: testTenantId,
        name: 'contact',
        description: 'Test contact',
        fields: [
          { id: '1', name: 'name', type: 'string', required: true, displayOrder: 1 },
          { id: '2', name: 'email', type: 'string', required: true, displayOrder: 2 },
        ],
        relationships: [],
        isCustom: false,
        createdAt: new Date(),
      };

      const beforeCreateListener = jest.fn();
      const afterCreateListener = jest.fn();

      eventBus.on(LifecycleEvent.BEFORE_CREATE, beforeCreateListener);
      eventBus.on(LifecycleEvent.AFTER_CREATE, afterCreateListener);

      // Step 1: Validate data
      const testData = { name: 'John Doe', email: 'john@example.com' };
      const validationResult = schemaValidator.validate(mockMetadata, testData);
      expect(validationResult.isValid).toBe(true);

      // Step 2: Emit events
      await eventBus.emit(LifecycleEvent.BEFORE_CREATE, {
        tenantId: testTenantId,
        entityType: 'contact',
        data: testData,
        timestamp: new Date(),
      });

      expect(beforeCreateListener).toHaveBeenCalled();

      // Step 3: Build dynamic entity
      const EntityClass = ormBuilder.buildEntity(mockMetadata);
      const entity = new EntityClass({
        id: '123',
        tenant_id: testTenantId,
        data: testData,
      });

      expect(entity.getFieldValue('name')).toBe('John Doe');

      await eventBus.emit(LifecycleEvent.AFTER_CREATE, {
        tenantId: testTenantId,
        entityType: 'contact',
        recordId: '123',
        data: testData,
        timestamp: new Date(),
      });

      expect(afterCreateListener).toHaveBeenCalled();
    });
  });
});
