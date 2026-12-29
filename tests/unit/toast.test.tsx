import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Toast, ToastProvider, toast, useToast } from '../../src/react/index.js';
import { Toast as ToastKit } from '../../src/kit/toast.js';
import { mountToast } from '../../src/browser/toast.js';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.useRealTimers();
});

function TriggerDemo() {
  const api = useToast();
  return (
    <div>
      <button type="button" onClick={() => api.toast.info('Info note', { description: 'Details here' })}>
        Add info
      </button>
      <button
        type="button"
        onClick={() => api.toast.danger('Danger alert', { action: <button type="button">Retry</button> })}
      >
        Add danger
      </button>
      <button type="button" onClick={() => api.toast.success('Done', { duration: 1000 })}>
        Add timed
      </button>
      <button type="button" onClick={() => api.dismissAll()}>
        Clear
      </button>
    </div>
  );
}

describe('Toast (React)', () => {
  it('is exported from the /react barrel', () => {
    expect(Toast).toBe(ToastKit);
  });

  it('throws when useToast is called outside ToastProvider', () => {
    const Bad = () => {
      useToast();
      return null;
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Bad />)).toThrow(/ToastProvider/);
    spy.mockRestore();
  });

  it('renders variants with proper aria-live roles, action slot, and manual close', () => {
    render(
      <ToastProvider defaultDuration={0}>
        <TriggerDemo />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add info' }));
    const status = screen.getByRole('status');
    expect(status).toHaveAttribute('aria-live', 'polite');
    expect(status).toHaveAttribute('data-variant', 'info');
    expect(status).toHaveTextContent('Info note');
    expect(status).toHaveTextContent('Details here');

    fireEvent.click(screen.getByRole('button', { name: 'Add danger' }));
    const alert = screen.getByRole('alert');
    expect(alert).toHaveAttribute('aria-live', 'assertive');
    expect(alert).toHaveAttribute('data-variant', 'danger');
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button', { name: 'Dismiss notification' });
    fireEvent.click(closeButtons[0]!);
    expect(screen.queryByText('Info note')).not.toBeInTheDocument();
    expect(screen.getByText('Danger alert')).toBeInTheDocument();
  });

  it('auto-dismisses after duration and pauses on hover/focus', () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <TriggerDemo />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add timed' }));
    const item = screen.getByRole('status');
    expect(item).toHaveTextContent('Done');

    act(() => {
      vi.advanceTimersByTime(500);
    });
    // Hover pauses timer
    fireEvent.mouseEnter(item);
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole('status')).toHaveTextContent('Done');

    // Leave resumes remaining ~500ms
    fireEvent.mouseLeave(item);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(screen.queryByText('Done')).not.toBeInTheDocument();
  });

  it('enforces maxToasts by dropping the oldest notification', () => {
    render(
      <ToastProvider maxToasts={2} defaultDuration={0}>
        <span>app</span>
      </ToastProvider>,
    );

    act(() => {
      toast('First');
      toast('Second');
      toast('Third');
    });

    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.getByText('Third')).toBeInTheDocument();
  });
});

describe('mountToast', () => {
  let host: HTMLDivElement;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
  });

  afterEach(() => {
    host.remove();
  });

  it('mounts viewport, displays initial toasts, pushes via handle, and unmounts', async () => {
    let handle!: ReturnType<typeof mountToast>;
    await act(async () => {
      handle = mountToast(host, {
        defaultDuration: 0,
        position: 'top-right',
        initialToasts: [{ title: 'Ready', variant: 'success' }],
      });
    });

    await waitFor(() => expect(host.textContent).toContain('Ready'));
    const viewport = host.querySelector('.prism-toast-viewport');
    expect(viewport).toHaveAttribute('data-position', 'top-right');

    await act(async () => {
      handle.toast.warning('Check quota');
    });
    await waitFor(() => expect(host.textContent).toContain('Check quota'));

    await act(async () => {
      handle();
    });
    expect(host.childElementCount).toBe(0);
  });
});
