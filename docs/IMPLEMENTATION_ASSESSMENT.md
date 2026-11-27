# Implementation Assessment — Wurqi Custom Fields & Custom Forms

**Date:** 24 November 2026  
**PRD:** `Wurqi_Custom_Fields_and_Forms_PRD.pdf` v1.0  
**Workspace:** `/Users/Software/Desktop/wurqi-pro/custom-forms`

## 1. Discovery summary

| Area | Finding |
|------|---------|
| Workspace contents | PRD PDF only; no NestJS, Next.js, or TypeORM code in this repository |
| Related folders | `wurqi-pro/custom-forms` (this workspace); `wurqi 2.0 (2)` contains Playwright stubs only |
| Existing Custom Fields / Forms | **None** in workspace |
| Auth / tenant / audit | **Not present** — must implement integration stubs and contracts for future Wurqi core |
| Work Items / Lifecycle / Workflow | **Not present** — integration via reference IDs and HTTP contracts only |

**Conclusion:** Greenfield implementation in this repository, structured as an extractable monorepo (`apps/api`, `apps/web`, `packages/*`) that mirrors PRD and stated Wurqi stack conventions (NestJS, TypeORM, PostgreSQL, Next.js, TypeScript).

## 2. Existing architecture and reusable components

| Component | Status |
|-----------|--------|
| Design system / Wurqi UI | Not available — minimal accessible UI using Tailwind + shared tokens in `apps/web` |
| Shared permissions service | Stub: `TenantContextGuard`, role-based `PermissionsGuard`, server-resolved tenant ID |
| Audit | Stub: `AuditService` writing structured events (replace with Wurqi audit bus) |
| Field registry | **New:** `packages/shared` field-type registry |

## 3. PRD coverage vs current state

| PRD area | Pre-workspace | Target in this delivery |
|----------|---------------|-------------------------|
| System & tenant fields | — | CRUD + ownership enforcement |
| 23+ field types | — | Registry + renderers (core types implemented; relationship/file types scaffolded) |
| Form builder (3-panel DnD) | — | Builder workspace with sections & columns |
| Preview = runtime renderer | — | `DynamicFormRenderer` shared component |
| Formula AST (no eval) | — | `packages/formula-engine` |
| Versioning & publish | — | Immutable published versions |
| Submissions (JSONB) | — | Version-bound validation & persistence |
| APIs | — | REST resources per PRD §12 |
| Integration contracts | — | `workItemId` on submissions; module-agnostic |

## 4. Missing functionality (addressed in phased build)

1. Full Wurqi IAM integration (OAuth, real tenant resolver).  
2. Attachment/image storage (S3 hooks stubbed).  
3. User/Team/Work Item pickers (API adapters stubbed).  
4. Conditional visibility/required rules (schema present; evaluator Phase 2+).  
5. Reporting projections (`custom_field_values` optional table included).  
6. E2E against production Wurqi environment.

## 5. Architectural gaps

- **No parent monorepo:** Packages use stable import paths so they can move into Wurqi `libs/` later.  
- **Permissions:** Use `custom_form_permissions` only where form-specific; global RBAC delegated to future core.  
- **Formula engine:** Shared package used by API and (via API validation) web — not duplicated in browser for authoritative results.

## 6. Database changes

New logical schema (PostgreSQL, UUID PKs, `tenant_id` on tenant-scoped rows):

- `custom_fields`, `custom_field_options`  
- `custom_forms`, `custom_form_versions`, `custom_form_sections`, `custom_form_fields`  
- `custom_formulas`  
- `custom_form_submissions`, `custom_field_values` (optional projection)  
- `custom_form_permissions`  

See `docs/ERD.md` and `apps/api/src/database/migrations/`.

## 7. API changes

New NestJS modules under `/api/v1/custom-fields`, `/custom-forms`, `/form-versions`, `/formulas`, `/submissions`, `/runtime`. No changes to non-existent legacy APIs.

## 8. Frontend changes

New Next.js app routes: field list/editor, form list, builder, preview, runtime fill, submission detail.

## 9. Security and tenant isolation

- Tenant ID from authenticated context only (header stub in dev).  
- All queries filter by `tenant_id` or system scope.  
- System fields: tenant cannot mutate protected columns.  
- Formulas: AST allowlist, complexity limits, server-side recalculation on submit.  
- Published versions: write-blocked at service layer.

## 10. Regressions and dependencies

- **Regressions:** None (greenfield).  
- **Dependencies:** PostgreSQL, Node 20+; optional Redis later for schema cache.

## 11. Prioritised implementation plan

| Priority | Phase | Deliverable |
|----------|-------|-------------|
| P0 | 1 | Assessment (this document), repo scaffold, ERD |
| P0 | 2 | Entities, migration, fields & forms APIs, tenant guards |
| P0 | 3 | Formula engine + unit tests |
| P0 | 4 | Builder UI, shared renderer, preview |
| P1 | 5 | Publish/version UX, submission flows |
| P1 | 6 | Integration README, permission matrix tests |
| P2 | — | Conditional rules, file upload, full reporting projections |

Implementation proceeds immediately after this assessment in the same repository.