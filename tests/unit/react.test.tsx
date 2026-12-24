import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Button } from '../../src/react/button.js';
import { Dialog } from '../../src/react/dialog.js';
import { Switch } from '../../src/react/switch.js';
import { TextField } from '../../src/react/field.js';
import { ThemeProvider, useTheme } from '../../src/react/theme.js';

afterEach(() => cleanup());

describe('Button', () => {
  it('is a native button that defaults to type=button', () => {
    render(<Button>Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.tagName).toBe('BUTTON');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-variant', 'secondary');
  });

  it('submits a form when type=submit', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <Button type="submit">Save</Button>
      </form>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it('does nothing when disabled', () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>
      Save
    </Button>);
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});

describe('Dialog', () => {
  it('opens from its trigger and marks the trigger expanded', async () => {
    render(
      <Dialog>
        <Dialog.Trigger>
          <Button>Open</Button>
        </Dialog.Trigger>
        <Dialog.Content title="Rename item">Body</Dialog.Content>
      </Dialog>,
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveAttribute('open'));
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('names the dialog by its title', async () => {
    render(
      <Dialog>
        <Dialog.Trigger>
          <Button>Open</Button>
        </Dialog.Trigger>
        <Dialog.Content title="Rename item" description="Choose a new name.">
          Body
        </Dialog.Content>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveAccessibleName('Rename item');
    // jsdom does not implement the top layer, so the dialog is in the tree
    // before it is opened; assert the wiring rather than visibility.
    expect(dialog).toHaveAccessibleDescription('Choose a new name.');
  });

  it('closes from the close button and reports the source', async () => {
    const onClose = vi.fn();
    const { container } = render(
      <Dialog onClose={onClose}>
        <Dialog.Trigger>
          <Button>Open</Button>
        </Dialog.Trigger>
        <Dialog.Content title="Rename item">Body</Dialog.Content>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    const dialog = container.querySelector('dialog')!;
    await waitFor(() => expect(dialog).toHaveAttribute('open'));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog).not.toHaveAttribute('open'));
    expect(onClose).toHaveBeenCalledWith('close-button');
  });

  it('stays open when a controlled dialog does not change open', () => {
    const { container } = render(
      <Dialog open={false} onClose={() => {}}>
        <Dialog.Trigger>
          <Button>Open</Button>
        </Dialog.Trigger>
        <Dialog.Content title="Rename item">Body</Dialog.Content>
      </Dialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Open' }));
    expect(container.querySelector('dialog')).not.toHaveAttribute('open');
  });
});

describe('Switch', () => {
  it('is announced as a switch with its label', () => {
    const onCheckedChange = vi.fn();
    render(<Switch checked={false} onCheckedChange={onCheckedChange} label="Email notifications" />);
    const control = screen.getByRole('switch', { name: 'Email notifications' });
    fireEvent.click(control);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });
});

describe('TextField', () => {
  it('labels the input and reports values', () => {
    const onChange = vi.fn();
    render(<TextField label="Project name" description="Shown to your team." onChange={onChange} />);
    const input = screen.getByLabelText('Project name');
    expect(input).toHaveAccessibleDescription('Shown to your team.');
    fireEvent.change(input, { target: { value: 'Aurora' } });
    expect(onChange).toHaveBeenCalledWith('Aurora', expect.anything());
  });

  it('marks itself invalid', () => {
    render(<TextField label="Project name" invalid description="Name is required." />);
    expect(screen.getByLabelText('Project name')).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('ThemeProvider', () => {
  it('writes the resolved theme on its wrapper', () => {
    window.localStorage.setItem('prism-ui.theme', 'dark');
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId('probe')).toHaveAttribute('data-prism-theme', 'dark');
    window.localStorage.clear();
  });

  it('throws when useTheme is used outside a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    spy.mockRestore();
  });
});

function Probe() {
  const { resolved } = useTheme();
  return <span data-testid="probe" data-prism-theme={resolved} />;
}
