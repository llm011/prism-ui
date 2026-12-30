import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';
import { usePrismMessages } from './i18n.js';

export type PaginationSize = 'sm' | 'md';

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Current 1-indexed page number (page-number mode). */
  page?: number;
  /** Total number of pages (page-number mode). Takes precedence over `total` / `pageSize`. */
  totalPages?: number;
  /** Total number of items across all pages (used with `pageSize` when `totalPages` is omitted). */
  total?: number;
  /** Items per page (used with `total` when `totalPages` is omitted, default `20`). */
  pageSize?: number;
  /** Called when the user selects a new page in page-number mode. */
  onPageChange?: (page: number) => void;
  /** Number of sibling pages displayed on each side of the current page (default `1`). */
  siblingCount?: number;
  /** Number of boundary pages pinned at the start and end (default `1`). */
  boundaryCount?: number;
  /** Cursor / prev-next mode: whether a previous page is available. */
  hasPrev?: boolean;
  /** Cursor / prev-next mode: whether a next page is available. */
  hasNext?: boolean;
  /** Cursor / prev-next mode callback when clicking Previous. */
  onPrev?: () => void;
  /** Cursor / prev-next mode callback when clicking Next. */
  onNext?: () => void;
  /** Optional range or total summary slot rendered alongside the controls. */
  summary?: ReactNode;
  /** Automatically display an item range summary when `total` and `pageSize` are provided. */
  showSummary?: boolean;
  /** Disable all pagination controls. */
  disabled?: boolean;
  /** Control density: `'sm'` or `'md'` (default `'md'`). */
  size?: PaginationSize;
  /** Text / node for the Previous button (defaults to active i18n `pagination.previous`). */
  prevLabel?: ReactNode;
  /** Text / node for the Next button (defaults to active i18n `pagination.next`). */
  nextLabel?: ReactNode;
  /** Accessible name for the `<nav>` landmark (defaults to active i18n `pagination.ariaLabel`). */
  'aria-label'?: string;
}

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

function range(start: number, end: number): number[] {
  const out: number[] = [];
  for (let i = start; i <= end; i += 1) out.push(i);
  return out;
}

function buildPageItems(
  currentPage: number,
  totalPages: number,
  siblingCount: number,
  boundaryCount: number,
): PageToken[] {
  if (totalPages <= 0) return [];
  const startPages = range(1, Math.min(boundaryCount, totalPages));
  const endPages = range(Math.max(totalPages - boundaryCount + 1, boundaryCount + 1), totalPages);

  if (boundaryCount === 0) {
    const start = Math.max(1, Math.min(currentPage - siblingCount, totalPages - siblingCount * 2));
    const end = Math.min(totalPages, Math.max(currentPage + siblingCount, siblingCount * 2 + 1));
    const items: PageToken[] = [];
    if (start > 1) items.push('ellipsis-start');
    items.push(...range(start, end));
    if (end < totalPages) items.push('ellipsis-end');
    return items;
  }

  const siblingsStart = Math.max(
    Math.min(currentPage - siblingCount, totalPages - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2,
  );
  const siblingsEnd = Math.min(
    Math.max(currentPage + siblingCount, boundaryCount + siblingCount * 2 + 2),
    endPages.length > 0 ? endPages[0]! - 2 : totalPages - 1,
  );

  const items: PageToken[] = [...startPages];

  if (siblingsStart > boundaryCount + 2) {
    items.push('ellipsis-start');
  } else if (boundaryCount + 1 < totalPages - boundaryCount) {
    items.push(boundaryCount + 1);
  }

  items.push(...range(siblingsStart, siblingsEnd));

  if (siblingsEnd < totalPages - boundaryCount - 1) {
    items.push('ellipsis-end');
  } else if (totalPages - boundaryCount > boundaryCount) {
    items.push(totalPages - boundaryCount);
  }

  items.push(...endPages);

  // Deduplicate adjacent or overlapping boundary numbers on small page counts.
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = String(item);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/**
 * Accessible pagination bar supporting both numbered pages (with ellipsis) and
 * cursor-based Previous / Next navigation.
 */
export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  {
    page = 1,
    totalPages: totalPagesProp,
    total,
    pageSize = 20,
    onPageChange,
    siblingCount = 1,
    boundaryCount = 1,
    hasPrev: hasPrevProp,
    hasNext: hasNextProp,
    onPrev,
    onNext,
    summary,
    showSummary = false,
    disabled = false,
    size = 'md',
    prevLabel,
    nextLabel,
    'aria-label': ariaLabel,
    className,
    ...props
  },
  ref,
) {
  const messages = usePrismMessages();
  const safeTotal = total != null && Number.isFinite(total) ? Math.max(0, Math.floor(total)) : undefined;
  const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? Math.floor(pageSize) : 20;
  const rawTotalPages =
    totalPagesProp != null && Number.isFinite(totalPagesProp)
      ? Math.max(1, Math.floor(totalPagesProp))
      : safeTotal != null
        ? Math.max(1, Math.ceil(safeTotal / safePageSize))
        : undefined;

  const isNumberedMode = rawTotalPages != null;
  const computedTotalPages = rawTotalPages ?? 1;
  const normalizedPage = Number.isFinite(page) ? Math.floor(page) : 1;
  const safePage = isNumberedMode ? Math.min(Math.max(1, normalizedPage), computedTotalPages) : normalizedPage;

  const canPrev = isNumberedMode ? safePage > 1 : Boolean(hasPrevProp);
  const canNext = isNumberedMode ? safePage < computedTotalPages : Boolean(hasNextProp);

  const handlePrev = () => {
    if (disabled || !canPrev) return;
    if (isNumberedMode) onPageChange?.(safePage - 1);
    onPrev?.();
  };

  const handleNext = () => {
    if (disabled || !canNext) return;
    if (isNumberedMode) onPageChange?.(safePage + 1);
    onNext?.();
  };

  const handlePage = (target: number) => {
    if (disabled || target === safePage) return;
    onPageChange?.(target);
  };

  const safeSiblingCount = Number.isFinite(siblingCount) ? Math.max(0, Math.floor(siblingCount)) : 1;
  const safeBoundaryCount = Number.isFinite(boundaryCount) ? Math.max(0, Math.floor(boundaryCount)) : 1;
  const items = isNumberedMode
    ? buildPageItems(safePage, computedTotalPages, safeSiblingCount, safeBoundaryCount)
    : [];

  let resolvedSummary: ReactNode = summary;
  if (resolvedSummary == null && showSummary && safeTotal != null) {
    if (safeTotal === 0) {
      resolvedSummary = messages.pagination.emptySummary;
    } else {
      const start = (safePage - 1) * safePageSize + 1;
      const end = Math.min(safePage * safePageSize, safeTotal);
      resolvedSummary = messages.pagination.rangeSummary(start, end, safeTotal);
    }
  }

  return (
    <nav
      {...props}
      ref={ref}
      aria-label={ariaLabel ?? messages.pagination.ariaLabel}
      className={cx('prism-pagination', 'prism-root', className)}
      data-size={size}
      data-mode={isNumberedMode ? 'pages' : 'cursor'}
      data-disabled={disabled || undefined}
    >
      {resolvedSummary != null && (
        <span className="prism-pagination__summary">{resolvedSummary}</span>
      )}
      <div className="prism-pagination__controls">
        <button
          type="button"
          className="prism-button prism-pagination__prev"
          data-size={size === 'sm' ? 'sm' : undefined}
          disabled={disabled || !canPrev}
          aria-label={messages.pagination.previousPage}
          onClick={handlePrev}
        >
          {prevLabel ?? messages.pagination.previous}
        </button>

        {isNumberedMode && (
          <ul className="prism-pagination__list">
            {items.map((item) => {
              if (item === 'ellipsis-start' || item === 'ellipsis-end') {
                return (
                  <li key={item} className="prism-pagination__ellipsis" aria-hidden="true">
                    …
                  </li>
                );
              }
              const isCurrent = item === safePage;
              return (
                <li key={item} className="prism-pagination__item">
                  <button
                    type="button"
                    className={cx('prism-button', 'prism-pagination__page', isCurrent && 'is-current')}
                    data-size={size === 'sm' ? 'sm' : undefined}
                    data-current={isCurrent || undefined}
                    aria-current={isCurrent ? 'page' : undefined}
                    aria-label={messages.pagination.pageLabel(item)}
                    disabled={disabled}
                    onClick={() => handlePage(item)}
                  >
                    {item}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <button
          type="button"
          className="prism-button prism-pagination__next"
          data-size={size === 'sm' ? 'sm' : undefined}
          disabled={disabled || !canNext}
          aria-label={messages.pagination.nextPage}
          onClick={handleNext}
        >
          {nextLabel ?? messages.pagination.next}
        </button>
      </div>
    </nav>
  );
});
