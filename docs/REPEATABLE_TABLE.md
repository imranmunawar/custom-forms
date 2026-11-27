# PRD addition — Repeatable table / dynamic rows

This requirement extends `Wurqi_Custom_Fields_and_Forms_PRD.pdf`. The repeatable table is a first-class form component, not a special-purpose expense table.

## Purpose

Form designers insert a configurable table into any custom form. Respondents add and remove rows. The shared formula engine calculates values on each row and across a column. The API recalculates on submit and does not trust totals sent by the browser.

## Builder

Designers can:

- Add a Repeatable table from the field catalogue.
- Set the label, description and help text.
- Add, edit, remove and reorder columns.
- Set each column’s label, key, field type, required flag, default, validation, width, alignment and read-only state.
- Mark a column as an automatic row number.
- Set a row formula, for example `quantity * unit_price`.
- Set minimum, maximum and initial row counts.
- Allow or block adding, removing and duplicating rows.
- Set whether respondents can edit rows and whether summary calculations are shown.

Column types reuse existing field types: text, textarea, number, email, URL, date, time, date & time, dropdown, checkbox, yes/no, currency and percentage.

## Runtime

Respondents can add, remove, duplicate and edit rows. Row numbers are generated. Required columns are validated. The same component is used in the builder preview, the published runtime and the submission detail view. On a narrow screen each row is shown as a card so no data is dropped.

## Calculations

Row formulas run once per row, using that row’s column keys.

Aggregate formulas run across a column. `SUM`, `AVG`, `MIN`, `MAX` and `COUNT` reduce a column. `ROUND`, `IF` and `ABS` are expression functions and can wrap those aggregates, for example `ROUND(AVG(expenses.amount), 2)`.

A summary row has its own label, formula, output type and precision. Several summaries can be shown.

The formula builder can insert a function and a `table.column` reference without typing the expression by hand. Row formulas are edited on the column.

## Household expense example

| Column | Type |
| --- | --- |
| Item number | Automatic |
| Item | Text |
| Amount | Currency |

Summary: `SUM(amount)`, labelled Grand total.

The sample lines total **140,467**. That is the sum of the listed amounts (60,000, 0, 4,000, 0, 0, 8,000, 16,550, 12,300, 22,000, 12,000, 3,617 and 2,000).

## Persistence

The table configuration is stored on the form-version placement, so a published version keeps the columns and formulas it was published with.

A submission stores the rows and the server-calculated summaries on the table field:

```json
{
  "monthly_expenses": {
    "rows": [
      { "item_number": 1, "item": "Home Grocery + Expense", "amount": 60000 }
    ],
    "summaries": { "grand_total": 60000 }
  }
}
```

Other fields on the same form can reference `monthly_expenses.amount` or `monthly_expenses.grand_total`.

PostgreSQL continues to store `custom_form_submissions.values` as JSONB. No separate submission store is introduced.

## Formula engine

The existing AST parser and evaluator are extended. They do not use `eval()` or `new Function()`. Column references use `Table.Column`. The engine rejects unknown fields, circular formulas, division by zero and values of the wrong type, and it keeps the existing length and depth limits. Empty numeric cells are treated as zero inside aggregates. The server replaces calculated cells and summaries with its own results, and it rejects a submission whose calculated values do not match.

## Permissions

Tenant checks on forms and submissions are unchanged. The table configuration adds row-editing and summary-visibility flags for the component. Principal permissions remain on `custom_form_permissions`.

## Acceptance

1. A designer can add a repeatable table to a form.
2. Columns can use different field types.
3. Respondents can add and remove rows when that is allowed.
4. Each row calculates its own formulas.
5. Aggregates run across all rows.
6. More than one summary can be shown.
7. Values update when a cell changes.
8. The API recalculates and rejects a mismatched total.
9. Rows and summaries are stored and loaded again.
10. A published version keeps its table configuration.
11. Tenant isolation still applies.
12. Preview, runtime and submission detail use the same component.
13. Existing fields, forms and formulas keep their current behaviour.

## Connector impact

This repository has no Connector API. The only submission endpoint is `POST /api/v1/submissions`. Table rows are part of that JSON payload, and the API applies the same formula engine the web uses. When this module is merged into Wurqi, the Connector must return the same row array, summary values and validation errors.
