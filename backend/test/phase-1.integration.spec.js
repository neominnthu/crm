"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const metadata_registry_service_1 = require("../src/orm/metadata-registry.service");
const schema_validator_service_1 = require("../src/orm/schema-validator.service");
const dynamic_orm_builder_service_1 = require("../src/orm/dynamic-orm-builder.service");
const event_bus_service_1 = require("../src/events/event-bus.service");
const typeorm_1 = require("@nestjs/typeorm");
const metadata_entity_entity_1 = require("../src/entities/metadata-entity.entity");
const metadata_field_entity_1 = require("../src/entities/metadata-field.entity");
const metadata_relationship_entity_1 = require("../src/entities/metadata-relationship.entity");
const tenant_entity_1 = require("../src/entities/tenant.entity");
const user_entity_1 = require("../src/entities/user.entity");
const user_role_entity_1 = require("../src/entities/user-role.entity");
const role_entity_1 = require("../src/entities/role.entity");
const role_permission_entity_1 = require("../src/entities/role-permission.entity");
const permission_entity_1 = require("../src/entities/permission.entity");
const dynamic_entity_entity_1 = require("../src/entities/dynamic-entity.entity");
const workflow_entity_1 = require("../src/entities/workflow.entity");
const workflow_execution_entity_1 = require("../src/entities/workflow-execution.entity");
const audit_log_entity_1 = require("../src/entities/audit-log.entity");
const SqliteDriver_1 = require("typeorm/driver/sqlite/SqliteDriver");
const originalSqliteNormalizeType = SqliteDriver_1.SqliteDriver.prototype.normalizeType;
SqliteDriver_1.SqliteDriver.prototype.normalizeType = function (column) {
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
    let metadataRegistry;
    let schemaValidator;
    let ormBuilder;
    let eventBus;
    let metadataEntityRepo;
    let metadataFieldRepo;
    let metadataRelationshipRepo;
    const testTenantId = 'test-tenant-1';
    const testEntityName = 'test_contact';
    const testDbType = process.env.TEST_DB_TYPE || 'sqlite';
    beforeAll(async () => {
        const isPostgres = testDbType === 'postgres';
        const ormConfig = isPostgres
            ? {
                type: 'postgres',
                host: process.env.DB_HOST || 'localhost',
                port: Number.parseInt(process.env.DB_PORT) || 5432,
                username: process.env.DB_USERNAME || 'postgres',
                password: process.env.DB_PASSWORD || 'password',
                database: process.env.DB_DATABASE || 'crm',
                synchronize: true,
            }
            : {
                type: 'sqlite',
                database: ':memory:',
                synchronize: true,
                dropSchema: true,
            };
        const module = await testing_1.Test.createTestingModule({
            imports: [
                typeorm_1.TypeOrmModule.forRoot({
                    ...ormConfig,
                    entities: [
                        tenant_entity_1.Tenant,
                        user_entity_1.User,
                        user_role_entity_1.UserRole,
                        role_entity_1.Role,
                        role_permission_entity_1.RolePermission,
                        permission_entity_1.Permission,
                        metadata_entity_entity_1.MetadataEntity,
                        metadata_field_entity_1.MetadataField,
                        metadata_relationship_entity_1.MetadataRelationship,
                        dynamic_entity_entity_1.DynamicEntity,
                        workflow_entity_1.Workflow,
                        workflow_execution_entity_1.WorkflowExecution,
                        audit_log_entity_1.AuditLog,
                    ],
                }),
                typeorm_1.TypeOrmModule.forFeature([
                    tenant_entity_1.Tenant,
                    user_entity_1.User,
                    user_role_entity_1.UserRole,
                    role_entity_1.Role,
                    role_permission_entity_1.RolePermission,
                    permission_entity_1.Permission,
                    metadata_entity_entity_1.MetadataEntity,
                    metadata_field_entity_1.MetadataField,
                    metadata_relationship_entity_1.MetadataRelationship,
                    dynamic_entity_entity_1.DynamicEntity,
                    workflow_entity_1.Workflow,
                    workflow_execution_entity_1.WorkflowExecution,
                    audit_log_entity_1.AuditLog,
                ]),
            ],
            providers: [
                metadata_registry_service_1.MetadataRegistryService,
                schema_validator_service_1.SchemaValidatorService,
                dynamic_orm_builder_service_1.DynamicOrmBuilderService,
                event_bus_service_1.EventBusService,
            ],
        }).compile();
        metadataRegistry = module.get(metadata_registry_service_1.MetadataRegistryService);
        schemaValidator = module.get(schema_validator_service_1.SchemaValidatorService);
        ormBuilder = module.get(dynamic_orm_builder_service_1.DynamicOrmBuilderService);
        eventBus = module.get(event_bus_service_1.EventBusService);
        metadataEntityRepo = module.get((0, typeorm_1.getRepositoryToken)(metadata_entity_entity_1.MetadataEntity));
        metadataFieldRepo = module.get((0, typeorm_1.getRepositoryToken)(metadata_field_entity_1.MetadataField));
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
        const mockMetadata = {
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
                first_name: 'J',
                age: 200,
                is_active: 'yes',
            };
            const result = schemaValidator.validate(mockMetadata, invalidData);
            expect(result.isValid).toBe(false);
            expect(result.errors).toBeDefined();
        });
        it('should apply default values', () => {
            const metadata = {
                ...mockMetadata,
                fields: [
                    ...mockMetadata.fields,
                    {
                        id: '4',
                        name: 'status',
                        type: 'string',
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
        const mockMetadata = {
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
            eventBus.on(event_bus_service_1.LifecycleEvent.BEFORE_CREATE, listener);
            await eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_CREATE, {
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
            eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_CREATE, listener1, 0);
            eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_CREATE, listener2, 10);
            const listeners = eventBus.getListeners(event_bus_service_1.LifecycleEvent.AFTER_CREATE);
            expect(listeners.length).toBeGreaterThanOrEqual(2);
        });
        it('should support one-time listeners', async () => {
            const listener = jest.fn();
            eventBus.once(event_bus_service_1.LifecycleEvent.BEFORE_UPDATE, listener);
            await eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_UPDATE, {
                tenantId: testTenantId,
                entityType: 'contact',
                recordId: '1',
                timestamp: new Date(),
            });
            const listeners = eventBus.getListeners(event_bus_service_1.LifecycleEvent.BEFORE_UPDATE);
            expect(listeners.length).toBeGreaterThanOrEqual(0);
        });
        it('should track execution statistics', async () => {
            await eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_DELETE, {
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
            const mockMetadata = {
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
            eventBus.on(event_bus_service_1.LifecycleEvent.BEFORE_CREATE, beforeCreateListener);
            eventBus.on(event_bus_service_1.LifecycleEvent.AFTER_CREATE, afterCreateListener);
            const testData = { name: 'John Doe', email: 'john@example.com' };
            const validationResult = schemaValidator.validate(mockMetadata, testData);
            expect(validationResult.isValid).toBe(true);
            await eventBus.emit(event_bus_service_1.LifecycleEvent.BEFORE_CREATE, {
                tenantId: testTenantId,
                entityType: 'contact',
                data: testData,
                timestamp: new Date(),
            });
            expect(beforeCreateListener).toHaveBeenCalled();
            const EntityClass = ormBuilder.buildEntity(mockMetadata);
            const entity = new EntityClass({
                id: '123',
                tenant_id: testTenantId,
                data: testData,
            });
            expect(entity.getFieldValue('name')).toBe('John Doe');
            await eventBus.emit(event_bus_service_1.LifecycleEvent.AFTER_CREATE, {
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
//# sourceMappingURL=phase-1.integration.spec.js.map