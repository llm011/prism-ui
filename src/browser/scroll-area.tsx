import { createRoot, type Root } from 'react-dom/client';
import { createRef, type CSSProperties, type ReactNode, type UIEvent } from 'react';
import { ScrollArea } from '../kit/scroll-area.js';

export interface BrowserScrollAreaOptions {
  /** Content rendered inside the scrollable viewport. */
  content?: ReactNode;
  /** Alias of `content`. */
  children?: ReactNode;
  /**
   * HTML string rendered inside the viewport via `dangerouslySetInnerHTML`.
   * Use only for trusted host markup (for example a server-rendered list);
   * React-node `content` is safer for user-generated data.
   */
  html?: string;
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
  /** Native scroll listener attached to the actual viewport. */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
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
      onScroll={options.onScroll}
    >
      {options.html != null
        ? <div dangerouslySetInnerHTML={{ __html: options.html }} />
        : options.children ?? options.content}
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
