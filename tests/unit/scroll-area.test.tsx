import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { ScrollArea, ScrollBar } from '../../src/react/index.js';
import { mountScrollArea } from '../../src/browser/scroll-area.js';

// jsdom has no layout: client/scroll metrics are 0 and Element.scrollTo is
// absent. Base UI uses those metrics to decide overflow / tabIndex / bar
// visibility, so stub a scrollable viewport for this file. Real geometry,
// thumb dragging and keyboard scrolling are covered by Playwright E2E.
function stubScrollGeometry() {
  const metrics: Record<string, number> = {
    clientHeight: 120,
    scrollHeight: 600,
    clientWidth: 240,
    scrollWidth: 600,
  };
  for (const [prop, value] of Object.entries(metrics)) {
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get() {
        return value;
      },
    });
  }
  if (!HTMLElement.prototype.scrollTo) {
    HTMLElement.prototype.scrollTo = vi.fn();
  }
}

beforeEach(() => {
  stubScrollGeometry();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('ScrollArea', () => {
  it('composes root, focusable viewport, vertical bar, thumb and corner', async () => {
    render(
      <ScrollArea aria-label="Messages">
        <p>First</p>
      </ScrollArea>,
    );

    const root = screen.getByRole('presentation');
    expect(root).toHaveClass('prism-scroll-area');

    const viewport = screen.getByLabelText('Messages');
    expect(viewport).toHaveClass('prism-scroll-area__viewport');
    expect(viewport).toHaveStyle({ overflow: 'scroll' });
    expect(viewport).toContainHTML('<p>First</p>');

    // Base UI measures overflow in a microtask after mount.
    await waitFor(() => expect(viewport).toHaveAttribute('tabindex', '0'));
    const bar = await waitFor(() => {
      const el = root.querySelector('.prism-scroll-area__scrollbar--vertical');
      expect(el).not.toBeNull();
      return el;
    });
    expect(bar).toHaveAttribute('data-orientation', 'vertical');
    expect(bar?.querySelector('.prism-scroll-area__thumb')).not.toBeNull();
    expect(root.querySelector('.prism-scroll-area__corner')).not.toBeNull();
  });

  it('forwards the viewport ref and native scroll events', async () => {
    const viewportRef = createRef<HTMLDivElement>();
    const onScroll = vi.fn();
    render(
      <ScrollArea viewportRef={viewportRef} onScroll={onScroll}>
        <div style={{ height: '1000px' }}>Long</div>
      </ScrollArea>,
    );

    await waitFor(() => expect(viewportRef.current).toHaveClass('prism-scroll-area__viewport'));
    const viewport = viewportRef.current!;

    fireEvent.scroll(viewport);
    expect(onScroll).toHaveBeenCalledOnce();
    // React nulls currentTarget after the handler returns; pin the target via
    // the event's native target instead.
    expect(onScroll.mock.calls[0]?.[0].target).toBe(viewport);
  });

  it('merges a host className and style onto the root', () => {
    render(
      <ScrollArea className="flex-1 min-h-0" style={{ maxHeight: 240 }}>
        <div />
      </ScrollArea>,
    );
    const root = screen.getByRole('presentation');
    expect(root).toHaveClass('prism-scroll-area', 'flex-1', 'min-h-0');
    expect(root).toHaveStyle({ maxHeight: '240px' });
  });

  it('renders a horizontal bar only when requested and can hide the vertical one', async () => {
    const { rerender } = render(
      <ScrollArea horizontalScrollbar>
        <div />
      </ScrollArea>,
    );
    await waitFor(() => expect(document.querySelectorAll('.prism-scroll-area__scrollbar')).toHaveLength(2));
    expect(document.querySelector('.prism-scroll-area__scrollbar--horizontal')).not.toBeNull();

    rerender(
      <ScrollArea verticalScrollbar={false} horizontalScrollbar>
        <div />
      </ScrollArea>,
    );
    await waitFor(() => expect(document.querySelectorAll('.prism-scroll-area__scrollbar')).toHaveLength(1));
    expect(document.querySelector('.prism-scroll-area__scrollbar--horizontal')).not.toBeNull();
  });

  it('exposes a ScrollBar that overrides the default thumb', async () => {
    render(
      <ScrollArea>
        <ScrollBar orientation="horizontal" data-testid="bar">
          <span>Custom thumb</span>
        </ScrollBar>
      </ScrollArea>,
    );
    const bar = await screen.findByTestId('bar');
    expect(bar).toHaveAttribute('data-orientation', 'horizontal');
    expect(bar).toHaveTextContent('Custom thumb');
    expect(bar.querySelector('.prism-scroll-area__thumb')).toBeNull();
  });

  it('adds the hover visibility modifier class when requested', () => {
    const { rerender } = render(
      <ScrollArea scrollbarVisibility="hover">
        <div />
      </ScrollArea>,
    );
    expect(screen.getByRole('presentation')).toHaveClass('prism-scroll-area--bars-hover');
    rerender(
      <ScrollArea scrollbarVisibility="always">
        <div />
      </ScrollArea>,
    );
    expect(screen.getByRole('presentation')).toHaveClass('prism-scroll-area--bars-always');
  });

  it('keeps native scroll handlers and focusability when the vertical bar is disabled', async () => {
    const onScroll = vi.fn();
    const { container } = render(
      <ScrollArea verticalScrollbar={false} onScroll={onScroll}>
        <div style={{ height: '1000px' }}>Long</div>
      </ScrollArea>,
    );
    await waitFor(() => {
      const viewport = container.querySelector('.prism-scroll-area__viewport');
      expect(viewport).not.toBeNull();
    });
    expect(container.querySelector('.prism-scroll-area__scrollbar--vertical')).toBeNull();
    const viewport = container.querySelector('.prism-scroll-area__viewport')!;
    // The viewport itself remains the native scroller: no bar is required.
    expect(viewport.tagName).toBe('DIV');
    fireEvent.scroll(viewport);
    expect(onScroll).toHaveBeenCalledOnce();
  });

  it('forwards root refs and keeps aria-labelledby on the viewport', () => {
    const rootRef = createRef<HTMLDivElement>();
    render(
      <ScrollArea ref={rootRef} aria-labelledby="list-title">
        <h2 id="list-title">Title</h2>
      </ScrollArea>,
    );
    expect(rootRef.current).toHaveClass('prism-scroll-area');
    expect(screen.getByLabelText('Title')).toHaveAttribute('aria-labelledby', 'list-title');
  });
});

describe('mountScrollArea', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
  });

  it('mounts the composed area and exposes the viewport through the handle', async () => {
    let handle: ReturnType<typeof mountScrollArea> | undefined;
    await act(async () => {
      handle = mountScrollArea(host, {
        label: 'Logs',
        className: 'flex-1',
        content: <p>Line 1</p>,
      });
    });

    const viewport = host.querySelector('.prism-scroll-area__viewport');
    expect(viewport).not.toBeNull();
    expect(viewport).toHaveAttribute('aria-label', 'Logs');
    expect(host.querySelector('.prism-scroll-area')).toHaveClass('flex-1');
    expect(handle!.viewport).toBe(viewport);

    handle!.scrollTo({ top: 42, behavior: 'smooth' });
    expect(HTMLElement.prototype.scrollTo).toHaveBeenCalledWith({ top: 42, behavior: 'smooth' });

    await act(async () => {
      handle!();
    });
    expect(host.childElementCount).toBe(0);
  });

  it('passes scroll events to options.onScroll', async () => {
    const onScroll = vi.fn();
    await act(async () => {
      mountScrollArea(host, { onScroll, children: 'x' });
    });
    const viewport = host.querySelector('.prism-scroll-area__viewport')!;
    fireEvent.scroll(viewport);
    expect(onScroll).toHaveBeenCalledOnce();
  });
});

describe('reach edge callbacks', () => {
  let scrollTopValue = 0;
  const descriptors: Record<string, PropertyDescriptor | undefined> = {};

  const defineMetric = (prop: string, value: number | (() => number), withSetter = false) => {
    if (!(prop in descriptors)) descriptors[prop] = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get: typeof value === 'function' ? value : () => value,
      ...(withSetter ? { set(v: number) { scrollTopValue = v; } } : {}),
    });
  };

  beforeEach(() => {
    scrollTopValue = 0;
    defineMetric('scrollTop', () => scrollTopValue, true);
    defineMetric('clientHeight', 120);
    defineMetric('scrollHeight', 600);
  });

  afterEach(() => {
    for (const [prop, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
    }
    for (const key of Object.keys(descriptors)) delete descriptors[key];
    vi.restoreAllMocks();
  });

  async function mountArea(props: Record<string, unknown> = {}) {
    const onReachTop = vi.fn();
    const onReachBottom = vi.fn();
    const utils = render(
      <ScrollArea
        aria-label="Reach"
        onReachTop={onReachTop}
        onReachBottom={onReachBottom}
        {...props}
      >
        <div style={{ height: 1000 }}>Long</div>
      </ScrollArea>,
    );
    const viewport = await waitFor(() => screen.getByLabelText('Reach'));
    // Flush the mount prime frame.
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    return { ...utils, viewport, onReachTop, onReachBottom };
  }

  function scrollTo(viewport: HTMLElement, top: number) {
    scrollTopValue = top;
    fireEvent.scroll(viewport);
  }

  it('does not fire on mount even when at top', async () => {
    const { onReachTop, onReachBottom } = await mountArea();
    expect(onReachTop).not.toHaveBeenCalled();
    expect(onReachBottom).not.toHaveBeenCalled();
  });

  it('fires bottom once on entry, dwells without repeat, and rearms after leaving', async () => {
    const { viewport, onReachBottom } = await mountArea();
    // maxScroll = 480; exact bottom.
    scrollTo(viewport, 480);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
    expect(onReachBottom.mock.calls[0]?.[0]).toMatchObject({ edge: 'bottom', scrollTop: 480 });

    // Dwell: more scroll events while staying at the edge do not repeat.
    scrollTo(viewport, 480);
    scrollTo(viewport, 480);
    expect(onReachBottom).toHaveBeenCalledTimes(1);

    // Leave the edge, then re-enter.
    scrollTo(viewport, 300);
    scrollTo(viewport, 480);
    expect(onReachBottom).toHaveBeenCalledTimes(2);
  });

  it('fires top when returning from scrolled position and rearms', async () => {
    const { viewport, onReachTop } = await mountArea();
    scrollTo(viewport, 480);
    expect(onReachTop).not.toHaveBeenCalled();
    scrollTo(viewport, 0);
    expect(onReachTop).toHaveBeenCalledTimes(1);
    expect(onReachTop.mock.calls[0]?.[0].edge).toBe('top');

    scrollTo(viewport, 200);
    scrollTo(viewport, 0);
    expect(onReachTop).toHaveBeenCalledTimes(2);
  });

  it('honours reachThreshold for prefetch distance', async () => {
    const { viewport, onReachBottom } = await mountArea({ reachThreshold: 80 });
    // max 480; bottom edge within 80 => scrollTop >= 400.
    scrollTo(viewport, 399);
    expect(onReachBottom).not.toHaveBeenCalled();
    scrollTo(viewport, 400);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
    expect(onReachBottom.mock.calls[0]?.[0]).toMatchObject({ threshold: 80, distance: 80 });
  });

  it('does not fire when content does not overflow, then fires after resize/append', async () => {
    // Non-overflowing content (scrollHeight = clientHeight via the stub: 120).
    defineMetric('scrollHeight', 120);
    const { onReachBottom } = await mountArea();
    // Give ResizeObserver/MutationObserver a chance; jsdom may lack RO.
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    expect(onReachBottom).not.toHaveBeenCalled();

    // Content grows: scrollHeight becomes larger and a mutation/resize sync
    // rebases geometry silently before the user scrolls.
    defineMetric('scrollHeight', 600);
    const viewport = screen.getByLabelText('Reach');
    await act(async () => {
      viewport.append(document.createElement('p'));
      await new Promise((r) => setTimeout(r, 10));
    });
    scrollTo(viewport, 480);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
  });

  it('fires onReachBottom when content is appended after the initial fit (mutation)', async () => {
    defineMetric('scrollHeight', 120);
    const { onReachBottom } = await mountArea();
    expect(onReachBottom).not.toHaveBeenCalled();

    defineMetric('scrollHeight', 600);
    // MutationObserver callback triggers evaluate; jsdom MutationObserver is async.
    await act(async () => {
      const host = screen.getByLabelText('Reach');
      host.append(document.createElement('p'));
      await new Promise((r) => setTimeout(r, 10));
    });
    // Geometry now overflows but position 0 is not bottom; scroll to bottom.
    const viewport = screen.getByLabelText('Reach');
    scrollTo(viewport, 480);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
  });

  it('works with fractional scroll positions via epsilon', async () => {
    const { viewport, onReachBottom } = await mountArea();
    scrollTo(viewport, 479.6);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
  });

  it('can be omitted without errors', async () => {
    render(
      <ScrollArea aria-label="No callbacks">
        <div style={{ height: 1000 }}>Long</div>
      </ScrollArea>,
    );
    const viewport = await screen.findByLabelText('No callbacks');
    scrollTo(viewport, 480);
    expect(viewport).toBeInTheDocument();
  });

  it('passes callbacks through mountScrollArea', async () => {
    const host = document.createElement('div');
    document.body.append(host);
    const onReachBottom = vi.fn();
    let handle: ReturnType<typeof mountScrollArea> | undefined;
    await act(async () => {
      handle = mountScrollArea(host, {
        label: 'Browser reach',
        items: ['a', 'b', 'c'],
        reachThreshold: 10,
        onReachBottom,
      });
      await new Promise((r) => setTimeout(r, 0));
    });
    const viewport = host.querySelector('.prism-scroll-area__viewport') as HTMLElement;
    scrollTopValue = 480;
    fireEvent.scroll(viewport);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
    handle?.();
    host.remove();
  });
});

describe('edge observers are opt-in', () => {
  function installObserverMocks() {
    const observe = vi.fn();
    const unobserve = vi.fn();
    const disconnect = vi.fn();
    class ResizeObserverMock {
      observe = observe;
      unobserve = unobserve;
      disconnect = disconnect;
      constructor(_cb: unknown) {}
    }
    const mutationObserve = vi.fn();
    let mutationCallback: MutationCallback | undefined;
    class MutationObserverMock {
      observe = mutationObserve;
      disconnect = vi.fn();
      constructor(cb: MutationCallback) { mutationCallback = cb; }
    }
    const prevRO = (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
    const prevMO = (globalThis as { MutationObserver?: unknown }).MutationObserver;
    (globalThis as { ResizeObserver?: unknown }).ResizeObserver = ResizeObserverMock;
    (globalThis as { MutationObserver?: unknown }).MutationObserver = MutationObserverMock;
    return {
      observe, unobserve, mutationObserve,
      fireMutations: (records: MutationRecord[]) => mutationCallback?.(records, {} as MutationObserver),
      restore: () => {
        if (prevRO === undefined) delete (globalThis as { ResizeObserver?: unknown }).ResizeObserver;
        else (globalThis as { ResizeObserver?: unknown }).ResizeObserver = prevRO;
        if (prevMO === undefined) delete (globalThis as { MutationObserver?: unknown }).MutationObserver;
        else (globalThis as { MutationObserver?: unknown }).MutationObserver = prevMO;
      },
    };
  }

  it('installs no edge MutationObserver without callbacks and default scroll works', () => {
    // jsdom has no ResizeObserver, so only the MutationObserver spy matters.
    const mutationObserve = vi.fn();
    class MOMock {
      observe = mutationObserve;
      disconnect = vi.fn();
      constructor(_cb: unknown) {}
    }
    const prevMO = (globalThis as { MutationObserver?: unknown }).MutationObserver;
    (globalThis as { MutationObserver?: unknown }).MutationObserver = MOMock;
    try {
      render(
        <ScrollArea aria-label="Default only">
          <div style={{ height: 1000 }}>Long</div>
        </ScrollArea>,
      );
      expect(mutationObserve).not.toHaveBeenCalled();
      const viewport = screen.getByLabelText('Default only');
      expect(() => fireEvent.scroll(viewport)).not.toThrow();
    } finally {
      if (prevMO === undefined) delete (globalThis as { MutationObserver?: unknown }).MutationObserver;
      else (globalThis as { MutationObserver?: unknown }).MutationObserver = prevMO;
    }
  });

  it('observes viewport and direct children only when a callback is provided', () => {
    const mocks = installObserverMocks();
    try {
      render(
        <ScrollArea aria-label="With callback" onReachBottom={() => {}}>
          <ul><li>A</li><li>B</li></ul>
        </ScrollArea>,
      );
      const viewport = screen.getByLabelText('With callback');
      // ResizeObserver receives the viewport plus its direct <ul> child; the
      // nested <li> elements are NOT individually observed.
      const observed = mocks.observe.mock.calls.map(([node]) => node as Element);
      expect(observed).toContain(viewport);
      expect(observed.some((node) => node.tagName === 'UL')).toBe(true);
      expect(observed.some((node) => node.tagName === 'LI')).toBe(false);
      expect(mocks.mutationObserve).toHaveBeenCalledTimes(1);
    } finally {
      mocks.restore();
    }
  });

  it('unobserves removed nodes from mutation records', () => {
    const mocks = installObserverMocks();
    try {
      render(
        <ScrollArea aria-label="Removal" onReachBottom={() => {}}>
          <ul><li key="a">A</li></ul>
        </ScrollArea>,
      );
      const removed = document.createElement('li');
      const record = {
        addedNodes: [],
        removedNodes: [removed],
      } as unknown as MutationRecord;
      mocks.fireMutations([record]);
      expect(mocks.unobserve).toHaveBeenCalledWith(removed);
    } finally {
      mocks.restore();
    }
  });
});

describe('reach threshold updates', () => {
  let scrollTopValue = 0;
  const descriptors: Record<string, PropertyDescriptor | undefined> = {};
  const defineMetric = (prop: string, value: number | (() => number)) => {
    if (!(prop in descriptors)) descriptors[prop] = Object.getOwnPropertyDescriptor(HTMLElement.prototype, prop);
    Object.defineProperty(HTMLElement.prototype, prop, {
      configurable: true,
      get: typeof value === 'function' ? value : () => value,
    });
  };

  beforeEach(() => {
    scrollTopValue = 0;
    Object.defineProperty(HTMLElement.prototype, 'scrollTop', {
      configurable: true,
      get() { return scrollTopValue; },
      set(v: number) { scrollTopValue = v; },
    });
    defineMetric('clientHeight', 120);
    defineMetric('scrollHeight', 600);
  });

  afterEach(() => {
    for (const [prop, descriptor] of Object.entries(descriptors)) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, prop, descriptor);
      else delete (HTMLElement.prototype as unknown as Record<string, unknown>)[prop];
    }
    for (const key of Object.keys(descriptors)) delete descriptors[key];
  });

  it('applies a changed threshold on the next scroll without emitting on prop change', async () => {
    const onReachBottom = vi.fn();
    const { rerender } = render(
      <ScrollArea aria-label="Threshold" reachThreshold={0} onReachBottom={onReachBottom}>
        <div style={{ height: 1000 }}>Long</div>
      </ScrollArea>,
    );
    const viewport = await screen.findByLabelText('Threshold');
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
    // max=480; at 400 with threshold 0, not at bottom.
    scrollTopValue = 400;
    fireEvent.scroll(viewport);
    expect(onReachBottom).not.toHaveBeenCalled();

    rerender(
      <ScrollArea aria-label="Threshold" reachThreshold={100} onReachBottom={onReachBottom}>
        <div style={{ height: 1000 }}>Long</div>
      </ScrollArea>,
    );
    // Prop change alone does not evaluate/notify.
    expect(onReachBottom).not.toHaveBeenCalled();
    fireEvent.scroll(viewport);
    expect(onReachBottom).toHaveBeenCalledTimes(1);
    expect(onReachBottom.mock.calls[0]?.[0].threshold).toBe(100);
  });
});
