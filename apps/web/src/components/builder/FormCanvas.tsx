'use client';

import { useState } from 'react';
import { buildPlacementRefById, defaultRepeatableTableConfig, FormVersionSchema } from '@wurqi/shared';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Button } from '@/components/ui/Button';
import { ConfigureIcon, IconButton, TrashSectionIcon } from '@/components/ui/IconButton';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { columnDndId } from './dnd-ids';
import { clampColumnIndex, fieldsInColumn } from '@/lib/form-layout';
import { RepeatableTableSettings } from './RepeatableTableSettings';

function SortablePlacement({
  id,
  label,
  selected,
  onSelect,
  onRemove,
  onConfigure,
}: {
  id: string;
  label: string;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onConfigure?: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };
  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'w-full rounded-lg border px-3 py-2.5 text-left text-sm transition focus-within:outline-none focus-within:ring-2 focus-within:ring-brand-500/20',
        selected
          ? 'border-brand-600 bg-brand-50 shadow-sm ring-1 ring-brand-600/30'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50',
      )}
    >
      <div className="flex items-center gap-1">
        <button
          type="button"
          className="flex min-w-0 flex-1 cursor-grab items-center justify-between gap-2 text-left active:cursor-grabbing"
          onClick={onSelect}
          {...attributes}
          {...listeners}
        >
          <span className="truncate font-medium text-slate-900">{label}</span>
          <span className="shrink-0 text-xs text-slate-400">Drag</span>
        </button>
        {onConfigure ? (
          <IconButton
            label="Configure"
            variant="muted"
            className="h-8 w-8"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onConfigure();
            }}
          >
            <ConfigureIcon />
          </IconButton>
        ) : null}
        <button
          type="button"
          className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-700"
          title="Remove from section"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          Remove
        </button>
      </div>
    </div>
  );
}

function ColumnDropZone({
  sectionId,
  columnIndex,
  columns,
  children,
}: {
  sectionId: string;
  columnIndex: number;
  columns: number;
  children: React.ReactNode;
}) {
  const id = columnDndId(sectionId, columnIndex);
  const { setNodeRef, isOver } = useDroppable({ id, data: { type: 'column', sectionId, columnIndex } });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'flex min-h-[7rem] flex-col gap-2 rounded-lg border border-dashed border-slate-200 bg-white/60 p-2 transition',
        isOver && 'border-brand-500 bg-brand-50/40 ring-2 ring-brand-500/20',
      )}
      data-column={columnIndex}
    >
      <span className="px-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
        Column {columnIndex + 1} of {columns}
      </span>
      {children}
    </div>
  );
}

export function FormCanvas({
  schema,
  selectedId,
  onSelect,
  onAddSection,
  onRemoveSection,
  onUpdateSchema,
  onRemovePlacement,
}: {
  schema: FormVersionSchema;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAddSection: () => void;
  onRemoveSection: (sectionId: string) => void;
  onUpdateSchema: (schema: FormVersionSchema) => void;
  onRemovePlacement: (placementId: string) => void;
}) {
  const canRemoveSection = schema.sections.length > 1;
  const refById = buildPlacementRefById(schema.fields);
  const [configuringId, setConfiguringId] = useState<string | null>(null);
  const configuring = schema.fields.find((field) => field.id === configuringId) ?? null;

  const openConfigure = (placementId: string) => {
    const field = schema.fields.find((item) => item.id === placementId);
    if (field && !field.table) {
      onUpdateSchema({
        ...schema,
        fields: schema.fields.map((item) =>
          item.id === placementId ? { ...item, table: defaultRepeatableTableConfig() } : item,
        ),
      });
    }
    setConfiguringId(placementId);
  };

  return (
    <Card padding="md" className="min-h-[480px]">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Form canvas</h2>
          <p className="text-xs text-slate-500">Drop fields into section columns; drag to reorder or move columns</p>
        </div>
        <Button variant="secondary" size="sm" onClick={onAddSection}>
          Add section
        </Button>
      </div>
      <div className="space-y-6">
        {schema.sections
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((section) => {
            const columns = section.layout.columns;
            return (
              <section
                key={section.id}
                className="relative rounded-xl border border-dashed border-slate-200 bg-slate-50/30 p-4 pt-5"
              >
                <IconButton
                  label="Remove section"
                  variant="muted"
                  disabled={!canRemoveSection}
                  className={cn(
                    'absolute right-2 top-2 h-8 w-8 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700',
                    !canRemoveSection && 'opacity-40',
                  )}
                  onClick={() => onRemoveSection(section.id)}
                >
                  <TrashSectionIcon />
                </IconButton>
                <div className="mb-4 grid gap-3 pr-10 sm:grid-cols-[1fr_auto]">
                  <div className="grid min-w-0 flex-1 gap-3 sm:grid-cols-[1fr_auto]">
                    <Input
                      label="Section title"
                      value={section.title}
                      onChange={(e) =>
                        onUpdateSchema({
                          ...schema,
                          sections: schema.sections.map((s) =>
                            s.id === section.id ? { ...s, title: e.target.value } : s,
                          ),
                        })
                      }
                    />
                    <Select
                      label="Columns"
                      className="sm:w-36"
                      value={section.layout.columns}
                      onChange={(e) => {
                        const nextColumns = Number(e.target.value) as 1 | 2 | 3;
                        onUpdateSchema({
                          ...schema,
                          sections: schema.sections.map((s) =>
                            s.id === section.id ? { ...s, layout: { columns: nextColumns } } : s,
                          ),
                          fields: schema.fields.map((f) =>
                            f.sectionId === section.id
                              ? {
                                  ...f,
                                  columnIndex: clampColumnIndex(f.columnIndex, nextColumns),
                                  columnSpan: Math.min(f.columnSpan, nextColumns),
                                }
                              : f,
                          ),
                        });
                      }}
                    >
                      <option value={1}>1 column</option>
                      <option value={2}>2 columns</option>
                      <option value={3}>3 columns</option>
                    </Select>
                  </div>
                </div>
                <div
                  className="grid gap-3"
                  style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: columns }, (_, columnIndex) => {
                    const items = fieldsInColumn(schema.fields, section.id, columnIndex);
                    return (
                      <ColumnDropZone
                        key={columnIndex}
                        sectionId={section.id}
                        columnIndex={columnIndex}
                        columns={columns}
                      >
                        <SortableContext items={items.map((f) => f.id)} strategy={verticalListSortingStrategy}>
                          {items.map((f) => (
                            <SortablePlacement
                              key={f.id}
                              id={f.id}
                              label={`${f.labelOverride ?? f.fieldKey}${refById.get(f.id) !== f.fieldKey ? ` (${refById.get(f.id)})` : ''}`}
                              selected={selectedId === f.id}
                              onSelect={() => onSelect(f.id)}
                              onRemove={() => onRemovePlacement(f.id)}
                              onConfigure={f.fieldType === 'repeatable_table' ? () => openConfigure(f.id) : undefined}
                            />
                          ))}
                        </SortableContext>
                        {!items.length ? (
                          <p className="flex flex-1 items-center justify-center px-2 py-4 text-center text-xs text-slate-400">
                            Drop fields here
                          </p>
                        ) : null}
                      </ColumnDropZone>
                    );
                  })}
                </div>
              </section>
            );
          })}
      </div>
      {configuring?.fieldType === 'repeatable_table' ? (
        <Modal
          title="Configure repeatable table"
          description={configuring.labelOverride || configuring.fieldKey}
          size="xl"
          onClose={() => setConfiguringId(null)}
          footer={
            <Button onClick={() => setConfiguringId(null)}>Done</Button>
          }
        >
          <RepeatableTableSettings
            table={configuring.table ?? defaultRepeatableTableConfig()}
            onChange={(table) =>
              onUpdateSchema({
                ...schema,
                fields: schema.fields.map((field) => (field.id === configuring.id ? { ...field, table } : field)),
              })
            }
          />
        </Modal>
      ) : null}
    </Card>
  );
}