import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, waitFor } from '@testing-library/react';
import { mountAccordion } from '../../src/browser/accordion.js';
import { mountAlert } from '../../src/browser/alert.js';
import { mountAvatar } from '../../src/browser/avatar.js';
import { mountBadge } from '../../src/browser/badge.js';
import { mountCard } from '../../src/browser/card.js';
import { mountCheckbox } from '../../src/browser/checkbox.js';
import { mountDropdownMenu } from '../../src/browser/dropdown-menu.js';
import { mountInput } from '../../src/browser/input.js';
import { mountKbd } from '../../src/browser/kbd.js';
import { mountPanel } from '../../src/browser/panel.js';
import { mountProgress } from '../../src/browser/progress.js';
import { mountSeparator } from '../../src/browser/separator.js';
import { mountSpinner } from '../../src/browser/spinner.js';
import { mountSwitch } from '../../src/browser/switch.js';
import { mountTextField } from '../../src/browser/text-field.js';
import { mountTextarea } from '../../src/browser/textarea.js';
import { mountTooltip } from '../../src/browser/tooltip.js';

// One test per new browser mount: it renders into an application-owned div,
// exposes the same DOM/roles as the React component, reports interaction
// through its callback and leaves the container empty after unmount.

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

describe('mountAccordion', () => {
  it('renders items and reports the open item through onValueChange', async () => {
    const onValueChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountAccordion(host, {
        defaultValue: 'one',
        items: [
          { value: 'one', title: 'First', content: 'First body' },
          { value: 'two', title: 'Second', content: 'Second body' },
        ],
        onValueChange,
      });
    });
    const triggers = await waitFor(() => {
      const list = host.querySelectorAll('.prism-accordion-trigger');
      if (list.length !== 2) throw new Error('accordion not mounted');
      return [...list];
    });
    expect(triggers[0]).toHaveTextContent('First');
    expect(host.textContent).toContain('First body');
    await act(async () => { fireEvent.click(triggers[1]!); });
    await waitFor(() => expect(onValueChange).toHaveBeenCalledWith('two'));
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountAlert', () => {
  it('renders a role="alert" with variant, title and description', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountAlert(host, { variant: 'warning', title: 'Check input', description: 'Needs attention' });
    });
    const alert = host.querySelector('[role="alert"]')!;
    expect(alert).toHaveClass('prism-alert');
    expect(alert).toHaveAttribute('data-variant', 'warning');
    expect(host.querySelector('.prism-alert__title')).toHaveTextContent('Check input');
    expect(host.querySelector('.prism-alert__description')).toHaveTextContent('Needs attention');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('falls back to children as the description', async () => {
    await act(async () => { mountAlert(host, { children: 'Plain body' }); });
    expect(host.querySelector('.prism-alert__description')).toHaveTextContent('Plain body');
  });
});

describe('mountAvatar', () => {
  it('renders the fallback when the image has not loaded', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountAvatar(host, { src: 'https://example.invalid/a.png', alt: 'Ada', fallback: 'AD' });
    });
    expect(host.querySelector('.prism-avatar-root')).toBeTruthy();
    // jsdom never loads the image, so Base UI keeps the fallback visible.
    expect(host.querySelector('.prism-avatar-fallback')).toHaveTextContent('AD');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders the default fallback when none is given', async () => {
    await act(async () => { mountAvatar(host); });
    expect(host.querySelector('.prism-avatar-fallback')).toHaveTextContent('?');
  });
});

describe('mountBadge', () => {
  it('accepts text or label and maps the variant', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountBadge(host, { text: 'New', variant: 'success' }); });
    expect(host.querySelector('.prism-badge')).toHaveTextContent('New');
    expect(host.querySelector('.prism-badge')).toHaveAttribute('data-variant', 'success');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
    await act(async () => { mountBadge(host, { label: 'Alias' }); });
    expect(host.querySelector('.prism-badge')).toHaveTextContent('Alias');
  });
});

describe('mountCard', () => {
  it('renders header, content and footer and respects edge', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountCard(host, {
        title: 'Workspace', description: 'A glass surface', body: 'Body content', footer: 'Footer', edge: false,
      });
    });
    const card = host.querySelector('.prism-card')!;
    expect(card).not.toHaveClass('prism-edge');
    expect(host.querySelector('.prism-card__title')).toHaveTextContent('Workspace');
    expect(host.querySelector('.prism-card__description')).toHaveTextContent('A glass surface');
    expect(host.querySelector('.prism-card__content')).toHaveTextContent('Body content');
    expect(host.querySelector('.prism-card__footer')).toHaveTextContent('Footer');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders the refraction edge by default', async () => {
    await act(async () => { mountCard(host, { title: 'Edge' }); });
    expect(host.querySelector('.prism-card')).toHaveClass('prism-edge');
  });
});

describe('mountPanel', () => {
  it('renders header, actions, body and footer with variant and size', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountPanel(host, {
        title: 'Schedule',
        description: 'Next events',
        actions: 'Today',
        body: 'No events left today.',
        footer: 'Open',
        variant: 'accent',
        size: 'lg',
        interactive: true,
      });
    });
    const panel = host.querySelector('.prism-panel')!;
    expect(panel).toHaveAttribute('data-variant', 'accent');
    expect(panel).toHaveAttribute('data-size', 'lg');
    expect(panel).toHaveAttribute('data-interactive', 'true');
    expect(host.querySelector('.prism-panel__title')).toHaveTextContent('Schedule');
    expect(host.querySelector('.prism-panel__actions')).toHaveTextContent('Today');
    expect(host.querySelector('.prism-panel__body')).toHaveTextContent('No events left today.');
    expect(host.querySelector('.prism-panel__footer')).toHaveTextContent('Open');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders the refraction edge by default and accepts children as body', async () => {
    await act(async () => { mountPanel(host, { children: 'Nested content' }); });
    const panel = host.querySelector('.prism-panel')!;
    expect(panel).toHaveClass('prism-edge');
    expect(panel).toHaveAttribute('data-variant', 'default');
    expect(host.querySelector('.prism-panel__body')).toHaveTextContent('Nested content');
  });
});

describe('mountCheckbox', () => {
  it('toggles and reports through onCheckedChange', async () => {
    const onCheckedChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountCheckbox(host, { label: 'Include archived', defaultChecked: true, onCheckedChange });
    });
    const box = host.querySelector('[role="checkbox"]') as HTMLElement;
    expect(box).toHaveAttribute('aria-checked', 'true');
    await act(async () => { fireEvent.click(box); });
    await waitFor(() => expect(onCheckedChange).toHaveBeenCalledWith(false));
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountDropdownMenu', () => {
  it('opens the menu and reports the selected item', async () => {
    const onSelect = vi.fn();
    const itemSelect = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountDropdownMenu(host, {
        trigger: 'Workspace actions',
        items: [
          { label: 'Duplicate', value: 'duplicate', onSelect: itemSelect },
          { label: 'Locked', value: 'locked', disabled: true },
        ],
        onSelect,
      });
    });
    const trigger = host.querySelector('button')!;
    expect(trigger).toHaveTextContent('Workspace actions');
    await act(async () => { fireEvent.click(trigger); });
    const item = await waitFor(() => {
      const found = [...document.querySelectorAll('[role="menuitem"]')].find((el) => el.textContent === 'Duplicate');
      if (!found) throw new Error('menu items not mounted');
      return found;
    });
    await act(async () => { fireEvent.click(item); });
    await waitFor(() => expect(onSelect).toHaveBeenCalledWith('duplicate'));
    expect(itemSelect).toHaveBeenCalled();
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountInput', () => {
  it('renders a native input and reports typing through onChange', async () => {
    const onChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountInput(host, { placeholder: 'Name', defaultValue: 'Ada', onChange });
    });
    const input = host.querySelector('input')!;
    expect(input).toHaveClass('prism-field__input');
    expect(input).toHaveAttribute('placeholder', 'Name');
    expect(input).toHaveValue('Ada');
    await act(async () => { fireEvent.change(input, { target: { value: 'Grace' } }); });
    expect(onChange).toHaveBeenCalledWith('Grace');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountKbd', () => {
  it('renders a kbd element with text or label', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountKbd(host, { text: 'Ctrl' }); });
    expect(host.querySelector('kbd.prism-kbd')).toHaveTextContent('Ctrl');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
    await act(async () => { mountKbd(host, { label: 'Esc' }); });
    expect(host.querySelector('kbd')).toHaveTextContent('Esc');
  });
});

describe('mountProgress', () => {
  it('reports the value and label to assistive technology', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountProgress(host, { value: 55, max: 100, label: 'Sample import' }); });
    const bar = host.querySelector('[role="progressbar"]')!;
    expect(bar).toHaveAttribute('aria-valuenow', '55');
    expect(bar).toHaveAccessibleName('Sample import');
    expect(host.querySelector('.prism-progress-indicator')).toBeTruthy();
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders an indeterminate bar when value is null', async () => {
    await act(async () => { mountProgress(host, { value: null }); });
    const bar = host.querySelector('[role="progressbar"]')!;
    expect(bar).not.toHaveAttribute('aria-valuenow');
  });
});

describe('mountSeparator', () => {
  it('renders a horizontal or vertical separator', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountSeparator(host); });
    expect(host.querySelector('.prism-separator')).toHaveAttribute('data-orientation', 'horizontal');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
    await act(async () => { mountSeparator(host, { orientation: 'vertical' }); });
    expect(host.querySelector('.prism-separator')).toHaveAttribute('data-orientation', 'vertical');
  });
});

describe('mountSpinner', () => {
  it('renders a status with size and label', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountSpinner(host, { size: 'lg', label: 'Loading workspace' }); });
    const spinner = host.querySelector('[role="status"]')!;
    expect(spinner).toHaveClass('prism-spinner');
    expect(spinner).toHaveAttribute('data-size', 'lg');
    expect(spinner).toHaveAttribute('aria-label', 'Loading workspace');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountSwitch', () => {
  it('supports defaultChecked through local state and reports changes', async () => {
    const onCheckedChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountSwitch(host, { label: 'Auto-sync', defaultChecked: true, onCheckedChange });
    });
    const input = host.querySelector('input[role="switch"]') as HTMLInputElement;
    expect(input).toBeChecked();
    await act(async () => { fireEvent.click(input); });
    await waitFor(() => expect(onCheckedChange).toHaveBeenCalledWith(false));
    expect(input).not.toBeChecked();
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountTextField', () => {
  it('associates the label and reports the typed value', async () => {
    const onChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountTextField(host, { label: 'Email', description: 'We never share it', placeholder: 'you@example.invalid', onChange });
    });
    const input = host.querySelector('input')!;
    expect(input).toHaveAccessibleName('Email');
    expect(input).toHaveAccessibleDescription('We never share it');
    await act(async () => { fireEvent.change(input, { target: { value: 'a@b.invalid' } }); });
    expect(onChange).toHaveBeenCalledWith('a@b.invalid');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountTextarea', () => {
  it('renders a textarea and reports typing through onChange', async () => {
    const onChange = vi.fn();
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountTextarea(host, { placeholder: 'Notes', rows: 3, defaultValue: 'Draft', onChange });
    });
    const area = host.querySelector('textarea')!;
    expect(area).toHaveClass('prism-textarea');
    expect(area).toHaveAttribute('rows', '3');
    expect(area).toHaveValue('Draft');
    await act(async () => { fireEvent.change(area, { target: { value: 'Final' } }); });
    expect(onChange).toHaveBeenCalledWith('Final');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});

describe('mountTooltip', () => {
  it('links the trigger to its tooltip description', async () => {
    let unmount: () => void = () => {};
    await act(async () => {
      unmount = mountTooltip(host, { trigger: 'Sync details', content: 'Queued locally', id: 'sync-tip' });
    });
    const trigger = host.querySelector('button')!;
    expect(trigger).toHaveTextContent('Sync details');
    expect(trigger).toHaveAttribute('aria-describedby', 'sync-tip');
    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });
});
