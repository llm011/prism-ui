import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, waitFor } from '@testing-library/react';
import { mountSelect } from '../../src/browser/select.js';
import { mountTabs } from '../../src/browser/tabs.js';
import { definePrismMountElements } from '../../src/browser/custom-elements.js';

let host: HTMLDivElement;

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.append(host);
});

afterEach(() => {
  host.remove();
});

describe('mountSelect', () => {
  it('renders a trigger and reports the selected value through onValueChange', async () => {
    const onValueChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountSelect(host, {
        label: 'Export format',
        placeholder: 'Choose a format',
        defaultValue: 'csv',
        items: [
          { value: 'csv', label: 'CSV spreadsheet' },
          { value: 'json', label: 'JSON archive' },
        ],
        onValueChange,
      });
    });
    const trigger = await waitFor(() => {
      const el = host.querySelector('button');
      if (!el) throw new Error('trigger not mounted');
      return el;
    });
    expect(trigger.textContent).toContain('CSV spreadsheet');
    await act(async () => { fireEvent.click(trigger); });
    const options = await waitFor(() => {
      const list = document.querySelectorAll('[role="option"]');
      if (!list.length) throw new Error('options not mounted');
      return [...list];
    });
    const json = options.find((el) => el.textContent?.includes('JSON archive'))!;
    await act(async () => {
      fireEvent.pointerDown(json, { pointerType: 'mouse' });
      fireEvent.click(json);
    });
    await waitFor(() => expect(onValueChange).toHaveBeenCalled());
    expect(onValueChange.mock.calls[0]?.[0]).toBe('json');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountTabs', () => {
  it('renders panels and switches tabs through onValueChange', async () => {
    const onValueChange = vi.fn();
    await act(async () => {
      mountTabs(host, {
        ariaLabel: 'Sample views',
        defaultValue: 'overview',
        items: [
          { value: 'overview', label: 'Overview', content: 'Workspace summary' },
          { value: 'activity', label: 'Activity', content: 'No recent changes.' },
        ],
        onValueChange,
      });
    });
    const tabs = await waitFor(() => {
      const list = host.querySelectorAll('[role="tab"]');
      if (list.length !== 2) throw new Error('tabs not mounted');
      return [...list];
    });
    expect(host.querySelector('[role="tabpanel"]')?.textContent).toBe('Workspace summary');
    const activity = tabs.find((el) => el.textContent === 'Activity')!;
    await act(async () => { fireEvent.click(activity); });
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('activity'));
    expect(host.textContent).toContain('No recent changes.');
  });
});

describe('definePrismMountElements', () => {
  it('registers the prism-x-* light DOM tags idempotently', () => {
    definePrismMountElements();
    definePrismMountElements();
    for (const tag of ['prism-x-select', 'prism-x-tabs', 'prism-x-popover', 'prism-x-slider', 'prism-x-toggle', 'prism-x-panel']) {
      expect(customElements.get(tag)).toBeDefined();
    }
    // The legacy draft tags are not redefined here.
    expect(customElements.get('prism-button')).toBeUndefined();
  });

  it('mounts a light DOM select that dispatches prism-change events and cleans up on disconnect', async () => {
    definePrismMountElements();
    const el = document.createElement('prism-x-select') as HTMLElement & { items?: unknown };
    el.setAttribute('items', JSON.stringify([{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }]));
    el.setAttribute('default-value', 'a');
    el.setAttribute('label', 'Pick');
    const events: string[] = [];
    el.addEventListener('prism-change', (event) => events.push((event as CustomEvent).detail.value));
    document.body.append(el);
    const trigger = await waitFor(() => {
      const button = el.querySelector('button');
      if (!button) throw new Error('not mounted');
      return button;
    });
    expect(trigger).toHaveClass('prism-select-trigger');
    await act(async () => { fireEvent.click(trigger); });
    const option = await waitFor(() => {
      const found = [...document.querySelectorAll('[role="option"]')].find((node) => node.textContent?.includes('Beta'));
      if (!found) throw new Error('options not mounted');
      return found;
    });
    await act(async () => {
      fireEvent.pointerDown(option, { pointerType: 'mouse' });
      fireEvent.click(option);
    });
    await waitFor(() => expect(events).toContain('b'));

    el.remove();
    // The shell unmounts on a microtask after disconnecting.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector('button')).toBeNull();
  });

  it('re-mounts when an observed attribute changes and keeps listeners working', async () => {
    definePrismMountElements();
    const el = document.createElement('prism-x-toggle') as HTMLElement;
    el.setAttribute('label', 'Bold');
    const changes: boolean[] = [];
    let propPressed: boolean | undefined;
    (el as HTMLElement & { onPressedChange?: (v: boolean) => void }).onPressedChange = (v) => { propPressed = v; };
    el.addEventListener('prism-pressed-change', (event) => changes.push((event as CustomEvent).detail.value as boolean));
    document.body.append(el);
    const button = await waitFor(() => {
      const found = el.querySelector('button');
      if (!found) throw new Error('not mounted');
      return found;
    });
    expect(button).toHaveTextContent('Bold');
    await act(async () => { fireEvent.click(button); });
    await waitFor(() => expect(changes).toEqual([true]));
    expect(propPressed).toBe(true);

    // Changing an observed attribute re-renders the light DOM.
    await act(async () => { el.setAttribute('label', 'Italic'); });
    await waitFor(() => expect(el.querySelector('button')).toHaveTextContent('Italic'));

    el.remove();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(el.querySelector('button')).toBeNull();
  });
});
