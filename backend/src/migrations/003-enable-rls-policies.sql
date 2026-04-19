-- RLS Setup Migration for Multi-Tenant Security
-- File: backend/src/migrations/003-enable-rls-policies.sql
-- Purpose: Enforce Row-Level Security at database level for complete tenant isolation

-- =====================================================================
-- STEP 1: Enable RLS on dynamic_entities table
-- =====================================================================

ALTER TABLE dynamic_entities ENABLE ROW LEVEL SECURITY;

-- Policy: Tenant isolation - users can only see entities from their tenant
CREATE POLICY tenant_isolation_on_dynamic_entities ON dynamic_entities
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- Index for RLS policy to ensure fast queries
CREATE INDEX IF NOT EXISTS idx_dynamic_entities_tenant_id 
  ON dynamic_entities(tenant_id);

-- =====================================================================
-- STEP 2: Enable RLS on metadata_entities table (entity type definitions)
-- =====================================================================

ALTER TABLE metadata_entities ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_on_metadata_entities ON metadata_entities
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE INDEX IF NOT EXISTS idx_metadata_entities_tenant_id
  ON metadata_entities(tenant_id);

-- =====================================================================
-- STEP 3: Enable RLS on metadata_fields table (field definitions)
-- =====================================================================

ALTER TABLE metadata_fields ENABLE ROW LEVEL SECURITY;

-- Users can see fields for entities in their tenant
CREATE POLICY tenant_isolation_on_metadata_fields ON metadata_fields
  FOR ALL
  USING (
    entity_id IN (
      SELECT id FROM metadata_entities 
      WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
    )
  );

-- =====================================================================
-- STEP 4: Enable RLS on metadata_relationships table
-- =====================================================================

ALTER TABLE metadata_relationships ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_on_metadata_relationships ON metadata_relationships
  FOR ALL
  USING (
    entity_id IN (
      SELECT id FROM metadata_entities 
      WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
    )
  );

-- =====================================================================
-- STEP 5: Enable RLS on users table
-- =====================================================================

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

-- Users can only see themselves and other users in same tenant
CREATE POLICY tenant_isolation_on_users ON users
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

CREATE INDEX IF NOT EXISTS idx_users_tenant_id
  ON users(tenant_id);

-- =====================================================================
-- STEP 6: Enable RLS on tenants table (superuser only)
-- =====================================================================

ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;

-- Admin endpoint verifies superuser privilege separately
CREATE POLICY tenant_isolation_on_tenants ON tenants
  FOR ALL
  USING (id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- STEP 7: Create RBAC tables for fine-grained access control
-- =====================================================================

CREATE TABLE IF NOT EXISTS roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  is_system BOOLEAN DEFAULT FALSE, -- System roles cannot be deleted
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, name)
);

-- Enable RLS on roles
ALTER TABLE roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_roles ON roles
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- Permissions table: Defines what actions are allowed on what resources
-- =====================================================================

CREATE TABLE IF NOT EXISTS permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  resource VARCHAR(255) NOT NULL, -- "Contact", "Deal", "Invoice"
  action VARCHAR(50) NOT NULL,    -- "create", "read", "update", "delete"
  description TEXT,
  "condition" JSONB,              -- Optional: { "status": "draft" } for attribute-based access
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, resource, action),
  CHECK (action IN ('create', 'read', 'update', 'delete', 'execute'))
);

-- Enable RLS on permissions
ALTER TABLE permissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_permissions ON permissions
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- Role-Permission mapping (many-to-many)
-- =====================================================================

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (role_id, permission_id)
);

-- =====================================================================
-- User-Role assignment (supports time-bounded roles)
-- =====================================================================

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  date_from TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  date_to TIMESTAMP, -- NULL means indefinite
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, role_id, date_from)
);

-- Enable RLS on user_roles
ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_user_roles ON user_roles
  FOR ALL
  USING (
    user_id IN (
      SELECT id FROM users 
      WHERE tenant_id = current_setting('app.current_tenant_id')::uuid
    )
  );

-- =====================================================================
-- STEP 8: Create audit logging table
-- =====================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id),
  entity_type VARCHAR(255) NOT NULL,
  entity_id UUID,
  action VARCHAR(50) NOT NULL CHECK (action IN ('create', 'update', 'delete')),
  before_values JSONB,
  after_values JSONB,
  changed_fields TEXT[], -- Array of field names that changed
  "comment" TEXT,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_logs_entity (tenant_id, entity_type, entity_id),
  INDEX idx_audit_logs_user (tenant_id, user_id, created_at),
  INDEX idx_audit_logs_created (tenant_id, created_at DESC)
);

-- Enable RLS on audit_logs
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_audit_logs ON audit_logs
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- STEP 9: Create workflow automation tables
-- =====================================================================

CREATE TABLE IF NOT EXISTS workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  entity_type VARCHAR(255) NOT NULL, -- "Contact", "Deal", etc.
  trigger_type VARCHAR(50) NOT NULL,  -- "on_create", "on_update", "on_delete", "on_time"
  trigger_config JSONB,               -- { "fields": ["status"] } for on_update
  conditions JSONB,                   -- Array of condition objects
  actions JSONB,                      -- Array of action objects
  is_active BOOLEAN DEFAULT TRUE,
  priority INTEGER DEFAULT 0,
  error_handling VARCHAR(50) DEFAULT 'continue', -- "stop" or "continue"
  max_retries INTEGER DEFAULT 3,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, name)
);

-- Enable RLS on workflows
ALTER TABLE workflows ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_workflows ON workflows
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- Workflow execution history (for monitoring and debugging)
-- =====================================================================

CREATE TABLE IF NOT EXISTS workflow_executions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  workflow_id UUID NOT NULL REFERENCES workflows(id) ON DELETE CASCADE,
  entity_id UUID NOT NULL,
  triggered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  started_at TIMESTAMP,
  completed_at TIMESTAMP,
  status VARCHAR(50) NOT NULL DEFAULT 'queued', -- queued, running, success, failed
  error_message TEXT,
  execution_log JSONB, -- Array of { action, result, duration_ms }
  INDEX idx_workflow_executions_workflow (tenant_id, workflow_id),
  INDEX idx_workflow_executions_entity (tenant_id, entity_id),
  INDEX idx_workflow_executions_status (tenant_id, status),
  INDEX idx_workflow_executions_created (tenant_id, triggered_at DESC)
);

-- Enable RLS on workflow_executions
ALTER TABLE workflow_executions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_on_workflow_executions ON workflow_executions
  FOR ALL
  USING (tenant_id = current_setting('app.current_tenant_id')::uuid);

-- =====================================================================
-- STEP 10: Insert default system roles for each tenant
-- =====================================================================

-- Note: This should be run AFTER a tenant is created, not in migration

-- Example system roles:
-- "Administrator" - Full access to all resources
-- "Sales Manager" - Can manage contacts, deals, but not billing
-- "Viewer" - Read-only access

-- =====================================================================
-- VERIFICATION: Test RLS policies work correctly
-- =====================================================================

-- This query will return empty result because app.current_tenant_id is not set
-- SELECT * FROM dynamic_entities;

-- After setting session variable, should return tenant-filtered results:
-- SET app.current_tenant_id = '550e8400-e29b-41d4-a716-446655440000';
-- SELECT * FROM dynamic_entities;
