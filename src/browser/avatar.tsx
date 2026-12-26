import { createRoot } from 'react-dom/client';
import { Avatar } from '../kit/avatar.js';

export interface BrowserAvatarOptions {
  src?: string;
  alt?: string;
  /** Shown when there is no image or it fails to load; defaults to "?". */
  fallback?: string;
}

/** Mount a Prism Avatar into an application-owned container. */
export function mountAvatar(container: HTMLElement, options: BrowserAvatarOptions = {}) {
  const root = createRoot(container);
  root.render(
    <Avatar.Root>
      {options.src != null && <Avatar.Image src={options.src} alt={options.alt ?? ''} />}
      <Avatar.Fallback>{options.fallback ?? '?'}</Avatar.Fallback>
    </Avatar.Root>,
  );
  return () => root.unmount();
}
