# Wurqi Custom Fields & Custom Forms

Greenfield **Form Engine** implementation aligned with `Wurqi_Custom_Fields_and_Forms_PRD.pdf`, structured for eventual merge into the main Wurqi monorepo.

## Requirements

- **Node.js** `>=22` (see `.nvmrc` — currently **24.13.1**, the newest release that runs on macOS 12; Node 26+ may fail on older macOS with a `libc++` error)

```bash
nvm use   # or: nvm install
```

## Quick start (no database)

Default storage is **in-memory** with pre-seeded **system fields** and a **published system form** (project budget). Tenant users can still create their own fields and forms; data resets when the API restarts.

```bash
cp .env.example .env
npm install
npm run prepare:packages   # build shared libs (runs automatically via dev:*)
npm run dev:demo
```

If the web app shows stale module errors, clear the Next cache and restart:

```bash
rm -rf apps/web/.next && npm run dev:web
```

For PostgreSQL, set `STORAGE_DRIVER=postgres` in `.env` and run Postgres before `npm run dev:api`.

```bash
npm run test                    # formula-engine unit tests
```

- Web: http://localhost:3000  
- API: http://localhost:3001/api/v1  

Dev auth uses `x-tenant-id` / `x-user-id` headers (see `apps/web/src/lib/api.ts`).

## Documentation

- [Implementation assessment](./docs/IMPLEMENTATION_ASSESSMENT.md)
- [Architecture](./docs/ARCHITECTURE.md)
- [ERD](./docs/ERD.md)
- [Integration](./docs/INTEGRATION.md)

## Implemented features (v0.1)

- Field catalogue (25 types) and registry
- System / tenant field CRUD with protection flags
- Form draft versioning, sections (1–3 columns), field placements
- Drag-and-drop reorder, properties panel, formula builder + API test
- AST formula parser/evaluator (shared package)
- Publish immutable versions; submissions with server-side validation
- Shared `DynamicFormRenderer` for preview and runtime
- Repeatable table (dynamic rows, row formulas, column aggregates). See [docs/REPEATABLE_TABLE.md](./docs/REPEATABLE_TABLE.md)

## Known limitations (v0.1)

| Area | Status |
|------|--------|
| Conditional visibility / required | **Basic** rules in `validation.visibilityRule` / `requiredWhen` (web + API); no builder UI yet |
| User / Team / Work Item / files | Rendered as integration stubs until Wurqi APIs are wired |
| Tests / build | `npm run test` and `npm run build` — use **Node 22+** (`nvm use`) |
| Persistence | **memory** by default; **PostgreSQL** when `STORAGE_DRIVER=postgres` |

See [ROADMAP.md](./docs/ROADMAP.md) and [E2E_CHECKLIST.md](./docs/E2E_CHECKLIST.md).

## Connector impact

**None** until merged into Wurqi core. When merged, assess Connector parity for field list, form schema and submission endpoints per company standards.