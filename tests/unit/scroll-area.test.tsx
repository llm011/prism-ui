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
