# Prism UI

Prism UI styles mature [Base UI](https://base-ui.com/) primitives (`1.10.0`, MIT) with a calm, multi-theme design system for **React** (`/react/*`), **prebundled browser ESM** (`/browser/*` `mount*`), and **plain HTML classes**.

**Live demo:** <https://llm011.github.io/prism-ui/> — [React catalog](https://llm011.github.io/prism-ui/react-catalog/) · [Panels](https://llm011.github.io/prism-ui/panels/) · [Browser modules](https://llm011.github.io/prism-ui/browser/) · [Light tag shell](https://llm011.github.io/prism-ui/prism-tags/) · [Lazy imports](https://llm011.github.io/prism-ui/lazy-imports/) · [Browser parity](https://llm011.github.io/prism-ui/browser-parity/)

## Four Themes

Switch themes via `ThemeProvider` / `useTheme` in React or `data-prism-theme="light|dark|prism|prism-light"` on HTML. Removing the attribute follows OS light/dark preference (`system` only resolves to `light` or `dark`). The legacy `charcoal-gold` value maps to `dark`.

| Light — cool indigo | Dark — charcoal & gold |
| --- | --- |
| ![Dashboard panels in light theme](assets/screenshots/panel-light.png) | ![Dashboard panels in dark theme](assets/screenshots/panel-dark.png) |
| **Prism Light — glacier day glass (日光棱镜)** | **Prism — deep-ocean night glass (棱镜)** |
| ![Dashboard panels in prism-light theme](assets/screenshots/panel-prism-light.png) | ![Dashboard panels in prism theme](assets/screenshots/panel-prism.png) |

- **`light`** — crisp opaque neutrals with a muted indigo accent.
- **`dark`** — warm charcoal surfaces with a muted gold accent.
- **`prism-light`** (opt-in) — glacier cyan-blue daylight glass (`#e5eff4` paper, two-tier translucent white sheets at `0.58` / `0.74`, cyan/mint/champagne aurora, 1px top inner specular highlight, ocean-blue accent `#0f5f8c`, ice-cyan → ocean-blue → champagne-amber edge).
- **`prism`** (opt-in) — deep-ocean titanium-cyan night glass (`#07131a` canvas, translucent teal-slate layers, ocean/cyan + subtle amber aurora, `#4bb8db` accent, matching ice-cyan → ocean-blue → champagne-amber edge).

Both glass themes guarantee **WCAG AA contrast (≥ 4.5)** on opaque semantic surfaces and over the brightest aurora stop, and collapse cleanly to solid surfaces under `prefers-reduced-transparency` / `prefers-contrast: more` (including shadow roots via `:host-context`).

To get the exact aurora + frosted-glass backdrop shown above in your own app, add the opt-in `.prism-page` class to `<body>` or your root wrapper (it is not applied globally, so existing host styles stay untouched):

```html
<body class="prism-page">
  ...
</body>
```

Or copy its four declarations directly: `background-color: var(--prism-surface-app); background-image: var(--prism-app-aurora, none); background-attachment: fixed; color: var(--prism-text-1);`. In `light`/`dark` and under `prefers-reduced-transparency` / `prefers-contrast: more`, `--prism-app-aurora` resolves to `none` and it collapses cleanly to a solid background.

## Component Catalog

Every UI component ships as both a React subpath (`@llm011/prism-ui/react/<name>`) and a prebundled browser mount (`browser/<name>.js`). Click **Playground** to jump straight to the live section.

### Actions

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Button** | `/react/button` | `mountButton` | [catalog#button](https://llm011.github.io/prism-ui/react-catalog/#button) · [isolated](https://llm011.github.io/prism-ui/browser/?part=button) |
| **Toggle** | `/react/toggle` | `mountToggle` | [catalog#toggle](https://llm011.github.io/prism-ui/react-catalog/#toggle) |
| **ToggleGroup** | `/react/toggle-group` | `mountToggleGroup` | [catalog#toggle-group](https://llm011.github.io/prism-ui/react-catalog/#toggle-group) |

### Overlays

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Dialog** | `/react/dialog` | `mountDialog` | [catalog#dialog](https://llm011.github.io/prism-ui/react-catalog/#dialog) · [isolated](https://llm011.github.io/prism-ui/browser/?part=dialog) |
| **AlertDialog** | `/react/alert-dialog` | `mountAlertDialog` | [catalog#alert-dialog](https://llm011.github.io/prism-ui/react-catalog/#alert-dialog) |
| **Drawer** | `/react/drawer` | `mountDrawer` | [react-e2e#v050](https://llm011.github.io/prism-ui/react-e2e/#v050) |
| **Popover** | `/react/popover` | `mountPopover` | [catalog#popover](https://llm011.github.io/prism-ui/react-catalog/#popover) |
| **Tooltip** | `/react/tooltip` | `mountTooltip` | [catalog#tooltip](https://llm011.github.io/prism-ui/react-catalog/#tooltip) |
| **DropdownMenu** | `/react/dropdown-menu` | `mountDropdownMenu` | [catalog#menu](https://llm011.github.io/prism-ui/react-catalog/#menu) |
| **PreviewCard** | `/react/preview-card` | `mountPreviewCard` | [catalog#preview-card](https://llm011.github.io/prism-ui/react-catalog/#preview-card) |

### Forms

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Input** | `/react/input` | `mountInput` | [catalog#inputs](https://llm011.github.io/prism-ui/react-catalog/#inputs) |
| **Textarea** | `/react/textarea` | `mountTextarea` | [catalog#inputs](https://llm011.github.io/prism-ui/react-catalog/#inputs) |
| **TextField** | `/react/text-field` | `mountTextField` | [catalog#field](https://llm011.github.io/prism-ui/react-catalog/#field) |
| **Select** | `/react/select` | `mountSelect` | [catalog#select](https://llm011.github.io/prism-ui/react-catalog/#select) · [isolated](https://llm011.github.io/prism-ui/browser/?part=select) |
| **Checkbox** | `/react/checkbox` | `mountCheckbox` | [catalog#checkbox](https://llm011.github.io/prism-ui/react-catalog/#checkbox) |
| **RadioGroup** | `/react/radio-group` | `mountRadioGroup` | [catalog#radio-group](https://llm011.github.io/prism-ui/react-catalog/#radio-group) |
| **Switch** | `/react/switch` | `mountSwitch` | [catalog#switch](https://llm011.github.io/prism-ui/react-catalog/#switch) |
| **Slider** | `/react/slider` | `mountSlider` | [catalog#slider](https://llm011.github.io/prism-ui/react-catalog/#slider) |

### Navigation

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Tabs** | `/react/tabs` | `mountTabs` | [catalog#tabs](https://llm011.github.io/prism-ui/react-catalog/#tabs) · [isolated](https://llm011.github.io/prism-ui/browser/?part=tabs) |
| **Pagination** | `/react/pagination` | `mountPagination` | [react-e2e#v050](https://llm011.github.io/prism-ui/react-e2e/#v050) |

### Layout

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Panel** | `/react/panel` | `mountPanel` | [catalog#panel](https://llm011.github.io/prism-ui/react-catalog/#panel) · [panels/](https://llm011.github.io/prism-ui/panels/) |
| **Card** | `/react/card` | `mountCard` | [catalog#card](https://llm011.github.io/prism-ui/react-catalog/#card) |
| **Accordion** | `/react/accordion` | `mountAccordion` | [catalog#accordion](https://llm011.github.io/prism-ui/react-catalog/#accordion) |
| **ScrollArea** | `/react/scroll-area` | `mountScrollArea` | [catalog#scroll-area](https://llm011.github.io/prism-ui/react-catalog/#scroll-area) |
| **Separator** | `/react/separator` | `mountSeparator` | [catalog#separator](https://llm011.github.io/prism-ui/react-catalog/#separator) |

### Data Display

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Table** / **DataTable** | `/react/table` | `mountTable`, `enhanceTable` | [catalog#table](https://llm011.github.io/prism-ui/react-catalog/#table) |
| **Avatar** | `/react/avatar` | `mountAvatar` | [catalog#avatar](https://llm011.github.io/prism-ui/react-catalog/#avatar) |
| **Badge** | `/react/badge` | `mountBadge` | [catalog#badge](https://llm011.github.io/prism-ui/react-catalog/#badge) |
| **Kbd** | `/react/kbd` | `mountKbd` | [catalog#kbd](https://llm011.github.io/prism-ui/react-catalog/#kbd) |

### Feedback

| Component | React subpath | Browser mount | Playground |
| --- | --- | --- | --- |
| **Alert** | `/react/alert` | `mountAlert` | [catalog#alert](https://llm011.github.io/prism-ui/react-catalog/#alert) |
| **Progress** | `/react/progress` | `mountProgress` | [catalog#progress](https://llm011.github.io/prism-ui/react-catalog/#progress) |
| **Spinner** | `/react/spinner` | `mountSpinner` | [catalog#spinner](https://llm011.github.io/prism-ui/react-catalog/#spinner) |
| **Toast** | `/react/toast` | `mountToast` | [react-e2e#v050](https://llm011.github.io/prism-ui/react-e2e/#v050) |

### Utilities

| Utility | React subpath | Browser entry | Playground |
| --- | --- | --- | --- |
| **i18n** (`en` / `zh-CN`) | `/react/i18n` | `browser/i18n.js` (`setPrismLocale`) | [react-e2e#i18n-zh](https://llm011.github.io/prism-ui/react-e2e/#i18n-zh) |
| **Lazy loader** | — | `browser/lazy.js` (`definePrismLazy`) | [lazy-imports/](https://llm011.github.io/prism-ui/lazy-imports/) |
| **Light tag shell** | — | `browser/elements.js` (`<prism-x-*>`) | [prism-tags/](https://llm011.github.io/prism-ui/prism-tags/) |

See [COVERAGE.md](COVERAGE.md) for the full Base UI inventory and entry matrix.

## More Previews

| Table — dark (compact + selectable) | Table — prism-light |
| --- | --- |
| ![DataTable and compact log table in dark theme](assets/screenshots/table-dark.png) | ![DataTable and compact log table in prism-light theme](assets/screenshots/table-prism-light.png) |

| Table — grid dividers (dark) | Table — grid dividers (prism-light) |
| --- | --- |
| ![Table with grid dividers in dark theme](assets/screenshots/table-dividers-grid-dark.png) | ![Table with grid dividers in prism-light theme](assets/screenshots/table-dividers-grid-prism-light.png) |

| Catalog — prism (deep ocean) | Mobile layout — dark |
| --- | --- |
| ![Component catalog in prism theme](assets/screenshots/prism-catalog.png) | ![Mobile layout of the catalog](assets/screenshots/mobile-dark.png) |

## Quick Start

### Install

```sh
npm install @llm011/prism-ui
```

React hosts supply React and React DOM (`^18 || ^19`). To try a local tarball without publishing:

```sh
npm ci && npm run check && mkdir -p .probe/local-pack && npm pack --pack-destination .probe/local-pack
```

### React (`/react/*`)

Load `@llm011/prism-ui/styles.css` once, add `class="prism-page"` to `<body>` (or your app shell) for the prism aurora backdrop, then import from `@llm011/prism-ui/react` or individual subpaths:

```tsx
import { Button, Dialog, Select, ThemeProvider } from '@llm011/prism-ui/react';
import '@llm011/prism-ui/styles.css';

const formats = [
  { value: 'csv', label: 'CSV spreadsheet' },
  { value: 'json', label: 'JSON archive' },
];

export function Settings() {
  return (
    <ThemeProvider defaultTheme="prism-light">
      <Dialog>
        <Dialog.Trigger render={<Button variant="primary" />}>Review</Dialog.Trigger>
        <Dialog.Content
          title="Review settings"
          description="Confirm export format before continuing."
          footer={<Dialog.Close render={<Button />}>Done</Dialog.Close>}
        >
          <Select.Root items={formats} defaultValue="csv" name="format">
            <Select.Label>Export format</Select.Label>
            <Select.Trigger><Select.Value /></Select.Trigger>
            <Select.Content>
              {formats.map(({ value, label }) => (
                <Select.Item key={value} value={value}>{label}</Select.Item>
              ))}
            </Select.Content>
          </Select.Root>
        </Dialog.Content>
      </Dialog>
    </ThemeProvider>
  );
}
```

### Browser ESM (`/browser/*`, no bundler or host React)

Copy the entire flat `dist/browser/` directory and `dist/styles.css` to your static assets (keep relative `./prism-chunk-*.js` imports intact):

```html
<link rel="stylesheet" href="./prism/styles.css">
<div id="review"></div>
<script type="module">
  import { mountDialog } from './prism/browser/dialog.js';
  const unmount = mountDialog(document.querySelector('#review'), {
    trigger: 'Review',
    title: 'Review settings',
    body: 'Your changes are ready.',
  });
</script>
```

- Every `mount*` returns an `unmount()` handle (`mountSwitch`, `mountSelect`, and `mountTable` also attach `.update(options)`; `mountScrollArea` attaches `.viewport` and `.scrollTo(...)`).
- For on-demand loading or progressive `<select data-prism-select>` enhancement, use `definePrismLazy()` from `browser/lazy.js`.
- For declarative custom elements without Shadow DOM, call `definePrismMountElements()` from `browser/elements.js` (`<prism-x-select>`, `<prism-x-tabs>`, `<prism-x-popover>`, `<prism-x-alert-dialog>`, `<prism-x-preview-card>`, `<prism-x-panel>`, `<prism-x-radio-group>`, `<prism-x-slider>`, `<prism-x-toggle>`, `<prism-x-toggle-group>`).
- For plain HTML without JS (e.g., static panels or buttons), apply the shared classes directly (`.prism-panel`, `.prism-button`, `.prism-root`, `.prism-edge`, `data-variant`, `data-size`).

The older `/elements` Shadow-DOM draft (`<prism-button>`, `<prism-dialog>`) is frozen and receives no new components.

### Internationalization (`en` / `zh-CN`)

Default locale is `en`. Wrap React apps in `<I18nProvider locale="zh-CN">` (supports nested providers and partial `messages` overrides), or call `setPrismLocale('zh-CN')` from `@llm011/prism-ui/browser/i18n` for standalone browser mounts.

## Development & Verification

```sh
npm run playground      # Build and serve examples on port 4173
npm run build           # Tokens, React/elements/browser bundles, styles, examples
npm run typecheck       # TypeScript check
npm test                # Vitest unit tests
npm run check:pack      # Verify tarball exports, metadata, and content scan
npm run check:sizes     # Print gzip transfer sizes
npm run test:e2e        # Full Playwright E2E suite against dist-examples/
```

## Releasing & GitHub Pages

- **`package.json` `version`** is the single source of truth. Push a `v<version>` tag on a commit already in `main` (with a matching `CHANGELOG.md` section) to trigger `.github/workflows/release-npm.yml`, which runs checks, publishes `@llm011/prism-ui` to npm, verifies the tarball, and creates the GitHub Release.
- **GitHub Pages** rebuilds automatically on every push to `main` via `.github/workflows/deploy-pages.yml` using `scripts/assemble-pages.mjs` (relative links work under `/prism-ui/` and local preview).

## License

MIT — see [LICENSE](LICENSE). Base UI runtime notices are shipped in `dist/THIRD-PARTY-NOTICES.txt`.
