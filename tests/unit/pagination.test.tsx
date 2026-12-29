import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Pagination } from '../../src/react/index.js';
import { Pagination as PaginationKit } from '../../src/kit/pagination.js';
import { mountPagination } from '../../src/browser/pagination.js';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('Pagination (React)', () => {
  it('is exported from the /react barrel', () => {
    expect(Pagination).toBe(PaginationKit);
  });

  it('renders numbered pages with ellipsis, aria-current, summary and boundary disabled states', () => {
    const onPageChange = vi.fn();
    render(
      <Pagination
        page={1}
        total={200}
        pageSize={20}
        showSummary
        onPageChange={onPageChange}
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveAttribute('data-mode', 'pages');
    expect(nav).toHaveTextContent('1–20 of 200');

    const prev = screen.getByRole('button', { name: 'Previous page' });
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(prev).toBeDisabled();
    expect(next).not.toBeDisabled();

    const current = screen.getByRole('button', { name: 'Page 1' });
    expect(current).toHaveAttribute('aria-current', 'page');
    expect(nav.querySelectorAll('.prism-pagination__ellipsis').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: 'Page 10' }));
    expect(onPageChange).toHaveBeenCalledWith(10);

    fireEvent.click(next);
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('disables Next on the last page and shows middle ellipsis window', () => {
    render(<Pagination page={5} totalPages={10} siblingCount={1} boundaryCount={1} />);

    expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page');
    expect(document.querySelectorAll('.prism-pagination__ellipsis')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Previous page' })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: 'Next page' })).not.toBeDisabled();

    cleanup();
    render(<Pagination page={10} totalPages={10} />);
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
  });

  it('supports cursor / prev-next mode with optional summary slot', () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(
      <Pagination
        hasPrev={false}
        hasNext
        onPrev={onPrev}
        onNext={onNext}
        summary="Cursor batch 1"
      />,
    );

    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav).toHaveAttribute('data-mode', 'cursor');
    expect(nav).toHaveTextContent('Cursor batch 1');

    const prev = screen.getByRole('button', { name: 'Previous page' });
    const next = screen.getByRole('button', { name: 'Next page' });
    expect(prev).toBeDisabled();
    expect(next).not.toBeDisabled();

    fireEvent.click(next);
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrev).not.toHaveBeenCalled();
  });

  it('guards NaN, negative total, zero total, and boundaryCount=0 at page 1', () => {
    const { rerender } = render(
      <Pagination page={Number.NaN} totalPages={Number.NaN} total={100} pageSize={10} showSummary />,
    );
    expect(screen.getByRole('navigation')).toHaveTextContent('1–10 of 100');
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');

    rerender(<Pagination page={1} total={-10} pageSize={10} showSummary />);
    expect(screen.getByRole('navigation')).toHaveTextContent('0 items');
    expect(screen.getByRole('navigation')).not.toHaveTextContent('-10');

    rerender(<Pagination page={1} totalPages={10} boundaryCount={0} siblingCount={1} />);
    expect(screen.getByRole('button', { name: 'Page 1' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Page 2' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Page 3' })).toBeInTheDocument();
  });
});

describe('mountPagination', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
  });

  it('mounts and calls onPageChange, then unmounts cleanly', async () => {
    const onPageChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountPagination(host, { page: 2, totalPages: 5, onPageChange, size: 'sm' });
    });

    const page3 = await waitFor(() => {
      const btn = [...host.querySelectorAll('button')].find((el) => el.textContent === '3');
      if (!btn) throw new Error('page 3 not found');
      return btn;
    });
    expect(host.querySelector('.prism-pagination')).toHaveAttribute('data-size', 'sm');
    fireEvent.click(page3);
    expect(onPageChange).toHaveBeenCalledWith(3);

    await act(async () => {
      unmount();
    });
    expect(host.childElementCount).toBe(0);
  });
});
