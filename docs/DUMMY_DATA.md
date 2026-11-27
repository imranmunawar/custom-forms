# Dummy data structure

## Tenant

| Key | Value |
|-----|-------|
| Tenant ID | `00000000-0000-4000-8000-000000000010` |
| Dev user ID | `00000000-0000-4000-8000-000000000001` |

## Fields (tenant)

| Field key | Type | Notes |
|-----------|------|-------|
| `project_name` | text | Required on form |
| `department` | dropdown | engineering, operations |
| `system_priority` | rating | |
| `Development_Hours` | number | Default **120** on form |
| `Hourly_Rate` | currency | Default **50** |
| `Additional_Cost` | currency | Default **500** |
| `total_budget` | calculated_number | Formula below |

## System field

| Field key | Type |
|-----------|------|
| `work_item_reference` | work_item | Protected system field (palette only) |

## Form: `project-budget`

- **Version 1** — published (runtime / submissions)
- **Version 2** — draft (form builder)

### Sections

1. **Project details** — 2 columns (`project_name`, `department`, `system_priority`)
2. **Budget** — 3 columns (hours, rate, additional cost, total)

### Formula

```text
(Development_Hours * Hourly_Rate) + Additional_Cost
```

Expected result: **6500** with sample defaults.

## Commands

```bash
nvm use
set -a && source .env && set +a
npm run seed:dummy          # idempotent — skips if form exists
npm run dev:api             # API :3001
npm run dev:web -- -p 3002  # Web if :3000 busy
```

After seed, the script prints **Form ID** and URLs for builder and runtime.