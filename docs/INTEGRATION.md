# Integration with Wurqi Modules

## Work Items

```http
POST /api/v1/submissions
{
  "formVersionId": "<published-version-uuid>",
  "workItemId": "<work-item-uuid>",
  "values": { ... }
}
```

Launch runtime UI with `GET /api/v1/runtime/forms/:formId` after resolving the authorised form for the Work Item context in the owning module.

## Lifecycle / Workflow

Reference a **published form version ID** in phase/stage configuration JSON; do not embed field definitions. When a transition requires data capture, redirect or embed the runtime route that loads that version.

## Reporting

- Primary store: `custom_form_submissions.values` (JSONB), keyed by `form_version_id`.
- Repeatable tables are one value in that document: `{ "rows": [ { "amount": 60000 } ], "summaries": { "grand_total": 60000 } }`. Summaries are written by the API.

There is no Connector in this repository. `POST /api/v1/submissions` is the only submission contract. A future Connector must return the same rows, summaries and validation errors.
- Optional projections: `custom_field_values` for indexed keys.

## Audit

Replace `AuditService` logger with Wurqi audit bus; event shape is already resource-oriented (`actorId`, `tenantId`, `action`, `resourceType`, `resourceId`).