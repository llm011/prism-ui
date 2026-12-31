# Prism UI

Prism UI styles mature Base UI primitives, following the composition used by shadcn Base Nova. Prism owns tokens, visual layers, and thin adapters; Base UI owns interactive state, focus, and keyboard behavior.

![Rename workspace dialog rendered over the component catalog in the charcoal-gold dark theme](assets/screenshots/dialog-dark.png)

## Preview

**Live demo: <https://llm011.github.io/prism-ui/>** — the catalog, the browser ESM mounts and the plain-HTML pages, served straight from `main` (no login needed). From a checkout, run `npm ci && npm run playground` for the same pages locally. The dark theme is charcoal with a muted gold accent, light uses a cool indigo accent, and **棱镜 (Prism)** is an opt-in deep-ocean night-glass theme: titanium-cyan surfaces, layered translucent glass, an ambient ocean aurora and an ice-cyan→ocean-blue→champagne-amber refraction edge. **日光棱镜 (Prism Light)** is its glacier daylight twin: the same glass construction (two-tier translucent white sheets, backdrop blur, soft cyan/mint aurora, inner top specular highlight, spectral edge) over a cool ice-cyan paper (`#e5eff4`). Both prism themes are explicit only — System always resolves to light or dark.

| Dark — charcoal & gold | Light — cool indigo | Prism — night glass |
| --- | --- | --- |
| ![Component catalog in dark theme](assets/screenshots/catalog-dark.png) | ![Component catalog in light theme](assets/screenshots/catalog-light.png) | ![Component catalog in prism theme](assets/screenshots/prism-catalog.png) |

Prism Light (glacier day glass) is the fourth theme: `data-prism-theme="prism-light"` — the same layered glass, aurora and refraction edge as prism, over a cool glacier daylight palette (`#e5eff4` app surface, two-tier translucent white glass, an ocean-blue accent and a light ocean-tinted veil in place of the night scrim).

| Table — dark (compact + selectable) | Table — prism-light |
| --- | --- |
| ![DataTable and compact log table in the charcoal-gold dark theme](assets/screenshots/table-dark.png) | ![DataTable and compact log table in the prism-light theme](assets/screenshots/table-prism-light.png) |

Cell dividers are switchable: `dividers="rows"` (default) draws horizontal rules, `dividers="grid"` adds vertical rules between columns, and `dividers="none"` removes them.

| Table — grid dividers (dark) | Table — grid dividers (prism-light) |
| --- | --- |
| ![Table with grid dividers between every cell in the dark theme](assets/screenshots/table-dividers-grid-dark.png) | ![Table with grid dividers between every cell in the prism-light theme](assets/screenshots/table-dividers-grid-prism-light.png) |

Composed overlays keep the same token scope through portals and focus management; selects, fields and menus share the same surfaces and edge language.

![Select dropdown with long option labels](assets/screenshots/select-dark.png)

`Panel` is the dashboard container: header with title / description / actions, body and footer, in `default` (glass), `accent` (spectral frame) and `inset` (muted inner well) variants and three sizes. The same classes, `mountPanel` and `<prism-x-panel>` render it without a bundler.

| Panel — prism (night glass) | Panel — prism-light (day glass) |
| --- | --- |
| ![Dashboard panels in the prism theme](assets/screenshots/panel-prism.png) | ![Dashboard panels in the prism-light theme](assets/screenshots/panel-prism-light.png) |

| Panel — dark | Panel — light |
| --- | --- |
| ![Dashboard panels in the dark theme](assets/screenshots/panel-dark.png) | ![Dashboard panels in the light theme](assets/screenshots/panel-light.png) |

The same design language is available without React or a bundler via the prebundled browser ESM mounts (`mount*` functions, the single non-React entry).

![Vanilla HTML entry with no framework](assets/screenshots/vanilla-html.png)

The catalog adapts to narrow screens with a horizontally scrollable component rail.

![Mobile layout of the catalog](assets/screenshots/mobile-dark.png)

## Local trial from a built package

In the Prism checkout:

```sh
npm ci
npm run check
mkdir -p .probe/local-pack
npm pack --pack-destination .probe/local-pack
```

Install `llm011-prism-ui-<version>.tgz` (the version is whatever `package.json` says; it is printed by `npm pack`) in a **separate local trial workspace** using your package manager (e.g. `npm install /path/to/llm011-prism-ui-<version>.tgz`). Use the tarball, not a source symlink. Do not commit a machine-specific file dependency or the temporary archive. `npm pack` does not publish. The React host supplies React and React DOM (18 or 19); Prism installs Base UI as a dependency.

```tsx
import { Button } from '@llm011/prism-ui/react/button';
import { Dialog } from '@llm011/prism-ui/react/dialog';
import '@llm011/prism-ui/styles.css';

export function Settings() {
  return (
    <Dialog>
      <Dialog.Trigger render={<Button variant="primary" />}>Review</Dialog.Trigger>
      <Dialog.Content title="Review settings" description="Review your changes before continuing."
        footer={<Dialog.Close render={<Button />}>Done</Dialog.Close>}>
        Your changes are ready.
      </Dialog.Content>
    </Dialog>
  );
}
```

`Dialog` uses Base UI `onOpenChange(open, details)` and `details.reason`. The earlier draft's `useDialog` and `onClose` are not the production API. To preserve a custom token scope in a portal, pass `container` to `Dialog.Content`; the Prism React `ThemeProvider` also forwards its selected theme into the popup.

### React Select

```tsx
import { Select } from '@llm011/prism-ui/react/select';
import '@llm011/prism-ui/styles.css';

const formats = [{ value: 'csv', label: 'CSV spreadsheet' }, { value: 'json', label: 'JSON archive' }];

export function ExportFormat() {
  return (
    <Select.Root items={formats} defaultValue="csv" name="format">
      <Select.Label>Export format</Select.Label>
      <Select.Trigger><Select.Value /></Select.Trigger>
      <Select.Content>
        {formats.map(({ value, label }) => <Select.Item key={value} value={value}>{label}</Select.Item>)}
      </Select.Content>
    </Select.Root>
  );
}
```

For a controlled field, pass `value` and `onValueChange` to `Select.Root`. Keep stable option values separate from visible labels. Use `Select.Content container` for a host-specific theme scope outside Prism's `ThemeProvider`. Without React, use `mountSelect` from `browser/select.js` (see below).

### Browser mounts, same tarball

Copy **the whole** installed `dist/browser/` directory and `dist/styles.css` to your static assets. All browser ESM files are flat and use same-directory relative imports (`./prism-chunk-*.js`); there is no `chunks/` subdirectory. Flat files can be copied side by side into any single-level static directory; keep relative paths intact and serve over HTTP from the host's own origin (including when deployed below a URL prefix). No npm, bundler, React global, CDN or host React install is needed in the browser. The built modules contain a shared React runtime chunk loaded once per page. Load one stylesheet per document.

```html
<link rel="stylesheet" href="./prism/styles.css">
<div id="review"></div>
<script type="module">
  import { mountDialog } from './prism/browser/dialog.js';
  const unmount = mountDialog(document.querySelector('#review'), {
    trigger: 'Review', title: 'Review settings', body: 'Your changes are ready.'
  });
  // Call unmount() before removing the container in a long-lived page.
</script>
```

Prism has two entry points, and they cover the same 30 components one-to-one: the React components (`/react/*`) and the browser mounts (`/browser/*`, `mount<Name>`). For Button only, import `mountButton` from `browser/button.js` and pass `{ label: 'Save', variant: 'primary', onClick }`. Incremental migration can start with a single mounted control; never mount over host-owned children you intend to keep.

#### Mount functions

| Import (`browser/<name>.js`) | Export | Options |
| --- | --- | --- |
| `button` | `mountButton` | `{ label, variant, onClick }` |
| `dialog` | `mountDialog` | `{ trigger, title, description, body, closeLabel, onOpenChange }` |
| `select` | `mountSelect` | `{ items: [{ value, label, disabled? }], defaultValue, value, onValueChange, label?, placeholder?, name?, disabled? }` |
| `tabs` | `mountTabs` | `{ items: [{ value, label, content?, disabled? }], defaultValue, value, ariaLabel?, onValueChange }` |
| `popover` | `mountPopover` | `{ trigger, title, description, body, content, closeLabel, side, align, onOpenChange }` |
| `alert-dialog` | `mountAlertDialog` | `{ trigger, title, description, body, confirmLabel, cancelLabel, tone, onConfirm, onOpenChange }` |
| `preview-card` | `mountPreviewCard` | `{ trigger, href, title, description, body, content, delay, closeDelay, side, align }` |
| `radio-group` | `mountRadioGroup` | `{ items: [{ value, label, disabled? }], defaultValue, value, ariaLabel?, name?, disabled?, onValueChange }` |
| `slider` | `mountSlider` | `{ min, max, step, defaultValue, value, label, ariaLabel, disabled, onValueChange, onValueCommitted }` |
| `toggle` | `mountToggle` | `{ label, defaultPressed, pressed, disabled, onPressedChange }` |
| `toggle-group` | `mountToggleGroup` | `{ items: [{ value, label, disabled? }], defaultValue, value, multiple, disabled, orientation, ariaLabel, onValueChange }` |
| `accordion` | `mountAccordion` | `{ items: [{ value, title, content }], defaultValue, value, multiple, disabled, onValueChange }` |
| `alert` | `mountAlert` | `{ variant: 'info' | 'success' | 'warning' | 'danger', title, description, children }` |
| `avatar` | `mountAvatar` | `{ src, alt, fallback }` |
| `badge` | `mountBadge` | `{ text | label, variant }` |
| `card` | `mountCard` | `{ title, description, body, footer, edge }` |
| `panel` | `mountPanel` | `{ title, description, actions, body, children, footer, variant: 'default' | 'accent' | 'inset', size: 'sm' | 'md' | 'lg', edge, interactive, className }` |
| `checkbox` | `mountCheckbox` | `{ label, checked, indeterminate, defaultChecked, disabled, name, onCheckedChange }` |
| `dropdown-menu` | `mountDropdownMenu` | `{ trigger, items: [{ label, value?, onSelect?, disabled? }], side, align, sideOffset, arrow, className, onSelect }` |
| `input` | `mountInput` | `{ type, name, placeholder, value, defaultValue, disabled, ariaLabel, onChange }` |
| `kbd` | `mountKbd` | `{ text | label }` |
| `progress` | `mountProgress` | `{ value, label, max }` |
| `separator` | `mountSeparator` | `{ orientation: 'horizontal' | 'vertical' }` |
| `scroll-area` | `mountScrollArea` | `{ content`, `children`, `items: string[] \| { label }[]`, `listClassName`, `itemClassName`, `className`, `style`, `label`, `verticalScrollbar`, `horizontalScrollbar`, `scrollbarVisibility: 'always' \| 'hover'`, `keepMounted`, `reachThreshold`, `onScroll`, `onReachTop`, `onReachBottom }`; returns a callable handle with `.viewport` and `.scrollTo({ top, left, behavior })` |
| `table` | `mountTable` | `{ columns: [{ key, header, sortable?, type?, statusMap?, labelMap?, format?, align?, width?, sticky?, hideBelow? }], rows, caption?, size?, stickyHeader?, zebra?, hover?, dividers?, loading?, empty?, selectable?, defaultSort?, sort?, onSortChange?, selectedKeys?, defaultSelectedKeys?, onSelectionChange?, onRowClick? }`; returns a handle with `.update(options)` |
| `table` | `enhanceTable` | `enhanceTable(tableElement, { columns?, hideSource?, observe?, ...tableOptions })` — parses a native `<table>` in place; returns `.refresh()`, `.setRows(rows)` and an unmount that restores the original table |
| `spinner` | `mountSpinner` | `{ size: 'sm' | 'md' | 'lg', label }` |
| `switch` | `mountSwitch` | `{ label, checked, defaultChecked, disabled, onCheckedChange }` |
| `text-field` | `mountTextField` | `{ label, description, invalid, placeholder, value, defaultValue, disabled, name, type, onChange }` |
| `textarea` | `mountTextarea` | `{ placeholder, rows, value, defaultValue, disabled, name, ariaLabel, onChange }` |
| `tooltip` | `mountTooltip` | `{ trigger, content, side, align, sideOffset, arrow, className, id }` |

Every `mount*` function returns an unmount function and reports changes through its callbacks (`onValueChange`, `onCheckedChange`, `onChange`, `onSelect`). `mountSwitch`, `mountSelect` and `mountTable` also expose `update(options)` on that function for hosts that own a controlled `checked` / `value` / rows and want to push a fresh one without unmounting; the other mounts take their options once (re-mount to change them).

```html
<link rel="stylesheet" href="./prism/styles.css">
<div id="format"></div>
<script type="module">
  import { mountSelect } from './prism/browser/select.js';
  const unmount = mountSelect(document.querySelector('#format'), {
    label: 'Export format', placeholder: 'Choose a format', defaultValue: 'csv',
    items: [{ value: 'csv', label: 'CSV spreadsheet' }, { value: 'json', label: 'JSON archive' }],
    onValueChange: (value) => console.log('selected', value),
  });
</script>
```

#### Light tag shell (`browser/elements.js`)

`definePrismMountElements()` registers Shadow-DOM-free custom elements that mount the same `mount*` functions into their own light DOM, so the global stylesheet and themed portals apply directly. It is idempotent (already-defined tags are skipped); `mountElements()` registers and returns the helper. Use it from a plain module script:

```html
<script type="module">
  import { definePrismMountElements } from './prism/browser/elements.js';
  definePrismMountElements();
</script>
<prism-x-select name="format" label="Export format" default-value="csv"
  items='[{"value":"csv","label":"CSV spreadsheet"},{"value":"json","label":"JSON archive"}]'></prism-x-select>
<script type="module">
  document.querySelector('prism-x-select').addEventListener('prism-change', (event) => {
    console.log('selected', event.detail.value);
  });
</script>
```

Each tag observes its attributes (`items`, `label`, `placeholder`, `value`, `default-value`, `name`, `disabled`, …) and re-mounts when an observed attribute changes on a connected element. Callbacks are available both as JS properties (`el.onValueChange = ...`) and as bubbling `CustomEvent`s (`bubbles: true, composed: true`): `prism-change` (value/selection), `prism-open-change` (popover/alert-dialog open state), and `prism-pressed-change` (toggle). Never rely on mount calls inside the same synchronous stack as disconnect; the shell unmounts on a microtask after the element leaves the document.

| Tag | Mount function | Events |
| --- | --- | --- |
| `<prism-x-select>` | `mountSelect` | `prism-change` (`detail.value: string`) |
| `<prism-x-tabs>` | `mountTabs` | `prism-change` (`detail.value: string`) |
| `<prism-x-popover>` | `mountPopover` | `prism-open-change` (`detail.value: boolean`) |
| `<prism-x-alert-dialog>` | `mountAlertDialog` | `prism-open-change`; `onConfirm` |
| `<prism-x-preview-card>` | `mountPreviewCard` | — |
| `<prism-x-panel>` | `mountPanel` | — |
| `<prism-x-radio-group>` | `mountRadioGroup` | `prism-change` (`detail.value: string`) |
| `<prism-x-slider>` | `mountSlider` | `prism-change` (`detail.value: number`) |
| `<prism-x-toggle>` | `mountToggle` | `prism-pressed-change` (`detail.value: boolean`) |
| `<prism-x-toggle-group>` | `mountToggleGroup` | `prism-change` (`detail.value: string[]`) |

The older `/elements` entry remains available for draft comparison; it is **frozen**: `<prism-button>` and `<prism-dialog>` are Shadow-DOM Web Components, not the Base UI integration, and receive no new components. Do not mix them into the same trial or reuse their names (the light shell uses the `prism-x-*` prefix to avoid collisions).

#### Lazy imports (`browser/lazy.js`)

Static `import { mountSelect } from './browser/select.js'` loads the component **and** the shared React/Base UI runtime on first paint, even on pages that never open a select. `browser/lazy.js` is a ~1.7 kB gzip loader: it holds no component and fetches `browser/<name>.js` only when the host asks for that component (`mount`), or when a native `<select data-prism-select>` is upgraded (`enhance`). The module that is loaded is the same `browser/<name>.js` the static import would give you, so behaviour, theme and accessibility are identical.

```html
<link rel="stylesheet" href="./prism/styles.css">
<script type="module">
  import { definePrismLazy } from './prism/browser/lazy.js';
  const prism = definePrismLazy();          // no component module is fetched yet

  // 1. On demand — the select module loads the first time this runs.
  const unmount = await prism.mount('select', document.querySelector('#slot'), {
    label: 'Export format', defaultValue: 'csv',
    items: [{ value: 'csv', label: 'CSV' }, { value: 'json', label: 'JSON' }],
    onValueChange: (value) => console.log('selected', value),
  });

  // 2. Progressive enhancement — a native <select> stays the source of truth.
  const select = document.querySelector('#format');
  select.addEventListener('change', () => console.log('native value', select.value));
  prism.enhance(select);                    // hides the native element, shows the Prism one
  prism.observe(document.body);             // also enhance [data-prism-select] added later
</script>
<select id="format" data-prism-select>
  <option value="csv">CSV</option><option value="json">JSON</option>
</select>
```

`definePrismLazy()` returns `{ mount, enhance, observe, load }`:

- `mount(name, container, options)` — load (once, cached; a failed load is retried on the next call) and call the component's `mount<Name>`; resolves to its unmount function.
- `enhance(select)` — upgrade a native `<select>` in place. The original stays in the DOM (hidden) as the single source of truth: `select.value` reads/writes, `select.options`, `select.onchange` and `querySelectorAll('select')` keep working. With no options, or when the module fails to load, the native element is left as it was.
- `observe(root)` — enhance every `select[data-prism-select]` under `root` now and watch for new ones. Returns a disconnect function.
- `load(name)` — the cached module promise (undefined for an unknown name returns a rejection).

`baseUrl` (optional) is the directory the component modules live under, with a trailing slash; the default is the directory this file was loaded from, so copying `dist/browser/` flat and importing `./lazy.js` from anywhere in it needs no configuration. In a host with a URL prefix (for example `/ui/`), pass `{ baseUrl: '/ui/' }` or the full `/ui/browser/` prefix that matches where you copied the files. Responsive to `prefers-reduced-motion`, `prefers-contrast`, and the theme attribute exactly like the static mounts — it is the same code underneath.

#### Display components through mounts

`Badge`, `Card`, `Alert`, `Spinner`, `Kbd` and `Separator` are mounted the same way as every other component — with `mount<Name>` from `browser/<name>.js`:

```html
<link rel="stylesheet" href="./prism/styles.css">
<div id="badge"></div><div id="card"></div><div id="alert"></div>
<script type="module">
  import { mountBadge } from './prism/browser/badge.js';
  import { mountCard } from './prism/browser/card.js';
  import { mountAlert } from './prism/browser/alert.js';

  mountBadge(document.querySelector('#badge'), { text: 'New', variant: 'primary' });
  mountCard(document.querySelector('#card'), {
    title: 'Sample workspace', description: 'A raised glass surface.', body: 'Body content.', footer: 'Open',
  });
  mountAlert(document.querySelector('#alert'), {
    variant: 'warning', title: 'Check your input', description: 'Some fields still need attention.',
  });
</script>
```

Variants: badge `secondary|primary|success|warning|danger|outline`; alert `info|success|warning|danger`; spinner `sm|md|lg`; separator `horizontal|vertical`. These mounts render the shared stylesheet classes (`.prism-badge`, `.prism-card__*`, `.prism-alert__*`, `.prism-spinner`, `.prism-kbd`, `.prism-separator`) exactly like their React counterparts.

#### Panel — dashboard panels without a bundler

`Panel` is the structural container for dashboards: a header (`Title`, `Description`, trailing `Actions`), a `Body` and an optional `Footer`. `Card` remains the small summary card; use `Panel` when a page needs titled panels that stay consistent across systems.

```tsx
import { Panel, Badge, Button } from '@llm011/prism-ui/react';
import '@llm011/prism-ui/styles.css';

export function SchedulePanel() {
  return (
    <Panel variant="default" size="md">
      <Panel.Header>
        <Panel.Title>Schedule<Badge variant="secondary">3</Badge></Panel.Title>
        <Panel.Description>Next events at a glance.</Panel.Description>
        <Panel.Actions><Button size="sm">Today</Button></Panel.Actions>
      </Panel.Header>
      <Panel.Body>No events left today.</Panel.Body>
      <Panel.Footer><Button size="sm" variant="primary">Open calendar</Button></Panel.Footer>
    </Panel>
  );
}
```

- `variant` — `default` (raised glass surface), `accent` (prism spectral frame in cool → mid → warm + faint accent wash), `inset` (muted inner well for nested sections; no glass, no shadow, no edge by default).
- `size` — `sm` / `md` (default) / `lg`; changes padding, gap and title size.
- `interactive` — `data-interactive` lifts the border to the accent and the shadow on hover / focus-within.
- `edge` — the refraction hairline and glass sheen, on by default (off for `inset` unless `edge` is passed explicitly).

Plain HTML uses the same classes and data attributes — no React, no bundler:

```html
<link rel="stylesheet" href="./prism/styles.css">
<section class="prism-panel prism-root prism-edge" data-variant="accent" data-size="md" data-interactive>
  <header class="prism-panel__header">
    <h2 class="prism-panel__title">Inbox</h2>
    <p class="prism-panel__description">Unread messages across channels.</p>
    <div class="prism-panel__actions"><button class="prism-button" data-size="sm" type="button">Sync</button></div>
  </header>
  <div class="prism-panel__body">2 messages need a reply before noon.</div>
  <footer class="prism-panel__footer"><button class="prism-button" data-variant="primary" data-size="sm" type="button">Open</button></footer>
</section>
```

The same composition is available as `mountPanel(container, options)` from `browser/panel.js` and as `<prism-x-panel title="…" description="…" actions="…" body="…" footer="…" variant="accent" size="md">` from `browser/elements.js`. See `/panels/` for a full dashboard-style page (grid, nested inset, interactive, all themes).

#### Table — high-density data, no framework required

`Table` (React compound) and `DataTable` (data-driven) render a semantic `<table>` inside a scrollable, themed glass surface. `mountTable` is the browser mount for hosts without React, and `enhanceTable` upgrades an existing native `<table>` in place (the source table stays in the DOM, hidden, and is restored on unmount).

```tsx
import { DataTable } from '@llm011/prism-ui/react/table';
import '@llm011/prism-ui/styles.css';

export function RequestLog() {
  return (
    <DataTable
      caption="Recent requests"
      size="compact"
      stickyHeader
      selectable
      columns={[
        { key: 'time', header: 'Time', sortable: true },
        { key: 'channel', header: 'Channel', sortable: true },
        { key: 'status', header: 'Status', sortable: true, render: (row) => <Badge variant={row.status === 'ok' ? 'success' : 'danger'}>{row.status}</Badge> },
      ]}
      rows={rows}
    />
  );
}
```

Server-less hosts (for example the buddy-proxy admin log) use the prebundled ESM:

```html
<link rel="stylesheet" href="./prism/styles.css">
<div id="log"></div>
<script type="module">
  import { mountTable, enhanceTable } from './prism/browser/table.js';
  const handle = mountTable(document.querySelector('#log'), {
    size: 'compact', stickyHeader: true, selectable: true,
    columns: [
      { key: 'time', header: 'Time', sortable: true },
      { key: 'status', header: 'Status', sortable: true, type: 'badge', statusMap: { success: 'success', error: 'danger', warn: 'warning' } },
    ],
    rows: [{ id: 1, time: '12:01', status: 'success' }],
  });
  // Later: handle.update({ rows: nextRows }) keeps the selected sort and row selection.
  // Or upgrade an existing table in place: const table = enhanceTable(document.querySelector('table')); table.refresh();
</script>
```

`Table` / `DataTable` support controlled or uncontrolled sort (click cycles ascending → descending → none; numeric, string, date and empty-value comparison), row selection with a header checkbox (indeterminate) via Prism Checkbox, `size="compact"` rows at 28 px so a log screen fits 20+ rows, custom cell renderers, `empty`, `loading` skeletons, `stickyHeader`, `zebra`, `dividers` (`'rows'` default horizontal rules, `'grid'` adds vertical rules between columns, `'none'` removes them), horizontal scrolling and `hideBelow` columns. `enhanceTable` reads `<thead>`/`<tbody>`, honours `data-sortable` headers, can supply column options by position (`{ index: 2, type: 'badge', statusMap }`), observes DOM rewrites by default (or use `.refresh()`), and never hides the source table if mounting fails.

#### Scroll Area — themed custom scrollbars with the native scroller

`ScrollArea` composes Base UI's `Root` / `Viewport` / `Scrollbar` / `Thumb` / `Corner` and keeps the native scrolling element as the actual viewport: keyboard scrolling, touch momentum and `scrollTo` all work on it, while the native scrollbar is hidden and replaced by a themed bar that disappears when content fits. Size the root with a height/max-height or a flex class (for example `className="flex-1 min-h-0"`); the viewport fills it.

```tsx
import { useRef } from 'react';
import { ScrollArea } from '@llm011/prism-ui/react/scroll-area';

function ActivityList() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  return (
    <ScrollArea
      viewportRef={viewportRef}
      aria-label="Activity"
      className="flex-1 min-h-0"
      onScroll={(event) => console.log(event.currentTarget.scrollTop)}
    >
      {rows.map((row) => <p key={row.id}>{row.label}</p>)}
    </ScrollArea>
  );
}
```

`viewportRef` is required for imperative geometry (`scrollTo`, `scrollTop`, `scrollHeight`) or an `IntersectionObserver` root, because Base UI's Root is `role="presentation"` and does not forward the viewport ref. `onScroll` is attached directly to the native viewport's `scroll` event (it receives the React `UIEvent`; read `event.currentTarget.scrollTop`). Pass `horizontalScrollbar` for the horizontal axis, `scrollbarVisibility="hover"` to fade bars out at rest and reveal them on hover/scroll/keyboard focus, and `keepMounted` to keep a non-overflowing bar in the DOM. Hover selectors target each area's own direct bars, so nested ScrollAreas keep independent visibility modes (an outer `hover` does not hide an inner `always` bar, and hovering only the outer area does not reveal an inner `hover` bar). Disabling a bar (`verticalScrollbar={false}`) hides only the visual affordance: the viewport remains a native scroller reachable by wheel, keyboard (when focusable) and touch.

`onReachTop` / `onReachBottom` are boundary notifications only: each fires **once per entry** when the viewport comes within `reachThreshold` pixels (default `0`, exact edge with sub-pixel tolerance), stays silent while dwelling, and rearms after the edge is left. They never fire on mount, never fire while content does not overflow, and are not fetch, infinite-scroll or pull-to-refresh triggers — hosts own the in-flight/has-more guard and may receive `{ edge, scrollTop, distance, threshold }`. Geometry changes (resize, append/prepend) silently rebase the edge state; the component never scrolls or loops. Programmatic `scrollTo` emits normal scroll events and therefore reaches the same callbacks. The same props exist on `mountScrollArea`.

**Padded shells.** When the ScrollArea is placed inside a shell that keeps inline padding (a Prism Panel body, for example), add the `prism-scroll-area--bleed` class to that area and set `--prism-scroll-area-bleed` to the shell's inline padding (on the shell or area). Only the explicitly marked area extends to the shell's inner border edge, so its bar hugs the logical inline-end (right in LTR, left in RTL) instead of leaving a padding gutter; an inherited variable alone never moves a nested ScrollArea. The shell inset compensation is independent of the bar track: content keeps the shell's text inset even when the list is short or the bar is disabled, and the 10px bar track is reserved via `padding-inline-end` only while that axis overflows and its bar is enabled, so thumb and content never overlap. Standalone areas need neither the class nor the variable.

The `ScrollArea` namespace also exposes the raw `Root`, `Viewport`, `Scrollbar` (same class contract, with a default thumb), `Thumb`, `Corner` and `Content` for custom compositions. The browser mount `mountScrollArea(container, options)` returns a callable unmount handle that also exposes `.viewport` and `.scrollTo({ top, left, behavior })`; `content`/`children` accept React nodes, and `items` accepts plain strings or `{ label }` rows rendered as escaped text (there is no HTML-string injection option — build markup as nodes in the host if needed).

## Internationalization (i18n)

Prism UI includes a zero-dependency i18n layer exported from `.`, `@llm011/prism-ui/react`, and `@llm011/prism-ui/react/i18n`. It ships two built-in locale packs:

- `en` (`enMessages`, default) — 100% backwards-compatible with 0.5.0.
- `zh-CN` (`zhCNMessages`) — concise Chinese labels and ARIA strings.

### React

Wrap your app (or any subtree) in `<I18nProvider>`. Providers can be nested: omitting `locale` inherits the parent provider's locale and overrides, while passing `locale` switches the base pack for that subtree. Explicit component props always take precedence over provider `messages`, `locale`, and `enMessages`.

```tsx
import { I18nProvider, Pagination, Dialog, Drawer, ToastProvider, DataTable, Panel, Spinner } from '@llm011/prism-ui/react';

export function App() {
  return (
    <I18nProvider
      locale="zh-CN"
      messages={{
        pagination: { rangeSummary: (start, end, total) => `第 ${start}-${end} 条，共 ${total} 条` },
      }}
    >
      <ToastProvider>
        <Pagination page={1} total={95} pageSize={10} showSummary />
        <DataTable columns={[{ key: 'name', header: '名称' }]} rows={[]} selectable />
        <Spinner />
      </ToastProvider>
    </I18nProvider>
  );
}
```

### Browser mounts

Standalone browser mounts fall back to `enMessages` by default. Import `setPrismLocale` from `@llm011/prism-ui/browser/i18n` (shared chunk with the other browser mounts) to switch the global fallback, or pass `locale` / `messages` per mount:

```js
import { setPrismLocale } from '@llm011/prism-ui/browser/i18n';
import { mountPagination } from '@llm011/prism-ui/browser/pagination';

setPrismLocale('zh-CN');

mountPagination(document.querySelector('#pager'), {
  page: 1,
  total: 42,
  pageSize: 10,
  showSummary: true,
});
```

## Coverage and design

See [component coverage](COVERAGE.md) for the reference inventory and entry matrix. Base UI 1.10.0 is MIT. [Base Nova's registry](https://ui.shadcn.com/r/styles/base-nova/registry.json) is a composition reference; no registry implementation or assets are copied. Browser runtime notices (including React and the bundled transitive packages) are shipped in `dist/THIRD-PARTY-NOTICES.txt`.

Load the shared stylesheet once. Use `ThemeProvider`/`useTheme` in React, or set `data-prism-theme="light"`, `"dark"`, `"prism"` or `"prism-light"` on the document in HTML. Remove that attribute to follow the OS; the dark palette is charcoal with a muted gold accent, while `prism` (棱镜, night glass) and `prism-light` (日光棱镜, day glass) are explicit themes that System never selects. The legacy `charcoal-gold` value is accepted and mapped to `dark`. Tokens use the `--prism-` prefix; `--prism-glass-*`, `--prism-control-surface*`, `--prism-backdrop-filter`, `--prism-app-aurora` and `--prism-scrim-strong` are the glass-theme layering tokens (they alias opaque surfaces / `none` in light and dark). Opaque content surfaces and meaningful text contrast take priority: both glass themes choose their inks for AA on the opaque semantic surfaces and on the worst glass-over-aurora composite, and glass collapses to those surfaces under `prefers-reduced-transparency` or `prefers-contrast: more` (also inside shadow roots via `:host-context`); the reduced-transparency scrim follows each theme's own `--prism-scrim-strong` (ocean-night veil for prism, light ocean-tinted veil for prism-light). The cool/warm edge is decorative and reduced under OS contrast/transparency preferences. The catalog's fictional workspace demonstrates wide/narrow layouts and compact spacing separately from theme.

```sh
npm run playground
```

After `npm ci`, `npm run playground` builds and starts the existing catalog (no Storybook). If the preview server is already running, use `npm run build` to refresh its files. Open `/react-catalog/#select` to try Select. Choose **Dark** in the header for the charcoal-gold dark palette, **棱镜** for the night-glass prism theme, or **日光棱镜** for its daylight glass twin; **System** follows the OS light or dark preference (dark uses the same charcoal-gold palette). The Playground uses independently scrollable navigation and content on desktop, with a single horizontally scrollable row of component links on narrow screens. Tab to a link and press Enter to jump; URLs retain the section fragment. Open `/react-catalog/` for the interactive catalog (for example `/react-catalog/#table` for the table story), `/browser/?part=button`, `/browser/?part=dialog`, `/browser/?part=select` or `/browser/?part=tabs` for isolated browser loads, `/browser/` for all mounts, `/prism-tags/` for the pure-static light tag shell page (no bundler), `/browser-parity/` for every browser mount on one static page, `/lazy-imports/` for the on-demand loader (no component fetched until used), `/panels/` for the dashboard panel compositions, and `/vanilla-html/` for the frozen earlier draft. `/components-e2e/` (browser mounts) and `/react-e2e/` (React, real state owners) are the harness pages the Playwright component E2E drives; both take `?theme=light|dark|prism|prism-light`. `npm run check:sizes` measures gzip transfer sizes. The React figures exclude host React/React DOM; browser figures include the shared runtime. CSS is reported separately.

`npm run test:e2e` runs the full Playwright suite against `dist-examples` on port 4173 (Playwright reuses an existing server on that port if one is running). The component-level specs are `tests/e2e/mounts-components.spec.ts` (every `mount*`), `tests/e2e/react-components.spec.ts` (every React component) and `tests/e2e/theme-matrix.spec.ts` (light, dark, prism and prism-light including reduced-motion/reduced-transparency). Run `npm run build` first so the examples contain the current library output.

The versioned npm package (`@llm011/prism-ui`) is the recommended path for React consumers who need dependency resolution and types; the prebundled static assets (`dist/browser/`, `dist/styles.css`) suit consumers who only need same-origin browser ESM. Published versions and integrity hashes are listed on the registry page.

## Releasing

`package.json` `version` is the single source of truth. A release is a `v<version>` git tag on a commit that is already on `main`:

```sh
git checkout main && git pull --ff-only
git tag v0.2.0 && git push origin v0.2.0   # tag name must equal package.json version
```

Pushing the tag runs `.github/workflows/release-npm.yml`, which refuses to publish unless the tag is `v<major>.<minor>.<patch>` matching `package.json`, the tagged commit is on `origin/main`, and `CHANGELOG.md` has a section for that version. It then typechecks, builds, runs the unit tests and pack/size checks, publishes `@llm011/prism-ui` to npm, verifies the published tarball, and creates the GitHub Release with the matching `CHANGELOG.md` section as its notes. An already-published version is never overwritten: bump `package.json` and tag the new version instead. Local `npm publish` is not part of the flow.

The private GitHub Packages mirror uses the same `package.json` version: `publish-github-packages.yml` downloads that version's public tarball and re-publishes it, and `verify-github-packages.yml` verifies it against the registry's advertised integrity. Both workflows read the version from `package.json`, so there is no version number to keep in sync in those files.

## Demo site (GitHub Pages)

The live demo is rebuilt from `main` on every push, not from an npm release, so it always shows the current themes and components. `.github/workflows/deploy-pages.yml` runs `npm run build`, assembles `_site/` with `scripts/assemble-pages.mjs` (which copies `dist-examples/` and adds the landing page at `deploy/pages/index.html`), and publishes it with the official Pages actions. Every link is relative, so the site works under the `/prism-ui/` subpath as well as on the local preview on port 4173. To check the assembled site locally: `npm run build && node scripts/assemble-pages.mjs && npx --yes http-server _site -p 4174`. Pages must be enabled with **Source: GitHub Actions** in the repository settings (`gh api --method POST repos/llm011/prism-ui/pages -f build_type=workflow`); no custom domain is used.

## License

MIT; see [LICENSE](LICENSE).

### Additional React controls

Use `/react/input`, `/react/textarea`, `/react/switch`, `/react/text-field`, `/react/tooltip`, and `/react/dropdown-menu` for independent imports. Input and Textarea accept native React props; label them as you would a native control. Switch keeps its `label` and `onCheckedChange` API and accepts `checked` (controlled) or `defaultChecked` (uncontrolled, the default). Tooltip and DropdownMenu use upstream `Root` and `Trigger render={...}`; place text or menu items inside `Content`, link tooltip descriptions with matching `Trigger aria-describedby` and `Content id`, and pass `container` when styling a custom portal scope. Load `styles.css` once.

`Tooltip.Content` and `DropdownMenu.Content` accept `side`, `align`, `sideOffset` (default `6`), `alignOffset`, `collisionPadding`, `className`, `positionerClassName`, `arrow` (renders a styled `Arrow` pointing at the trigger), forwarded popup props such as `style`, `onClick` (`e.stopPropagation()`) and `ref`, alongside `container`. `Tooltip.Arrow` is also exported directly for manual composition. `DropdownMenu` additionally exposes `Portal`, `Group`, `Label` (alias `GroupLabel`), `Sub` (alias `Submenu`), `SubTrigger` (`SubmenuTrigger`), `SubContent` (defaults `side="right"`, `align="start"`, `alignOffset={-3}`, `sideOffset={0}`), `CheckboxItem`, `CheckboxItemIndicator`, `RadioGroup`, `RadioItem`, `RadioItemIndicator`, `Shortcut` and `Arrow`. `CheckboxItem` and `RadioItem` keep Base UI's default `closeOnClick={false}` so the menu stays open while toggling.

The catalog also ships these components. Each has an independent `/react/<name>` subpath and is exported from `/react`:

| Component | React subpath | Notes |
| --- | --- | --- |
| `Popover` | `/react/popover` | `Root` / `Trigger` / `Content` (title, description, footer, `container`, `side`, `align`, `sideOffset=6`) / `Close` |
| `AlertDialog` | `/react/alert-dialog` | `Root` / `Trigger` / `Content` (`title`, `description`, `footer`, `tone`, `container`) / `Cancel` / `Action` |
| `PreviewCard` | `/react/preview-card` | Hover card: `Root` / `Trigger` (`delay=300`, `closeDelay=200`) / `Content` |
| `RadioGroup` | `/react/radio-group` | `Root` (Base UI RadioGroup) / `Item` (`value`, `label`, `disabled`) |
| `Slider` | `/react/slider` | `Root` / `Label` / `Value` / `Control` / `Track` / `Indicator` / `Thumb` |
| `Toggle` | `/react/toggle` | Pressed state uses `data-pressed` (`pressed`, `defaultPressed`, `onPressedChange`) |
| `ToggleGroup` | `/react/toggle-group` | `Root` (single or `multiple`) / `Item` (`value`) |
| `Badge` | `/react/badge` | `variant`: `secondary` / `primary` / `success` / `warning` / `danger` / `outline` |
| `Card` | `/react/card` | `Card.Header` / `Title` / `Description` / `Content` / `Footer`; `edge` adds the refraction hairline |
| `Panel` | `/react/panel` | `Panel.Header` / `Title` / `Description` / `Actions` / `Body` / `Footer`; `variant`: `default` / `accent` / `inset`, `size`: `sm` / `md` / `lg`, `edge`, `interactive` |
| `Alert` | `/react/alert` | `variant`: `info` / `success` / `warning` / `danger`; `Alert.Title` / `Description` |
| `Spinner` | `/react/spinner` | `size`: `sm` / `md` / `lg`; `label` (default "Loading"); honours `prefers-reduced-motion` |
| `Kbd` | `/react/kbd` | Keyboard key styling for `<kbd>` |
| `Separator` | `/react/separator` | `orientation`: `horizontal` (default) / `vertical` (Base UI Separator) |
| `ScrollArea` | `/react/scroll-area` | Composed `Root`/`Viewport`/`Scrollbar`/`Thumb`/`Corner`/`Content`; `viewportRef` reaches the native scroller, `onScroll` is the **viewport's native scroll handler** (the Base UI event), `onReachTop` / `onReachBottom` (once per edge entry, rearm on leave, `reachThreshold` px), `verticalScrollbar` (default `true`) / `horizontalScrollbar`, `scrollbarVisibility: 'always' \| 'hover'` (default `'always'`; hover fades until pointer/scroll/focus), `keepMounted`, `aria-label` on the focusable viewport; padded shells opt into edge alignment with the `prism-scroll-area--bleed` class plus `--prism-scroll-area-bleed`. Disabling a bar does not disable native wheel/keyboard/touch scrolling |

```tsx
import { Popover, RadioGroup, Slider, Toggle, ToggleGroup } from '@llm011/prism-ui/react';
import '@llm011/prism-ui/styles.css';

export function Filters() {
  return (
    <>
      <Popover>
        <Popover.Trigger render={<button className="prism-button" />}>Filters</Popover.Trigger>
        <Popover.Content title="Filters" description="Narrow the list.">
          <RadioGroup.Root defaultValue="all" aria-label="Scope">
            <RadioGroup.Item value="all" label="Everything" />
            <RadioGroup.Item value="open" label="Open only" />
          </RadioGroup.Root>
        </Popover.Content>
      </Popover>
      <ToggleGroup.Root aria-label="Density">
        <ToggleGroup.Item value="comfortable">Comfortable</ToggleGroup.Item>
        <ToggleGroup.Item value="compact">Compact</ToggleGroup.Item>
      </ToggleGroup.Root>
      <Slider.Root defaultValue={40}>
        <Slider.Label>Volume</Slider.Label>
        <Slider.Value />
        <Slider.Control>
          <Slider.Track><Slider.Indicator /><Slider.Thumb aria-label="Volume" /></Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <Toggle>Bold</Toggle>
    </>
  );
}
```

Overlay `Content` components accept `container` so a host that scopes tokens itself can keep the portal inside that scope. The `ThemeProvider` forwards its resolved theme to portal popups automatically. The `/elements` entry remains a **frozen draft** (Shadow-DOM custom elements, not Base UI); new plain-HTML work should use `/browser/*` mounts or the `prism-x-*` light tag shell described above.
