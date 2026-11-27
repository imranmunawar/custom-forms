'use client';

import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { useMemo, useState } from 'react';
import { FieldTypeDefinition, FIELD_TYPE_REGISTRY } from '@wurqi/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { inputClass } from '@/components/ui/styles';
import { cn } from '@/lib/cn';
import { paletteDndId } from './dnd-ids';

interface PaletteField {
  id: string;
  ownership: string;
  fieldKey: string;
  label: string;
  fieldType: string;
  options?: { value: string; label: string }[];
}

function PaletteFieldItem({
  field,
  typeLabel,
  onAdd,
}: {
  field: PaletteField;
  typeLabel: string;
  onAdd: () => void;
}) {
  const dragId = paletteDndId(field.id);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: dragId,
    data: { type: 'palette', customFieldId: field.id },
  });

  const style = transform
    ? { transform: CSS.Translate.toString(transform) }
    : undefined;

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        'rounded-lg border border-slate-100 bg-white p-3 shadow-sm transition hover:border-slate-200',
        isDragging && 'opacity-40',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          className="min-w-0 flex-1 cursor-grab text-left active:cursor-grabbing"
          aria-label={`Drag ${field.label} onto the canvas`}
          {...listeners}
          {...attributes}
        >
          <div className="truncate text-sm font-medium text-slate-900">{field.label}</div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <span className="text-xs text-slate-500">{typeLabel}</span>
            {field.ownership === 'system' ? <Badge tone="system">System</Badge> : null}
            {FIELD_TYPE_REGISTRY[field.fieldType as keyof typeof FIELD_TYPE_REGISTRY]?.supportsOptions &&
            !field.options?.length ? (
              <Badge tone="warning">Needs options</Badge>
            ) : null}
          </div>
          <div className="mt-1 truncate font-mono text-[10px] text-slate-400">{field.fieldKey}</div>
        </button>
        <Button variant="secondary" size="sm" onClick={onAdd}>
          Add
        </Button>
      </div>
    </li>
  );
}

export function FieldPalette({
  fields,
  catalogue,
  onAdd,
}: {
  fields: PaletteField[];
  catalogue: FieldTypeDefinition[];
  onAdd: (fieldId: string) => void;
}) {
  const [q, setQ] = useState('');
  const typeLabels = useMemo(
    () => Object.fromEntries(catalogue.map((c) => [c.type, c.label])),
    [catalogue],
  );

  const filtered = fields.filter(
    (f) => !q || f.label.toLowerCase().includes(q.toLowerCase()) || f.fieldKey.includes(q.toLowerCase()),
  );

  return (
    <Card padding="none" className="flex max-h-[calc(100vh-12rem)] flex-col overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/50 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-900">Field palette</h2>
        <p className="mt-0.5 text-xs text-slate-500">Drag fields into a section column, or use Add</p>
        <input
          className={cn(inputClass, 'mt-3')}
          placeholder="Search by label or key…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Search fields"
        />
      </div>
      <ul className="flex-1 space-y-2 overflow-y-auto p-3">
        {filtered.map((f) => (
          <PaletteFieldItem
            key={f.id}
            field={f}
            typeLabel={typeLabels[f.fieldType] ?? f.fieldType}
            onAdd={() => onAdd(f.id)}
          />
        ))}
        {!filtered.length ? (
          <li className="px-2 py-6 text-center text-sm text-slate-500">No fields match your search.</li>
        ) : null}
      </ul>
    </Card>
  );
}