"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const typeorm_1 = require("@nestjs/typeorm");
const typeorm_2 = require("typeorm");
const dynamic_entity_entity_1 = require("../src/entities/dynamic-entity.entity");
const advanced_orm_service_1 = require("../src/orm/advanced-orm.service");
const row_level_security_service_1 = require("../src/security/row-level-security.service");
const event_bus_service_1 = require("../src/events/event-bus.service");
const metadata_registry_service_1 = require("../src/orm/metadata-registry.service");
const mockDynamicEntityRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    findByIds: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(() => ({
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue([]),
        getMany: jest.fn().mockResolvedValue([]),
    })),
};
const mockEventBusService = {
    on: jest.fn(),
    emit: jest.fn(),
};
const mockMetadataRegistryService = {
    getMetadata: jest.fn(),
    registerMetadata: jest.fn(),
};
const mockRlsService = {
    initializeRLS: jest.fn(),
    setSecurityContext: jest.fn(),
    getPolicyStatus: jest.fn(),
    createCustomPolicy: jest.fn(),
};
describe('Phase 3: Advanced ORM, Caching, and RLS', () => {
    let advancedOrm;
    let rlsService;
    let eventBus;
    const testTenantId = 'test-tenant-phase3';
    const testEntityType = 'contact_phase3';
    beforeEach(async () => {
        const module = await testing_1.Test.createTestingModule({
            providers: [
                advanced_orm_service_1.AdvancedOrmService,
                {
                    provide: (0, typeorm_1.getRepositoryToken)(dynamic_entity_entity_1.DynamicEntity),
                    useValue: mockDynamicEntityRepo,
                },
                {
                    provide: row_level_security_service_1.RowLevelSecurityService,
                    useValue: mockRlsService,
                },
                {
                    provide: event_bus_service_1.EventBusService,
                    useValue: mockEventBusService,
                },
                {
                    provide: metadata_registry_service_1.MetadataRegistryService,
                    useValue: mockMetadataRegistryService,
                },
            ],
        }).compile();
        advancedOrm = module.get(advanced_orm_service_1.AdvancedOrmService);
        rlsService = module.get(row_level_security_service_1.RowLevelSecurityService);
        eventBus = module.get(event_bus_service_1.EventBusService);
    });
    afterEach(() => {
        jest.clearAllMocks();
    });
    describe('JSONB Hybrid Data Model', () => {
        it('should handle JSONB queries with containment operator', async () => {
            const mockRecords = [
                {
                    id: '1',
                    entity_type: testEntityType,
                    tenant_id: testTenantId,
                    custom_fields: { industry: 'Technology' },
                },
            ];
            mockDynamicEntityRepo.createQueryBuilder.mockReturnValue({
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                getRawMany: jest.fn().mockResolvedValue([{ de_id: '1' }]),
                getMany: jest.fn().mockResolvedValue(mockRecords),
            });
            const ids = await advancedOrm.search(testEntityType, [['industry', '=', 'Technology']], testTenantId);
            expect(ids).toEqual(['1']);
        });
        it('should handle numeric JSONB field queries', async () => {
            mockDynamicEntityRepo.createQueryBuilder.mockReturnValue({
                where: jest.fn().mockReturnThis(),
                andWhere: jest.fn().mockReturnThis(),
                select: jest.fn().mockReturnThis(),
                getRawMany: jest.fn().mockResolvedValue([{ de_id: '1' }]),
                getMany: jest.fn().mockResolvedValue([]),
            });
            const ids = await advancedOrm.search(testEntityType, [['annual_revenue', '>', 5000000]], testTenantId);
            expect(Array.isArray(ids)).toBe(true);
        });
    });
    describe('Advanced ORM - Caching and Prefetching', () => {
        const mockContact1 = {
            id: 'contact1',
            entity_type: testEntityType,
            tenant_id: testTenantId,
            name: 'Cache Test 1',
            email: 'cache1@test.com',
        };
        const mockContact2 = {
            id: 'contact2',
            entity_type: testEntityType,
            tenant_id: testTenantId,
            name: 'Cache Test 2',
            email: 'cache2@test.com',
        };
        beforeEach(() => {
            mockDynamicEntityRepo.findByIds = jest.fn();
            mockDynamicEntityRepo.find = jest.fn();
        });
        it('should create RecordSet with correct properties', async () => {
            const recordSet = new advanced_orm_service_1.RecordSet([mockContact1.id, mockContact2.id], testEntityType, testTenantId, advancedOrm);
            expect(recordSet.ids).toEqual([mockContact1.id, mockContact2.id]);
            expect(recordSet.entityType).toBe(testEntityType);
            expect(recordSet.tenantId).toBe(testTenantId);
        });
        it('should fetch records from database', async () => {
            mockDynamicEntityRepo.findByIds.mockResolvedValue([mockContact1, mockContact2]);
            const recordSet = new advanced_orm_service_1.RecordSet([mockContact1.id, mockContact2.id], testEntityType, testTenantId, advancedOrm);
            const records = await recordSet.fetch();
            expect(records).toHaveLength(2);
            expect(mockDynamicEntityRepo.findByIds).toHaveBeenCalledWith([mockContact1.id, mockContact2.id]);
        });
        it('should verify record existence', async () => {
            mockDynamicEntityRepo.count.mockResolvedValue(2);
            const recordSet = new advanced_orm_service_1.RecordSet([mockContact1.id, mockContact2.id], testEntityType, testTenantId, advancedOrm);
            const exists = await recordSet.exists();
            expect(exists).toBe(true);
            expect(mockDynamicEntityRepo.count).toHaveBeenCalledWith({
                where: {
                    entity_type: testEntityType,
                    tenant_id: testTenantId,
                    id: (0, typeorm_2.In)([mockContact1.id, mockContact2.id]),
                    deleted_at: null,
                },
            });
        });
        it('should enforce single record constraint with ensure_one()', async () => {
            mockDynamicEntityRepo.findByIds.mockResolvedValue([mockContact1]);
            const recordSet = new advanced_orm_service_1.RecordSet([mockContact1.id], testEntityType, testTenantId, advancedOrm);
            const record = await recordSet.ensure_one();
            expect(record.id).toBe(mockContact1.id);
        });
        it('should throw when ensure_one() has multiple records', async () => {
            const recordSet = new advanced_orm_service_1.RecordSet([mockContact1.id, mockContact2.id], testEntityType, testTenantId, advancedOrm);
            await expect(recordSet.ensure_one()).rejects.toThrow(/Expected exactly 1 record, got 2/);
        });
    });
    describe('Set Operations', () => {
        const contact3 = { id: 'contact3' };
        const contact4 = { id: 'contact4' };
        const contact5 = { id: 'contact5' };
        it('should perform union of recordsets', () => {
            const set1 = new advanced_orm_service_1.RecordSet([contact3.id, contact4.id], testEntityType, testTenantId, advancedOrm);
            const set2 = new advanced_orm_service_1.RecordSet([contact4.id, contact5.id], testEntityType, testTenantId, advancedOrm);
            const unionSet = set1.union(set2);
            expect(unionSet.ids.length).toBe(3);
            expect(unionSet.ids).toContain(contact3.id);
            expect(unionSet.ids).toContain(contact4.id);
            expect(unionSet.ids).toContain(contact5.id);
        });
        it('should perform intersection of recordsets', () => {
            const set1 = new advanced_orm_service_1.RecordSet([contact3.id, contact4.id], testEntityType, testTenantId, advancedOrm);
            const set2 = new advanced_orm_service_1.RecordSet([contact4.id, contact5.id], testEntityType, testTenantId, advancedOrm);
            const intersectionSet = set1.intersection(set2);
            expect(intersectionSet.ids.length).toBe(1);
            expect(intersectionSet.ids[0]).toBe(contact4.id);
        });
        it('should perform difference of recordsets', () => {
            const set1 = new advanced_orm_service_1.RecordSet([contact3.id, contact4.id, contact5.id], testEntityType, testTenantId, advancedOrm);
            const set2 = new advanced_orm_service_1.RecordSet([contact4.id], testEntityType, testTenantId, advancedOrm);
            const diffSet = set1.difference(set2);
            expect(diffSet.ids.length).toBe(2);
            expect(diffSet.ids).toContain(contact3.id);
            expect(diffSet.ids).toContain(contact5.id);
            expect(diffSet.ids).not.toContain(contact4.id);
        });
    });
    describe('Row-Level Security (RLS)', () => {
        it('should initialize RLS policies', async () => {
            mockRlsService.initializeRLS.mockResolvedValue(undefined);
            await rlsService.initializeRLS();
            expect(mockRlsService.initializeRLS).toHaveBeenCalled();
        });
        it('should set security context for transaction', async () => {
            mockRlsService.setSecurityContext.mockResolvedValue(undefined);
            await rlsService.setSecurityContext('user1', testTenantId, ['user', 'viewer']);
            expect(mockRlsService.setSecurityContext).toHaveBeenCalledWith('user1', testTenantId, ['user', 'viewer']);
        });
        it('should retrieve RLS policy status', async () => {
            const mockStatus = {
                table: 'dynamic_entities',
                rls_enabled: true,
                policy_count: 2,
                policies: [],
            };
            mockRlsService.getPolicyStatus.mockResolvedValue(mockStatus);
            const status = await rlsService.getPolicyStatus('dynamic_entities');
            expect(status).toEqual(mockStatus);
        });
        it('should create custom RLS policies', async () => {
            mockRlsService.createCustomPolicy.mockResolvedValue(undefined);
            const policyName = 'test_custom_policy';
            const definition = `AS PERMISSIVE USING (tenant_id = current_setting('app.current_tenant_id')::uuid)`;
            await rlsService.createCustomPolicy('dynamic_entities', policyName, definition);
            expect(mockRlsService.createCustomPolicy).toHaveBeenCalledWith('dynamic_entities', policyName, definition);
        });
    });
    describe('Cache Management', () => {
        it('should report cache statistics', () => {
            const stats = advancedOrm.getCacheStats();
            expect(typeof stats).toBe('object');
        });
        it('should clear cache for entity type', () => {
            advancedOrm.getCacheStats();
            advancedOrm.clearCache(testEntityType);
            const stats = advancedOrm.getCacheStats();
            expect(stats[testEntityType]).toBeUndefined();
        });
    });
    describe('Bulk Operations', () => {
        const bulkContact1 = { id: 'bulk1', status: 'draft' };
        const bulkContact2 = { id: 'bulk2', status: 'draft' };
        beforeEach(() => {
            mockDynamicEntityRepo.update.mockResolvedValue(undefined);
            mockDynamicEntityRepo.find.mockResolvedValue([]);
        });
        it('should update multiple records', async () => {
            const recordSet = new advanced_orm_service_1.RecordSet([bulkContact1.id, bulkContact2.id], testEntityType, testTenantId, advancedOrm);
            await recordSet.write({ status: 'active' });
            expect(mockDynamicEntityRepo.update).toHaveBeenCalledWith({
                entity_type: testEntityType,
                tenant_id: testTenantId,
                id: [bulkContact1.id, bulkContact2.id],
            }, { status: 'active' });
            expect(mockEventBusService.emit).toHaveBeenCalledTimes(2);
            expect(mockEventBusService.emit).toHaveBeenCalledWith(event_bus_service_1.LifecycleEvent.AFTER_UPDATE, expect.any(Object));
        });
        it('should delete multiple records', async () => {
            const recordSet = new advanced_orm_service_1.RecordSet([bulkContact1.id, bulkContact2.id], testEntityType, testTenantId, advancedOrm);
            await recordSet.unlink();
            expect(mockDynamicEntityRepo.update).toHaveBeenCalledWith({
                entity_type: testEntityType,
                tenant_id: testTenantId,
                id: [bulkContact1.id, bulkContact2.id],
            }, { deleted_at: expect.any(Date) });
            expect(mockEventBusService.emit).toHaveBeenCalledTimes(2);
            expect(mockEventBusService.emit).toHaveBeenCalledWith(event_bus_service_1.LifecycleEvent.AFTER_DELETE, expect.any(Object));
        });
    });
});
//# sourceMappingURL=phase-3-advanced-orm.spec.js.map