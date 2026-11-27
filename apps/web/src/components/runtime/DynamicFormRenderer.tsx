'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FormVersionSchema,
  buildPlacementRefById,
  formulaValuesFromPlacements,
  isCalculatedFieldType,
  isFieldRequired,
  isFieldVisible,
  submitValuesByFormulaRef,
} from '@wurqi/shared';
import { fieldsInColumn } from '@/lib/form-layout';
import { evaluateAllFormulas, fieldIsFormulaDriven } from '@/lib/form-formulas';
import { FieldControl } from './field-registry';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export interface DynamicFormRendererProps {
  schema: FormVersionSchema;
  isPreview?: boolean;
  initialValues?: Record<string, unknown>;
  onSubmit?: (values: Record<string, unknown>) => Promise<void>;
  readOnly?: boolean;
}

function initialPlacementValues(schema: FormVersionSchema, initialValues?: Record<string, unknown>) {
  const refById = buildPlacementRefById(schema.fields);
  const defaults: Record<string, unknown> = {};
  for (const f of schema.fields) {
    const ref = refById.get(f.id);
    const v =
      initialValues?.[f.id] ??
      (ref ? initialValues?.[ref] : undefined) ??
      initialValues?.[f.fieldKey] ??
      f.defaultValue;
    if (v !== undefined) defaults[f.id] = v;
  }
  return defaults;
}

export function DynamicFormRenderer({
  schema,
  isPreview,
  initialValues,
  onSubmit,
  readOnly,
}: DynamicFormRendererProps) {
  const [values, setValues] = useState<Record<string, unknown>>(() => initialPlacementValues(schema, initialValues));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const conditionalValues = useMemo(
    () => formulaValuesFromPlacements(schema.fields, values),
    [schema.fields, values],
  );

  const fieldsBySection = useMemo(() => {
    const map = new Map<string, typeof schema.fields>();
    for (const s of schema.sections) map.set(s.id, []);
    for (const f of schema.fields) {
      const list = map.get(f.sectionId) ?? [];
      list.push(f);
      map.set(f.sectionId, list);
    }
    for (const [k, v] of map) map.set(k, v.sort((a, b) => a.sortOrder - b.sortOrder));
    return map;
  }, [schema]);

  const recalculateFormulas = useCallback(
    (nextValues: Record<string, unknown>) => evaluateAllFormulas(schema, nextValues),
    [schema],
  );

  useEffect(() => {
    setValues((current) => recalculateFormulas(current));
  }, [recalculateFormulas]);

  const setFieldValue = (placementId: string, value: unknown) => {
    const next = { ...values, [placementId]: value };
    setValues(recalculateFormulas(next));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    setSubmitting(true);
    setErrors({});
    try {
      const clientErrors: Record<string, string> = {};
      for (const f of schema.fields) {
        if (isCalculatedFieldType(f.fieldType) || fieldIsFormulaDriven(f) || !isFieldVisible(f, conditionalValues))
          continue;
        if (!isFieldRequired(f, conditionalValues)) continue;
        const v = values[f.id];
        if (v === undefined || v === null || v === '') clientErrors[f.id] = 'Required';
        if (f.fieldType === 'number_lines' && Array.isArray(v) && v.length === 0) {
          clientErrors[f.id] = 'Required';
        }
        if (f.fieldType === 'repeatable_table' && f.required) {
          const rows =
            v && typeof v === 'object' && Array.isArray((v as { rows?: unknown[] }).rows)
              ? (v as { rows: unknown[] }).rows
              : [];
          if (!rows.length) clientErrors[f.id] = 'Add at least one row';
        }
      }
      if (Object.keys(clientErrors).length) {
        setErrors(clientErrors);
        return;
      }
      const withFormulas = recalculateFormulas(values);
      const payload = submitValuesByFormulaRef(schema.fields, withFormulas);
      await onSubmit?.(payload);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {isPreview ? (
        <div className="flex gap-3 rounded-xl border border-brand-200/70 bg-gradient-to-r from-brand-50/90 via-white to-indigo-50/40 px-4 py-3.5 text-sm text-slate-700 shadow-sm">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm ring-1 ring-brand-500/15"
            aria-hidden
          >
            <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path d="M10 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
              <path
                fillRule="evenodd"
                d="M.5 10C.5 5.305 4.305 1.5 10 1.5S19.5 5.305 19.5 10c0 2.02-.66 3.887-1.78 5.408a1 1 0 0 1-1.307.365l-2.384-.893a.75.75 0 0 0-.536.033l-2.276 1.365a.75.75 0 0 1-1.053-.702V14.69a.75.75 0 0 0-.47-.692l-2.177-.726A11.96 11.96 0 0 1 .5 10Zm9.5-7a7 7 0 0 0-4.96 11.96l.19.097 2.408.803a.75.75 0 0 1 .47.692v1.877l1.64-.984a.75.75 0 0 1 .536-.033l2.385.893a.75.75 0 0 0 .98-.274A9.49 9.49 0 0 0 17.5 10 9.5 9.5 0 0 0 10 .5Z"
                clipRule="evenodd"
              />
            </svg>
          </span>
          <p>
            <strong className="font-semibold text-slate-900">Preview mode</strong>
            <span className="text-slate-600">
              {' '}
              — layout and styling match the published fill experience; submissions are disabled here.
            </span>
          </p>
        </div>
      ) : null}

      <header className="border-b border-slate-200/70 pb-6">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-[1.65rem]">
          {schema.settings.name}
        </h1>
        {schema.settings.description ? (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">{schema.settings.description}</p>
        ) : null}
      </header>

      {schema.sections
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((section) => {
          const cols = section.layout.columns;
          const sectionFields = fieldsBySection.get(section.id) ?? [];
          return (
            <Card key={section.id} padding="md" className="shadow-soft ring-1 ring-slate-200/50">
              <div className="mb-6 flex gap-3 border-b border-slate-100 pb-4">
                <span className="mt-0.5 h-8 w-1 shrink-0 rounded-full bg-brand-600" aria-hidden />
                <div className="min-w-0">
                  <h2 className="text-base font-semibold tracking-tight text-slate-900">{section.title}</h2>
                  {section.description ? (
                    <p className="mt-1 text-sm leading-relaxed text-slate-500">{section.description}</p>
                  ) : null}
                </div>
              </div>
              <div
                className="grid gap-6"
                style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: cols }, (_, columnIndex) => (
                  <div key={columnIndex} className="flex flex-col gap-6">
                    {fieldsInColumn(sectionFields, section.id, columnIndex).map((field) => {
                      if (!isFieldVisible(field, conditionalValues)) return null;
                      const requiredNow = isFieldRequired(field, conditionalValues);
                      const computed =
                        isCalculatedFieldType(field.fieldType) || fieldIsFormulaDriven(field);
                      return (
                        <div
                          key={field.id}
                          className="flex min-h-[5.5rem] flex-col"
                          style={
                            field.columnSpan > 1
                              ? { gridColumn: `span ${Math.min(field.columnSpan, cols)}` }
                              : undefined
                          }
                        >
                          <FieldControl
                            field={field}
                            required={requiredNow}
                            value={values[field.id]}
                            onChange={(v) => setFieldValue(field.id, v)}
                            disabled={readOnly}
                            computed={computed}
                            error={errors[field.id]}
                          />
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </Card>
          );
        })}

      {!readOnly ? (
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200/70 pt-6">
          <Button type="submit" size="md" disabled={submitting}>
            {submitting ? 'Submitting…' : (schema.settings.submitButtonLabel ?? 'Submit')}
          </Button>
        </div>
      ) : null}
    </form>
  );
}