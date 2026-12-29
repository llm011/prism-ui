import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Drawer } from '../../src/react/index.js';
import { Dialog } from '../../src/kit/dialog.js';
import { Drawer as DrawerKit } from '../../src/kit/drawer.js';
import { ThemeProvider } from '../../src/react/theme.js';
import { mountDrawer } from '../../src/browser/drawer.js';
import { primitives } from '../../src/tokens/source.js';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe('z-index stacking tokens', () => {
  it('enforces Drawer < Dialog < Float < Submenu < Toast', () => {
    const z = primitives.z;
    expect(Number(z.drawer)).toBeLessThan(Number(z.dialog));
    expect(Number(z.dialog)).toBeLessThan(Number(z.float));
    expect(Number(z.float)).toBeLessThan(Number(z.sub));
    expect(Number(z.sub)).toBeLessThan(Number(z.toast));
  });
});

describe('Drawer (React)', () => {
  it('is exported from the /react barrel', () => {
    expect(Drawer).toBe(DrawerKit);
  });

  it('opens with side, size, custom CSS variable, and syncs data-prism-theme to portal', async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider defaultPreference="prism">
        <Drawer>
          <Drawer.Trigger className="prism-button">Open drawer</Drawer.Trigger>
          <Drawer.Content
            side="left"
            size="lg"
            style={{ ['--prism-drawer-width' as string]: '480px' }}
            title="Inspect"
            description="Details panel"
            footer={<Drawer.Close className="prism-button">Done</Drawer.Close>}
          >
            <p>Drawer body content</p>
          </Drawer.Content>
        </Drawer>
      </ThemeProvider>,
    );

    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    await user.click(trigger);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('data-side', 'left');
    expect(dialog).toHaveAttribute('data-size', 'lg');
    expect(dialog).toHaveAttribute('data-prism-theme', 'prism');
    expect(dialog.style.getPropertyValue('--prism-drawer-width')).toBe('480px');
    expect(screen.getByText('Inspect')).toBeInTheDocument();
    expect(screen.getByText('Details panel')).toBeInTheDocument();
    expect(screen.getByText('Drawer body content')).toBeInTheDocument();

    const backdrop = document.querySelector('.prism-drawer-backdrop');
    expect(backdrop).toHaveAttribute('data-prism-theme', 'prism');

    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('supports compound subcomponents and controlled open/onOpenChange', async () => {
    const onOpenChange = vi.fn();
    render(
      <Drawer open onOpenChange={onOpenChange}>
        <Drawer.Content side="bottom" size="xl">
          <Drawer.Header>
            <Drawer.Title>Bottom Sheet</Drawer.Title>
            <Drawer.Description>Summary</Drawer.Description>
            <Drawer.Close aria-label="Close sheet">×</Drawer.Close>
          </Drawer.Header>
          <Drawer.Body>Sheet body</Drawer.Body>
          <Drawer.Footer>Sheet footer</Drawer.Footer>
        </Drawer.Content>
      </Drawer>,
    );

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('data-side', 'bottom');
    expect(dialog).toHaveAttribute('data-size', 'xl');
    expect(screen.getByText('Sheet body')).toBeInTheDocument();
    expect(screen.getByText('Sheet footer')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close sheet' }));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalled());
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false);
  });

  it('dismisses only the topmost layer when Dialog is nested inside Drawer', async () => {
    const user = userEvent.setup();
    render(
      <Drawer>
        <Drawer.Trigger className="prism-button">Open drawer</Drawer.Trigger>
        <Drawer.Content side="right" size="md" title="Parent Drawer">
          <Dialog>
            <Dialog.Trigger className="prism-button">Open dialog</Dialog.Trigger>
            <Dialog.Content title="Child Dialog">
              <p>Inner modal</p>
            </Dialog.Content>
          </Dialog>
        </Drawer.Content>
      </Drawer>,
    );

    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    expect(await screen.findByText('Parent Drawer')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Open dialog' }));
    expect(await screen.findByText('Child Dialog')).toBeInTheDocument();

    // First Escape closes only Child Dialog, leaving Parent Drawer open.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Child Dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Parent Drawer')).toBeInTheDocument();

    // Second Escape closes Parent Drawer.
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByText('Parent Drawer')).not.toBeInTheDocument());
  });
});

describe('mountDrawer', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
  });

  it('mounts, opens, closes and unmounts cleanly', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountDrawer(host, {
        trigger: 'Open details',
        title: 'Stock Details',
        side: 'right',
        size: 'xl',
        body: 'Mounted body',
      });
    });

    const trigger = await waitFor(() => {
      const btn = host.querySelector('button');
      if (!btn) throw new Error('trigger not mounted');
      return btn;
    });
    await act(async () => {
      fireEvent.click(trigger);
    });
    const dialog = await waitFor(() => {
      const el = document.querySelector('.prism-drawer-popup');
      if (!el) throw new Error('drawer not open');
      return el;
    });
    expect(dialog).toHaveAttribute('data-side', 'right');
    expect(dialog).toHaveAttribute('data-size', 'xl');
    expect(dialog).toHaveTextContent('Stock Details');
    expect(dialog).toHaveTextContent('Mounted body');

    await act(async () => {
      unmount();
    });
    expect(document.querySelector('.prism-drawer-popup')).toBeNull();
  });
});
