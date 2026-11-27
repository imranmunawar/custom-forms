# Roadmap — Custom Fields & Forms (v0.1 → merge-ready)

## Current storage modes

| Mode | Env | Use case |
|------|-----|----------|
| **memory** (default) | `STORAGE_DRIVER=memory` | Demo, no PostgreSQL; seeded system data |
| **postgres** | `STORAGE_DRIVER=postgres` | Persistent tenants, `001_init.sql` or `TYPEORM_SYNC=true` |

## v0.1 — delivered

- System + tenant fields, in-memory or PostgreSQL
- Form builder, publish, runtime, AST formulas
- Repeatable table: dynamic rows, row formulas, and column aggregates (`SUM`, `AVG`, `MIN`, `MAX`, `COUNT`, `ROUND`, `IF`, `ABS`)
- Shared renderer (preview + fill)
- Basic **conditional visibility / required** via `placementConfig.validation` (`visibilityRule`, `requiredWhen`) — evaluated on web and API

## Known gaps (remaining)

| Gap | Notes |
|-----|--------|
| User / Team / Work Item pickers | UI stubs; need Wurqi directory APIs |
| Attachment / image | UI stubs; need storage + virus scan policy |
| Complex condition trees | Single-field rules only (no AND/OR groups yet) |
| Builder UI for rules | Configure via API/JSON today; properties panel TBD |
| Reporting projections | `custom_field_values` entity only; no indexer job |
| Wurqi IAM | Dev headers / `ALLOW_DEV_AUTH` |

## PRD §21 — proposed defaults (pending product sign-off)

| # | Topic | Proposed v1 default |
|---|--------|---------------------|
| 1 | Tenant field scope | Tenant-scoped only; system fields platform-managed |
| 2 | Label per placement | Placement overrides allowed (already supported) |
| 3 | Draft submissions | **Yes** when `allowSaveDraft` on form (`POST` with `asDraft: true`) |
| 4 | Formula cross-record | Same-form field refs only in v1 |
| 5 | Locale | UTC storage; display locale from Wurqi tenant settings later |
| 6 | Conditional rules | **Partial in v0.1** — simple rules; builder UX in v0.2 |
| 7 | System form copies | Tenants use system forms as-is; tenant forms separate |
| 8 | Reporting projections | Opt-in per field key after merge |
| 9 | Retention / export | Follow Wurqi tenant retention policy |
| 10 | Reuse across modules | Published `formVersionId` reference + `workItemId` on submit |

## Suggested next steps

1. **Merge path** — import `packages/*` and `apps/api` modules into the real Wurqi monorepo; swap `TenantContextGuard` for production IAM.
2. **E2E** — follow [E2E_CHECKLIST.md](./E2E_CHECKLIST.md) on Node 22+ (`nvm use`).
3. **Connector** — when APIs are exposed externally, document parity in the pull request per company standards.
4. **v0.2** — rule builder in properties panel, attachment upload, projection worker.