'use client';

import { useEffect, useMemo, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { FIELD_TYPE_CATALOGUE, FIELD_TYPE_REGISTRY, FieldType } from '@wurqi/shared';
import { PageHeader } from '@/components/ui/PageHeader';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import { IconButton, PencilIcon } from '@/components/ui/IconButton';
import { OptionsEditor } from '@/components/fields/OptionsEditor';
import { cn } from '@/lib/cn';

interface FieldRow {
  id: string;
  label: string;
  fieldKey: string;
  fieldType: string;
  ownership: string;
  status?: string;
  options?: { value: string; label: string; sortOrder?: number }[];
}

interface OptionRow {
  value: string;
  label: string;
}

export default function FieldsPage() {
  const [rows, setRows] = useState<FieldRow[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    fieldKey: '',
    label: '',
    fieldType: 'text' as FieldType,
    ownership: 'tenant' as 'tenant' | 'system',
  });
  const [options, setOptions] = useState<OptionRow[]>([{ value: 'option_1', label: 'Option 1' }]);

  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editOptions, setEditOptions] = useState<OptionRow[]>([]);
  const [editUsage, setEditUsage] = useState<number | null>(null);
  const [editType, setEditType] = useState<FieldType | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  const [confirmDeactivate, setConfirmDeactivate] = useState<FieldRow | null>(null);
  const [confirmUsage, setConfirmUsage] = useState<number | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);

  const [filterName, setFilterName] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [listActionError, setListActionError] = useState<string | null>(null);

  const needsOptions = FIELD_TYPE_REGISTRY[form.fieldType]?.supportsOptions ?? false;
  const editNeedsOptions = editType ? FIELD_TYPE_REGISTRY[editType]?.supportsOptions : false;

  const load = async () => {
    setRows(await apiFetch<FieldRow[]>('/custom-fields'));
  };

  useEffect(() => {
    void load().catch(() => setRows([]));
  }, []);

  useEffect(() => {
    if (needsOptions && options.length === 0) {
      setOptions([{ value: 'option_1', label: 'Option 1' }]);
    }
  }, [needsOptions, options.length]);

  const openCreate = () => {
    setFormError(null);
    setForm({ fieldKey: '', label: '', fieldType: 'text', ownership: 'tenant' });
    setOptions([{ value: 'option_1', label: 'Option 1' }]);
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (submitting) return;
    setCreateOpen(false);
    setFormError(null);
  };

  const closeEdit = () => {
    if (editSaving) return;
    setEditOpen(false);
    setEditingId(null);
    setEditError(null);
    setEditUsage(null);
    setEditType(null);
  };

  const openEdit = async (row: FieldRow) => {
    if (row.ownership !== 'tenant') return;
    setEditOpen(true);
    setEditingId(row.id);
    setEditError(null);
    setEditLoading(true);
    setEditUsage(null);
    try {
      const [full, usage] = await Promise.all([
        apiFetch<FieldRow>(`/custom-fields/${row.id}`),
        apiFetch<{ count: number }>(`/custom-fields/${row.id}/usage`),
      ]);
      setEditLabel(full.label);
      setEditType(full.fieldType as FieldType);
      setEditOptions((full.options ?? []).map((o) => ({ value: o.value, label: o.label })));
      setEditUsage(usage.count);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Could not load field');
    } finally {
      setEditLoading(false);
    }
  };

  const saveEdit = async () => {
    if (!editingId) return;
    setEditError(null);
    if (!editLabel.trim()) {
      setEditError('Label is required.');
      return;
    }
    if (editNeedsOptions) {
      const valid = editOptions.every((o) => o.value.trim() && o.label.trim());
      if (!valid || editOptions.length === 0) {
        setEditError('Each option needs a value and label.');
        return;
      }
    }
    setEditSaving(true);
    try {
      await apiFetch(`/custom-fields/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          label: editLabel.trim(),
          options: editNeedsOptions
            ? editOptions.map((o, i) => ({
                value: o.value.trim(),
                label: o.label.trim(),
                sortOrder: i,
              }))
            : undefined,
        }),
      });
      closeEdit();
      await load();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Could not save field');
    } finally {
      setEditSaving(false);
    }
  };

  const deactivateField = async () => {
    if (!editingId) return;
    setEditError(null);
    setEditSaving(true);
    try {
      await apiFetch(`/custom-fields/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'inactive' }),
      });
      closeEdit();
      await load();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Could not deactivate field');
    } finally {
      setEditSaving(false);
    }
  };

  const requestDeactivateFromList = async (row: FieldRow) => {
    setDeactivateError(null);
    setConfirmLoading(true);
    setConfirmDeactivate(row);
    setConfirmUsage(null);
    try {
      const usage = await apiFetch<{ count: number }>(`/custom-fields/${row.id}/usage`);
      setConfirmUsage(usage.count);
    } catch (err) {
      setDeactivateError(err instanceof ApiError ? err.message : 'Could not check field usage');
    } finally {
      setConfirmLoading(false);
    }
  };

  const closeDeactivateConfirm = () => {
    if (deactivating) return;
    setConfirmDeactivate(null);
    setConfirmUsage(null);
    setDeactivateError(null);
  };

  const reactivateFromList = async (row: FieldRow) => {
    setListActionError(null);
    try {
      await apiFetch(`/custom-fields/${row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'active' }),
      });
      await load();
    } catch (err) {
      setListActionError(err instanceof ApiError ? err.message : 'Could not reactivate field');
    }
  };

  const confirmDeactivateFromList = async () => {
    if (!confirmDeactivate) return;
    setDeactivateError(null);
    setDeactivating(true);
    try {
      await apiFetch(`/custom-fields/${confirmDeactivate.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'inactive' }),
      });
      closeDeactivateConfirm();
      await load();
    } catch (err) {
      setDeactivateError(err instanceof ApiError ? err.message : 'Could not deactivate field');
    } finally {
      setDeactivating(false);
    }
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (needsOptions) {
      const valid = options.every((o) => o.value.trim() && o.label.trim());
      if (!valid) {
        setFormError('Each option needs a value and label.');
        return;
      }
    }
    setSubmitting(true);
    try {
      await apiFetch('/custom-fields', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          options: needsOptions ? options.map((o, i) => ({ value: o.value.trim(), label: o.label.trim(), sortOrder: i })) : undefined,
        }),
      });
      setCreateOpen(false);
      setForm({ fieldKey: '', label: '', fieldType: 'text', ownership: 'tenant' });
      setOptions([{ value: 'option_1', label: 'Option 1' }]);
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not create field');
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRows = useMemo(() => {
    if (!rows) return [];
    const name = filterName.trim().toLowerCase();
    return rows.filter((r) => {
      if (name && !r.label.toLowerCase().includes(name) && !r.fieldKey.toLowerCase().includes(name)) return false;
      if (filterType !== 'all' && r.fieldType !== filterType) return false;
      const status = r.status ?? 'active';
      if (filterStatus === 'active' && status !== 'active') return false;
      if (filterStatus === 'inactive' && status !== 'inactive') return false;
      return true;
    });
  }, [rows, filterName, filterType, filterStatus]);

  const typeFilterOptions = useMemo(() => {
    const types = new Set<FieldType>();
    (rows ?? []).forEach((r) => types.add(r.fieldType as FieldType));
    return [...types].sort((a, b) =>
      (FIELD_TYPE_REGISTRY[a]?.label ?? a).localeCompare(FIELD_TYPE_REGISTRY[b]?.label ?? b),
    );
  }, [rows]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Catalogue"
        title="Custom fields"
        description="Define reusable field types and keys. System fields are shared across tenants; tenant fields are private to your organisation."
        actions={
          <Button type="button" onClick={openCreate}>
            Add custom field
          </Button>
        }
      />

      {rows === null ? (
        <Spinner label="Loading fields…" />
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-4">
          <EmptyState title="No fields yet" description="Add a custom field or use system fields from the catalogue." />
          <Button type="button" onClick={openCreate}>
            Add custom field
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
            <div className="grid gap-4 sm:grid-cols-3">
              <Input
                label="Name"
                name="filterName"
                reserveHintSpace
                placeholder="Search label or key"
                value={filterName}
                onChange={(e) => setFilterName(e.target.value)}
              />
              <Select
                label="Type"
                reserveHintSpace
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">All types</option>
                {typeFilterOptions.map((t) => (
                  <option key={t} value={t}>
                    {FIELD_TYPE_REGISTRY[t]?.label ?? t}
                  </option>
                ))}
              </Select>
              <Select
                label="Active / inactive"
                reserveHintSpace
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as 'all' | 'active' | 'inactive')}
              >
                <option value="all">All</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </Select>
            </div>
          </div>

          {listActionError ? (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
              {listActionError}
            </p>
          ) : null}

          {filteredRows.length === 0 ? (
            <EmptyState
              title="No matching fields"
              description="Try changing the filters, or clear them to see the full catalogue."
            />
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/80 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                    <th className="px-4 py-3">Label</th>
                    <th className="px-4 py-3">Key</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Scope</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((r) => {
                    const isActive = (r.status ?? 'active') === 'active';
                    return (
                      <tr
                        key={r.id}
                        className={cn('transition hover:bg-slate-50/50', !isActive && 'bg-slate-50/40 text-slate-600')}
                      >
                        <td className={cn('px-4 py-3 font-medium', isActive ? 'text-slate-900' : 'text-slate-600')}>
                          {r.label}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-600">{r.fieldKey}</td>
                        <td className="px-4 py-3 text-slate-700">
                          {FIELD_TYPE_REGISTRY[r.fieldType as FieldType]?.label ?? r.fieldType.replace(/_/g, ' ')}
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={isActive ? 'success' : 'warning'}>{isActive ? 'Active' : 'Inactive'}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          <Badge tone={r.ownership === 'system' ? 'system' : 'neutral'}>{r.ownership}</Badge>
                        </td>
                        <td className="px-4 py-3">
                          {r.ownership === 'tenant' ? (
                            <div className="flex items-center justify-end gap-3">
                              <IconButton label={`Edit ${r.label}`} onClick={() => void openEdit(r)}>
                                <PencilIcon />
                              </IconButton>
                              <label className="flex cursor-default items-center gap-2">
                                <span className="text-xs font-medium text-slate-500">Active</span>
                                <button
                                  type="button"
                                  role="switch"
                                  aria-checked={isActive}
                                  aria-label={isActive ? `Deactivate ${r.label}` : `Activate ${r.label}`}
                                  className={cn(
                                    'relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus:ring-2 focus:ring-brand-500/30',
                                    isActive ? 'bg-brand-600' : 'bg-slate-300',
                                  )}
                                  onClick={() =>
                                    isActive ? void requestDeactivateFromList(r) : void reactivateFromList(r)
                                  }
                                >
                                  <span
                                    className={cn(
                                      'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition',
                                      isActive ? 'left-[1.35rem]' : 'left-0.5',
                                    )}
                                    aria-hidden
                                  />
                                </button>
                              </label>
                            </div>
                          ) : (
                            <div className="text-right text-xs text-slate-400">—</div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {confirmDeactivate ? (
        <Modal
          title="Deactivate custom field?"
          description={
            confirmDeactivate
              ? `"${confirmDeactivate.label}" will be removed from the palette. Existing form placements are unchanged until you remove them.`
              : undefined
          }
          onClose={closeDeactivateConfirm}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={deactivating} onClick={closeDeactivateConfirm}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                disabled={
                  deactivating || confirmLoading || confirmUsage === null || (confirmUsage !== null && confirmUsage > 0)
                }
                onClick={() => void confirmDeactivateFromList()}
              >
                {deactivating ? 'Deactivating…' : 'Deactivate field'}
              </Button>
            </>
          }
        >
          {confirmLoading ? (
            <Spinner label="Checking usage…" />
          ) : (
            <div className="space-y-3 text-sm text-slate-600">
              <p>
                Key: <span className="font-mono text-xs text-slate-800">{confirmDeactivate.fieldKey}</span>
              </p>
              {confirmUsage !== null && confirmUsage > 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950" role="alert">
                  This field is on <strong>{confirmUsage}</strong> form placement{confirmUsage === 1 ? '' : 's'}. Remove
                  it from all forms before deactivating.
                </p>
              ) : (
                <p>You can create a new field with the same key later if needed.</p>
              )}
              {deactivateError ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800" role="alert">
                  {deactivateError}
                </p>
              ) : null}
            </div>
          )}
        </Modal>
      ) : null}

      {createOpen ? (
        <Modal
          title="Add custom field"
          description="Create a reusable field for forms in your organisation."
          size="lg"
          onClose={closeCreate}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={submitting} onClick={closeCreate}>
                Cancel
              </Button>
              <Button type="submit" form="create-field-form" disabled={submitting}>
                {submitting ? 'Creating…' : 'Create field'}
              </Button>
            </>
          }
        >
          <form id="create-field-form" onSubmit={create} className="space-y-6">
            <div className="rounded-lg border border-brand-100 bg-brand-50/50 px-4 py-3 text-xs leading-relaxed text-slate-700">
              Field <strong className="font-medium">key</strong> is permanent. You can change the label and options later via{' '}
              <strong className="font-medium">Edit</strong>.
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Field key"
              name="fieldKey"
              hint="Unique identifier, e.g. project_name"
              value={form.fieldKey}
              onChange={(e) => setForm({ ...form, fieldKey: e.target.value })}
              required
            />
            <Input
              label="Label"
              name="label"
              reserveHintSpace
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              required
            />
            <Select
              label="Type"
              reserveHintSpace
              value={form.fieldType}
              onChange={(e) => setForm({ ...form, fieldType: e.target.value as FieldType })}
            >
              {FIELD_TYPE_CATALOGUE.map((t) => (
                <option key={t} value={t}>
                  {FIELD_TYPE_REGISTRY[t].label}
                </option>
              ))}
            </Select>
            <Select
              label="Ownership"
              reserveHintSpace
              value={form.ownership}
              onChange={(e) => setForm({ ...form, ownership: e.target.value as 'tenant' | 'system' })}
            >
              <option value="tenant">Tenant</option>
              <option value="system">System</option>
            </Select>
            </div>
            {needsOptions ? <OptionsEditor options={options} onChange={setOptions} disabled={submitting} /> : null}
            {formError ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {formError}
              </p>
            ) : null}
          </form>
        </Modal>
      ) : null}

      {editOpen ? (
        <Modal
          title="Edit custom field"
          description={
            editUsage !== null
              ? `Used on ${editUsage} form placement${editUsage === 1 ? '' : 's'}.`
              : 'Update label and options for this tenant field.'
          }
          size="lg"
          onClose={closeEdit}
          footer={
            editLoading ? null : (
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <Button
                  type="button"
                  variant="danger"
                  disabled={editSaving || editUsage === null || editUsage > 0}
                  onClick={() => void deactivateField()}
                >
                  Deactivate field
                </Button>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="secondary" disabled={editSaving} onClick={closeEdit}>
                    Cancel
                  </Button>
                  <Button type="button" disabled={editSaving} onClick={() => void saveEdit()}>
                    {editSaving ? 'Saving…' : 'Save changes'}
                  </Button>
                </div>
              </div>
            )
          }
        >
          {editLoading ? (
            <Spinner label="Loading field…" />
          ) : (
            <div className="space-y-4">
              {editType ? (
                <p className="text-xs text-slate-500">
                  Type: <strong className="text-slate-700">{FIELD_TYPE_REGISTRY[editType].label}</strong>
                </p>
              ) : null}
              <Input label="Label" value={editLabel} onChange={(e) => setEditLabel(e.target.value)} disabled={editSaving} />
              {editNeedsOptions ? (
                <OptionsEditor options={editOptions} onChange={setEditOptions} disabled={editSaving} />
              ) : null}
              {editError ? (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                  {editError}
                </p>
              ) : null}
              {editUsage !== null && editUsage > 0 ? (
                <p className="text-xs text-slate-500">Remove this field from all forms before deactivating.</p>
              ) : (
                <p className="text-xs text-slate-500">Deactivated fields are hidden from the palette.</p>
              )}
            </div>
          )}
        </Modal>
      ) : null}
    </div>
  );
}