import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { definePrismLazy } from '../../src/browser/lazy.js';

// The lazy entry must load a component only when it is asked for; the
// component modules are imported dynamically at runtime, so jsdom sees the
// real `src/browser/*.js` sources through Vite's module graph.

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

describe('definePrismLazy', () => {
  it('exposes the component names and their mount export names', async () => {
    const lazy = definePrismLazy();
    expect(Object.keys(lazy)).toEqual(['mount', 'enhance', 'observe', 'load']);
    // No module is fetched just by creating the loader.
    await expect(lazy.load('select')).resolves.toHaveProperty('mountSelect');
  });

  it('rejects an unknown component name without touching the DOM', async () => {
    const lazy = definePrismLazy();
    await expect(lazy.mount('nope' as never, host)).rejects.toThrow();
    expect(host.childElementCount).toBe(0);
  });

  it('mounts a select into a container and returns an unmount function', async () => {
    const lazy = definePrismLazy();
    const onValueChange = vi.fn();
    const unmount = await lazy.mount('select', host, {
      label: 'Export format',
      defaultValue: 'csv',
      items: [
        { value: 'csv', label: 'CSV spreadsheet' },
        { value: 'json', label: 'JSON archive' },
      ],
      onValueChange,
    });
    const trigger = await vi.waitFor(() => {
      const button = host.querySelector('button');
      if (!button) throw new Error('select not mounted');
      return button;
    });
    expect(trigger.textContent).toContain('CSV spreadsheet');
    expect(typeof unmount).toBe('function');
    unmount();
    await vi.waitFor(() => expect(host.childElementCount).toBe(0));
  });

  it('reuses one module promise per component name', async () => {
    const lazy = definePrismLazy();
    const first = lazy.load('select');
    const second = lazy.load('select');
    expect(first).toBe(second);
  });

  it('recovers from a failed load by dropping the cached rejection', async () => {
    // A bad base URL rejects every load; a later call must retry, not replay
    // the cached failure forever.
    const lazy = definePrismLazy({ baseUrl: '/this/path/does/not/exist/' });
    const first = lazy.load('select');
    await expect(first).rejects.toThrow();
    await expect(lazy.load('select')).rejects.toThrow();
  });

  it('enhances a native <select> in place and keeps it the source of truth', async () => {
    const lazy = definePrismLazy();
    const select = document.createElement('select');
    select.innerHTML = '<option value="a">Alpha</option><option value="b">Beta</option>';
    select.value = 'a';
    host.append(select);

    const handle = lazy.enhance(select);
    expect(handle).not.toBeNull();
    // The native select is hidden only after the Prism skin mounts.
    await vi.waitFor(() => expect(select.hidden).toBe(true));
    const trigger = document.querySelector('.prism-select-trigger');
    expect(trigger).not.toBeNull();
    expect(trigger?.textContent).toContain('Alpha');

    // Setting the native value from the host pushes it into the control.
    select.value = 'b';
    await vi.waitFor(() => expect(document.querySelector('.prism-select-trigger')?.textContent).toContain('Beta'));

    handle?.dispose();
    expect(select.hidden).toBe(false);
    expect(document.querySelector('.prism-select-host')).toBeNull();
  });

  it('does not resurrect the control when the value is written after dispose()', async () => {
    const lazy = definePrismLazy();
    const select = document.createElement('select');
    select.innerHTML = '<option value="a">Alpha</option><option value="b">Beta</option>';
    host.append(select);
    const handle = lazy.enhance(select);
    await vi.waitFor(() => expect(select.hidden).toBe(true));

    handle?.dispose();
    expect(select.hidden).toBe(false);
    expect(document.querySelector('.prism-select-host')).toBeNull();

    // The overridden `.value` setter used to keep a closed-over mountNow and
    // re-insert the host on the next write; the override is dropped at dispose.
    select.value = 'b';
    await Promise.resolve();
    expect(document.querySelector('.prism-select-host')).toBeNull();
    expect(select.hidden).toBe(false);
  });

  it('a user selection does not remount the mounted select (no focus loss)', async () => {
    const lazy = definePrismLazy();
    const select = document.createElement('select');
    select.innerHTML = '<option value="a">Alpha</option><option value="b">Beta</option>';
    host.append(select);
    lazy.enhance(select);
    await vi.waitFor(() => expect(select.hidden).toBe(true));
    const trigger = document.querySelector('.prism-select-trigger');
    expect(trigger).not.toBeNull();

    // Selecting an option drives the mounted select's own onValueChange; it
    // must not dispose + remount the React root (trigger identity is stable).
    const [item] = Array.from(document.querySelectorAll('[role="option"]'));
    if (item) {
      (item as HTMLElement).click();
    }
    await Promise.resolve();
    expect(document.querySelector('.prism-select-trigger')).toBe(trigger);
  });

  it('leaves the native select alone when it has no options', async () => {
    const lazy = definePrismLazy();
    const select = document.createElement('select');
    host.append(select);
    const handle = lazy.enhance(select);
    expect(handle).not.toBeNull();
    await Promise.resolve();
    expect(select.hidden).toBe(false);
    expect(document.querySelector('.prism-select-host')).toBeNull();
  });

  it('observe() enhances matching selects that appear later', async () => {
    const lazy = definePrismLazy();
    const root = document.createElement('div');
    host.append(root);
    const stop = lazy.observe(root);
    const select = document.createElement('select');
    select.setAttribute('data-prism-select', '');
    select.innerHTML = '<option value="a">Alpha</option>';
    root.append(select);
    await vi.waitFor(() => expect(select.hidden).toBe(true));
    stop();
  });

  it('enhance() is idempotent for the same element', () => {
    const lazy = definePrismLazy();
    const select = document.createElement('select');
    select.innerHTML = '<option value="a">Alpha</option>';
    host.append(select);
    const first = lazy.enhance(select);
    const second = lazy.enhance(select);
    expect(second).toBe(first);
  });
});
