import { createContext, useContext, useMemo, type ReactNode } from 'react';

export type PrismLocale = 'en' | 'zh-CN';

export interface PrismMessages {
  common: {
    close: string;
    cancel: string;
    confirm: string;
    done: string;
    loading: string;
    empty: string;
    yes: string;
    no: string;
  };
  dialog: {
    close: string;
    done: string;
  };
  drawer: {
    close: string;
    done: string;
  };
  alertDialog: {
    close: string;
    cancel: string;
    confirm: string;
  };
  toast: {
    regionLabel: string;
    dismiss: string;
  };
  pagination: {
    ariaLabel: string;
    previous: string;
    previousPage: string;
    next: string;
    nextPage: string;
    pageLabel: (page: number) => string;
    emptySummary: string;
    rangeSummary: (start: number, end: number, total: number) => string;
  };
  table: {
    empty: string;
    loading: string;
    selectAll: string;
    selectRow: (rowNumber: number) => string;
    sort: string;
  };
  panel: {
    loading: string;
    collapse: string;
    expand: string;
  };
}

export type PartialPrismMessages = {
  [K in keyof PrismMessages]?: Partial<PrismMessages[K]>;
};

export const enMessages: PrismMessages = {
  common: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    done: 'Done',
    loading: 'Loading',
    empty: 'No data',
    yes: 'Yes',
    no: 'No',
  },
  dialog: {
    close: 'Close',
    done: 'Done',
  },
  drawer: {
    close: 'Close',
    done: 'Done',
  },
  alertDialog: {
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
  },
  toast: {
    regionLabel: 'Notifications',
    dismiss: 'Dismiss notification',
  },
  pagination: {
    ariaLabel: 'Pagination',
    previous: 'Previous',
    previousPage: 'Previous page',
    next: 'Next',
    nextPage: 'Next page',
    pageLabel: (page) => `Page ${page}`,
    emptySummary: '0 items',
    rangeSummary: (start, end, total) => `${start}–${end} of ${total}`,
  },
  table: {
    empty: 'No rows.',
    loading: 'Loading',
    selectAll: 'Select all',
    selectRow: (rowNumber) => `Select row ${rowNumber}`,
    sort: 'Sort',
  },
  panel: {
    loading: 'Loading…',
    collapse: 'Collapse',
    expand: 'Expand',
  },
};

export const zhCNMessages: PrismMessages = {
  common: {
    close: '关闭',
    cancel: '取消',
    confirm: '确认',
    done: '完成',
    loading: '加载中',
    empty: '暂无数据',
    yes: '是',
    no: '否',
  },
  dialog: {
    close: '关闭',
    done: '完成',
  },
  drawer: {
    close: '关闭',
    done: '完成',
  },
  alertDialog: {
    close: '关闭',
    cancel: '取消',
    confirm: '确认',
  },
  toast: {
    regionLabel: '通知',
    dismiss: '关闭通知',
  },
  pagination: {
    ariaLabel: '分页',
    previous: '上一页',
    previousPage: '上一页',
    next: '下一页',
    nextPage: '下一页',
    pageLabel: (page) => `第 ${page} 页`,
    emptySummary: '共 0 条',
    rangeSummary: (start, end, total) => `${start}–${end} / 共 ${total} 条`,
  },
  table: {
    empty: '暂无数据',
    loading: '加载中',
    selectAll: '全选',
    selectRow: (rowNumber) => `选择第 ${rowNumber} 行`,
    sort: '排序',
  },
  panel: {
    loading: '加载中…',
    collapse: '收起',
    expand: '展开',
  },
};

export const prismLocales: Record<PrismLocale, PrismMessages> = {
  en: enMessages,
  'zh-CN': zhCNMessages,
};

export function mergePrismMessages(base: PrismMessages, overrides?: PartialPrismMessages): PrismMessages {
  if (!overrides) return base;
  return {
    common: overrides.common ? { ...base.common, ...overrides.common } : base.common,
    dialog: overrides.dialog ? { ...base.dialog, ...overrides.dialog } : base.dialog,
    drawer: overrides.drawer ? { ...base.drawer, ...overrides.drawer } : base.drawer,
    alertDialog: overrides.alertDialog ? { ...base.alertDialog, ...overrides.alertDialog } : base.alertDialog,
    toast: overrides.toast ? { ...base.toast, ...overrides.toast } : base.toast,
    pagination: overrides.pagination ? { ...base.pagination, ...overrides.pagination } : base.pagination,
    table: overrides.table ? { ...base.table, ...overrides.table } : base.table,
    panel: overrides.panel ? { ...base.panel, ...overrides.panel } : base.panel,
  };
}

let globalLocale: PrismLocale = 'en';
let globalMessages: PrismMessages = enMessages;

/**
 * Sets the fallback locale (and optional message overrides) used when no
 * `<I18nProvider>` wraps a component, and by standalone browser mounts.
 */
export function setPrismLocale(locale: PrismLocale, messages?: PartialPrismMessages): void {
  globalLocale = prismLocales[locale] ? locale : 'en';
  globalMessages = mergePrismMessages(prismLocales[globalLocale], messages);
}

/** Returns the current global fallback locale. */
export function getPrismLocale(): PrismLocale {
  return globalLocale;
}

/** Returns the resolved global fallback messages. */
export function getPrismMessages(): PrismMessages {
  return globalMessages;
}

/** Resolves messages for a specific locale/override pair without mutating global state. */
export function resolvePrismMessages(locale?: PrismLocale, messages?: PartialPrismMessages): PrismMessages {
  const base = locale ? (prismLocales[locale] ?? enMessages) : globalMessages;
  return mergePrismMessages(base, messages);
}

export interface PrismI18nContextValue {
  locale: PrismLocale;
  messages: PrismMessages;
}

const I18nContext = createContext<PrismI18nContextValue | null>(null);

export interface I18nProviderProps {
  /** Built-in locale pack. Defaults to the parent provider's locale, or global fallback (`'en'`). */
  locale?: PrismLocale;
  /** Partial message overrides deep-merged onto the resolved base messages. */
  messages?: PartialPrismMessages;
  children: ReactNode;
}

/**
 * Provides localized built-in labels and ARIA strings for Prism UI components.
 * Supports nesting: omitting `locale` inherits the parent provider's locale
 * and messages, while passing `locale` switches the base pack for the subtree.
 */
export function I18nProvider({ locale, messages, children }: I18nProviderProps) {
  const parent = useContext(I18nContext);
  const value = useMemo<PrismI18nContextValue>(() => {
    const resolvedLocale: PrismLocale = locale ?? parent?.locale ?? globalLocale;
    const base = locale != null ? (prismLocales[locale] ?? enMessages) : (parent?.messages ?? globalMessages);
    return {
      locale: resolvedLocale,
      messages: mergePrismMessages(base, messages),
    };
  }, [locale, messages, parent]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

/** Returns the active locale and resolved messages, falling back to `enMessages` (or `setPrismLocale`). */
export function usePrismI18n(): PrismI18nContextValue {
  const ctx = useContext(I18nContext);
  return ctx ?? { locale: globalLocale, messages: globalMessages };
}

/** Returns the resolved Prism UI message dictionary for the current subtree. */
export function usePrismMessages(): PrismMessages {
  return useContext(I18nContext)?.messages ?? globalMessages;
}
