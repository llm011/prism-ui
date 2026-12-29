import { createRoot, type Root } from 'react-dom/client';
import { createRef, type CSSProperties, type ReactNode, type UIEvent } from 'react';
import { ScrollArea, type ScrollAreaReachEdgeHandler } from '../kit/scroll-area.js';

/** A plain-text row rendered as a `<div>` (string content is escaped). */
export interface BrowserScrollAreaItem {
  label: string;
}

function Items({ items, className, itemClassName }: {
  items: BrowserScrollAreaItem[];
  className?: string;
  itemClassName?: string;
}) {
  return (
    <div className={className}>
      {items.map((item, index) => (
        <div key={index} className={itemClassName}>{item.label}</div>
      ))}
    </div>
  );
}

export interface BrowserScrollAreaOptions {
  /**
   * Content rendered inside the scrollable viewport as React nodes. Pass
   * elements or plain text (React escapes strings); for server-rendered HTML
   * build the nodes in the host or mount a React root into the container.
   */
  content?: ReactNode;
  /** Alias of `content`. */
  children?: ReactNode;
  /**
   * Convenience for a plain list of text rows, rendered as escaped text nodes
   * (no HTML parsing). Ignored when `content`/`children` is provided.
   */
  items?: string[] | BrowserScrollAreaItem[];
  /** Class applied to the wrapper generated for `items`. */
  listClassName?: string;
  /** Class applied to each row generated for `items`. */
  itemClassName?: string;
  /** Class applied to the sized root (for example `"flex-1 min-h-0"`). */
  className?: string;
  /** Inline style applied to the root; give it a bounded size to scroll. */
  style?: CSSProperties;
  /** Accessible name for the scrollable region. */
  label?: string;
  /** Render the vertical scrollbar (default true). */
  verticalScrollbar?: boolean;
  /** Render the horizontal scrollbar (default false). */
  horizontalScrollbar?: boolean;
  /** Keep scrollbars mounted when content fits. */
  keepMounted?: boolean;
  /** `'always'` (default) or `'hover'` (fade until hover/scroll). */
  scrollbarVisibility?: 'always' | 'hover';
  /** Native scroll listener attached to the actual viewport. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /** Fired once per top-edge entry; see ScrollArea's same prop. */
  onReachTop?: ScrollAreaReachEdgeHandler;
  /** Fired once per bottom-edge entry; see ScrollArea's same prop. */
  onReachBottom?: ScrollAreaReachEdgeHandler;
  /** Edge proximity threshold in pixels (default 0). */
  reachThreshold?: number;
}

export interface BrowserScrollAreaHandle {
  (): void;
  /** The native scroll container; null after unmount. */
  readonly viewport: HTMLDivElement | null;
  /** Programmatic scroll of the viewport. */
  scrollTo(options: ScrollToOptions): void;
}

/**
 * Mount a Prism ScrollArea into an application-owned container.
 *
 * The host sizes the container (height/max-height or flex layout); the root
 * fills it. The returned handle exposes the viewport element so hosts can
 * scroll it imperatively or use it as an IntersectionObserver root.
 */
export function mountScrollArea(
  container: HTMLElement,
  options: BrowserScrollAreaOptions = {},
): BrowserScrollAreaHandle {
  const root: Root = createRoot(container);
  const viewportRef = createRef<HTMLDivElement>();

  root.render(
    <ScrollArea
      className={options.className}
      style={options.style}
      viewportRef={viewportRef}
      aria-label={options.label}
      verticalScrollbar={options.verticalScrollbar}
      horizontalScrollbar={options.horizontalScrollbar}
      keepMounted={options.keepMounted}
      scrollbarVisibility={options.scrollbarVisibility}
      onScroll={options.onScroll}
      onReachTop={options.onReachTop}
      onReachBottom={options.onReachBottom}
      reachThreshold={options.reachThreshold}
    >
      {options.children ?? options.content ?? (options.items
        ? (
          <Items
            items={options.items.map((item) => (typeof item === 'string' ? { label: item } : item))}
            className={options.listClassName}
            itemClassName={options.itemClassName}
          />
        )
        : null)}
    </ScrollArea>,
  );

  const unmount = () => {
    root.unmount();
  };

  // Define the getter instead of Object.assign: assignment would evaluate it
  // once, before the first commit has attached the viewport ref.
  Object.defineProperties(unmount, {
    viewport: {
      configurable: true,
      get: () => viewportRef.current,
    },
    scrollTo: {
      configurable: true,
      value: (scrollOptions: ScrollToOptions) => viewportRef.current?.scrollTo(scrollOptions),
    },
  });

  return unmount as BrowserScrollAreaHandle;
}
