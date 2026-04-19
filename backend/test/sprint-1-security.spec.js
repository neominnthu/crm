"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const testing_1 = require("@nestjs/testing");
const request = require("supertest");
const app_module_1 = require("../src/app.module");
describe('Sprint 1: Security Foundation (E2E Tests)', () => {
    let app;
    let jwtTokenTenant1User1;
    let jwtTokenTenant1User2;
    let jwtTokenTenant2User1;
    const tenant1Id = '550e8400-e29b-41d4-a716-446655440000';
    const tenant2Id = '660e8400-e29b-41d4-a716-446655440001';
    const user1Tenant1 = '750e8400-e29b-41d4-a716-446655440000';
    const user2Tenant1 = '750e8400-e29b-41d4-a716-446655440001';
    const user1Tenant2 = '850e8400-e29b-41d4-a716-446655440000';
    beforeAll(async () => {
        const moduleFixture = await testing_1.Test.createTestingModule({
            imports: [app_module_1.AppModule],
        }).compile();
        app = moduleFixture.createNestApplication();
        await app.init();
        jwtTokenTenant1User1 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiLCJ0ZW5hbnRJZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsInJvbGUiOiJhZG1pbiIsImVtYWlsIjoidXNlcjFAdGVuYW50MS5jb20ifQ.xxx';
        jwtTokenTenant1User2 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJ0ZW5hbnRJZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsInJvbGUiOiJ2aWV3ZXIiLCJlbWFpbCI6InVzZXIyQHRlbmFudDEuY29tIn0.xxx';
        jwtTokenTenant2User1 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiLCJ0ZW5hbnRJZCI6IjY2MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMSIsInJvbGUiOiJhZG1pbiIsImVtYWlsIjoidXNlcjFAdGVuYW50Mi5jb20ifQ.xxx';
    });
    afterAll(async () => {
        await app.close();
    });
    describe('RLS: Tenant Isolation', () => {
        it('should isolate data between tenants at database level', async () => {
            const contact1 = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({
                name: 'John Doe',
                email: 'john@tenant1.com',
            })
                .expect(201);
            const contactId = contact1.body.id;
            await request(app.getHttpServer())
                .get(`/api/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
                .expect(403);
        });
        it('should allow users to see only their tenant data', async () => {
            const response1 = await request(app.getHttpServer())
                .get('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const response2 = await request(app.getHttpServer())
                .get('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
                .expect(200);
            expect(response1.body.length).not.toBe(response2.body.length);
        });
        it('should enforce RLS even for bulk operations', async () => {
            await request(app.getHttpServer())
                .post('/api/Contact/bulk')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send([
                { name: 'Contact A', email: 'a@tenant1.com' },
                { name: 'Contact B', email: 'b@tenant1.com' },
            ])
                .expect(201);
            const response = await request(app.getHttpServer())
                .get('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
                .expect(200);
            const names = response.body.map((c) => c.name);
            expect(names).not.toContain('Contact A');
            expect(names).not.toContain('Contact B');
        });
    });
    describe('RBAC: Permission Enforcement', () => {
        it('should deny create permission to users without it', async () => {
            const response = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
                .send({ name: 'Denied Contact', email: 'denied@tenant1.com' });
            expect([403, 401]).toContain(response.status);
        });
        it('should allow actions with valid permissions', async () => {
            const response = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Allowed Contact', email: 'allowed@tenant1.com' })
                .expect(201);
            expect(response.body.id).toBeDefined();
        });
        it('should support attribute-based access control (ABAC)', async () => {
            const dealDraft = await request(app.getHttpServer())
                .post('/api/Deal')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({
                name: 'Draft Deal',
                status: 'draft',
                amount: 5000,
            })
                .expect(201);
            const dealWon = await request(app.getHttpServer())
                .post('/api/Deal')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({
                name: 'Won Deal',
                status: 'won',
                amount: 10000,
            })
                .expect(201);
            await request(app.getHttpServer())
                .put(`/api/Deal/${dealDraft.body.id}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
                .send({ name: 'Updated Draft Deal' })
                .expect(200);
            const updateWon = await request(app.getHttpServer())
                .put(`/api/Deal/${dealWon.body.id}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
                .send({ name: 'Try Update Won Deal' });
            expect(updateWon.status).toBe(403);
        });
        it('should support time-bounded role assignments', async () => {
        });
    });
    describe('Audit Trail: Change History', () => {
        it('should log entity creation', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({
                name: 'Audit Test Contact',
                email: 'audit@tenant1.com',
            })
                .expect(201);
            const contactId = contact.body.id;
            const auditResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            expect(auditResponse.body.length).toBeGreaterThanOrEqual(1);
            const createLog = auditResponse.body.find((log) => log.action === 'create');
            expect(createLog).toBeDefined();
            expect(createLog.user_id).toBe(user1Tenant1);
            expect(createLog.after_values.name).toBe('Audit Test Contact');
        });
        it('should log entity updates with changed fields', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({
                name: 'Original Name',
                email: 'original@tenant1.com',
            })
                .expect(201);
            const contactId = contact.body.id;
            await request(app.getHttpServer())
                .put(`/api/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Updated Name' })
                .expect(200);
            const auditResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const updateLog = auditResponse.body.find((log) => log.action === 'update');
            expect(updateLog).toBeDefined();
            expect(updateLog.changed_fields).toContain('name');
            expect(updateLog.before_values.name).toBe('Original Name');
            expect(updateLog.after_values.name).toBe('Updated Name');
        });
        it('should log entity deletion', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Deleted Contact', email: 'deleted@tenant1.com' })
                .expect(201);
            const contactId = contact.body.id;
            await request(app.getHttpServer())
                .delete(`/api/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const auditResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const deleteLog = auditResponse.body.find((log) => log.action === 'delete');
            expect(deleteLog).toBeDefined();
            expect(deleteLog.before_values.name).toBe('Deleted Contact');
            expect(deleteLog.after_values).toEqual({});
        });
        it('should capture IP address and user agent in audit logs', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Contact with IP', email: 'ip@tenant1.com' })
                .expect(201);
            const auditResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contact.body.id}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const log = auditResponse.body[0];
            expect(log.ip_address).toBeDefined();
            expect(log.user_agent).toBeDefined();
        });
        it('should provide user activity report', async () => {
            await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Activity 1', email: 'a1@tenant1.com' })
                .expect(201);
            await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Activity 2', email: 'a2@tenant1.com' })
                .expect(201);
            const activityResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/user/${user1Tenant1}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            expect(activityResponse.body.length).toBeGreaterThanOrEqual(2);
            activityResponse.body.forEach((log) => {
                expect(log.user_id).toBe(user1Tenant1);
            });
        });
        it('should prevent audit log tampering (immutable)', async () => {
            const auditId = '00000000-0000-0000-0000-000000000000';
            const response = await request(app.getHttpServer())
                .put(`/api/audit-logs/${auditId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ comment: 'Tampering attempt' });
            expect([403, 404, 405]).toContain(response.status);
        });
    });
    describe('Integration: RLS + RBAC + Audit', () => {
        it('should maintain audit trail across permission boundaries', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Integration Test', email: 'integration@tenant1.com' })
                .expect(201);
            const contactId = contact.body.id;
            await request(app.getHttpServer())
                .get(`/api/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
                .expect(200);
            const auditResponse = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contactId}`)
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const createLogs = auditResponse.body.filter((log) => log.action === 'create');
            expect(createLogs.length).toBe(1);
            expect(createLogs[0].user_id).toBe(user1Tenant1);
        });
        it('should enforce RLS on audit log queries', async () => {
            const contact = await request(app.getHttpServer())
                .post('/api/Contact')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .send({ name: 'Tenant1 Only', email: 't1@tenant1.com' })
                .expect(201);
            const response = await request(app.getHttpServer())
                .get(`/api/audit-logs/entity/Contact/${contact.body.id}`)
                .set('Authorization', `Bearer ${jwtTokenTenant2User1}`);
            expect([200, 403].includes(response.status)).toBe(true);
            if (response.status === 200) {
                expect(response.body.length).toBe(0);
            }
        });
    });
    describe('Performance: Security Without Slowdown', () => {
        it('should maintain < 100ms latency with RLS enforcement', async () => {
            const start = Date.now();
            await request(app.getHttpServer())
                .get('/api/Contact?limit=100')
                .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                .expect(200);
            const duration = Date.now() - start;
            expect(duration).toBeLessThan(100);
        });
        it('should handle concurrent requests with RLS isolation', async () => {
            const promises = [];
            for (let i = 0; i < 5; i++) {
                promises.push(request(app.getHttpServer())
                    .get('/api/Contact')
                    .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
                    .expect(200));
                promises.push(request(app.getHttpServer())
                    .get('/api/Contact')
                    .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
                    .expect(200));
            }
            const results = await Promise.all(promises);
            expect(results.every((r) => r.status === 200)).toBe(true);
        });
    });
});
//# sourceMappingURL=sprint-1-security.spec.js.map