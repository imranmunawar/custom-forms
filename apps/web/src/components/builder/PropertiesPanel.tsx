'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  FieldPlacementSchema,
  FIELD_TYPE_REGISTRY,
  FieldType,
  FormVersionSchema,
  isCalculatedFieldType,
} from '@wurqi/shared';
import { OptionsEditor, OptionDraft } from '@/components/fields/OptionsEditor';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { labelClass } from '@/components/ui/styles';
import { cn } from '@/lib/cn';

function CheckboxRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2.5 text-sm">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500/30"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="font-medium text-slate-800">{label}</span>
    </label>
  );
}

export interface CatalogueFieldRow {
  id: string;
  fieldKey: string;
  fieldType: string;
  label: string;
  ownership: string;
  options?: { value: string; label: string; sortOrder?: number }[];
}

export function PropertiesPanel({
  schema,
  placement,
  catalogueField,
  usageCount,
  canEditCatalogue,
  onUpdate,
  onOpenFormula,
  onRemove,
  onSaveCatalogue,
  onDeactivateCatalogue,
  onCatalogueSaved,
}: {
  schema: FormVersionSchema;
  placement: FieldPlacementSchema | null;
  catalogueField?: CatalogueFieldRow;
  usageCount: number | null;
  canEditCatalogue: boolean;
  onUpdate: (patch: Partial<FieldPlacementSchema>) => void;
  onOpenFormula: () => void;
  onRemove?: () => void;
  onSaveCatalogue?: (data: { label: string; options?: OptionDraft[] }) => Promise<void>;
  onDeactivateCatalogue?: () => Promise<void> | void;
  onCatalogueSaved?: () => void;
}) {
  const supportsOptions = placement ? FIELD_TYPE_REGISTRY[placement.fieldType]?.supportsOptions : false;
  const supportsFormula = placement
    ? FIELD_TYPE_REGISTRY[placement.fieldType as FieldType]?.supportsFormula ||
      isCalculatedFieldType(placement.fieldType as FieldType)
    : false;

  const catalogueOptions = useMemo((): OptionDraft[] => {
    const fromCatalogue = catalogueField?.options ?? [];
    const fromPlacement = placement?.options ?? [];
    const source = fromCatalogue.length > 0 ? fromCatalogue : fromPlacement;
    return source.map((o) => ({ value: o.value, label: o.label }));
  }, [catalogueField?.options, placement?.options]);

  const [catLabel, setCatLabel] = useState('');
  const [catOptions, setCatOptions] = useState<OptionDraft[]>([]);
  const [catalogueSaving, setCatalogueSaving] = useState(false);
  const [catalogueError, setCatalogueError] = useState<string | null>(null);

  useEffect(() => {
    if (!placement && !catalogueField) return;
    setCatLabel(catalogueField?.label ?? placement?.labelOverride ?? '');
    setCatOptions(catalogueOptions);
    setCatalogueError(null);
  }, [catalogueField?.id, catalogueField?.label, catalogueOptions, placement?.labelOverride, placement?.fieldId]);

  const saveCatalogue = async () => {
    if (!onSaveCatalogue) return;
    setCatalogueError(null);
    if (!catLabel.trim()) {
      setCatalogueError('Label is required.');
      return;
    }
    if (supportsOptions) {
      const valid = catOptions.every((o) => o.value.trim() && o.label.trim());
      if (!valid || catOptions.length === 0) {
        setCatalogueError('Each option needs a value and label.');
        return;
      }
    }
    setCatalogueSaving(true);
    try {
      await onSaveCatalogue({
        label: catLabel.trim(),
        options: supportsOptions
          ? catOptions.map((o, i) => ({
              value: o.value.trim(),
              label: o.label.trim(),
              sortOrder: i,
            }))
          : undefined,
      });
      onCatalogueSaved?.();
    } catch (err) {
      setCatalogueError(err instanceof Error ? err.message : 'Could not save field');
    } finally {
      setCatalogueSaving(false);
    }
  };

  return (
    <Card padding="md" className="flex max-h-[calc(100vh-12rem)] flex-col overflow-hidden">
      <h2 className="text-sm font-semibold text-slate-900">Properties</h2>
      <p className="mt-0.5 text-xs text-slate-500">Form placement and field catalogue</p>

      <div className="mt-4 flex-1 overflow-y-auto">
        {!placement ? (
          <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 px-3 py-6 text-center text-sm text-slate-500">
            Select a field on the canvas to edit its settings.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium text-slate-800">
                  {FIELD_TYPE_REGISTRY[placement.fieldType]?.label ?? placement.fieldType}
                </span>
                <span className="font-mono text-slate-500">{placement.fieldKey}</span>
              </div>
              {usageCount !== null ? (
                <p className="mt-1.5 text-slate-500">
                  Used on <strong className="text-slate-700">{usageCount}</strong> form placement
                  {usageCount === 1 ? '' : 's'}
                </p>
              ) : null}
            </div>

            <div className="space-y-3 border-b border-slate-100 pb-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Field catalogue</h3>
              {canEditCatalogue ? (
                <>
                  <Input
                    label="Field label"
                    value={catLabel}
                    onChange={(e) => setCatLabel(e.target.value)}
                    hint="Updates the reusable field for this tenant"
                  />
                  {catalogueError ? (
                    <p className="text-sm text-red-700" role="alert">
                      {catalogueError}
                    </p>
                  ) : null}
                  <Button className="w-full" disabled={catalogueSaving || !onSaveCatalogue} onClick={() => void saveCatalogue()}>
                    {catalogueSaving ? 'Saving field…' : 'Save field catalogue'}
                  </Button>
                  {onDeactivateCatalogue ? (
                    <Button
                      variant="danger"
                      className="w-full"
                      disabled={usageCount !== null && usageCount > 0}
                      onClick={async () => {
                        try {
                          await onDeactivateCatalogue?.();
                        } catch (err) {
                          setCatalogueError(err instanceof Error ? err.message : 'Could not deactivate field');
                        }
                      }}
                    >
                      Deactivate field
                    </Button>
                  ) : null}
                  {usageCount !== null && usageCount > 0 ? (
                    <p className="text-xs text-slate-500">
                      Remove this field from all forms before deactivating it.
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Deactivated fields are hidden from the palette but remain in the database.
                    </p>
                  )}
                </>
              ) : (
                <p className="text-xs text-slate-600">
                  System fields cannot be edited here. Use label override below for this form only.
                </p>
              )}
              {supportsOptions ? (
                catalogueOptions.length > 0 ? (
                  <OptionsEditor
                    options={canEditCatalogue ? catOptions : catalogueOptions}
                    onChange={setCatOptions}
                    disabled={catalogueSaving}
                    readOnly={!canEditCatalogue}
                  />
                ) : (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950">
                    No options are defined for this field in the catalogue yet.
                  </p>
                )
              ) : null}
            </div>

            {(() => {
              const section = schema.sections.find((s) => s.id === placement.sectionId);
              const columns = section?.layout.columns ?? 1;
              return (
                <Select
                  label="Column"
                  value={placement.columnIndex}
                  onChange={(e) => onUpdate({ columnIndex: Number(e.target.value) })}
                >
                  {Array.from({ length: columns }, (_, i) => (
                    <option key={i} value={i}>
                      Column {i + 1}
                    </option>
                  ))}
                </Select>
              );
            })()}
            <Input
              label="Label override (this form)"
              value={placement.labelOverride ?? ''}
              onChange={(e) => onUpdate({ labelOverride: e.target.value })}
              hint="Leave blank to use the catalogue label"
            />
            <Input
              label="Placeholder"
              value={placement.placeholder ?? ''}
              onChange={(e) => onUpdate({ placeholder: e.target.value })}
            />
            <div className="space-y-2">
              <CheckboxRow label="Required" checked={Boolean(placement.required)} onChange={(v) => onUpdate({ required: v })} />
              <CheckboxRow label="Read-only" checked={Boolean(placement.readOnly)} onChange={(v) => onUpdate({ readOnly: v })} />
            </div>
            <Input
              label="Column span"
              type="number"
              min={1}
              max={3}
              value={placement.columnSpan}
              onChange={(e) => onUpdate({ columnSpan: Number(e.target.value) })}
            />
            {supportsFormula ? (
              <Button variant="secondary" className="w-full" onClick={onOpenFormula}>
                {placement.formulaExpression ? 'Edit formula…' : 'Formula builder…'}
              </Button>
            ) : null}
            {placement.formulaExpression ? (
              <div className="space-y-2">
                <span className={cn(labelClass, 'block')}>Active formula</span>
                <p className="text-xs text-slate-500">
                  Updates automatically when other fields change (AVG, SUM, IF, + − * /, etc.).
                </p>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs text-slate-100">
                  {placement.formulaExpression}
                </pre>
                {placement.formulaPrecision !== undefined ? (
                  <p className="text-xs text-slate-500">Decimal places: {placement.formulaPrecision}</p>
                ) : null}
              </div>
            ) : supportsFormula ? (
              <p className="text-xs text-slate-500">
                Add a formula to calculate this field from others — e.g.{' '}
                <span className="font-mono">AVG(field_1, field_2, field_3)</span>.
              </p>
            ) : null}
            {onRemove ? (
              <Button variant="danger" className="w-full" onClick={onRemove}>
                Remove from section
              </Button>
            ) : null}
          </div>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Form settings</h3>
          <p className="mt-2 text-sm font-medium text-slate-900">{schema.settings.name}</p>
          <p className="mt-1 text-xs text-slate-500">Submit button: {schema.settings.submitButtonLabel ?? 'Submit'}</p>
        </div>
      </div>
    </Card>
  );
}