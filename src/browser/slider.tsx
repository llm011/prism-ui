import { createRoot } from 'react-dom/client';
import { Slider } from '../kit/slider.js';

export interface BrowserSliderOptions {
  min?: number;
  max?: number;
  step?: number;
  defaultValue?: number;
  value?: number;
  disabled?: boolean;
  /** Accessible name for the thumb. */
  ariaLabel?: string;
  label?: string;
  onValueChange?: (value: number) => void;
  onValueCommitted?: (value: number) => void;
}

/** Mount a single-thumb Prism Slider into an application-owned container. */
export function mountSlider(container: HTMLElement, options: BrowserSliderOptions) {
  const root = createRoot(container);
  root.render(
    <Slider.Root
      min={options.min}
      max={options.max}
      step={options.step}
      defaultValue={options.defaultValue}
      value={options.value}
      disabled={options.disabled}
      onValueChange={(value) => options.onValueChange?.(Array.isArray(value) ? value[0]! : (value as number))}
      onValueCommitted={(value) => options.onValueCommitted?.(Array.isArray(value) ? value[0]! : (value as number))}
    >
      {options.label != null && <Slider.Label>{options.label}</Slider.Label>}
      <Slider.Value />
      <Slider.Control>
        <Slider.Track>
          <Slider.Indicator />
          <Slider.Thumb aria-label={options.ariaLabel ?? options.label} />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>,
  );
  return () => root.unmount();
}
