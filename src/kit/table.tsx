import {
  forwardRef,
  useMemo,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
} from 'react';
import { Checkbox as BaseCheckbox } from '@base-ui/react/checkbox';
import { usePrismMessages } from './i18n.js';

/* -------------------------------------------------------------------------- */
/* Shared types                                                               */
/* -------------------------------------------------------------------------- */

export type TableSize = 'default' | 'compact';
/** Which cell dividers to draw: horizontal rows (default), a full grid, or none. */
export type TableDividers = 'rows' | 'grid' | 'none';
export type TableAlign = 'left' | 'center' | 'right';
export type TableSortDirection = 'asc' | 'desc';
/** `false` means "not sorted"; `null` is accepted as a plain alias for it. */
export type TableSortDirectionValue = TableSortDirection | false | null;
export interface TableSortState {
  key: string;
  direction: TableSortDirection;
}
/** A row is either a plain record or any value with a `rowKey(row, index)` helper. */
export type TableRowData = Record<string, unknown> | object;

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');
const toWidth = (width: string | number | undefined): string | undefined =>
  typeof width === 'number' ? `${width}px` : width;
const toDirection = (value: TableSortDirectionValue | undefined): TableSortDirection | undefined => (value === 'asc' || value === 'desc' ? value : undefined);

/* -------------------------------------------------------------------------- */
/* Compound primitives                                                        */
/* -------------------------------------------------------------------------- */

export interface TableProps extends HTMLAttributes<HTMLDivElement> {
  /** Row density. `compact` keeps rows at 28–30px for log-style screens. */
  size?: TableSize;
  /** Keep the header pinned while the table body scrolls vertically. */
  stickyHeader?: boolean;
  /** Alternate row tint. */
  zebra?: boolean;
  /** Highlight the hovered row (default true). */
  hover?: boolean;
  /** Cell dividers: 'rows' (default) draws horizontal rules, 'grid' adds vertical ones, 'none' removes them. */
  dividers?: TableDividers;
  /** Draw skeleton rows and block interaction while the data loads. */
  loading?: boolean;
  /**
   * Empty-state content rendered beneath the table when not loading.
   * For compound `<Table>`, pass `empty` conditionally when your rows array is
   * empty (for example `empty={rows.length === 0 ? 'No rows.' : undefined}`),
   * because `<Table>` does not inspect its children. `DataTable` handles this
   * automatically inside a spanning table cell.
   */
  empty?: ReactNode;
  /** Caption rendered above the table as an accessible name. */
  caption?: ReactNode;
  /** Add the refraction hairline on the container (default true). */
  edge?: boolean;
  /** Attributes applied to the inner `<table>` element. */
  tableProps?: HTMLAttributes<HTMLTableElement>;
  /** Column count used by the loading skeleton (default 3). */
  skeletonCols?: number;
}

type TableSectionProps = HTMLAttributes<HTMLTableSectionElement>;

const TableHeader = forwardRef<HTMLTableSectionElement, TableSectionProps>(function TableHeader({ className, ...props }, ref) {
  return <thead {...props} ref={ref} className={cx('prism-table__head', className)} />;
});

const TableBody = forwardRef<HTMLTableSectionElement, TableSectionProps>(function TableBody({ className, ...props }, ref) {
  return <tbody {...props} ref={ref} className={cx('prism-table__body', className)} />;
});

const TableFooter = forwardRef<HTMLTableSectionElement, TableSectionProps>(function TableFooter({ className, ...props }, ref) {
  return <tfoot {...props} ref={ref} className={cx('prism-table__foot', className)} />;
});

export interface TableRowProps extends Omit<HTMLAttributes<HTMLTableRowElement>, 'onClick'> {
  /** Highlight the row as selected. */
  selected?: boolean;
  /** Row click. Also set `clickable` when the row must be a keyboard target. */
  onClick?: (event: MouseEvent<HTMLTableRowElement>) => void;
}

const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(function TableRow({ className, selected, onClick, onKeyDown, tabIndex, ...props }, ref) {
  const interactive = onClick != null;
  const handleKeyDown = (event: KeyboardEvent<HTMLTableRowElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented || onClick == null) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      (event.currentTarget as HTMLElement).click();
    }
  };
  return (
    <tr
      {...props}
      ref={ref}
      className={cx('prism-table__row', selected ? 'is-selected' : undefined, interactive ? 'is-clickable' : undefined, className)}
      data-selected={selected || undefined}
      aria-selected={selected || undefined}
      tabIndex={interactive ? (tabIndex ?? 0) : tabIndex}
      onClick={onClick}
      onKeyDown={interactive ? handleKeyDown : onKeyDown}
    />
  );
});

export interface TableHeadProps extends Omit<ThHTMLAttributes<HTMLTableCellElement>, 'onClick' | 'align'> {
  /** Render a sort button and reflect `aria-sort`. */
  sortable?: boolean;
  /** Current sort direction; `false` (default) means unsorted. */
  sortDirection?: TableSortDirectionValue;
  /** Toggle the column's sort direction. */
  onSortChange?: () => void;
  align?: TableAlign;
  width?: string | number;
  /** Hide the column on narrow screens. */
  hideBelow?: 'sm' | 'md' | 'lg';
  /** Make the header clickable even when not sortable. */
  onClick?: (event: MouseEvent<HTMLTableCellElement>) => void;
}

const TableHeadCell = forwardRef<HTMLTableCellElement, TableHeadProps>(function TableHeadCell(
  { className, sortable, sortDirection, onSortChange, align, width, hideBelow, scope, children, style, onClick, ...props },
  ref,
) {
  const messages = usePrismMessages();
  const direction = toDirection(sortDirection);
  const cellStyle: CSSProperties = { textAlign: align, width: toWidth(width), ...style };
  const sortHandler = sortable ? () => onSortChange?.() : undefined;
  return (
    <th
      {...props}
      ref={ref}
      scope={scope ?? 'col'}
      className={cx(
        'prism-table__th',
        sortable ? 'is-sortable' : undefined,
        direction ? `is-${direction}` : undefined,
        hideBelow ? `prism-table__col--hide-${hideBelow}` : undefined,
        className,
      )}
      style={cellStyle}
      data-align={align}
      data-hide-below={hideBelow || undefined}
      aria-sort={sortable ? (direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none') : undefined}
      onClick={onClick}
    >
      {sortable ? (
        <button type="button" className="prism-table__sort" title={messages.table.sort} onClick={sortHandler}>
          <span className="prism-table__sort-label">{children}</span>
          <span className="prism-table__sort-icon" aria-hidden="true" data-direction={direction ?? 'none'}>
            <svg viewBox="0 0 16 16" width="12" height="12" focusable="false">
              <path className="prism-table__sort-up" d="M8 3.2 12 7.6H4Z" />
              <path className="prism-table__sort-down" d="M8 12.8 4 8.4h8Z" />
            </svg>
          </span>
        </button>
      ) : children}
    </th>
  );
});

export interface TableCellProps extends Omit<TdHTMLAttributes<HTMLTableCellElement>, 'align'> {
  align?: TableAlign;
  /** Hide the cell on narrow screens (matches `TableHead.hideBelow`). */
  hideBelow?: 'sm' | 'md' | 'lg';
}

const TableCell = forwardRef<HTMLTableCellElement, TableCellProps>(function TableCell(
  { className, align, hideBelow, style, ...props },
  ref,
) {
  return (
    <td
      {...props}
      ref={ref}
      className={cx('prism-table__td', hideBelow ? `prism-table__col--hide-${hideBelow}` : undefined, className)}
      style={{ textAlign: align, ...style }}
      data-align={align}
      data-hide-below={hideBelow || undefined}
    />
  );
});

/** Loading placeholder for the compound <Table>: a header bar plus skeleton rows. */
function TableSkeletonRows({ colCount = 3 }: { colCount?: number }) {
  const cells = Array.from({ length: Math.max(1, colCount) });
  return (
    <>
      <thead className="prism-table__head">
        <tr className="prism-table__row prism-table__row--header">
          {cells.map((_, index) => (
            <th key={index} scope="col" className="prism-table__th"><span className="prism-table__skeleton" /></th>
          ))}
        </tr>
      </thead>
      <tbody className="prism-table__body">
        {Array.from({ length: 4 }).map((_, rowIndex) => (
          <tr key={`skeleton-${rowIndex}`} className="prism-table__row prism-table__row--skeleton" aria-hidden="true">
            {cells.map((_, index) => (
              <td key={index} className="prism-table__td"><span className="prism-table__skeleton" /></td>
            ))}
          </tr>
        ))}
      </tbody>
    </>
  );
}

/** Accessible table primitives. Plain HTML uses the same `.prism-table__*` classes. */
export const Table = Object.assign(
  forwardRef<HTMLDivElement, TableProps>(function TableRoot(
    { className, size = 'default', stickyHeader, zebra, hover = true, dividers = 'rows', loading, empty, caption, edge = true, tableProps, skeletonCols, children, ...props },
    ref,
  ) {
    const { className: tableClassName, ...restTableProps } = tableProps ?? {};
    return (
      <div
        {...props}
        ref={ref}
        className={cx(
          'prism-table',
          'prism-root',
          edge ? 'prism-edge' : undefined,
          stickyHeader ? 'is-sticky' : undefined,
          zebra ? 'is-zebra' : undefined,
          hover ? 'is-hover' : undefined,
          loading ? 'is-loading' : undefined,
          className,
        )}
        data-size={size}
        data-sticky={stickyHeader || undefined}
        data-zebra={zebra || undefined}
        data-hover={hover || undefined}
        data-dividers={dividers}
        data-loading={loading || undefined}
        aria-busy={loading || undefined}
      >
        {caption != null && <div className="prism-table__caption">{caption}</div>}
        <div className="prism-table__scroll">
          <table {...restTableProps} className={cx('prism-table__table', tableClassName)}>
            {loading ? <TableSkeletonRows colCount={skeletonCols} /> : children}
          </table>
          {!loading && empty != null && (
            <div className="prism-table__empty-cell prism-table__empty" role="status">
              {empty}
            </div>
          )}
        </div>
      </div>
    );
  }),
  {
    Header: TableHeader,
    Body: TableBody,
    Footer: TableFooter,
    Row: TableRow,
    Head: TableHeadCell,
    Cell: TableCell,
  },
);

/* -------------------------------------------------------------------------- */
/* DataTable                                                                  */
/* -------------------------------------------------------------------------- */

export interface DataTableColumn<T extends TableRowData = Record<string, unknown>> {
  /** Stable column id; used as the sort key. */
  key: string;
  header: ReactNode;
  /** Value reader for sorting and default rendering. */
  accessor?: (row: T) => unknown;
  /** Custom cell renderer. */
  render?: (row: T, index: number) => ReactNode;
  sortable?: boolean;
  /** Custom sort comparator for this column (overrides the built-in type-aware compare). */
  compare?: (a: unknown, b: unknown) => number;
  align?: TableAlign;
  width?: string | number;
  /** Stick this column to the left edge (useful with horizontal scrolling). */
  sticky?: boolean;
  hideBelow?: 'sm' | 'md' | 'lg';
}

export interface DataTableSelection<T extends TableRowData = Record<string, unknown>> {
  /** Checkbox in the header: select all visible rows. */
  selectAll?: boolean;
  /** Hide the checkbox column. */
  hide?: boolean;
  /** Accessible label for a row checkbox. */
  rowLabel?: (row: T, index: number) => string;
  /** Accessible label for the select-all checkbox. */
  selectAllLabel?: string;
}

export interface DataTableProps<T extends TableRowData = Record<string, unknown>> extends Omit<TableProps, 'children' | 'onChange'> {
  columns: Array<DataTableColumn<T>>;
  rows?: T[];
  /** Alias for `rows`. */
  data?: T[];
  /** Stable row identity. Defaults to `row.id`, then the index. */
  rowKey?: (row: T, index: number) => string | number;
  /** Controlled sort. Pass together with `onSortChange`. */
  sort?: TableSortState | null;
  /** Initial sort when uncontrolled. */
  defaultSort?: TableSortState | null;
  onSortChange?: (next: TableSortState | null) => void;
  /** Show a checkbox column. */
  selectable?: boolean;
  /** Controlled selected keys. */
  selectedKeys?: Array<string | number>;
  /** Initial selected keys when uncontrolled. */
  defaultSelectedKeys?: Array<string | number>;
  onSelectionChange?: (keys: Array<string | number>) => void;
  /** Fine-tune or disable the checkbox column. */
  selection?: DataTableSelection<T>;
  /** Row callback; rows become keyboard targets. */
  onRowClick?: (row: T, index: number) => void;
  /** Highlight the row. */
  isRowSelected?: (row: T, index: number) => boolean;
  /** Extra attributes for each `<tr>`. */
  rowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement>;
}

function isEmptyValue(value: unknown): boolean {
  return value == null || value === '';
}

/** Largest decimal precision found in a string, so `1.10` sorts after `1.02`. */
function decimalPrecision(text: string): number {
  const match = /\.(\d+)/.exec(text);
  return match ? match[1]!.length : 0;
}

function compareNumbers(a: unknown, b: unknown): number | null {
  if (typeof a === 'number' && typeof b === 'number') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'string' && typeof b === 'string' && /^-?\d+(\.\d+)?$/.test(a.trim()) && /^-?\d+(\.\d+)?$/.test(b.trim())) {
    const na = Number(a);
    const nb = Number(b);
    if (Number.isFinite(na) && Number.isFinite(nb)) {
      // Equal by value: keep the more precise literal last (1.10 after 1.02).
      if (na === nb) return decimalPrecision(a) - decimalPrecision(b);
      return na < nb ? -1 : 1;
    }
  }
  return null;
}

/** Type-aware fallback comparator: numbers, numeric strings, dates, strings, then empty values. */
function defaultSort(a: unknown, b: unknown): number {
  const aEmpty = isEmptyValue(a);
  const bEmpty = isEmptyValue(b);
  if (aEmpty && bEmpty) return 0;
  // Empty values sort last regardless of direction.
  if (aEmpty) return 1;
  if (bEmpty) return -1;
  if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
  const numeric = compareNumbers(a, b);
  if (numeric != null) return numeric;
  if (typeof a === 'boolean' && typeof b === 'boolean') return Number(a) - Number(b);
  const sa = String(a).toLowerCase();
  const sb = String(b).toLowerCase();
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

/** Cycle asc → desc → none, matching shadcn / TanStack table defaults. */
function nextSort(current: TableSortState | null, key: string, sortable: boolean): TableSortState | null {
  if (!sortable) return null;
  if (current && current.key === key) {
    return current.direction === 'asc' ? { key, direction: 'desc' } : null;
  }
  return { key, direction: 'asc' };
}

export function DataTable<T extends TableRowData = Record<string, unknown>>({
  columns,
  rows,
  data,
  rowKey,
  sort,
  defaultSort: defaultSortProp,
  onSortChange,
  selectable,
  selectedKeys: selectedKeysProp,
  defaultSelectedKeys,
  onSelectionChange,
  selection,
  onRowClick,
  isRowSelected,
  rowProps,
  size = 'default',
  stickyHeader,
  zebra,
  hover = true,
  dividers = 'rows',
  loading,
  empty,
  caption,
  edge = true,
  className,
  ...rest
}: DataTableProps<T>) {
  const messages = usePrismMessages();
  const resolvedEmpty = empty === undefined ? messages.table.empty : empty;
  const items = rows ?? data ?? [];
  const [sortState, setSortState] = useState<TableSortState | null>(() => {
    if (defaultSortProp === null) return null;
    if (defaultSortProp?.key) return defaultSortProp;
    return null;
  });
  const activeSort = sort !== undefined ? sort ?? null : sortState;

  const [selected, setSelected] = useState<Array<string | number>>(() => defaultSelectedKeys ?? []);
  const controlledSelection = selectedKeysProp !== undefined;
  const selectedArray = controlledSelection ? (selectedKeysProp ?? []) : selected;
  const selectedSet = useMemo(() => new Set(selectedArray.map((key) => String(key))), [selectedArray]);

  const keyFor = (row: T, index: number): string | number => {
    if (rowKey) return rowKey(row, index);
    const candidate = (row as { id?: unknown }).id;
    if (candidate != null) return candidate as string | number;
    return index;
  };

  const sortedRows = useMemo(() => {
    if (!activeSort) return items.map((row, index) => ({ row, index }));
    const column = columns.find((c) => c.key === activeSort.key);
    if (!column) return items.map((row, index) => ({ row, index }));
    const compare = column.compare ?? defaultSort;
    const valueOf = (row: T) => (column.accessor ? column.accessor(row) : (row as Record<string, unknown>)[column.key]);
    const dir = activeSort.direction === 'desc' ? -1 : 1;
    const decorated = items.map((row, index) => ({ row, index, value: valueOf(row) }));
    decorated.sort((a, b) => {
      const aEmpty = isEmptyValue(a.value);
      const bEmpty = isEmptyValue(b.value);
      // Empty values stay last in both directions.
      if (aEmpty && !bEmpty) return 1;
      if (!aEmpty && bEmpty) return -1;
      const result = compare(a.value, b.value) * dir;
      return result !== 0 ? result : a.index - b.index;
    });
    return decorated;
  }, [items, columns, activeSort]);

  const showCheckbox = selectable === true && !selection?.hide;
  const showSelectAll = showCheckbox && selection?.selectAll !== false;

  const toggleSort = (column: DataTableColumn<T>) => {
    const next = nextSort(activeSort, column.key, column.sortable === true);
    if (sort === undefined) setSortState(next);
    onSortChange?.(next);
  };

  const emitSelection = (nextKeys: Array<string | number>) => {
    if (!controlledSelection) setSelected(nextKeys);
    onSelectionChange?.(nextKeys);
  };

  // `sortedRows` already depends on the items; include `rowKey` so a new key
  // function re-derives the visible keys. `keyFor` itself is recreated on every
  // render, so it is intentionally not a dependency.
  const selectableKeys = useMemo(
    () => sortedRows.map(({ row, index }) => (rowKey ? rowKey(row, index) : ((row as { id?: unknown }).id ?? index) as string | number)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sortedRows, rowKey],
  );
  const selectedVisibleCount = selectableKeys.filter((key) => selectedSet.has(String(key))).length;
  const allSelected = selectableKeys.length > 0 && selectedVisibleCount === selectableKeys.length;
  const someSelected = selectedVisibleCount > 0 && !allSelected;

  const toggleAll = () => {
    const visible = new Set(selectableKeys.map((key) => String(key)));
    if (allSelected) {
      emitSelection(selectedArray.filter((key) => !visible.has(String(key))));
    } else {
      const next = [...selectedArray];
      for (const key of selectableKeys) {
        if (!next.some((existing) => String(existing) === String(key))) next.push(key);
      }
      emitSelection(next);
    }
  };

  const toggleRow = (row: T, index: number) => {
    const key = keyFor(row, index);
    const stringKey = String(key);
    const exists = selectedArray.some((existing) => String(existing) === stringKey);
    emitSelection(exists ? selectedArray.filter((existing) => String(existing) !== stringKey) : [...selectedArray, key]);
  };

  /** Checkbox state: only the selection keys count, so the header checkbox stays in sync. */
  const isChecked = (row: T, index: number): boolean => selectedSet.has(String(keyFor(row, index)));
  /** Row highlight: the selection keys plus an optional external highlight. */
  const isSelected = (row: T, index: number): boolean => {
    if (isChecked(row, index)) return true;
    return isRowSelected?.(row, index) ?? false;
  };

  const showEmpty = !loading && items.length === 0;
  const colCount = columns.length + (showCheckbox ? 1 : 0);

  return (
    <Table
      {...rest}
      className={className}
      size={size}
      stickyHeader={stickyHeader}
      zebra={zebra}
      hover={hover}
      dividers={dividers}
      edge={edge}
      caption={caption}
      loading={loading}
      skeletonCols={columns.length + (showCheckbox ? 1 : 0)}
    >
      <Table.Header>
        <Table.Row className="prism-table__row--header">
          {showCheckbox && (
            <Table.Head className="prism-table__select-cell" width={size === 'compact' ? 34 : 40}>
              {showSelectAll && (
                <BaseCheckbox.Root
                  aria-label={selection?.selectAllLabel ?? messages.table.selectAll}
                  checked={allSelected}
                  indeterminate={someSelected}
                  disabled={loading || selectableKeys.length === 0}
                  onCheckedChange={toggleAll}
                  className="prism-checkbox-root prism-table__checkbox"
                >
                  <BaseCheckbox.Indicator className="prism-checkbox-indicator">✓</BaseCheckbox.Indicator>
                </BaseCheckbox.Root>
              )}
            </Table.Head>
          )}
          {columns.map((column) => {
            const direction = activeSort && activeSort.key === column.key ? activeSort.direction : false;
            return (
              <Table.Head
                key={column.key}
                sortable={column.sortable === true}
                sortDirection={direction}
                onSortChange={column.sortable ? () => toggleSort(column) : undefined}
                align={column.align}
                width={column.width}
                hideBelow={column.hideBelow}
                className={column.sticky ? 'prism-table__col--sticky' : undefined}
              >
                {column.header}
              </Table.Head>
            );
          })}
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {loading
          ? Array.from({ length: Math.min(Math.max(items.length, 3), 8) }).map((_, rowIndex) => (
              <Table.Row key={`skeleton-${rowIndex}`} className="prism-table__row--skeleton" aria-hidden="true">
                {showCheckbox && (
                  <Table.Cell className="prism-table__select-cell">
                    <span className="prism-table__skeleton prism-table__skeleton--box" />
                  </Table.Cell>
                )}
                {columns.map((column) => (
                  <Table.Cell key={column.key} hideBelow={column.hideBelow}>
                    <span className="prism-table__skeleton" />
                  </Table.Cell>
                ))}
              </Table.Row>
            ))
          : sortedRows.map(({ row, index }) => {
              const key = keyFor(row, index);
              const selectedRow = isSelected(row, index);
              const checkedRow = isChecked(row, index);
              return (
                <Table.Row
                  key={String(key)}
                  selected={selectedRow}
                  onClick={onRowClick ? (event) => {
                    // A click on a checkbox or button inside the row keeps its own action.
                    const target = event.target as HTMLElement | null;
                    if (target?.closest('button, a, input, [role="checkbox"]')) return;
                    onRowClick(row, index);
                  } : undefined}
                  {...(rowProps?.(row, index) ?? {})}
                >
                  {showCheckbox && (
                    <Table.Cell className="prism-table__select-cell">
                      <BaseCheckbox.Root
                        aria-label={selection?.rowLabel?.(row, index) ?? messages.table.selectRow(index + 1)}
                        checked={checkedRow}
                        disabled={loading}
                        onCheckedChange={() => toggleRow(row, index)}
                        className="prism-checkbox-root prism-table__checkbox"
                      >
                        <BaseCheckbox.Indicator className="prism-checkbox-indicator">✓</BaseCheckbox.Indicator>
                      </BaseCheckbox.Root>
                    </Table.Cell>
                  )}
                  {columns.map((column) => {
                    const value = column.accessor ? column.accessor(row) : (row as Record<string, unknown>)[column.key];
                    return (
                      <Table.Cell
                        key={column.key}
                        align={column.align}
                        hideBelow={column.hideBelow}
                        className={column.sticky ? 'prism-table__col--sticky' : undefined}
                      >
                        {column.render ? column.render(row, index) : formatCell(value, messages.common.yes, messages.common.no)}
                      </Table.Cell>
                    );
                  })}
                </Table.Row>
              );
            })}
      </Table.Body>
      {showEmpty && (
        <Table.Body>
          <Table.Row>
            <Table.Cell colSpan={colCount} className="prism-table__empty-cell">
              {resolvedEmpty}
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      )}
    </Table>
  );
}

function formatCell(value: unknown, yesLabel: string, noLabel: string): ReactNode {
  if (value == null) return '';
  if (value instanceof Date) return value.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  if (typeof value === 'boolean') return value ? yesLabel : noLabel;
  return String(value);
}
