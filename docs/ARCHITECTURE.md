# Implementation Architecture

## Monorepo layout

| Path | Responsibility |
|------|----------------|
| `packages/shared` | Field type registry, shared `FormVersionSchema` contract |
| `packages/formula-engine` | Lexer, AST parser, allowlisted evaluator, cycle detection |
| `apps/api` | NestJS domain modules, TypeORM entities, authoritative validation |
| `apps/web` | Next.js builder, preview, runtime UI |

## Domain boundaries

- **Form Engine** owns fields, forms, versions, formulas, submissions.
- **Repeatable table** is a field type on that engine. Column and summary formulas use the same AST evaluator. Row data is stored in the submission JSONB document. See [REPEATABLE_TABLE.md](./REPEATABLE_TABLE.md).
- **Work Items / Lifecycle / Workflow** integrate via `workItemId` on submissions and `GET /runtime/forms/:formId` — no FK into those modules.

## Preview = runtime

`DynamicFormRenderer` consumes `FormVersionSchema` from:

- Builder preview (draft schema from `GET /custom-forms/:id/draft`)
- Runtime (`GET /runtime/forms/:formId` or `GET /runtime/versions/:id`)

## Authoritative backend

- Tenant context from headers (replace with Wurqi IAM).
- Formula results recalculated on submit; client values for calculated fields must match.
- Published versions cannot be updated in place.

## Security

- No `eval()` / `new Function()` in formulas.
- Complexity limits on expression length and AST depth.
- Object-level tenant checks on forms, versions, submissions.