import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { createRef } from 'react';
import { Panel } from '../../src/react/index.js';
import { Panel as PanelKit } from '../../src/kit/panel.js';
import { mountPanel } from '../../src/browser/panel.js';
import { definePrismMountElements } from '../../src/browser/custom-elements.js';

afterEach(() => cleanup());

describe('Panel (React)', () => {
  it('is exported from the /react barrel', () => {
    expect(Panel).toBe(PanelKit);
  });

  it('composes header, title, description, actions, body and footer', () => {
    const { container } = render(
      <Panel aria-label="Schedules">
        <Panel.Header>
          <Panel.Title>Schedule</Panel.Title>
          <Panel.Description>Next events at a glance.</Panel.Description>
          <Panel.Actions><button type="button">Today</button></Panel.Actions>
        </Panel.Header>
        <Panel.Body>No events left today.</Panel.Body>
        <Panel.Footer><button type="button">Open</button></Panel.Footer>
      </Panel>,
    );
    const root = container.querySelector('.prism-panel')!;
    expect(root.tagName).toBe('SECTION');
    expect(root).toHaveClass('prism-root');
    expect(root).toHaveClass('prism-edge');
    expect(root).toHaveAttribute('data-variant', 'default');
    expect(root).toHaveAttribute('data-size', 'md');
    expect(root).not.toHaveAttribute('data-interactive');
    expect(root).toHaveAttribute('aria-label', 'Schedules');
    expect(container.querySelector('.prism-panel__header')).toBeTruthy();
    expect(container.querySelector('.prism-panel__title')?.tagName).toBe('H3');
    expect(container.querySelector('.prism-panel__title')?.textContent).toBe('Schedule');
    expect(container.querySelector('.prism-panel__description')?.textContent).toBe('Next events at a glance.');
    expect(container.querySelector('.prism-panel__actions')).toHaveTextContent('Today');
    expect(container.querySelector('.prism-panel__body')?.textContent).toBe('No events left today.');
    expect(container.querySelector('.prism-panel__footer')).toHaveTextContent('Open');
  });

  it('forwards variant, size, edge and interactive as data attributes and classes', () => {
    const { container } = render(
      <Panel variant="accent" size="sm" interactive edge={false}>Body</Panel>,
    );
    const root = container.querySelector('.prism-panel')!;
    expect(root).toHaveAttribute('data-variant', 'accent');
    expect(root).toHaveAttribute('data-size', 'sm');
    expect(root).toHaveAttribute('data-interactive', 'true');
    expect(root).not.toHaveClass('prism-edge');
    cleanup();

    const { container: inset } = render(<Panel variant="inset" size="lg">Nested</Panel>);
    const nested = inset.querySelector('.prism-panel')!;
    expect(nested).toHaveAttribute('data-variant', 'inset');
    expect(nested).toHaveAttribute('data-size', 'lg');
    // An inset well defaults to no refraction edge; explicit edge re-enables it.
    expect(nested).not.toHaveClass('prism-edge');
    cleanup();
    const { container: insetEdge } = render(<Panel variant="inset" edge>Nested</Panel>);
    expect(insetEdge.querySelector('.prism-panel')).toHaveClass('prism-edge');
  });

  it('accepts a ref on the root and spreads extra props', () => {
    const ref = createRef<HTMLElement>();
    render(<Panel ref={ref} id="schedules-panel" className="custom">Body</Panel>);
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current).toHaveAttribute('id', 'schedules-panel');
    expect(ref.current).toHaveClass('prism-panel', 'custom');
  });

  it('renders a title that can hold an icon and a badge inline', () => {
    render(
      <Panel>
        <Panel.Header>
          <Panel.Title><span aria-hidden="true">◆</span>Inbox<span className="prism-badge">3</span></Panel.Title>
        </Panel.Header>
      </Panel>,
    );
    const title = screen.getByRole('heading', { name: /Inbox/ });
    expect(title).toHaveTextContent('◆Inbox3');
  });

  it('supports flush/bodyPadding, divider, stickyHeader, title icon, and interactive focusability', () => {
    const { container } = render(
      <Panel bodyPadding="none" divider stickyHeader interactive>
        <Panel.Header>
          <Panel.Title icon={<span>★</span>}>Metrics</Panel.Title>
        </Panel.Header>
        <Panel.Body>Table goes here</Panel.Body>
      </Panel>,
    );
    const root = container.querySelector('.prism-panel')!;
    expect(root).toHaveAttribute('data-flush', 'true');
    expect(root).toHaveAttribute('data-divider', 'true');
    expect(root).toHaveAttribute('data-sticky-header', 'true');
    expect(root).toHaveAttribute('tabindex', '0');
    expect(container.querySelector('.prism-panel__title-icon')).toHaveTextContent('★');
  });

  it('supports flush boolean alias and explicit tabIndex override on interactive panel', () => {
    const { container } = render(
      <Panel flush interactive tabIndex={-1}>
        <Panel.Body>Raw</Panel.Body>
      </Panel>,
    );
    const root = container.querySelector('.prism-panel')!;
    expect(root).toHaveAttribute('data-flush', 'true');
    expect(root).toHaveAttribute('tabindex', '-1');
  });

  it('supports collapsible uncontrolled and controlled modes with accessible trigger', () => {
    const onOpenChange = vi.fn();
    render(
      <Panel collapsible defaultOpen={false} onOpenChange={onOpenChange}>
        <Panel.Header>
          <Panel.Title>Details</Panel.Title>
        </Panel.Header>
        <Panel.Body>Hidden content</Panel.Body>
      </Panel>,
    );
    const trigger = screen.getByRole('button', { name: /Details/ });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    const bodyId = trigger.getAttribute('aria-controls')!;
    expect(document.getElementById(bodyId)).toHaveAttribute('hidden');

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById(bodyId)).not.toHaveAttribute('hidden');
    expect(onOpenChange).toHaveBeenCalledWith(true);

    cleanup();
    const controlledChange = vi.fn();
    const { rerender } = render(
      <Panel collapsible open={false} onOpenChange={controlledChange}>
        <Panel.Header>
          <Panel.Title>Controlled</Panel.Title>
        </Panel.Header>
        <Panel.Body>Body</Panel.Body>
      </Panel>,
    );
    const ctrlTrigger = screen.getByRole('button', { name: /Controlled/ });
    expect(ctrlTrigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(ctrlTrigger);
    expect(controlledChange).toHaveBeenCalledWith(true);
    // Controlled stays closed until parent updates open prop
    expect(ctrlTrigger).toHaveAttribute('aria-expanded', 'false');
    rerender(
      <Panel collapsible open onOpenChange={controlledChange}>
        <Panel.Header>
          <Panel.Title>Controlled</Panel.Title>
        </Panel.Header>
        <Panel.Body>Body</Panel.Body>
      </Panel>,
    );
    expect(ctrlTrigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders loading and empty states inside Panel.Body', () => {
    const { container, rerender } = render(
      <Panel loading>
        <Panel.Body>Real data</Panel.Body>
      </Panel>,
    );
    const root = container.querySelector('.prism-panel')!;
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(root).toHaveAttribute('data-loading', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
    expect(screen.queryByText('Real data')).not.toBeInTheDocument();

    rerender(
      <Panel empty="No records yet">
        <Panel.Body>Real data</Panel.Body>
      </Panel>,
    );
    expect(root).not.toHaveAttribute('aria-busy');
    expect(screen.getByRole('status')).toHaveTextContent('No records yet');
    expect(screen.queryByText('Real data')).not.toBeInTheDocument();
  });
});

describe('mountPanel', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
    document.body.innerHTML = '';
  });

  it('renders header, actions, body and footer and respects variant/size/interactive', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountPanel(host, {
        title: 'Schedule',
        description: 'Next events at a glance.',
        actions: 'Today',
        body: 'No events left today.',
        footer: 'Open',
        variant: 'accent',
        size: 'sm',
        interactive: true,
      });
    });
    const panel = host.querySelector('.prism-panel')!;
    expect(panel).toHaveAttribute('data-variant', 'accent');
    expect(panel).toHaveAttribute('data-size', 'sm');
    expect(panel).toHaveAttribute('data-interactive', 'true');
    expect(host.querySelector('.prism-panel__title')).toHaveTextContent('Schedule');
    expect(host.querySelector('.prism-panel__description')).toHaveTextContent('Next events at a glance.');
    expect(host.querySelector('.prism-panel__actions')).toHaveTextContent('Today');
    expect(host.querySelector('.prism-panel__body')).toHaveTextContent('No events left today.');
    expect(host.querySelector('.prism-panel__footer')).toHaveTextContent('Open');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders the refraction edge by default and accepts children as a body alias', async () => {
    await act(async () => { mountPanel(host, { children: 'Nested content' }); });
    const panel = host.querySelector('.prism-panel')!;
    expect(panel).toHaveClass('prism-edge');
    expect(panel).not.toHaveAttribute('data-interactive');
    expect(host.querySelector('.prism-panel__header')).toBeNull();
    expect(host.querySelector('.prism-panel__body')).toHaveTextContent('Nested content');
  });

  it('leaves the edge off for inset panels unless it is requested explicitly', async () => {
    await act(async () => { mountPanel(host, { variant: 'inset', body: 'Well' }); });
    expect(host.querySelector('.prism-panel')).not.toHaveClass('prism-edge');
    await act(async () => { mountPanel(host, { variant: 'inset', edge: true, body: 'Well' }); });
    expect(host.querySelector('.prism-panel')).toHaveClass('prism-edge');
  });

  it('omits the edge when edge is false', async () => {
    await act(async () => { mountPanel(host, { body: 'Plain', edge: false }); });
    expect(host.querySelector('.prism-panel')).not.toHaveClass('prism-edge');
  });
});

describe('<prism-x-panel> light tag shell', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    definePrismMountElements();
  });

  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('registers prism-x-panel', () => {
    expect(customElements.get('prism-x-panel')).toBeDefined();
  });

  it('mounts from attributes, re-renders on attribute changes and unmounts on disconnect', async () => {
    const el = document.createElement('prism-x-panel') as HTMLElement;
    el.setAttribute('title', 'Schedule');
    el.setAttribute('description', 'Next events');
    el.setAttribute('body', 'No events left today.');
    el.setAttribute('footer', 'Open');
    el.setAttribute('actions', 'Today');
    el.setAttribute('variant', 'accent');
    el.setAttribute('size', 'sm');
    el.setAttribute('interactive', '');
    document.body.append(el);

    const panel = await waitFor(() => {
      const found = el.querySelector('.prism-panel');
      if (!found) throw new Error('panel not mounted');
      return found;
    });
    expect(panel).toHaveAttribute('data-variant', 'accent');
    expect(panel).toHaveAttribute('data-size', 'sm');
    expect(panel).toHaveAttribute('data-interactive', 'true');
    expect(el.querySelector('.prism-panel__title')).toHaveTextContent('Schedule');
    expect(el.querySelector('.prism-panel__body')).toHaveTextContent('No events left today.');
    expect(el.querySelector('.prism-panel__footer')).toHaveTextContent('Open');

    await act(async () => { el.setAttribute('title', 'Updated schedule'); });
    await waitFor(() => expect(el.querySelector('.prism-panel__title')).toHaveTextContent('Updated schedule'));

    await act(async () => { el.setAttribute('edge', 'false'); });
    await waitFor(() => expect(el.querySelector('.prism-panel')).not.toHaveClass('prism-edge'));

    el.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector('.prism-panel')).toBeNull();
  });
});
