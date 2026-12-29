import { ScrollArea as Primitive } from '@base-ui/react/scroll-area';
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  type MutableRefObject,
  type Ref,
  type RefObject,
  type UIEvent,
} from 'react';

/* -------------------------------------------------------------------------- */
/* Reach-edge notifications                                                   */
/* -------------------------------------------------------------------------- */

/**
 * A top/bottom edge notification. The component only reports geometry; it
 * never fetches or changes scroll position itself.
 */
export interface ScrollAreaReachEdgeInfo {
  /** The edge that was entered. */
  edge: 'top' | 'bottom';
  /** Current `scrollTop` at notification time. */
  scrollTop: number;
  /** Distance from the edge in pixels (`scrollTop` for top, max-scroll minus `scrollTop` for bottom). */
  distance: number;
  /** The configured `reachThreshold` in pixels. */
  threshold: number;
}

export type ScrollAreaReachEdgeHandler = (info: ScrollAreaReachEdgeInfo) => void;

/**
 * Sub-pixel tolerance so fractional smooth-scroll positions and browser
 * rounding still count as being at the edge.
 */
const EDGE_EPSILON = 0.5;

interface EdgeState {
  /** Whether the top edge is currently considered entered (already notified). */
  top: boolean;
  /** Whether the bottom edge is currently considered entered (already notified). */
  bottom: boolean;
  /** Whether the initial geometry has been primed without notifications. */
  primed: boolean;
  /** Whether the content currently overflows; fit-state treats both edges as entered. */
  overflowing: boolean;
}

function maxScrollTop(el: HTMLElement): number {
  return Math.max(0, el.scrollHeight - el.clientHeight);
}

function useReachEdges(
  viewportRef: RefObject<HTMLDivElement | null>,
  threshold: number,
  onReachTop: ScrollAreaReachEdgeHandler | undefined,
  onReachBottom: ScrollAreaReachEdgeHandler | undefined,
) {
  const enabled = Boolean(onReachTop || onReachBottom);
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const stateRef = useRef<EdgeState>({ top: false, bottom: false, primed: false, overflowing: false });
  // Always invoke the latest callbacks/threshold without re-creating observers.
  const configRef = useRef({ threshold, onReachTop, onReachBottom });
  configRef.current = { threshold, onReachTop, onReachBottom };

  const edgeDistances = (el: HTMLDivElement) => {
    const max = maxScrollTop(el);
    const scrollTop = el.scrollTop;
    const limit = configRef.current.threshold;
    const safeLimit = Number.isFinite(limit) && limit >= 0 ? limit : 0;
    return {
      max,
      scrollTop,
      limit: safeLimit,
      atTop: max <= EDGE_EPSILON
        ? true
        : Math.max(0, scrollTop) <= safeLimit + EDGE_EPSILON,
      atBottom: max <= EDGE_EPSILON
        ? true
        : Math.max(0, max - scrollTop) <= safeLimit + EDGE_EPSILON,
      distanceTop: Math.max(0, scrollTop),
      distanceBottom: Math.max(0, max - scrollTop),
    };
  };

  // Geometry changes (resize, content append/prepend) silently rebase the
  // entered flags to the current position. They must not emit reach events:
  // a host appending rows is not a user edge entry, and the component never
  // scrolls itself.
  const syncGeometry = useCallback((el: HTMLDivElement) => {
    const state = stateRef.current;
    const { max, atTop, atBottom } = edgeDistances(el);
    state.overflowing = max > EDGE_EPSILON;
    state.top = atTop;
    state.bottom = atBottom;
    state.primed = true;
  }, []);

  // Scroll events are the only source of entry notifications.
  const evaluateScroll = useCallback((el: HTMLDivElement) => {
    const state = stateRef.current;
    const {
      max, scrollTop, limit, atTop, atBottom, distanceTop, distanceBottom,
    } = edgeDistances(el);

    // Content that does not overflow has no meaningful edges.
    if (max <= EDGE_EPSILON) {
      state.top = true;
      state.bottom = true;
      state.overflowing = false;
      state.primed = true;
      return;
    }

    // First evaluation (mount before observers/frame) only primes: mounting
    // at an edge, including scrollTop=0, must not notify.
    if (!state.primed) {
      syncGeometry(el);
      return;
    }

    // A scroll event is a real user/programmatic action, so evaluate it even
    // when content just transitioned from fitted to overflowing (for example
    // a host appended rows and the user scrolls immediately). A fitted state
    // marks both edges "entered"; clear those stale flags so the first scroll
    // after growth can notify. Geometry observers still rebase silently.
    if (!state.overflowing && max > EDGE_EPSILON) {
      state.top = false;
      state.bottom = false;
    }
    state.overflowing = max > EDGE_EPSILON;

    if (atTop && !state.top) {
      state.top = true;
      configRef.current.onReachTop?.({ edge: 'top', scrollTop, distance: distanceTop, threshold: limit });
    } else if (!atTop) {
      // Leaving the edge rearms it for the next entry.
      state.top = false;
    }

    if (atBottom && !state.bottom) {
      state.bottom = true;
      configRef.current.onReachBottom?.({ edge: 'bottom', scrollTop, distance: distanceBottom, threshold: limit });
    } else if (!atBottom) {
      state.bottom = false;
    }
  }, [syncGeometry]);

  // Geometry observation is installed ONLY while at least one edge callback is
  // present, so default ScrollArea usage keeps its existing behavior and
  // adds no observers or mutation work. The viewport and its direct content
  // children are the stable nodes that determine scroll geometry; direct
  // child-list replacement (the common append/prepend case) is covered by the
  // childList observer. ResizeObserver/Mutation callbacks are observation-only:
  // the component never writes scroll position, so content growth cannot cause
  // a layout/scroll feedback loop.
  useEffect(() => {
    if (!enabled) return undefined;
    const el = viewportRef.current;
    if (!el) return undefined;

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => syncGeometry(el));
      observer.observe(el);
      for (const child of Array.from(el.children)) observer.observe(child);
    }

    let mutations: MutationObserver | undefined;
    if (typeof MutationObserver !== 'undefined') {
      mutations = new MutationObserver((records) => {
        for (const record of records) {
          // New top-level content nodes can change geometry; observe them and
          // drop removed nodes so the observer set cannot grow unbounded.
          for (const node of Array.from(record.addedNodes)) {
            if (node.nodeType === 1) observer?.observe(node as Element);
          }
          for (const node of Array.from(record.removedNodes)) {
            if (node.nodeType === 1) {
              const element = node as Element;
              observer?.unobserve(element);
              element.querySelectorAll?.('*').forEach((child) => observer?.unobserve(child));
            }
          }
        }
        syncGeometry(el);
      });
      // Direct children only: nested list updates are covered by ResizeObserver
      // on the observed content container; subtree childList would over-observe.
      mutations.observe(el, { childList: true });
    }

    // Prime silently after commit so mounting at an edge never notifies.
    syncGeometry(el);

    return () => {
      observer?.disconnect();
      mutations?.disconnect();
    };
  }, [enabled, syncGeometry, viewportRef]);

  // Without callbacks, scroll events must not run edge bookkeeping at all.
  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    if (enabledRef.current) evaluateScroll(event.currentTarget);
  }, [evaluateScroll]);

  return enabled ? handleScroll : undefined;
}

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ');

function mergeClassName<TState>(
  base: string,
  className: string | ((state: TState) => string | undefined) | undefined,
): string | ((state: TState) => string | undefined) {
  if (!className) return base;
  if (typeof className === 'function') {
    return (state) => cx(base, className(state));
  }
  return cx(base, className);
}

/* -------------------------------------------------------------------------- */
/* ScrollBar                                                                  */
/* -------------------------------------------------------------------------- */

export type ScrollBarProps = Primitive.Scrollbar.Props;

/**
 * The visible track + thumb. Base UI hides it automatically while the
 * viewport does not overflow (unless `keepMounted` is set).
 */
export const ScrollBar = forwardRef<HTMLDivElement, ScrollBarProps>(function ScrollBar(
  { className, orientation = 'vertical', children, ...props },
  ref,
) {
  return (
    <Primitive.Scrollbar
      ref={ref}
      orientation={orientation}
      data-orientation={orientation}
      className={mergeClassName(
        cx(
          'prism-scroll-area__scrollbar',
          `prism-scroll-area__scrollbar--${orientation}`,
        ),
        className,
      )}
      {...props}
    >
      {children ?? <Primitive.Thumb className="prism-scroll-area__thumb" />}
    </Primitive.Scrollbar>
  );
});

/* -------------------------------------------------------------------------- */
/* ScrollArea (composed)                                                      */
/* -------------------------------------------------------------------------- */

export interface ScrollAreaProps
  extends Omit<
    Primitive.Root.Props,
    'onScroll' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
  > {
  /**
   * Ref to the actual scrollable viewport. The Root is `role="presentation"`
   * and does not forward the viewport ref, so callers that need `scrollTo`,
   * `scrollTop` / `scrollHeight` or an IntersectionObserver root must use this.
   */
  viewportRef?: Ref<HTMLDivElement>;
  /**
   * Native scroll event of the viewport. Base UI's internal thumb/overflow
   * bookkeeping runs after this handler; no `preventDefault()` is required.
   */
  onScroll?: (event: UIEvent<HTMLDivElement>) => void;
  /**
   * Called once each time the viewport enters the top edge (within
   * `reachThreshold`). Dwelling at the edge does not repeat the callback; it
   * fires again after the viewport leaves the edge and re-enters it.
   *
   * This is a pure boundary notification — the component does not fetch,
   * append content or trigger pull-to-refresh. Hosts own in-flight/has-more
   * state and should guard against duplicate requests. No callback fires on
   * mount, and none fires while content does not overflow.
   */
  onReachTop?: ScrollAreaReachEdgeHandler;
  /**
   * Called once each time the viewport enters the bottom edge (within
   * `reachThreshold`). Same rearm semantics as `onReachTop`.
   */
  onReachBottom?: ScrollAreaReachEdgeHandler;
  /**
   * Distance in pixels from an edge at which it counts as reached. Defaults
   * to `0` (exact edge, with sub-pixel rounding tolerance). Set a positive
   * value (for example `80`) to prefetch before the last row is visible.
   * Applies to both top and bottom.
   */
  reachThreshold?: number;
  /** Accessible name for the focusable scrollable region (the Viewport). */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Render the vertical scrollbar. Defaults to true. */
  verticalScrollbar?: boolean;
  /** Render the horizontal scrollbar. Defaults to false. */
  horizontalScrollbar?: boolean;
  /** Keep scrollbars mounted even when the content fits. */
  keepMounted?: boolean;
  /**
   * Scrollbar reveal behaviour.
   *
   * - `'always'` (default): the bar is visible whenever the axis overflows,
   *   matching the shadcn/Radix-style ScrollArea Ethan currently wraps.
   * - `'hover'`: the bar fades out at rest and appears while the pointer is
   *   over the area, keyboard focus is inside it, or a scroll is in flight
   *   (Base UI marks the bar with `data-scrolling`). The element stays in the
   *   layout, so hiding it does not change the viewport size.
   *
   * Disabling an axis bar (`verticalScrollbar={false}`) never disables native
   * scrolling: wheel, keyboard and touch still reach the content.
   */
  scrollbarVisibility?: 'always' | 'hover';
}

/**
 * Composed scroll area: Root + Viewport + vertical ScrollBar + Corner.
 *
 * The viewport is the native scroll container (keyboard-focusable while
 * scrollable) and hides the native scrollbar; the custom bar and thumb are
 * driven by Base UI overflow/geometry state and disappear when content fits.
 */
function ScrollAreaImpl(
  {
    className,
    children,
    viewportRef: userViewportRef,
    onScroll,
    onReachTop,
    onReachBottom,
    reachThreshold = 0,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    verticalScrollbar = true,
    horizontalScrollbar = false,
    keepMounted = false,
    scrollbarVisibility = 'always',
    ...rootProps
  }: ScrollAreaProps,
  ref: Ref<HTMLDivElement>,
) {
  const innerViewportRef = useRef<HTMLDivElement | null>(null);
  // Merge the internal ref with the host ref (callback refs and createRef).
  const mergedViewportRef = useCallback((node: HTMLDivElement | null) => {
    innerViewportRef.current = node;
    if (typeof userViewportRef === 'function') userViewportRef(node);
    else if (userViewportRef) {
      (userViewportRef as MutableRefObject<HTMLDivElement | null>).current = node;
    }
  }, [userViewportRef]);

  const edgeScrollHandler = useReachEdges(
    innerViewportRef as RefObject<HTMLDivElement | null>,
    reachThreshold,
    onReachTop,
    onReachBottom,
  );

  const handleScroll = useCallback((event: UIEvent<HTMLDivElement>) => {
    onScroll?.(event);
    edgeScrollHandler?.(event);
  }, [onScroll, edgeScrollHandler]);

  return (
    <Primitive.Root
      ref={ref}
      {...rootProps}
      className={mergeClassName(
        cx(
          'prism-scroll-area',
          `prism-scroll-area--bars-${scrollbarVisibility}`,
          !verticalScrollbar && 'prism-scroll-area--y-off',
          !horizontalScrollbar && 'prism-scroll-area--x-off',
        ),
        className,
      )}
    >
      <Primitive.Viewport
        ref={mergedViewportRef}
        className="prism-scroll-area__viewport"
        onScroll={handleScroll}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-describedby={ariaDescribedBy}
      >
        {children}
      </Primitive.Viewport>
      {verticalScrollbar && <ScrollBar orientation="vertical" keepMounted={keepMounted} />}
      {horizontalScrollbar && <ScrollBar orientation="horizontal" keepMounted={keepMounted} />}
      {/* Base UI removes the corner itself when neither axis overflows. */}
      <Primitive.Corner className="prism-scroll-area__corner" />
    </Primitive.Root>
  );
}

export const ScrollArea = Object.assign(
  forwardRef<HTMLDivElement, ScrollAreaProps>(ScrollAreaImpl),
  {
    Root: Primitive.Root,
    Viewport: Primitive.Viewport,
    Scrollbar: ScrollBar,
    Thumb: Primitive.Thumb,
    Corner: Primitive.Corner,
    Content: Primitive.Content,
  },
);

export type ScrollAreaReachTopHandler = ScrollAreaReachEdgeHandler;
export type ScrollAreaReachBottomHandler = ScrollAreaReachEdgeHandler;

export type ScrollAreaRootProps = Primitive.Root.Props;
export type ScrollAreaViewportProps = Primitive.Viewport.Props;
export type ScrollAreaThumbProps = Primitive.Thumb.Props;
export type ScrollAreaCornerProps = Primitive.Corner.Props;
export type ScrollAreaContentProps = Primitive.Content.Props;
