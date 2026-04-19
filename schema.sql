-- CRM PostgreSQL Schema with Multi-Tenancy, JSONB, and RLS
-- Performance implications: JSONB enables flexible data storage but requires GIN indexes for efficient nested queries.
-- RLS ensures tenant isolation but adds query overhead; proper indexing on tenant_id is crucial for performance.
-- Multi-tenancy via tenant_id allows horizontal scaling and data isolation.

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create tenants table
CREATE TABLE tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    domain VARCHAR(255) UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(255),
    last_name VARCHAR(255),
    role VARCHAR(50) DEFAULT 'user',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create metadata_entities table for dynamic entity definitions
CREATE TABLE metadata_entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(tenant_id, name)
);

-- Create metadata_fields table for dynamic field definitions
CREATE TABLE metadata_fields (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    entity_id UUID NOT NULL REFERENCES metadata_entities(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL, -- string, number, date, boolean, jsonb, etc.
    required BOOLEAN DEFAULT false,
    default_value JSONB,
    validation_rules JSONB, -- e.g., {"min": 0, "max": 100}
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(entity_id, name)
);

-- Create metadata_relationships table for entity relationships
CREATE TABLE metadata_relationships (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    from_entity_id UUID NOT NULL REFERENCES metadata_entities(id) ON DELETE CASCADE,
    to_entity_id UUID NOT NULL REFERENCES metadata_entities(id) ON DELETE CASCADE,
    relationship_type VARCHAR(50) NOT NULL, -- one-to-one, one-to-many, many-to-many
    foreign_key_name VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(from_entity_id, to_entity_id, relationship_type)
);

-- Create contacts table with JSONB for flexible data
CREATE TABLE contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create leads table for sales pipeline entries with JSONB support
CREATE TABLE leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create dynamic_entities table for runtime-generated entities
CREATE TABLE dynamic_entities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    entity_type VARCHAR(255) NOT NULL, -- e.g., 'contact', 'lead', etc.
    data JSONB NOT NULL DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Index for dynamic_entities
CREATE INDEX idx_dynamic_entities_tenant_id ON dynamic_entities(tenant_id);
CREATE INDEX idx_dynamic_entities_entity_type ON dynamic_entities(entity_type);
CREATE INDEX idx_dynamic_entities_data ON dynamic_entities USING GIN (data);

-- Create indexes for performance
CREATE INDEX idx_users_tenant_id ON users(tenant_id);
CREATE INDEX idx_metadata_entities_tenant_id ON metadata_entities(tenant_id);
CREATE INDEX idx_metadata_fields_entity_id ON metadata_fields(entity_id);
CREATE INDEX idx_metadata_relationships_tenant_id ON metadata_relationships(tenant_id);
CREATE INDEX idx_contacts_tenant_id ON contacts(tenant_id);
CREATE INDEX idx_leads_tenant_id ON leads(tenant_id);

-- GIN indexes for JSONB queries
CREATE INDEX idx_contacts_data ON contacts USING GIN (data);
CREATE INDEX idx_leads_data ON leads USING GIN (data);
CREATE INDEX idx_dynamic_entities_data ON dynamic_entities USING GIN (data);

-- Enable Row Level Security
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE metadata_entities ENABLE ROW LEVEL SECURITY;
ALTER TABLE metadata_fields ENABLE ROW LEVEL SECURITY;
ALTER TABLE metadata_relationships ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tenant-based security
-- Tenants table: users can only see their own tenant (if they have one)
CREATE POLICY tenants_policy ON tenants
    FOR ALL USING (id = current_setting('app.current_tenant_id', true)::UUID);

-- Users: can only access users in their tenant
CREATE POLICY users_policy ON users
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Metadata entities: tenant isolation
CREATE POLICY metadata_entities_policy ON metadata_entities
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Metadata fields: tenant isolation
CREATE POLICY metadata_fields_policy ON metadata_fields
    FOR ALL USING (
        entity_id IN (
            SELECT id FROM metadata_entities
            WHERE tenant_id = current_setting('app.current_tenant_id', true)::UUID
        )
    );

-- Metadata relationships: tenant isolation
CREATE POLICY metadata_relationships_policy ON metadata_relationships
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Contacts: tenant isolation
CREATE POLICY contacts_policy ON contacts
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Leads: tenant isolation
CREATE POLICY leads_policy ON leads
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Dynamic entities: tenant isolation
CREATE POLICY dynamic_entities_policy ON dynamic_entities
    FOR ALL USING (tenant_id = current_setting('app.current_tenant_id', true)::UUID);

-- Create a function to set current tenant (to be called in application code)
CREATE OR REPLACE FUNCTION set_current_tenant(tenant_uuid UUID)
RETURNS VOID AS $$
BEGIN
    PERFORM set_config('app.current_tenant_id', tenant_uuid::TEXT, false);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add updated_at triggers
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_metadata_entities_updated_at BEFORE UPDATE ON metadata_entities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_metadata_fields_updated_at BEFORE UPDATE ON metadata_fields
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_contacts_updated_at BEFORE UPDATE ON contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_leads_updated_at BEFORE UPDATE ON leads
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_dynamic_entities_updated_at BEFORE UPDATE ON dynamic_entities
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();