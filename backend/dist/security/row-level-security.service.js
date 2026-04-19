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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RowLevelSecurityService = void 0;
const common_1 = require("@nestjs/common");
const typeorm_1 = require("typeorm");
let RowLevelSecurityService = class RowLevelSecurityService {
    constructor(dataSource) {
        this.dataSource = dataSource;
        this.logger = new common_1.Logger('RowLevelSecurityService');
    }
    isPostgres() {
        return this.dataSource.options.type === 'postgres';
    }
    async initializeRLS() {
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
        }
        catch (err) {
            this.logger.error(`Failed to initialize RLS: ${err.message}`);
            throw err;
        }
    }
    async setSecurityContext(userId, tenantId, roles = []) {
        if (!this.isPostgres()) {
            this.logger.debug('Skipping security context setup on non-Postgres driver');
            return;
        }
        const client = this.dataSource.query;
        await client(`SELECT set_config('app.current_user_id', $1, false)`, [userId]);
        await client(`SELECT set_config('app.current_tenant_id', $1, false)`, [tenantId]);
        await client(`SELECT set_config('app.current_roles', $1, false)`, [JSON.stringify(roles)]);
        this.logger.debug(`Security context set: user=${userId}, tenant=${tenantId}, roles=${roles.join(',')}`);
    }
    async createTenantIsolationPolicy() {
        const client = this.dataSource.query;
        try {
            await client(`ALTER TABLE dynamic_entities ENABLE ROW LEVEL SECURITY`);
        }
        catch (error) {
            this.logger.warn(`Could not enable RLS (may already be enabled): ${error.message}`);
        }
        try {
            await client(`DROP POLICY IF EXISTS tenant_isolation_policy ON dynamic_entities`);
        }
        catch (error) {
            this.logger.warn(`Could not drop existing policy: ${error.message}`);
        }
        const policy = `
      CREATE POLICY tenant_isolation_policy ON dynamic_entities
      USING (tenant_id = current_setting('app.current_tenant_id')::uuid)
      WITH CHECK (tenant_id = current_setting('app.current_tenant_id')::uuid)
    `;
        try {
            await client(policy);
            this.logger.debug('Tenant isolation policy created successfully');
        }
        catch (error) {
            this.logger.error(`CRITICAL: Failed to create tenant isolation policy: ${error.message}`);
            throw new Error(`RLS policy creation failed: ${error.message}`);
        }
    }
    async createRoleBasedPolicy() {
        const client = this.dataSource.query;
        try {
            await client(`ALTER TABLE dynamic_entities ENABLE ROW LEVEL SECURITY`);
        }
        catch (error) {
            this.logger.warn(`Could not enable RLS (may already be enabled): ${error.message}`);
        }
        try {
            await client(`DROP POLICY IF EXISTS role_based_access_policy ON dynamic_entities`);
        }
        catch (error) {
            this.logger.warn(`Could not drop existing policy: ${error.message}`);
        }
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
        }
        catch (error) {
            this.logger.error(`CRITICAL: Failed to create role-based policy: ${error.message}`);
            throw new Error(`RBAC policy creation failed: ${error.message}`);
        }
    }
    async createAuditLogPolicy() {
        const client = this.dataSource.query;
        try {
            await client(`ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY`);
        }
        catch (error) {
            this.logger.warn(`Could not enable RLS on audit_logs: ${error.message}`);
        }
        try {
            await client(`DROP POLICY IF EXISTS audit_log_access_policy ON audit_logs`);
        }
        catch (error) {
            this.logger.warn(`Could not drop existing audit policy: ${error.message}`);
        }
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
        }
        catch (error) {
            this.logger.error(`CRITICAL: Failed to create audit log policy: ${error.message}`);
            throw new Error(`Audit log policy creation failed: ${error.message}`);
        }
    }
    async createStatusFieldPolicy() {
        const client = this.dataSource.query;
        try {
            await client(`DROP POLICY IF EXISTS status_field_write_policy ON dynamic_entities`);
        }
        catch (error) {
            this.logger.warn(`Could not drop status policy: ${error.message}`);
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
        }
        catch (error) {
            this.logger.error(`CRITICAL: Failed to create status policy: ${error.message}`);
            throw new Error(`Status policy creation failed: ${error.message}`);
        }
    }
    async getPolicyStatus(tableName) {
        const client = this.dataSource.query;
        const result = await client(`
      SELECT 
        schemaname,
        tablename,
        rowsecurity,
        (SELECT COUNT(*) FROM pg_policies WHERE schemaname='public' AND tablename=$1) as policy_count
      FROM pg_tables 
      WHERE schemaname='public' AND tablename=$1
    `, [tableName]);
        const policies = await client(`SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=$1`, [tableName]);
        return {
            table: tableName,
            rls_enabled: result[0]?.rowsecurity || false,
            policy_count: Number.parseInt(result[0]?.policy_count || 0),
            policies: policies.map((p) => p.policyname),
        };
    }
    async createCustomPolicy(tableName, policyName, policyDefinition) {
        const client = this.dataSource.query;
        await client(`DROP POLICY IF EXISTS ${policyName} ON ${tableName}`).catch(() => { });
        await client(`CREATE POLICY ${policyName} ON ${tableName} ${policyDefinition}`);
        this.logger.log(`Custom policy '${policyName}' created on table '${tableName}'`);
    }
    async testRLSContext(query, userId, tenantId, roles = []) {
        const client = this.dataSource.query;
        await this.setSecurityContext(userId, tenantId, roles);
        const result = await client(query);
        await client(`SELECT set_config('app.current_user_id', '', false)`);
        await client(`SELECT set_config('app.current_tenant_id', '', false)`);
        await client(`SELECT set_config('app.current_roles', '[]', false)`);
        return result;
    }
};
exports.RowLevelSecurityService = RowLevelSecurityService;
exports.RowLevelSecurityService = RowLevelSecurityService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [typeorm_1.DataSource])
], RowLevelSecurityService);
//# sourceMappingURL=row-level-security.service.js.map