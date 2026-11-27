# Logical ERD — Custom Fields & Forms

```mermaid
erDiagram
  CUSTOM_FIELDS ||--o{ CUSTOM_FIELD_OPTIONS : has
  CUSTOM_FIELDS ||--o{ CUSTOM_FORM_FIELDS : placed_as
  CUSTOM_FORMS ||--o{ CUSTOM_FORM_VERSIONS : versions
  CUSTOM_FORM_VERSIONS ||--o{ CUSTOM_FORM_SECTIONS : contains
  CUSTOM_FORM_VERSIONS ||--o{ CUSTOM_FORM_FIELDS : contains
  CUSTOM_FORM_FIELDS ||--o| CUSTOM_FORMULAS : may_have
  CUSTOM_FORM_VERSIONS ||--o{ CUSTOM_FORM_SUBMISSIONS : receives
  CUSTOM_FORM_SUBMISSIONS ||--o{ CUSTOM_FIELD_VALUES : projects
  CUSTOM_FORMS ||--o{ CUSTOM_FORM_PERMISSIONS : policies

  CUSTOM_FIELDS {
    uuid id PK
    uuid tenant_id "nullable for system"
    enum ownership "system|tenant"
    string field_key UK
    enum field_type
    jsonb config
    enum status
  }

  CUSTOM_FORM_VERSIONS {
    uuid id PK
    uuid form_id FK
    int version_number
    enum status "draft|published|retired"
    jsonb settings
    timestamptz published_at
  }

  CUSTOM_FORM_SUBMISSIONS {
    uuid id PK
    uuid form_version_id FK
    uuid tenant_id
    uuid work_item_id "optional"
    jsonb values
    enum status "draft|submitted"
  }
```

**Rules**

- Field definition ≠ placement: `custom_form_fields` references `custom_fields` and stores layout/overrides.  
- Submissions always reference `form_version_id`.  
- Published rows in `custom_form_versions` are immutable (updates rejected).