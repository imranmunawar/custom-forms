'use client';

import { useEffect, useState } from 'react';
import { ApiError, apiFetch } from '@/lib/api';
import { PageHeader } from '@/components/ui/PageHeader';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { Spinner } from '@/components/ui/Spinner';
import { Modal } from '@/components/ui/Modal';
import {
  BuilderIcon,
  FormFillIcon,
  IconButton,
  IconLink,
  PencilIcon,
  iconVariants,
} from '@/components/ui/IconButton';
import { cn } from '@/lib/cn';

interface FormRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  ownership: string;
  activeVersionId: string | null;
}

function lifecycleBadgeTone(status: string): 'success' | 'warning' | 'neutral' {
  if (status === 'active') return 'success';
  if (status === 'inactive') return 'warning';
  if (status === 'draft') return 'neutral';
  return 'neutral';
}

function lifecycleLabel(status: string): string {
  if (status === 'active') return 'Active';
  if (status === 'inactive') return 'Inactive';
  if (status === 'draft') return 'Draft';
  return status;
}

export default function FormsPage() {
  const [rows, setRows] = useState<FormRow[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const [editOpen, setEditOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editSlug, setEditSlug] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [editSaving, setEditSaving] = useState(false);

  const [statusConfirm, setStatusConfirm] = useState<{ row: FormRow; activate: boolean } | null>(null);
  const [statusChanging, setStatusChanging] = useState(false);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

  const load = async () => {
    setRows(await apiFetch<FormRow[]>('/custom-forms'));
  };

  useEffect(() => {
    void load().catch(() => setRows([]));
  }, []);

  const openCreate = () => {
    setFormError(null);
    setName('');
    setSlug('');
    setCreateOpen(true);
  };

  const closeCreate = () => {
    if (submitting) return;
    setCreateOpen(false);
    setFormError(null);
  };

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmitting(true);
    try {
      await apiFetch('/custom-forms', {
        method: 'POST',
        body: JSON.stringify({ ownership: 'tenant', slug, name }),
      });
      setCreateOpen(false);
      setName('');
      setSlug('');
      await load();
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Could not create form');
    } finally {
      setSubmitting(false);
    }
  };

  const openEdit = (row: FormRow) => {
    if (row.ownership !== 'tenant') return;
    setEditOpen(true);
    setEditingId(row.id);
    setEditError(null);
    setEditName(row.name);
    setEditSlug(row.slug);
  };

  const closeEdit = () => {
    if (editSaving) return;
    setEditOpen(false);
    setEditingId(null);
    setEditError(null);
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setEditError(null);
    setEditSaving(true);
    try {
      await apiFetch(`/custom-forms/${editingId}`, {
        method: 'PATCH',
        body: JSON.stringify({ name: editName.trim(), slug: editSlug.trim() }),
      });
      closeEdit();
      await load();
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Could not save form');
    } finally {
      setEditSaving(false);
    }
  };

  const requestStatusChange = (row: FormRow, activate: boolean) => {
    setStatusChangeError(null);
    setStatusConfirm({ row, activate });
  };

  const closeStatusConfirm = () => {
    if (statusChanging) return;
    setStatusConfirm(null);
    setStatusChangeError(null);
  };

  const confirmStatusChange = async () => {
    if (!statusConfirm) return;
    setStatusChangeError(null);
    setStatusChanging(true);
    try {
      await apiFetch(`/custom-forms/${statusConfirm.row.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: statusConfirm.activate ? 'active' : 'inactive' }),
      });
      closeStatusConfirm();
      await load();
    } catch (err) {
      setStatusChangeError(err instanceof ApiError ? err.message : 'Could not update form status');
    } finally {
      setStatusChanging(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Composer"
        title="Custom forms"
        description="Create form definitions, open the builder to arrange fields, publish a version, then collect submissions at runtime."
        actions={
          <Button type="button" onClick={openCreate}>
            Create form
          </Button>
        }
      />

      {rows === null ? (
        <Spinner label="Loading forms…" />
      ) : rows.length === 0 ? (
        <div className="flex flex-col items-center gap-4">
          <EmptyState title="No forms yet" description="Create a form, then use the builder to add fields and publish." />
          <Button type="button" onClick={openCreate}>
            Create form
          </Button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm ring-1 ring-slate-900/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-gradient-to-b from-slate-50 to-slate-50/80 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5">Name</th>
                <th className="px-5 py-3.5">Slug</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Scope</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((f) => {
                const isEnabled = f.status !== 'inactive';
                const canFill = Boolean(f.activeVersionId) && f.status === 'active';
                const isTenant = f.ownership === 'tenant';
                return (
                  <tr
                    key={f.id}
                    className={cn(
                      'transition-colors hover:bg-slate-50/80',
                      !isEnabled && 'bg-slate-50/50',
                    )}
                  >
                    <td className={cn('px-5 py-4', isEnabled ? 'text-slate-900' : 'text-slate-600')}>
                      <span className="font-medium">{f.name}</span>
                      {!f.activeVersionId ? (
                        <p className="mt-0.5 text-xs font-normal text-slate-500">No published version yet</p>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 font-mono text-xs text-slate-500">{f.slug}</td>
                    <td className="px-5 py-4">
                      <Badge tone={lifecycleBadgeTone(f.status)}>{lifecycleLabel(f.status)}</Badge>
                    </td>
                    <td className="px-5 py-4">
                      <Badge tone={f.ownership === 'system' ? 'system' : 'neutral'}>
                        {f.ownership === 'system' ? 'System' : 'Tenant'}
                      </Badge>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap items-center justify-end gap-3">
                        <div
                          className="inline-flex items-center gap-0.5 rounded-xl border border-slate-200/90 bg-slate-50/90 p-1 shadow-inner"
                          role="group"
                          aria-label={`Actions for ${f.name}`}
                        >
                          {isTenant ? (
                            <IconButton variant="edit" label="Edit form" onClick={() => openEdit(f)}>
                              <PencilIcon />
                            </IconButton>
                          ) : null}

                          <IconLink
                            href={`/forms/${f.id}/builder`}
                            variant="builder"
                            label="Form builder"
                          >
                            <BuilderIcon />
                          </IconLink>

                          {canFill ? (
                            <IconLink href={`/forms/${f.id}/run`} variant="fill" label="Fill form">
                              <FormFillIcon />
                            </IconLink>
                          ) : (
                            <span
                              className={iconVariants.fillDisabled}
                              title={
                                !f.activeVersionId
                                  ? 'Publish the form to enable filling'
                                  : 'Activate the form to enable filling'
                              }
                              aria-label="Fill form unavailable"
                            >
                              <FormFillIcon />
                            </span>
                          )}
                        </div>

                        {isTenant ? (
                          <label className="flex cursor-default items-center gap-2.5 rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 shadow-sm">
                            <span className="text-xs font-medium text-slate-500">Active</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isEnabled}
                              aria-label={isEnabled ? `Deactivate ${f.name}` : `Activate ${f.name}`}
                              className={cn(
                                'relative h-6 w-11 shrink-0 rounded-full transition focus:outline-none focus:ring-2 focus:ring-brand-500/30',
                                isEnabled ? 'bg-brand-600' : 'bg-slate-300',
                              )}
                              onClick={() => requestStatusChange(f, !isEnabled)}
                            >
                              <span
                                className={cn(
                                  'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-md ring-1 ring-slate-900/5 transition',
                                  isEnabled ? 'left-[1.35rem]' : 'left-0.5',
                                )}
                                aria-hidden
                              />
                            </button>
                          </label>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {statusConfirm ? (
        <Modal
          title={statusConfirm.activate ? 'Activate form?' : 'Deactivate form?'}
          description={
            statusConfirm.activate
              ? `"${statusConfirm.row.name}" will be available for filling when a published version exists.`
              : `"${statusConfirm.row.name}" will no longer be available to fill. The builder and published version are unchanged.`
          }
          onClose={closeStatusConfirm}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={statusChanging} onClick={closeStatusConfirm}>
                Cancel
              </Button>
              <Button
                type="button"
                variant={statusConfirm.activate ? 'primary' : 'danger'}
                disabled={statusChanging}
                onClick={() => void confirmStatusChange()}
              >
                {statusChanging
                  ? 'Saving…'
                  : statusConfirm.activate
                    ? 'Activate form'
                    : 'Deactivate form'}
              </Button>
            </>
          }
        >
          <div className="space-y-3 text-sm text-slate-600">
            <p>
              Slug:{' '}
              <span className="font-mono text-xs text-slate-800">{statusConfirm.row.slug}</span>
            </p>
            {statusChangeError ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-red-800" role="alert">
                {statusChangeError}
              </p>
            ) : null}
          </div>
        </Modal>
      ) : null}

      {createOpen ? (
        <Modal
          title="Create form"
          description="Add a new form definition for your organisation."
          onClose={closeCreate}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={submitting} onClick={closeCreate}>
                Cancel
              </Button>
              <Button type="submit" form="create-form-modal" disabled={submitting}>
                {submitting ? 'Creating…' : 'Create form'}
              </Button>
            </>
          }
        >
          <form id="create-form-modal" onSubmit={create} className="space-y-4">
            <Input
              label="Display name"
              name="name"
              placeholder="e.g. Project budget"
              reserveHintSpace
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Slug"
              name="slug"
              placeholder="e.g. project-budget"
              hint="Used in URLs and integrations"
              reserveHintSpace
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />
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
          title="Edit form"
          description="Update the display name or slug. Existing submissions and integrations may rely on the slug."
          onClose={closeEdit}
          footer={
            <>
              <Button type="button" variant="secondary" disabled={editSaving} onClick={closeEdit}>
                Cancel
              </Button>
              <Button type="submit" form="edit-form-modal" disabled={editSaving}>
                {editSaving ? 'Saving…' : 'Save changes'}
              </Button>
            </>
          }
        >
          <form id="edit-form-modal" onSubmit={saveEdit} className="space-y-4">
            <Input
              label="Display name"
              name="editName"
              reserveHintSpace
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Input
              label="Slug"
              name="editSlug"
              hint="Used in URLs and integrations"
              reserveHintSpace
              value={editSlug}
              onChange={(e) => setEditSlug(e.target.value)}
              required
            />
            {editError ? (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
                {editError}
              </p>
            ) : null}
          </form>
        </Modal>
      ) : null}
    </div>
  );
}