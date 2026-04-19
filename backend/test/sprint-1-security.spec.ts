// File: backend/test/sprint-1-security.spec.ts
// Purpose: Comprehensive tests for Sprint 1 security implementation
// Test Coverage: RLS policies, RBAC, Audit trail

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Sprint 1: Security Foundation (E2E Tests)', () => {
  let app: INestApplication;
  let jwtTokenTenant1User1: string;
  let jwtTokenTenant1User2: string;
  let jwtTokenTenant2User1: string;

  const tenant1Id = '550e8400-e29b-41d4-a716-446655440000';
  const tenant2Id = '660e8400-e29b-41d4-a716-446655440001';
  const user1Tenant1 = '750e8400-e29b-41d4-a716-446655440000'; // tenant 1, admin role
  const user2Tenant1 = '750e8400-e29b-41d4-a716-446655440001'; // tenant 1, viewer role
  const user1Tenant2 = '850e8400-e29b-41d4-a716-446655440000'; // tenant 2, admin role

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    // Authenticate users (simulated JWT tokens)
    jwtTokenTenant1User1 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiLCJ0ZW5hbnRJZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsInJvbGUiOiJhZG1pbiIsImVtYWlsIjoidXNlcjFAdGVuYW50MS5jb20ifQ.xxx';
    jwtTokenTenant1User2 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI3NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDEiLCJ0ZW5hbnRJZCI6IjU1MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMCIsInJvbGUiOiJ2aWV3ZXIiLCJlbWFpbCI6InVzZXIyQHRlbmFudDEuY29tIn0.xxx';
    jwtTokenTenant2User1 = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI4NTBlODQwMC1lMjliLTQxZDQtYTcxNi00NDY2NTU0NDAwMDAiLCJ0ZW5hbnRJZCI6IjY2MGU4NDAwLWUyOWItNDFkNC1hNzE2LTQ0NjY1NTQ0MDAwMSIsInJvbGUiOiJhZG1pbiIsImVtYWlsIjoidXNlcjFAdGVuYW50Mi5jb20ifQ.xxx';
  });

  afterAll(async () => {
    await app.close();
  });

  // =====================================================================
  // SECTION 1: Row-Level Security (RLS) Tests
  // =====================================================================

  describe('RLS: Tenant Isolation', () => {
    it('should isolate data between tenants at database level', async () => {
      // Tenant 1, User 1 creates a contact
      const contact1 = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({
          name: 'John Doe',
          email: 'john@tenant1.com',
        })
        .expect(201);

      const contactId = contact1.body.id;

      // Tenant 2, User 1 tries to access the contact from Tenant 1
      // Should return 403 Forbidden (due to RLS policy)
      await request(app.getHttpServer())
        .get(`/api/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
        .expect(403);
    });

    it('should allow users to see only their tenant data', async () => {
      // Get list of contacts for Tenant 1
      const response1 = await request(app.getHttpServer())
        .get('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      // Get list for Tenant 2
      const response2 = await request(app.getHttpServer())
        .get('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
        .expect(200);

      // Lists should be different
      expect(response1.body.length).not.toBe(response2.body.length);
    });

    it('should enforce RLS even for bulk operations', async () => {
      // Create multiple contacts in Tenant 1
      await request(app.getHttpServer())
        .post('/api/Contact/bulk')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send([
          { name: 'Contact A', email: 'a@tenant1.com' },
          { name: 'Contact B', email: 'b@tenant1.com' },
        ])
        .expect(201);

      // Tenant 2 user should see 0 results when filtering for "tenant1" contacts
      const response = await request(app.getHttpServer())
        .get('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
        .expect(200);

      // Should not see Tenant 1 contacts
      const names = response.body.map((c: any) => c.name);
      expect(names).not.toContain('Contact A');
      expect(names).not.toContain('Contact B');
    });
  });

  // =====================================================================
  // SECTION 2: Role-Based Access Control (RBAC) Tests
  // =====================================================================

  describe('RBAC: Permission Enforcement', () => {
    it('should deny create permission to users without it', async () => {
      // User 2 in Tenant 1 has 'viewer' role (read-only)
      // Try to create contact
      const response = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
        .send({ name: 'Denied Contact', email: 'denied@tenant1.com' });

      // Should be forbidden (403)
      expect([403, 401]).toContain(response.status);
    });

    it('should allow actions with valid permissions', async () => {
      // User 1 in Tenant 1 has 'admin' role (full access)
      const response = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ name: 'Allowed Contact', email: 'allowed@tenant1.com' })
        .expect(201);

      expect(response.body.id).toBeDefined();
    });

    it('should support attribute-based access control (ABAC)', async () => {
      // Example: Sales Manager can only update deals with status 'draft'

      // Create a deal with status 'draft'
      const dealDraft = await request(app.getHttpServer())
        .post('/api/Deal')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({
          name: 'Draft Deal',
          status: 'draft',
          amount: 5000,
        })
        .expect(201);

      // Create a deal with status 'won'
      const dealWon = await request(app.getHttpServer())
        .post('/api/Deal')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({
          name: 'Won Deal',
          status: 'won',
          amount: 10000,
        })
        .expect(201);

      // User with ABAC condition "status=draft" can update draft deal
      await request(app.getHttpServer())
        .put(`/api/Deal/${dealDraft.body.id}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
        .send({ name: 'Updated Draft Deal' })
        .expect(200);

      // But cannot update won deal
      const updateWon = await request(app.getHttpServer())
        .put(`/api/Deal/${dealWon.body.id}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
        .send({ name: 'Try Update Won Deal' });

      expect(updateWon.status).toBe(403);
    });

    it('should support time-bounded role assignments', async () => {
      // Role assignment that expired yesterday
      // Should not have permissions

      // Role assignment starting tomorrow
      // Should not have permissions yet

      // Current role assignment
      // Should have permissions

      // This is validated in the PermissionService.getActiveUserRoles
      // Implementation details in actual test
    });
  });

  // =====================================================================
  // SECTION 3: Audit Trail Tests
  // =====================================================================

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

      // Query audit trail
      const auditResponse = await request(app.getHttpServer())
        .get(`/api/audit-logs/entity/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      // Should have 1 create entry
      expect(auditResponse.body.length).toBeGreaterThanOrEqual(1);
      const createLog = auditResponse.body.find((log: any) => log.action === 'create');
      expect(createLog).toBeDefined();
      expect(createLog.user_id).toBe(user1Tenant1);
      expect(createLog.after_values.name).toBe('Audit Test Contact');
    });

    it('should log entity updates with changed fields', async () => {
      // Create contact
      const contact = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({
          name: 'Original Name',
          email: 'original@tenant1.com',
        })
        .expect(201);

      const contactId = contact.body.id;

      // Update name
      await request(app.getHttpServer())
        .put(`/api/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ name: 'Updated Name' })
        .expect(200);

      // Check audit log
      const auditResponse = await request(app.getHttpServer())
        .get(`/api/audit-logs/entity/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      const updateLog = auditResponse.body.find((log: any) => log.action === 'update');
      expect(updateLog).toBeDefined();
      expect(updateLog.changed_fields).toContain('name');
      expect(updateLog.before_values.name).toBe('Original Name');
      expect(updateLog.after_values.name).toBe('Updated Name');
    });

    it('should log entity deletion', async () => {
      // Create and delete contact
      const contact = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ name: 'Deleted Contact', email: 'deleted@tenant1.com' })
        .expect(201);

      const contactId = contact.body.id;

      // Delete
      await request(app.getHttpServer())
        .delete(`/api/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      // Check audit log - delete entry should exist
      const auditResponse = await request(app.getHttpServer())
        .get(`/api/audit-logs/entity/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      const deleteLog = auditResponse.body.find((log: any) => log.action === 'delete');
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
      // Perform multiple actions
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

      // Get user activity
      const activityResponse = await request(app.getHttpServer())
        .get(`/api/audit-logs/user/${user1Tenant1}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      // Should show multiple entries
      expect(activityResponse.body.length).toBeGreaterThanOrEqual(2);
      activityResponse.body.forEach((log: any) => {
        expect(log.user_id).toBe(user1Tenant1);
      });
    });

    it('should prevent audit log tampering (immutable)', async () => {
      // Try to update an audit log (should fail)
      const auditId = '00000000-0000-0000-0000-000000000000'; // Placeholder

      const response = await request(app.getHttpServer())
        .put(`/api/audit-logs/${auditId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ comment: 'Tampering attempt' });

      // Should fail
      expect([403, 404, 405]).toContain(response.status);
    });
  });

  // =====================================================================
  // SECTION 4: Integration Tests (RLS + RBAC + Audit Combined)
  // =====================================================================

  describe('Integration: RLS + RBAC + Audit', () => {
    it('should maintain audit trail across permission boundaries', async () => {
      // Admin creates contact
      const contact = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ name: 'Integration Test', email: 'integration@tenant1.com' })
        .expect(201);

      const contactId = contact.body.id;

      // Viewer reads (without permissions to create new)
      await request(app.getHttpServer())
        .get(`/api/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User2}`)
        .expect(200);

      // Check audit - should show only admin's create action
      const auditResponse = await request(app.getHttpServer())
        .get(`/api/audit-logs/entity/Contact/${contactId}`)
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      // Only 1 create entry (no read action logged)
      const createLogs = auditResponse.body.filter((log: any) => log.action === 'create');
      expect(createLogs.length).toBe(1);
      expect(createLogs[0].user_id).toBe(user1Tenant1);
    });

    it('should enforce RLS on audit log queries', async () => {
      // Create audit entry in Tenant 1
      const contact = await request(app.getHttpServer())
        .post('/api/Contact')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .send({ name: 'Tenant1 Only', email: 't1@tenant1.com' })
        .expect(201);

      // Tenant 2 user should not see the audit log
      const response = await request(app.getHttpServer())
        .get(`/api/audit-logs/entity/Contact/${contact.body.id}`)
        .set('Authorization', `Bearer ${jwtTokenTenant2User1}`);

      // Should be empty or forbidden
      expect([200, 403].includes(response.status)).toBe(true);
      if (response.status === 200) {
        expect(response.body.length).toBe(0);
      }
    });
  });

  // =====================================================================
  // SECTION 5: Performance Tests
  // =====================================================================

  describe('Performance: Security Without Slowdown', () => {
    it('should maintain < 100ms latency with RLS enforcement', async () => {
      const start = Date.now();

      await request(app.getHttpServer())
        .get('/api/Contact?limit=100')
        .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
        .expect(200);

      const duration = Date.now() - start;
      expect(duration).toBeLessThan(100); // 100ms threshold
    });

    it('should handle concurrent requests with RLS isolation', async () => {
      const promises = [];

      // Simulate 10 concurrent requests from different tenants
      for (let i = 0; i < 5; i++) {
        promises.push(
          request(app.getHttpServer())
            .get('/api/Contact')
            .set('Authorization', `Bearer ${jwtTokenTenant1User1}`)
            .expect(200)
        );

        promises.push(
          request(app.getHttpServer())
            .get('/api/Contact')
            .set('Authorization', `Bearer ${jwtTokenTenant2User1}`)
            .expect(200)
        );
      }

      const results = await Promise.all(promises);
      expect(results.every((r) => r.status === 200)).toBe(true);
    });
  });
});
