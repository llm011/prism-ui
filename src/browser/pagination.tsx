import { createRoot } from 'react-dom/client';
import { Pagination, type PaginationProps } from '../kit/pagination.js';

export type BrowserPaginationOptions = PaginationProps;

/** Mount a Prism Pagination bar into an application-owned container. */
export function mountPagination(container: HTMLElement, options: BrowserPaginationOptions = {}) {
  const root = createRoot(container);
  root.render(<Pagination {...options} />);
  return () => root.unmount();
}
