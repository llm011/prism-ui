import { createRoot, type Root } from 'react-dom/client';
import { useState } from 'react';
import { Badge, type BadgeVariant } from '../kit/badge.js';
import { DataTable, type DataTableColumn, type TableSortState } from '../kit/table.js';
import { I18nProvider, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export type BrowserTableRow = Record<string, unknown>;
export type BrowserTableSortDirection = 'asc' | 'desc';

export interface BrowserTableOptions {
  /** Column definitions; order is the display order. */
  columns: BrowserTableColumn[];
  rows?: BrowserTableRow[];
  /** Alias for `rows`. */
  data?: BrowserTableRow[];
  /** Accessible caption above the table. */
  caption?: string;
  /** `compact` renders 28px rows for log-style screens. */
  size?: 'default' | 'compact';
  stickyHeader?: boolean;
  zebra?: boolean;
  hover?: boolean;
  /** Cell dividers: 'rows' (default) horizontal rules, 'grid' adds vertical ones, 'none' removes them. */
  dividers?: 'rows' | 'grid' | 'none';
  loading?: boolean;
  /** Text shown when `rows` is empty. */
  empty?: string;
  edge?: boolean;
  /** Sortable by default for every column that does not set `sortable` explicitly. */
  sortable?: boolean;
  selectable?: boolean;
  /** Initial sort when uncontrolled. */
  defaultSort?: BrowserTableSortState | null;
  /** Controlled sort; pass with `onSortChange` and push back through `update()`. */
  sort?: BrowserTableSortState | null;
  onSortChange?: (sort: BrowserTableSortState | null) => void;
  selectedKeys?: Array<string | number>;
  defaultSelectedKeys?: Array<string | number>;
  onSelectionChange?: (keys: Array<string | number>) => void;
  onRowClick?: (row: BrowserTableRow, index: number) => void;
  /** Optional locale override for built-in table labels and empty text. */
  locale?: PrismLocale;
  /** Optional partial message overrides for built-in table labels. */
  messages?: PartialPrismMessages;
}

export interface BrowserTableSortState {
  key: string;
  direction: BrowserTableSortDirection;
}

export interface BrowserTableColumn {
  key: string;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  width?: string | number;
  sticky?: boolean;
  hideBelow?: 'sm' | 'md' | 'lg';
  /** Render the cell as a Prism Badge; `statusMap` maps a raw value to a variant. */
  type?: 'text' | 'badge';
  /** For `type: 'badge'`: value → variant. Unmapped values fall back to `secondary`. */
  statusMap?: Record<string, BadgeVariant>;
  /** For `type: 'badge'`: optional text override per raw value. */
  labelMap?: Record<string, string>;
  /** Plain-text formatter; the result is rendered as text (never parsed as HTML). */
  format?: (value: unknown, row: BrowserTableRow) => string;
}

/** Returned by `mountTable`: call it to unmount; `update` pushes new options. */
export interface BrowserTableHandle {
  (): void;
  /** Update options without remounting; internal state (e.g. the active sort) is kept. */
  update(next: Partial<BrowserTableOptions>): void;
}

/** Tracks live roots so mounting a second time into the same container tears down the first. */
const activeRoots = new WeakMap<HTMLElement, () => void>();

function renderCell(column: BrowserTableColumn, value: unknown, row: BrowserTableRow) {
  const text = column.format ? column.format(value, row) : value == null ? '' : String(value);
  if (column.type === 'badge') {
    const variant = column.statusMap?.[text] ?? 'secondary';
    const label = column.labelMap?.[text] ?? text;
    return <Badge variant={variant}>{label}</Badge>;
  }
  return text;
}

/**
 * Mount a Prism DataTable into an application-owned container.
 * @param container Element that receives the table.
 * @param options Data and presentation options.
 */
export function mountTable(container: HTMLElement, options: BrowserTableOptions): BrowserTableHandle {
  // Re-mounting into the same container must not leak the previous React root.
  activeRoots.get(container)?.();

  const root: Root = createRoot(container);
  let current = options;
  let bump: (() => void) | null = null;

  function Mounted() {
    const columns: Array<DataTableColumn<BrowserTableRow>> = current.columns.map((column) => ({
      key: column.key,
      header: column.header,
      sortable: column.sortable ?? current.sortable ?? false,
      align: column.align,
      width: column.width,
      sticky: column.sticky,
      hideBelow: column.hideBelow,
      accessor: (row) => row[column.key],
      render: (row) => renderCell(column, row[column.key], row),
    }));

    const table = (
      <DataTable<BrowserTableRow>
        columns={columns}
        rows={current.rows ?? current.data ?? []}
        caption={current.caption}
        size={current.size}
        stickyHeader={current.stickyHeader}
        zebra={current.zebra}
        hover={current.hover}
        dividers={current.dividers}
        loading={current.loading}
        empty={current.empty}
        edge={current.edge}
        selectable={current.selectable}
        defaultSort={current.defaultSort as TableSortState | null | undefined}
        sort={current.sort as TableSortState | null | undefined}
        onSortChange={(next) => current.onSortChange?.(next)}
        selectedKeys={current.selectedKeys}
        defaultSelectedKeys={current.defaultSelectedKeys}
        onSelectionChange={(keys) => current.onSelectionChange?.(keys)}
        onRowClick={current.onRowClick ? (row, index) => current.onRowClick?.(row, index) : undefined}
        rowKey={(row, index) => {
          const id = row.id ?? row.key;
          return id != null ? (id as string | number) : index;
        }}
      />
    );
    return current.locale != null || current.messages != null
      ? <I18nProvider locale={current.locale} messages={current.messages}>{table}</I18nProvider>
      : table;
  }

  function Versioned() {
    const [, setTick] = useState(0);
    bump = () => setTick((tick) => tick + 1);
    return <Mounted />;
  }

  root.render(<Versioned />);

  const unmount = () => {
    if (activeRoots.get(container) === unmount) activeRoots.delete(container);
    root.unmount();
  };
  const handle = Object.assign(unmount, {
    update(next: Partial<BrowserTableOptions>) {
      current = { ...current, ...next };
      bump?.();
    },
  }) satisfies BrowserTableHandle;
  activeRoots.set(container, unmount);
  return handle;
}

/* -------------------------------------------------------------------------- */
/* enhanceTable — progressive enhancement for a real <table>                   */
/* -------------------------------------------------------------------------- */

/**
 * Options for `enhanceTable`. Besides `columns` (overrides by position),
 * `hideSource`, `observe` and `onRefresh`, every presentational option of
 * `BrowserTableOptions` is forwarded too (`size`, `stickyHeader`, `zebra`,
 * `hover`, `dividers`, `loading`, `empty`, `edge`, `sortable`, `selectable`,
 * the sort/selection callbacks and `onRowClick`).
 */
export interface EnhanceTableOptions extends Partial<Omit<BrowserTableOptions, 'columns' | 'rows' | 'data'>> {
  /** Override columns by position; when omitted the header row is read from the DOM. */
  columns?: BrowserTablePartialColumn[];
  /** Hide the source `<table>` while the Prism table is shown (default true). */
  hideSource?: boolean;
  /** Re-read the source table whenever its subtree changes (default true). */
  observe?: boolean;
  /** Callback fired after a refresh or `setRows` re-render. */
  onRefresh?: (rows: BrowserTableRow[]) => void;
}

export interface BrowserTablePartialColumn extends Partial<Omit<BrowserTableColumn, 'key' | 'header'>> {
  /** Zero-based column position in the source table. */
  index: number;
  key?: string;
  header?: string;
}

/** Returned by `enhanceTable`: `.refresh()` re-reads the DOM; `.setRows()` pushes rows; calling it restores the source table. */
export interface EnhancedTableHandle {
  (): void;
  /** Re-read the source table's headers and rows, then re-render. */
  refresh(): void;
  /** Push rows directly (the source table is left untouched). */
  setRows(rows: BrowserTableRow[]): void;
  /** The host element that owns the mounted Prism table. */
  host: HTMLElement;
  /** Rows currently rendered. */
  rows(): BrowserTableRow[];
}

interface ParsedTable {
  headers: string[];
  rows: BrowserTableRow[];
  cells: string[][];
}

function parseSourceTable(table: HTMLTableElement): ParsedTable {
  const headerRow =
    table.tHead?.rows[0] ??
    [...table.querySelectorAll('tr')].find((row) => row.querySelector('th'));
  const headers: string[] = headerRow
    ? [...headerRow.cells].map((cell) => cell.textContent?.trim() ?? '')
    : [];
  const bodyRows: HTMLTableRowElement[] = table.tBodies.length
    ? [...table.tBodies].flatMap((body) => [...body.rows])
    : [...table.querySelectorAll('tr')].filter((row) => row !== headerRow && row.querySelector('td'));
  const cells = bodyRows.map((row) => [...row.cells].map((cell) => cell.textContent?.trim() ?? ''));
  const rows = cells.map((values, rowIndex) => {
    const record: BrowserTableRow = { id: rowIndex };
    headers.forEach((header, index) => {
      const key = header || `col${index}`;
      record[key] = values[index] ?? '';
    });
    return record;
  });
  return { headers: headers.length ? headers : (cells[0] ?? []).map((_, index) => `col${index}`), rows, cells };
}

/** Parse a column attribute like `data-sortable="status:desc"` into the key. */
function readSourceColumnAttrs(table: HTMLTableElement): Array<{ sortable?: boolean }> {
  const headerRow =
    table.tHead?.rows[0] ??
    [...table.querySelectorAll('tr')].find((row) => row.querySelector('th'));
  if (!headerRow) return [];
  return [...headerRow.cells].map((cell) => ({
    sortable: cell.hasAttribute('data-sortable') || cell.getAttribute('aria-sort') != null,
  }));
}

/**
 * Enhance a native `<table>` in place: parse its headers and text rows, hide the
 * source (kept as the data source), and mount a Prism DataTable beside it.
 * Returns a handle with `.refresh()` and `.setRows()`, plus the unmount function
 * that restores the original table.
 */
export function enhanceTable(table: HTMLTableElement, options: EnhanceTableOptions = {}): EnhancedTableHandle {
  const host = document.createElement('div');
  host.className = 'prism-table-host';
  host.setAttribute('data-prism-enhanced', 'true');
  // Put the Prism host where the source table sits; keep the source in the DOM.
  table.parentNode?.insertBefore(host, table.nextSibling);
  const hideSource = options.hideSource !== false;
  const previousHidden = table.hidden;
  const previousDisplay = table.style.display;
  if (hideSource) table.hidden = true;

  let current: BrowserTableOptions | null = null;
  let currentRows: BrowserTableRow[] = [];
  let unmount: BrowserTableHandle | null = null;
  let unmountColumns: BrowserTableColumn[] | undefined;
  let destroyed = false;

  const buildColumns = (parsed: ParsedTable, attrs: Array<{ sortable?: boolean }>): BrowserTableColumn[] => {
    const overrides = new Map((options.columns ?? []).map((column) => [column.index, column]));
    return parsed.headers.map((header, index) => {
      const override: BrowserTablePartialColumn = overrides.get(index) ?? { index };
      const key = override.key ?? (header || `col${index}`);
      return {
        key,
        header: override.header ?? header,
        sortable: override.sortable ?? attrs[index]?.sortable ?? options.sortable ?? false,
        align: override.align,
        width: override.width,
        sticky: override.sticky,
        hideBelow: override.hideBelow,
        type: override.type,
        statusMap: override.statusMap,
        labelMap: override.labelMap,
        format: override.format,
      };
    });
  };

  const sameColumns = (a: BrowserTableColumn[] | undefined, b: BrowserTableColumn[]): boolean =>
    !!a && a.length === b.length && a.every((column, index) => {
      const other = b[index]!;
      return column.key === other.key
        && column.header === other.header
        && column.sortable === other.sortable
        && column.align === other.align
        && column.width === other.width
        && column.sticky === other.sticky
        && column.hideBelow === other.hideBelow
        && column.type === other.type
        && column.statusMap === other.statusMap
        && column.labelMap === other.labelMap
        && column.format === other.format;
    });

  const apply = (parsed: ParsedTable, attrs: Array<{ sortable?: boolean }>, initial = false) => {
    const columns = buildColumns(parsed, attrs);
    currentRows = parsed.rows;
    const next: BrowserTableOptions = {
      ...options,
      columns,
      rows: parsed.rows,
      // Let the caller override caption/size etc. through options; caption falls back
      // to the table's <caption> text if one exists.
      caption: options.caption ?? table.caption?.textContent?.trim() ?? undefined,
    };
    current = next;
    // When only the rows changed, push them through `update()` so the active
    // sort direction and row selection survive an innerHTML rewrite.
    if (!initial && unmount && sameColumns(unmountColumns, columns)) {
      unmount.update({ rows: parsed.rows, caption: next.caption });
      return;
    }
    unmountColumns = columns;
    if (unmount) unmount();
    unmount = mountTable(host, next);
  };

  const refresh = () => {
    if (destroyed) return;
    const parsed = parseSourceTable(table);
    apply(parsed, readSourceColumnAttrs(table));
    options.onRefresh?.(currentRows);
  };

  // First paint. If parsing or mounting throws, put the original table back —
  // a failed enhancement must never hide the page's table.
  try {
    const parsed = parseSourceTable(table);
    apply(parsed, readSourceColumnAttrs(table), true);
    options.onRefresh?.(currentRows);
  } catch (error) {
    if (hideSource) {
      table.hidden = previousHidden;
      table.style.display = previousDisplay;
    }
    host.remove();
    throw error;
  }

  let observer: MutationObserver | null = null;
  if (options.observe !== false && typeof MutationObserver !== 'undefined') {
    let scheduled = false;
    observer = new MutationObserver(() => {
      if (scheduled || destroyed) return;
      scheduled = true;
      queueMicrotask(() => {
        scheduled = false;
        if (!destroyed) refresh();
      });
    });
    observer.observe(table, { childList: true, subtree: true, characterData: true });
  }

  const enhanceUnmount = () => {
    if (destroyed) return;
    destroyed = true;
    observer?.disconnect();
    observer = null;
    unmount?.();
    unmount = null;
    host.remove();
    if (hideSource) {
      table.hidden = previousHidden;
      table.style.display = previousDisplay;
    }
  };

  const handle = Object.assign(enhanceUnmount, {
    refresh,
    setRows(rows: BrowserTableRow[]) {
      if (destroyed) return;
      currentRows = rows;
      const next: BrowserTableOptions = { ...(current as BrowserTableOptions), rows };
      current = next;
      if (!unmount) {
        unmount = mountTable(host, next);
      } else {
        unmount.update({ rows });
      }
      options.onRefresh?.(rows);
    },
    host,
    rows: () => currentRows,
  }) satisfies EnhancedTableHandle;

  return handle;
}
