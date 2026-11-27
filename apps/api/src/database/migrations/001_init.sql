-- Wurqi Custom Fields & Forms — initial schema
-- Run manually or via migration runner when not using TYPEORM_SYNC=true

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS custom_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NULL,
  ownership VARCHAR(16) NOT NULL,
  field_key VARCHAR(128) NOT NULL,
  field_type VARCHAR(64) NOT NULL,
  label VARCHAR(255) NOT NULL,
  description TEXT NULL,
  help_text TEXT NULL,
  config JSONB NOT NULL DEFAULT '{}',
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  is_protected BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_fields_scope_key ON custom_fields (ownership, tenant_id, field_key);

CREATE TABLE IF NOT EXISTS custom_field_options (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_id UUID NOT NULL REFERENCES custom_fields(id) ON DELETE CASCADE,
  value VARCHAR(128) NOT NULL,
  label VARCHAR(255) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS custom_forms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NULL,
  ownership VARCHAR(16) NOT NULL,
  slug VARCHAR(128) NOT NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'draft',
  active_version_id UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_custom_forms_tenant_slug ON custom_forms (tenant_id, slug);

CREATE TABLE IF NOT EXISTS custom_form_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL REFERENCES custom_forms(id) ON DELETE CASCADE,
  version_number INT NOT NULL,
  status VARCHAR(16) NOT NULL,
  settings JSONB NOT NULL DEFAULT '{}',
  published_at TIMESTAMPTZ NULL,
  published_by UUID NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS custom_form_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES custom_form_versions(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  layout JSONB NOT NULL DEFAULT '{"columns":1}'
);

CREATE TABLE IF NOT EXISTS custom_form_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id UUID NOT NULL REFERENCES custom_form_versions(id) ON DELETE CASCADE,
  section_id UUID NOT NULL,
  field_id UUID NOT NULL REFERENCES custom_fields(id),
  sort_order INT NOT NULL DEFAULT 0,
  column_index INT NOT NULL DEFAULT 0,
  column_span INT NOT NULL DEFAULT 1,
  placement_config JSONB NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS custom_formulas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_field_id UUID NOT NULL UNIQUE REFERENCES custom_form_fields(id) ON DELETE CASCADE,
  expression TEXT NOT NULL,
  parsed_ast JSONB NULL,
  dependencies JSONB NOT NULL DEFAULT '[]',
  output_type VARCHAR(32) NOT NULL DEFAULT 'number',
  precision INT NULL
);

CREATE TABLE IF NOT EXISTS custom_form_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL,
  form_version_id UUID NOT NULL REFERENCES custom_form_versions(id),
  form_id UUID NOT NULL,
  respondent_id UUID NOT NULL,
  work_item_id UUID NULL,
  status VARCHAR(16) NOT NULL,
  values JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_submissions_tenant_version ON custom_form_submissions (tenant_id, form_version_id);

CREATE TABLE IF NOT EXISTS custom_field_values (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  field_key VARCHAR(128) NOT NULL,
  value_type VARCHAR(32) NOT NULL,
  value_text TEXT NULL,
  value_number NUMERIC NULL,
  value_boolean BOOLEAN NULL,
  value_timestamp TIMESTAMPTZ NULL
);
CREATE INDEX IF NOT EXISTS idx_field_values_tenant_key ON custom_field_values (tenant_id, field_key);

CREATE TABLE IF NOT EXISTS custom_form_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  principal_type VARCHAR(32) NOT NULL,
  principal_id UUID NOT NULL,
  actions JSONB NOT NULL DEFAULT '{}'
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_form_permissions ON custom_form_permissions (form_id, tenant_id, principal_type, principal_id);