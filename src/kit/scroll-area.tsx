import { ScrollArea as Primitive } from '@base-ui/react/scroll-area';
import { forwardRef, type Ref, type UIEvent } from 'react';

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
    viewportRef,
    onScroll,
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
  return (
    <Primitive.Root
      ref={ref}
      {...rootProps}
      className={mergeClassName(
        cx('prism-scroll-area', `prism-scroll-area--bars-${scrollbarVisibility}`),
        className,
      )}
    >
      <Primitive.Viewport
        ref={viewportRef}
        className="prism-scroll-area__viewport"
        onScroll={onScroll}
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

export type ScrollAreaRootProps = Primitive.Root.Props;
export type ScrollAreaViewportProps = Primitive.Viewport.Props;
export type ScrollAreaThumbProps = Primitive.Thumb.Props;
export type ScrollAreaCornerProps = Primitive.Corner.Props;
export type ScrollAreaContentProps = Primitive.Content.Props;
