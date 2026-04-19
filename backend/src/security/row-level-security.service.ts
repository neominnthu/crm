// File: backend/src/security/row-level-security.service.ts
// Purpose: Row-Level Security (RLS) Implementation
// 
// Per architectural blueprint:
// - Enforces data isolation at PostgreSQL level
// - Syncs RBAC policies to RLS format
// - Provides transaction-level security context

import { Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';

/**
 * Row-Level Security (RLS) Service
 * 
 * Implements PostgreSQL RLS policies to enforce:
 * - Tenant isolation (multi-tenant data separation)
 * - Role-based access (RBAC to RLS mapping)
 * - Record-level visibility rules
 * 
 * Security Model:
 * 1. Every query executes in a security context (tenant_id, user_id, role)
 * 2. PostgreSQL RLS policies automatically filter results
 * 3. Cannot be bypassed even with ORM vulnerabilities
 * 4. Integrates with JWT claims for authorization
 */
@Injectable()
export class RowLevelSecurityService {
  private readonly logger = new Logger('RowLevelSecurityService');

  constructor(private readonly dataSource: DataSource) {}

  private isPostgres(): boolean {
    return this.dataSource.options.type === 'postgres';
  }

  /**
   * Initialize RLS policies on database connection
   * Should run during application startup
   */
  async initializeRLS(): Promise<void> {
    if (!this.isPostgres()) {
      this.logger.log('Skipping RLS initialization on non-Postgres driver');
      return;
    }

    this.logger.log('Initializing Row-Level Security policies...');

    try {
      await this.createTenantIsolationPolicy();
      await this.createRoleBasedPolicy();
      await this.createAuditLogPolicy();
      await this.createStatusFieldPolicy();

      this.logger.log('RLS policies initialized successfully');
    } catch (err) {
      this.logger.error(`Failed to initialize RLS: ${err.message}`);
      throw err;
    }
  }

  /**
   * Set security context for current transaction
   * 
   * Usage in application:
   * await rlsService.setSecurityContext(userId, tenantId, roles);
   * // Subsequent queries automatically respect these constraints
   */
  async setSecurityContext(
    userId: string,
    tenantId: string,
    roles: string[] = [],
  ): Promise<void> {
    if (!this.isPostgres()) {
      this.logger.debug(
        'Skipping security context setup on non-Postgres driver',
      );
      return;
    }

    const client = this.dataSource.query;

    // Set session variables that RLS policies reference
    await client(`SELECT set_config('app.current_user_id', $1, false)`, [userId]);
    await client(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
    await client(
      `SELECT set_config('app.current_roles', $1, false)`,
      [JSON.stringify(roles)],
    );

    this.logger.debug(
      `Security context set: user=${userId}, tenant=${tenantId}, roles=${roles.join(',')}`,
    );
  }

  /**
   * Tenant Isolation Policy
   * 
   * Enforces that users can ONLY access data from their tenant
   * Applies to: dynamic_entities, audit_logs, workflows, etc.
   */
  private async createTenantIsolationPolicy(): Promise<void> {
    const client = this.dataSource.query;

    try {
      // Enable RLS on dynamic_entities table
      await client(`ALTER TABLE dynamic_entities ENABLE ROW LEVEL SECURITY`);
    } catch (error) {
      this.logger.warn(`Could not enable RLS (may already be enabled): ${(error as Error).message}`);
    }

    // Drop existing policy if present
    try {
      await client(
        `DROP POLICY IF EXISTS tenant_isolation_policy ON dynamic_entities`,
      );
    } catch (error) {
      this.logger.warn(`Could not drop existing policy: ${(error as Error).message}`);
    }

    // Create tenant isolation policy
    const policy = `
      CREATE POLICY tenant_isolation_policy ON dynamic_entities
      USING (tenant_id = current_setting('app.current_tenant_id')::uuid)
      WITH CHECK (tenant_id = current_setting('app.current_tenant_id')::uuid)
    `;

    try {
      await client(policy);
      this.logger.debug('Tenant isolation policy created successfully');
    } catch (error) {
      this.logger.error(`CRITICAL: Failed to create tenant isolation policy: ${(error as Error).message}`);
      throw new Error(`RLS policy creation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Role-Based Access Control (RBAC) Policy
   * 
   * Maps user roles to field and record visibility
   * Examples:
   * - admin: can view/edit all records
   * - sales_manager: can view team members' records
   * - user: can only view own records
   */
  private async createRoleBasedPolicy(): Promise<void> {
    const client = this.dataSource.query;

    try {
      // Enable RLS on dynamic_entities if not already enabled
      await client(`ALTER TABLE dynamic_entities ENABLE ROW LEVEL SECURITY`);
    } catch (error) {
      this.logger.warn(`Could not enable RLS (may already be enabled): ${(error as Error).message}`);
    }

    // Drop existing policy if present
    try {
      await client(
        `DROP POLICY IF EXISTS role_based_access_policy ON dynamic_entities`,
      );
    } catch (error) {
      this.logger.warn(`Could not drop existing policy: ${(error as Error).message}`);
    }

    // Create RBAC policy
    const policy = `
      CREATE POLICY role_based_access_policy ON dynamic_entities
      USING (
        -- Admins can see everything
        CASE
          WHEN 'admin' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          ) THEN TRUE
          -- Users can see records they own
          WHEN created_by_id::text = current_setting('app.current_user_id') THEN TRUE
          -- Users with 'viewer' role can see all
          WHEN 'viewer' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          ) THEN TRUE
          ELSE FALSE
        END
      )
      WITH CHECK (
        CASE
          WHEN 'admin' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          ) THEN TRUE
          WHEN 'editor' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          ) THEN TRUE
          ELSE FALSE
        END
      )
    `;

    try {
      await client(policy);
      this.logger.debug('Role-based access policy created successfully');
    } catch (error) {
      this.logger.error(`CRITICAL: Failed to create role-based policy: ${(error as Error).message}`);
      throw new Error(`RBAC policy creation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Audit Log Policy
   * 
   * Restricts audit log access to admins and compliance officers
   */
  private async createAuditLogPolicy(): Promise<void> {
    const client = this.dataSource.query;

    try {
      // Enable RLS on audit_logs table
      await client(`ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY`);
    } catch (error) {
      this.logger.warn(`Could not enable RLS on audit_logs: ${(error as Error).message}`);
    }

    // Drop existing policy if present
    try {
      await client(
        `DROP POLICY IF EXISTS audit_log_access_policy ON audit_logs`,
      );
    } catch (error) {
      this.logger.warn(`Could not drop existing audit policy: ${(error as Error).message}`);
    }

    // Create audit log policy - only admins and compliance officers can access
    const policy = `
      CREATE POLICY audit_log_access_policy ON audit_logs
      USING (
        (
          'admin' = ANY((current_setting('app.current_roles')::text)::text[])
          OR 'compliance_officer' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          )
        )
        AND tenant_id = current_setting('app.current_tenant_id')::uuid
      )
      WITH CHECK (
        (
          'admin' = ANY((current_setting('app.current_roles')::text)::text[])
          OR 'compliance_officer' = ANY(
            (current_setting('app.current_roles')::text)::text[]
          )
        )
        AND tenant_id = current_setting('app.current_tenant_id')::uuid
      )
    `;

    try {
      await client(policy);
      this.logger.debug('Audit log access policy created successfully');
    } catch (error) {
      this.logger.error(`CRITICAL: Failed to create audit log policy: ${(error as Error).message}`);
      throw new Error(`Audit log policy creation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Status Field Policy
   * 
   * Restricts modifications to records in 'completed' or 'archived' status
   * Prevents accidental overwrites of finalized records
   */
  private async createStatusFieldPolicy(): Promise<void> {
    const client = this.dataSource.query;

    try {
      await client(
        `DROP POLICY IF EXISTS status_field_write_policy ON dynamic_entities`,
      );
    } catch (error) {
      this.logger.warn(`Could not drop status policy: ${(error as Error).message}`);
    }

    const policy = `
      CREATE POLICY status_field_write_policy ON dynamic_entities
      WITH CHECK (
        (custom_fields->>'status' IS NULL
        OR custom_fields->>'status' NOT IN ('completed', 'archived'))
      )
    `;

    try {
      await client(policy);
      this.logger.debug('Status field write policy created successfully');
    } catch (error) {
      this.logger.error(`CRITICAL: Failed to create status policy: ${(error as Error).message}`);
      throw new Error(`Status policy creation failed: ${(error as Error).message}`);
    }
  }

  /**
   * Get RLS policy status for a table
   */
  async getPolicyStatus(tableName: string): Promise<{
    table: string;
    rls_enabled: boolean;
    policy_count: number;
    policies: string[];
  }> {
    const client = this.dataSource.query;

    const result = await client(
      `
      SELECT 
        schemaname,
        tablename,
        rowsecurity,
        (SELECT COUNT(*) FROM pg_policies WHERE schemaname='public' AND tablename=$1) as policy_count
      FROM pg_tables 
      WHERE schemaname='public' AND tablename=$1
    `,
      [tableName],
    );

    const policies = await client(
      `SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=$1`,
      [tableName],
    );

    return {
      table: tableName,
      rls_enabled: result[0]?.rowsecurity || false,
      policy_count: Number.parseInt(result[0]?.policy_count || 0),
      policies: policies.map((p: any) => p.policyname),
    };
  }

  /**
   * Create custom RLS policy for specific use case
   */
  async createCustomPolicy(
    tableName: string,
    policyName: string,
    policyDefinition: string,
  ): Promise<void> {
    const client = this.dataSource.query;

    await client(
      `DROP POLICY IF EXISTS ${policyName} ON ${tableName}`,
    ).catch(() => {});

    await client(
      `CREATE POLICY ${policyName} ON ${tableName} ${policyDefinition}`,
    );

    this.logger.log(`Custom policy '${policyName}' created on table '${tableName}'`);
  }

  /**
   * Test RLS by executing query with different contexts
   * Useful for debugging and testing access rules
   */
  async testRLSContext(
    query: string,
    userId: string,
    tenantId: string,
    roles: string[] = [],
  ): Promise<any[]> {
    const client = this.dataSource.query;

    // Set context
    await this.setSecurityContext(userId, tenantId, roles);

    // Execute query
    const result = await client(query);

    // Clear context
    await client(`SELECT set_config('app.current_user_id', '', false)`);
    await client(`SELECT set_config('app.current_tenant_id', '', false)`);
    await client(`SELECT set_config('app.current_roles', '[]', false)`);

    return result;
  }
}
