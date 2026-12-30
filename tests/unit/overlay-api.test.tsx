import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DropdownMenu, Tooltip } from '../../src/react/index.js';

afterEach(() => cleanup());

describe('Tooltip upstream API', () => {
  it('forwards className, positioning, popup props, ref, and arrow', async () => {
    const ref = { current: null as HTMLDivElement | null };
    render(
      <Tooltip.Provider delay={0}>
        <Tooltip.Root defaultOpen>
          <Tooltip.Trigger aria-describedby="tip-ext">Hover me</Tooltip.Trigger>
          <Tooltip.Content
            id="tip-ext"
            ref={ref}
            side="right"
            align="end"
            sideOffset={12}
            alignOffset={4}
            className="custom-tip"
            positionerClassName="custom-pos"
            arrow
            data-testid="tip-popup"
            onClick={(e) => e.stopPropagation()}
          >
            <span>Extended tooltip</span>
          </Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>,
    );

    const popup = await screen.findByRole('tooltip');
    expect(popup).toHaveAttribute('id', 'tip-ext');
    expect(popup).toHaveClass('prism-tooltip', 'custom-tip');
    expect(popup).toHaveAttribute('data-testid', 'tip-popup');
    expect(ref.current).toBe(popup);
    const arrow = popup.querySelector('.prism-arrow');
    expect(arrow).not.toBeNull();
    expect(popup.contains(arrow)).toBe(true);
    expect(popup.parentElement).toHaveClass('prism-float-positioner', 'custom-pos');
    await waitFor(() =>
      expect(screen.getByRole('tooltip').parentElement).toHaveAttribute('data-side', 'right'),
    );
  });

  it('supports composing Tooltip.Arrow directly', async () => {
    render(
      <Tooltip.Provider delay={0}>
        <Tooltip.Root defaultOpen>
          <Tooltip.Trigger>Info</Tooltip.Trigger>
          <Tooltip.Content>
            <Tooltip.Arrow data-testid="direct-arrow" />
            Direct arrow
          </Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>,
    );
    await screen.findByRole('tooltip');
    expect(screen.getByTestId('direct-arrow')).toHaveClass('prism-arrow');
  });
});

describe('DropdownMenu upstream API', () => {
  it('supports Content positioning/className/onClick/ref and items with Shortcut', async () => {
    const onAction = vi.fn();
    const ref = { current: null as HTMLDivElement | null };
    render(
      <DropdownMenu.Root defaultOpen modal={false}>
        <DropdownMenu.Trigger>Open menu</DropdownMenu.Trigger>
        <DropdownMenu.Content
          ref={ref}
          side="top"
          align="end"
          sideOffset={10}
          alignOffset={-2}
          className="w-64 custom-menu"
          positionerClassName="menu-pos"
          arrow
          onClick={(e) => e.stopPropagation()}
        >
          <DropdownMenu.Item className="custom-item" variant="destructive" inset onClick={onAction}>
            Rename
            <DropdownMenu.Shortcut>⌘R</DropdownMenu.Shortcut>
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    );

    const menu = await screen.findByRole('menu');
    expect(menu).toHaveClass('prism-menu', 'w-64', 'custom-menu');
    expect(ref.current).toBe(menu);
    expect(menu.parentElement).toHaveClass('menu-pos');
    expect(menu.parentElement?.querySelector('.prism-arrow')).not.toBeNull();
    const item = screen.getByRole('menuitem', { name: /Rename/ });
    expect(item).toHaveClass('prism-menu-item', 'custom-item');
    expect(item).toHaveAttribute('data-variant', 'destructive');
    expect(item).toHaveAttribute('data-inset', '');
    expect(screen.getByText('⌘R')).toHaveClass('prism-menu-shortcut');

    fireEvent.click(item);
    expect(onAction).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('menu')).not.toBeInTheDocument());
  });

  it('renders Group, Label, CheckboxItem and RadioGroup with default unchecked-on-select behavior', async () => {
    render(
      <DropdownMenu.Root defaultOpen modal={false}>
        <DropdownMenu.Trigger>View</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Group>
            <DropdownMenu.Label>Display</DropdownMenu.Label>
            <DropdownMenu.CheckboxItem defaultChecked>Grid lines</DropdownMenu.CheckboxItem>
          </DropdownMenu.Group>
          <DropdownMenu.RadioGroup defaultValue="list">
            <DropdownMenu.RadioItem value="list">List</DropdownMenu.RadioItem>
            <DropdownMenu.RadioItem value="board">Board</DropdownMenu.RadioItem>
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    );

    const group = await screen.findByRole('group', { name: 'Display' });
    expect(group.querySelector('.prism-menu-label')).toHaveTextContent('Display');

    const checkbox = screen.getByRole('menuitemcheckbox');
    expect(checkbox).toHaveAttribute('aria-checked', 'true');
    expect(checkbox.querySelector('.prism-menu-indicator-slot span')).not.toBeNull();
    fireEvent.click(checkbox);
    await waitFor(() => expect(checkbox).toHaveAttribute('aria-checked', 'false'));
    expect(screen.getByRole('menu')).toBeInTheDocument();

    const board = screen.getByRole('menuitemradio', { name: 'Board' });
    fireEvent.click(board);
    await waitFor(() => expect(board).toHaveAttribute('aria-checked', 'true'));
    expect(screen.getByRole('menuitemradio', { name: 'List' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('renders nested Sub / SubTrigger / SubContent with chevron and submenu items', async () => {
    const onExport = vi.fn();
    render(
      <DropdownMenu.Root defaultOpen modal={false}>
        <DropdownMenu.Trigger>File</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Sub>
            <DropdownMenu.SubTrigger>Export</DropdownMenu.SubTrigger>
            <DropdownMenu.SubContent>
              <DropdownMenu.Item onClick={onExport}>Export PDF</DropdownMenu.Item>
            </DropdownMenu.SubContent>
          </DropdownMenu.Sub>
        </DropdownMenu.Content>
      </DropdownMenu.Root>,
    );

    const subTrigger = await screen.findByRole('menuitem', { name: 'Export' });
    expect(subTrigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(subTrigger.querySelector('.prism-menu-chevron')).not.toBeNull();

    fireEvent.keyDown(subTrigger, { key: 'ArrowRight' });
    const subItem = await screen.findByRole('menuitem', { name: 'Export PDF' }, { timeout: 2000 });
    expect(subItem).toBeInTheDocument();
    fireEvent.click(subItem);
    expect(onExport).toHaveBeenCalledTimes(1);
  });
});
