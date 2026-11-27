# End-to-end checklist (demo / memory mode)

Prerequisites: `nvm use`, `npm install`, API + web running (`npm run dev:demo` or separate `dev:api` / `dev:web`).

## System data (pre-seeded)

- [ ] **Fields** — system fields including `development_hours`, `total_budget` and `monthly_expenses`
- [ ] **Forms** — `project-budget` and `monthly-household-expenses` (system), status **active**, **Fill form** available
- [ ] **Household table** — sample rows show a grand total of **140,467**; editing an amount updates the total; submit still matches after the API recalculates

## Tenant flow

- [ ] Create tenant field (e.g. `client_ref` / Text) on `/fields`
- [ ] Create tenant form on `/forms`
- [ ] **Builder** — add system + tenant fields, 2-column section, save draft
- [ ] **Preview** — matches layout and formula on budget fields
- [ ] **Publish** — form shows **active** and runtime load works

## Runtime & validation

- [ ] Open **Fill form** on published system budget form
- [ ] Defaults: hours 120, rate 50, additional 500 → total **6500**
- [ ] Set priority **High** → **Notes** appears and is required
- [ ] Set priority **Low** → **Notes** hidden
- [ ] Submit → success (in-memory submission id returned)

## Formula / API

- [ ] `npm run test` passes (formula-engine + shared conditional rules)

## PostgreSQL (optional)

- [ ] `STORAGE_DRIVER=postgres`, database up, `TYPEORM_SYNC=true` or run `001_init.sql`
- [ ] Repeat tenant create → publish → submit; data survives API restart