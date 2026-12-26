import { createRoot } from 'react-dom/client';
import { Progress } from '../kit/progress.js';

export interface BrowserProgressOptions {
  /** Current value; `null` renders an indeterminate bar. */
  value?: number | null;
  label?: string;
  max?: number;
}

/** Mount a Prism Progress bar into an application-owned container. */
export function mountProgress(container: HTMLElement, options: BrowserProgressOptions = {}) {
  const root = createRoot(container);
  root.render(
    <Progress.Root value={options.value ?? null} max={options.max}>
      {options.label != null && <Progress.Label>{options.label}</Progress.Label>}
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
      <Progress.Value />
    </Progress.Root>,
  );
  return () => root.unmount();
}
