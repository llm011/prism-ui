import { createRoot } from 'react-dom/client';
import { Pagination, type PaginationProps } from '../kit/pagination.js';
import { I18nProvider, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserPaginationOptions extends PaginationProps {
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
}

/** Mount a Prism Pagination bar into an application-owned container. */
export function mountPagination(container: HTMLElement, options: BrowserPaginationOptions = {}) {
  const root = createRoot(container);
  const { locale, messages, ...paginationProps } = options;
  const tree = <Pagination {...paginationProps} />;
  root.render(
    locale != null || messages != null
      ? <I18nProvider locale={locale} messages={messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
