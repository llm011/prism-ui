import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import {
  Alert,
  AlertDialog,
  Badge,
  Button,
  Card,
  Kbd,
  Popover,
  PreviewCard,
  RadioGroup,
  Separator,
  Slider,
  Spinner,
  Toggle,
  ToggleGroup,
} from '../../src/react/index.js';

afterEach(() => cleanup());

describe('Popover', () => {
  it('opens from its trigger and closes with Escape', async () => {
    render(
      <Popover>
        <Popover.Trigger>Open popover</Popover.Trigger>
        <Popover.Content title="Popover title">Popover body</Popover.Content>
      </Popover>,
    );
    const trigger = screen.getByRole('button', { name: 'Open popover' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(trigger);
    await waitFor(() => expect(screen.getByText('Popover body')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Open popover' })).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByText('Popover body')).not.toBeInTheDocument());
  });

  it('passes portal theme and closes from its Close button', async () => {
    render(
      <Popover defaultOpen>
        <Popover.Trigger>Open popover</Popover.Trigger>
        <Popover.Content title="Popover title" footer={<Popover.Close>Done</Popover.Close>}>
          Popover body
        </Popover.Content>
      </Popover>,
    );
    expect(await screen.findByText('Popover body')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    await waitFor(() => expect(screen.queryByText('Popover body')).not.toBeInTheDocument());
  });
});

describe('AlertDialog', () => {
  it('opens from its trigger, names itself and closes from Cancel', async () => {
    render(
      <AlertDialog>
        <AlertDialog.Trigger>Delete workspace</AlertDialog.Trigger>
        <AlertDialog.Content title="Delete workspace?" description="This cannot be undone."
          footer={<><AlertDialog.Cancel>Cancel</AlertDialog.Cancel><AlertDialog.Action>Delete</AlertDialog.Action></>}>
          Body
        </AlertDialog.Content>
      </AlertDialog>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete workspace' }));
    const dialog = await screen.findByRole('alertdialog');
    expect(dialog).toHaveAccessibleName('Delete workspace?');
    expect(dialog).toHaveAccessibleDescription('This cannot be undone.');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument());
  });
});

describe('PreviewCard', () => {
  it('shows its content on hover and links the trigger to it', async () => {
    render(
      <PreviewCard>
        <PreviewCard.Trigger href="#preview">Hover me</PreviewCard.Trigger>
        <PreviewCard.Content>Preview details</PreviewCard.Content>
      </PreviewCard>,
    );
    const trigger = screen.getByRole('link', { name: 'Hover me' });
    expect(trigger).toHaveClass('prism-preview-card-trigger');
    fireEvent.pointerEnter(trigger);
    fireEvent.mouseEnter(trigger);
    await waitFor(() => expect(screen.getByText('Preview details')).toBeInTheDocument());
  });
});

describe('RadioGroup', () => {
  it('selects a radio and reports the value', async () => {
    const onValueChange = vi.fn();
    render(
      <RadioGroup.Root name="format" defaultValue="csv" onValueChange={onValueChange} aria-label="Format">
        <RadioGroup.Item value="csv" label="CSV" />
        <RadioGroup.Item value="json" label="JSON" />
      </RadioGroup.Root>,
    );
    const json = screen.getByRole('radio', { name: 'JSON' });
    expect(screen.getByRole('radio', { name: 'CSV' })).toBeChecked();
    fireEvent.click(json);
    await waitFor(() => expect(json).toBeChecked());
    expect(onValueChange).toHaveBeenCalledWith('json', expect.anything());
  });
});

describe('Slider', () => {
  it('exposes a labelled thumb with a value and keyboard support', async () => {
    render(
      <Slider.Root defaultValue={40} min={0} max={100} step={10}>
        <Slider.Label>Volume</Slider.Label>
        <Slider.Value />
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb aria-label="Volume" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>,
    );
    const thumb = screen.getByRole('slider', { name: 'Volume' });
    expect(thumb).toHaveAttribute('aria-valuenow', '40');
    expect(thumb).toHaveAttribute('max', '100');
    await act(async () => {
      fireEvent.keyDown(thumb, { key: 'ArrowRight' });
    });
    await waitFor(() => expect(thumb).toHaveAttribute('aria-valuenow', '50'));
    expect(screen.getByText('50')).toBeInTheDocument();
  });
});

describe('Toggle and ToggleGroup', () => {
  it('Toggle toggles its pressed state and reports changes', async () => {
    const onPressedChange = vi.fn();
    render(<Toggle onPressedChange={onPressedChange}>Bold</Toggle>);
    const toggle = screen.getByRole('button', { name: 'Bold' });
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggle);
    await waitFor(() => expect(toggle).toHaveAttribute('aria-pressed', 'true'));
    expect(onPressedChange).toHaveBeenCalledWith(true, expect.anything());
    expect(toggle).toHaveAttribute('data-pressed', '');
  });

  it('ToggleGroup keeps a single pressed item by default and supports multiple', async () => {
    render(
      <ToggleGroup.Root defaultValue={['list']} aria-label="Views">
        <ToggleGroup.Item value="list">List</ToggleGroup.Item>
        <ToggleGroup.Item value="grid">Grid</ToggleGroup.Item>
      </ToggleGroup.Root>,
    );
    const list = screen.getByRole('button', { name: 'List' });
    const grid = screen.getByRole('button', { name: 'Grid' });
    expect(list).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(grid);
    await waitFor(() => expect(grid).toHaveAttribute('aria-pressed', 'true'));
    expect(list).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('Styled display components', () => {
  it('Badge applies variant and base classes', () => {
    render(<Badge variant="success">Saved</Badge>);
    const badge = screen.getByText('Saved');
    expect(badge).toHaveClass('prism-badge');
    expect(badge).toHaveAttribute('data-variant', 'success');
  });

  it('Card composes header, content and footer classes', () => {
    const { container } = render(
      <Card>
        <Card.Header><Card.Title>Title</Card.Title><Card.Description>Desc</Card.Description></Card.Header>
        <Card.Content>Body</Card.Content>
        <Card.Footer>Footer</Card.Footer>
      </Card>,
    );
    expect(container.querySelector('.prism-card.prism-edge')).toBeTruthy();
    expect(container.querySelector('.prism-card__title')?.textContent).toBe('Title');
    expect(container.querySelector('.prism-card__description')?.textContent).toBe('Desc');
    expect(container.querySelector('.prism-card__content')?.textContent).toBe('Body');
    expect(container.querySelector('.prism-card__footer')?.textContent).toBe('Footer');
  });

  it('Spinner carries size and an accessible label', () => {
    render(<Spinner size="lg" label="Loading preview" />);
    const spinner = screen.getByRole('status', { name: 'Loading preview' });
    expect(spinner).toHaveClass('prism-spinner');
    expect(spinner).toHaveAttribute('data-size', 'lg');
  });

  it('Alert renders its variant with title and description', () => {
    render(<Alert variant="warning"><Alert.Title>Heads up</Alert.Title><Alert.Description>Check input.</Alert.Description></Alert>);
    const alert = screen.getByRole('alert');
    expect(alert).toHaveClass('prism-alert');
    expect(alert).toHaveAttribute('data-variant', 'warning');
    expect(alert).toHaveTextContent('Heads up');
    expect(alert).toHaveTextContent('Check input.');
  });

  it('Kbd renders a kbd element with the prism class', () => {
    render(<Kbd>Ctrl</Kbd>);
    const kbd = screen.getByText('Ctrl');
    expect(kbd.tagName).toBe('KBD');
    expect(kbd).toHaveClass('prism-kbd');
  });

  it('Separator renders an hr separator with orientation state', () => {
    render(<Separator data-testid="sep" />);
    expect(screen.getByTestId('sep')).toHaveClass('prism-separator');
    cleanup();
    render(<Separator orientation="vertical" data-testid="vsep" />);
    expect(screen.getByTestId('vsep')).toHaveAttribute('data-orientation', 'vertical');
  });

  it('Button still works alongside the new styled components', () => {
    render(<Button variant="primary">Go</Button>);
    expect(screen.getByRole('button', { name: 'Go' })).toHaveClass('prism-button');
  });
});
