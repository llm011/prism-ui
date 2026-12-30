import { createRoot } from 'react-dom/client';
import { Spinner, type SpinnerSize } from '../kit/spinner.js';
import { I18nProvider, type PartialPrismMessages, type PrismLocale } from '../kit/i18n.js';

export interface BrowserSpinnerOptions {
  size?: SpinnerSize;
  label?: string;
  locale?: PrismLocale;
  messages?: PartialPrismMessages;
}

/** Mount a Prism Spinner into an application-owned container. */
export function mountSpinner(container: HTMLElement, options: BrowserSpinnerOptions = {}) {
  const root = createRoot(container);
  const tree = <Spinner size={options.size} label={options.label} />;
  root.render(
    options.locale != null || options.messages != null
      ? <I18nProvider locale={options.locale} messages={options.messages}>{tree}</I18nProvider>
      : tree,
  );
  return () => root.unmount();
}
