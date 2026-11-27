export const PALETTE_PREFIX = 'palette:';
export const COLUMN_PREFIX = 'column:';

export function paletteDndId(customFieldId: string): string {
  return `${PALETTE_PREFIX}${customFieldId}`;
}

export function parsePaletteDndId(id: string): string | null {
  return id.startsWith(PALETTE_PREFIX) ? id.slice(PALETTE_PREFIX.length) : null;
}

export function columnDndId(sectionId: string, columnIndex: number): string {
  return `${COLUMN_PREFIX}${sectionId}:${columnIndex}`;
}

export function parseColumnDndId(id: string): { sectionId: string; columnIndex: number } | null {
  if (!id.startsWith(COLUMN_PREFIX)) return null;
  const rest = id.slice(COLUMN_PREFIX.length);
  const colon = rest.lastIndexOf(':');
  if (colon < 0) return null;
  const sectionId = rest.slice(0, colon);
  const columnIndex = Number(rest.slice(colon + 1));
  if (!sectionId || Number.isNaN(columnIndex)) return null;
  return { sectionId, columnIndex };
}

export function resolveDropColumn(
  overId: string,
  fields: { id: string; sectionId: string; columnIndex: number }[],
): { sectionId: string; columnIndex: number; beforePlacementId?: string } | null {
  const col = parseColumnDndId(overId);
  if (col) return col;

  const placement = fields.find((f) => f.id === overId);
  if (placement) {
    return {
      sectionId: placement.sectionId,
      columnIndex: placement.columnIndex,
      beforePlacementId: placement.id,
    };
  }
  return null;
}