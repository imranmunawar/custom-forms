'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { FormVersionSchema, FieldTypeDefinition, placementConfigFromField } from '@wurqi/shared';
import { ApiError, apiFetch } from '@/lib/api';
import { FieldPalette } from './FieldPalette';
import { FormCanvas } from './FormCanvas';
import { CatalogueFieldRow, PropertiesPanel } from './PropertiesPanel';
import type { OptionDraft } from '@/components/fields/OptionsEditor';
import { DynamicFormRenderer } from '../runtime/DynamicFormRenderer';
import { FormulaBuilderModal } from './FormulaBuilderModal';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { Spinner } from '@/components/ui/Spinner';
import { enrichSchemaWithCatalogueOptions } from '@/lib/form-layout';
import { parsePaletteDndId, resolveDropColumn } from './dnd-ids';
import { createPlacement, movePlacement, removePlacement, removeSection } from './form-builder-dnd';

interface CustomFieldRow {
  id: string;
  ownership: string;
  fieldKey: string;
  fieldType: string;
  label: string;
  status?: string;
  options?: { value: string; label: string; sortOrder?: number }[];
  config?: Record<string, unknown>;
}

function paletteFields(rows: CustomFieldRow[]): CustomFieldRow[] {
  return rows.filter((f) => (f.status ?? 'active') === 'active');
}

export function FormBuilder({ formId }: { formId: string }) {
  const [schema, setSchema] = useState<FormVersionSchema | null>(null);
  const [fields, setFields] = useState<CustomFieldRow[]>([]);
  const [catalogue, setCatalogue] = useState<FieldTypeDefinition[]>([]);
  const [selectedPlacementId, setSelectedPlacementId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [mode, setMode] = useState<'edit' | 'preview'>('edit');
  const [formulaPlacementId, setFormulaPlacementId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dragLabel, setDragLabel] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [fieldUsageCount, setFieldUsageCount] = useState<number | null>(null);
  const [catalogueFieldDetail, setCatalogueFieldDetail] = useState<CatalogueFieldRow | undefined>();

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [fieldList, cat] = await Promise.all([
        apiFetch<CustomFieldRow[]>('/custom-fields'),
        apiFetch<FieldTypeDefinition[]>('/custom-fields/catalogue'),
      ]);
      let draft: FormVersionSchema;
      try {
        draft = await apiFetch<FormVersionSchema>(`/custom-forms/${formId}/draft`);
      } catch (err) {
        const apiErr = err instanceof ApiError ? err : null;
        const canCreateFromPublished =
          apiErr?.status === 404 &&
          (apiErr.message === 'No draft version' || apiErr.message.includes('draft'));
        if (!canCreateFromPublished) throw err;
        draft = await apiFetch<FormVersionSchema>(`/custom-forms/${formId}/draft-from-published`, {
          method: 'POST',
        });
      }
      setSchema(draft);
      setFields(paletteFields(fieldList));
      setCatalogue(cat);
      setDirty(false);
    } catch (err) {
      const message = err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Failed to load form';
      const inMemoryHint =
        message === 'Not Found' || message === 'Form not found'
          ? 'This form is not in the API (demo mode uses in-memory data — IDs change when the server restarts). Open the form from the Forms list.'
          : message;
      setLoadError(inMemoryHint);
      setSchema(null);
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedPlacement = useMemo(
    () => schema?.fields.find((f) => f.id === selectedPlacementId) ?? null,
    [schema, selectedPlacementId],
  );

  const previewSchema = useMemo(
    () => (schema ? enrichSchemaWithCatalogueOptions(schema, fields) : null),
    [schema, fields],
  );

  const mapFieldOptions = useCallback(
    (opts?: CustomFieldRow['options']) =>
      opts?.map((o, i) => ({ value: o.value, label: o.label, sortOrder: o.sortOrder ?? i })),
    [],
  );

  const selectedCatalogueField = useMemo((): CatalogueFieldRow | undefined => {
    if (!selectedPlacement) return undefined;
    const fromList = fields.find((f) => f.id === selectedPlacement.fieldId);
    const fromDetail =
      catalogueFieldDetail?.id === selectedPlacement.fieldId ? catalogueFieldDetail : undefined;
    const base: CatalogueFieldRow | undefined = fromList
      ? {
          id: fromList.id,
          fieldKey: fromList.fieldKey,
          fieldType: fromList.fieldType,
          label: fromList.label,
          ownership: fromList.ownership,
          options: fromList.options,
        }
      : fromDetail;
    if (!base) return undefined;
    if (base.options?.length) return base;
    const placementOptions = selectedPlacement.options;
    if (!placementOptions?.length) return base;
    return {
      ...base,
      options: placementOptions.map((o, i) => ({
        value: o.value,
        label: o.label,
        sortOrder: o.sortOrder ?? i,
      })),
    };
  }, [fields, selectedPlacement, catalogueFieldDetail]);

  const persist = (next: FormVersionSchema) => {
    setSchema(next);
    setDirty(true);
  };

  const removeFieldFromForm = (placementId: string) => {
    if (!schema) return;
    persist(removePlacement(schema, placementId));
    if (selectedPlacementId === placementId) setSelectedPlacementId(null);
  };

  const reloadFields = useCallback(async () => {
    const fieldList = await apiFetch<CustomFieldRow[]>('/custom-fields');
    setFields(paletteFields(fieldList));
  }, []);

  useEffect(() => {
    if (!selectedPlacement) {
      setFieldUsageCount(null);
      return;
    }
    void apiFetch<{ count: number }>(`/custom-fields/${selectedPlacement.fieldId}/usage`)
      .then((r) => setFieldUsageCount(r.count))
      .catch(() => setFieldUsageCount(null));
  }, [selectedPlacement?.fieldId]);

  useEffect(() => {
    if (!selectedPlacement) {
      setCatalogueFieldDetail(undefined);
      return;
    }
    const fromList = fields.find((f) => f.id === selectedPlacement.fieldId);
    if (fromList?.options?.length || selectedPlacement.options?.length) {
      setCatalogueFieldDetail(undefined);
      return;
    }
    let cancelled = false;
    void apiFetch<CustomFieldRow>(`/custom-fields/${selectedPlacement.fieldId}`)
      .then((full) => {
        if (cancelled) return;
        setCatalogueFieldDetail({
          id: full.id,
          fieldKey: full.fieldKey,
          fieldType: full.fieldType,
          label: full.label,
          ownership: full.ownership,
          options: mapFieldOptions(full.options),
        });
      })
      .catch(() => {
        if (!cancelled) setCatalogueFieldDetail(undefined);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedPlacement?.fieldId, selectedPlacement?.options, fields, mapFieldOptions]);

  const saveCatalogueField = async (data: { label: string; options?: OptionDraft[] }) => {
    if (!selectedPlacement || !schema) throw new Error('No field selected');
    const updated = await apiFetch<CustomFieldRow>(`/custom-fields/${selectedPlacement.fieldId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        label: data.label,
        options: data.options,
      }),
    });
    await reloadFields();
    persist({
      ...schema,
      fields: schema.fields.map((f) =>
        f.fieldId === updated.id
          ? {
              ...f,
              labelOverride: data.label,
              options: mapFieldOptions(updated.options),
            }
          : f,
      ),
    });
  };

  const deactivateCatalogueField = async () => {
    if (!selectedPlacement) return;
    try {
      await apiFetch(`/custom-fields/${selectedPlacement.fieldId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'inactive' }),
      });
      await reloadFields();
      setSelectedPlacementId(null);
    } catch (err) {
      throw err instanceof ApiError ? err : new Error('Could not deactivate field');
    }
  };

  const saveDraft = async (): Promise<boolean> => {
    if (!schema) return false;
    setSaving(true);
    setActionError(null);
    try {
      const payload = {
        settings: schema.settings,
        sections: schema.sections.map((s) => ({
          id: s.id,
          title: s.title,
          description: s.description,
          sortOrder: s.sortOrder,
          columns: s.layout.columns,
        })),
        fields: schema.fields.map((f) => ({
          id: f.id,
          sectionId: f.sectionId,
          fieldId: f.fieldId,
          sortOrder: f.sortOrder,
          columnIndex: f.columnIndex,
          columnSpan: f.columnSpan,
          placementConfig: placementConfigFromField(f),
          formulaExpression: f.formulaExpression,
          formulaPrecision: f.formulaPrecision,
        })),
      };
      const saved = await apiFetch<FormVersionSchema>(`/custom-forms/${formId}/draft`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setSchema(saved);
      setDirty(false);
      return true;
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not save draft');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setActionError(null);
    const saved = await saveDraft();
    if (!saved) return;
    try {
      const published = await apiFetch<FormVersionSchema>(`/custom-forms/${formId}/publish`, { method: 'POST' });
      setSchema(published);
      setDirty(false);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Could not publish');
    }
  };

  const addSection = () => {
    if (!schema) return;
    const id = crypto.randomUUID();
    persist({
      ...schema,
      sections: [
        ...schema.sections,
        { id, title: 'New section', sortOrder: schema.sections.length, layout: { columns: 1 } },
      ],
    });
  };

  const removeSectionFromForm = (sectionId: string) => {
    if (!schema || schema.sections.length <= 1) return;
    const removedFieldIds = new Set(
      schema.fields.filter((f) => f.sectionId === sectionId).map((f) => f.id),
    );
    if (selectedPlacementId && removedFieldIds.has(selectedPlacementId)) {
      setSelectedPlacementId(null);
    }
    persist(removeSection(schema, sectionId));
  };

  const addFieldFromPalette = (fieldId: string, sectionId?: string, columnIndex = 0) => {
    if (!schema || !schema.sections.length) return;
    const cf = fields.find((f) => f.id === fieldId);
    if (!cf) return;
    const targetSection = sectionId ?? schema.sections[0].id;
    const { schema: next, placementId } = createPlacement({
      schema,
      customField: cf,
      sectionId: targetSection,
      columnIndex,
    });
    persist(next);
    setSelectedPlacementId(placementId);
  };

  const onDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    const paletteFieldId = parsePaletteDndId(id);
    if (paletteFieldId) {
      const cf = fields.find((f) => f.id === paletteFieldId);
      setDragLabel(cf?.label ?? 'Field');
      return;
    }
    const placement = schema?.fields.find((f) => f.id === id);
    setDragLabel(placement?.labelOverride ?? placement?.fieldKey ?? 'Field');
  };

  const onDragEnd = (event: DragEndEvent) => {
    setDragLabel(null);
    if (!schema) return;
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const drop = resolveDropColumn(overId, schema.fields);
    if (!drop) return;

    const paletteFieldId = parsePaletteDndId(activeId);
    if (paletteFieldId) {
      const cf = fields.find((f) => f.id === paletteFieldId);
      if (!cf) return;
      const { schema: next, placementId } = createPlacement({
        schema,
        customField: cf,
        sectionId: drop.sectionId,
        columnIndex: drop.columnIndex,
        insertBeforePlacementId: drop.beforePlacementId,
      });
      persist(next);
      setSelectedPlacementId(placementId);
      return;
    }

    if (activeId === overId) return;

    const placementId = activeId;
    if (!schema.fields.some((f) => f.id === placementId)) return;

    const overPlacementId = schema.fields.some((f) => f.id === overId) ? overId : drop.beforePlacementId;

    persist(
      movePlacement({
        schema,
        placementId,
        sectionId: drop.sectionId,
        columnIndex: drop.columnIndex,
        overPlacementId,
      }),
    );
  };

  if (loading && !schema) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-6">
        <Spinner label="Loading form builder…" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-lg px-4 py-12 sm:px-6">
        <Card padding="lg">
          <h1 className="text-lg font-semibold text-slate-900">Cannot open form builder</h1>
          <p className="mt-2 text-sm text-slate-600">{loadError}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/forms"
              className="inline-flex items-center justify-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Go to forms
            </Link>
            <Button variant="secondary" onClick={() => void load()}>
              Try again
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!schema) {
    return null;
  }

  return (
    <div className="mx-auto flex max-w-[1600px] flex-col gap-4 px-4 py-4 sm:px-6">
      {actionError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800" role="alert">
          {actionError}
        </div>
      ) : null}
      <Card padding="sm" className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold text-slate-900">{schema.settings.name}</h1>
            <Badge tone={schema.status === 'published' ? 'success' : 'warning'}>{schema.status}</Badge>
            {dirty ? <Badge tone="warning">Unsaved changes</Badge> : null}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Version {schema.versionNumber}
            <span className="mx-2 text-slate-300">·</span>
            <Link href="/forms" className="text-brand-600 hover:underline">
              All forms
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => setMode(mode === 'edit' ? 'preview' : 'edit')}>
            {mode === 'edit' ? 'Preview' : 'Back to builder'}
          </Button>
          <Button variant="secondary" size="sm" disabled={saving} onClick={() => void saveDraft()}>
            {saving ? 'Saving…' : 'Save draft'}
          </Button>
          <Button size="sm" onClick={() => void publish()}>
            Publish
          </Button>
        </div>
      </Card>

      {mode === 'preview' ? (
        <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-b from-slate-100/80 to-slate-50/40 p-4 sm:p-6">
          <Card padding="lg" className="mx-auto max-w-5xl shadow-soft ring-1 ring-slate-200/60">
            <DynamicFormRenderer schema={previewSchema ?? schema} isPreview />
          </Card>
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={pointerWithin}
          onDragStart={onDragStart}
          onDragEnd={onDragEnd}
        >
          <div className="grid min-h-[640px] gap-4 lg:grid-cols-[minmax(240px,280px)_1fr_minmax(280px,320px)]">
            <FieldPalette fields={fields} catalogue={catalogue} onAdd={addFieldFromPalette} />
            <FormCanvas
              schema={schema}
              selectedId={selectedPlacementId}
              onSelect={setSelectedPlacementId}
              onAddSection={addSection}
              onRemoveSection={removeSectionFromForm}
              onUpdateSchema={persist}
              onRemovePlacement={removeFieldFromForm}
            />
            <PropertiesPanel
              schema={schema}
              placement={selectedPlacement}
              catalogueField={selectedCatalogueField as CatalogueFieldRow | undefined}
              usageCount={fieldUsageCount}
              canEditCatalogue={selectedCatalogueField?.ownership === 'tenant'}
              onSaveCatalogue={saveCatalogueField}
              onDeactivateCatalogue={deactivateCatalogueField}
              onRemove={() => selectedPlacementId && removeFieldFromForm(selectedPlacementId)}
              onUpdate={(patch) => {
                if (!selectedPlacementId || !selectedPlacement) return;
                if (patch.columnIndex !== undefined && patch.columnIndex !== selectedPlacement.columnIndex) {
                  persist(
                    movePlacement({
                      schema,
                      placementId: selectedPlacementId,
                      sectionId: selectedPlacement.sectionId,
                      columnIndex: patch.columnIndex,
                    }),
                  );
                  return;
                }
                persist({
                  ...schema,
                  fields: schema.fields.map((f) => (f.id === selectedPlacementId ? { ...f, ...patch } : f)),
                });
              }}
              onOpenFormula={() => selectedPlacementId && setFormulaPlacementId(selectedPlacementId)}
            />
          </div>
          <DragOverlay>
            {dragLabel ? (
              <div className="rounded-lg border border-brand-600 bg-white px-4 py-2 text-sm font-medium text-slate-900 shadow-lg">
                {dragLabel}
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {formulaPlacementId && schema ? (
        <FormulaBuilderModal
          schema={schema}
          placement={schema.fields.find((f) => f.id === formulaPlacementId)!}
          onClose={() => setFormulaPlacementId(null)}
          onSave={(expression, formulaPrecision) => {
            persist({
              ...schema,
              fields: schema.fields.map((f) =>
                f.id === formulaPlacementId
                  ? {
                      ...f,
                      formulaExpression: expression,
                      formulaPrecision,
                      readOnly: true,
                    }
                  : f,
              ),
            });
            setFormulaPlacementId(null);
          }}
        />
      ) : null}
    </div>
  );
}