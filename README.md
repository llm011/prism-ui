# Prism UI

Prism UI styles mature Base UI primitives, following the composition used by shadcn Base Nova. Prism owns tokens, visual layers, and thin adapters; Base UI owns interactive state, focus, and keyboard behavior.

![Rename workspace dialog rendered over the component catalog in the charcoal-gold dark theme](assets/screenshots/dialog-dark.png)

## Preview

The interactive catalog lives in this repository; from a checkout, run `npm ci && npm run playground`. The dark theme is charcoal with a muted gold accent, light uses a cool indigo accent, and **棱镜 (Prism)** is an opt-in night-glass theme: indigo surfaces, layered translucent glass, an ambient aurora and a cyan→violet→amber refraction edge. System always resolves to light or dark.

| Dark — charcoal & gold | Light — cool indigo | Prism — night glass |
| --- | --- | --- |
| ![Component catalog in dark theme](assets/screenshots/catalog-dark.png) | ![Component catalog in light theme](assets/screenshots/catalog-light.png) | ![Component catalog in prism theme](assets/screenshots/prism-catalog.png) |

Composed overlays keep the same token scope through portals and focus management; selects, fields and menus share the same surfaces and edge language.

![Select dropdown with long option labels](assets/screenshots/select-dark.png)

The same design language is available without React or a bundler via the prebundled browser ESM mounts.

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

Install `llm011-prism-ui-0.0.1.tgz` in a **separate local trial workspace** using your package manager (e.g. `npm install /path/to/llm011-prism-ui-0.0.1.tgz`). Use the tarball, not a source symlink. Do not commit a machine-specific file dependency or the temporary archive. `npm pack` does not publish. The React host supplies React and React DOM (18 or 19); Prism installs Base UI as a dependency.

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

For a controlled field, pass `value` and `onValueChange` to `Select.Root`. Keep stable option values separate from visible labels. Use `Select.Content container` for a host-specific theme scope outside Prism's `ThemeProvider`. Select is currently React-only.

### Plain HTML, same tarball

Copy **the whole** installed `dist/browser/` directory, including `chunks/`, and `dist/styles.css` to your static assets. Keep relative paths intact and serve over HTTP from the host's own origin (including when deployed below a URL prefix). No npm, bundler, React global, CDN or host React install is needed in the browser. The built modules contain a shared React runtime; two mounts import it from one URL. Load one stylesheet per document.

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

For Button only, import `mountButton` from `browser/button.js` and pass `{ label: 'Save', variant: 'primary', onClick }`. Incremental migration can start with a single mounted control; never mount over host-owned children you intend to keep. The older `/elements` entry remains available for draft comparison; it is not the Base UI integration and should not be mixed into the same trial.

## Coverage and design

See [component coverage](COVERAGE.md) for the reference inventory and entry matrix. Base UI 1.10.0 is MIT. [Base Nova's registry](https://ui.shadcn.com/r/styles/base-nova/registry.json) is a composition reference; no registry implementation or assets are copied. Browser runtime notices (including React and the bundled transitive packages) are shipped in `dist/THIRD-PARTY-NOTICES.txt`.

Load the shared stylesheet once. Use `ThemeProvider`/`useTheme` in React, or set `data-prism-theme="light"`, `"dark"` or `"prism"` on the document in HTML. Remove that attribute to follow the OS; the dark palette is charcoal with a muted gold accent, while `prism` (棱镜) is an explicit third theme that System never selects. The legacy `charcoal-gold` value is accepted and mapped to `dark`. Tokens use the `--prism-` prefix; `--prism-glass-*`, `--prism-control-surface*`, `--prism-backdrop-filter` and `--prism-app-aurora` are the prism-only layering tokens (they alias opaque surfaces / `none` in light and dark). Opaque content surfaces and meaningful text contrast take priority: prism text is chosen for AA on the opaque semantic surfaces, and glass collapses to those surfaces under `prefers-reduced-transparency` or `prefers-contrast: more` (also inside shadow roots via `:host-context`). The cool/warm edge is decorative and reduced under OS contrast/transparency preferences. The catalog's fictional workspace demonstrates wide/narrow layouts and compact spacing separately from theme.

```sh
npm run playground
```

After `npm ci`, `npm run playground` builds and starts the existing catalog (no Storybook). If the preview server is already running, use `npm run build` to refresh its files. Open `/react-catalog/#select` to try Select. Choose **Dark** in the header for the charcoal-gold dark palette; **System** follows the OS light or dark preference (dark uses the same charcoal-gold palette). The Playground uses independently scrollable navigation and content on desktop, with a single horizontally scrollable row of component links on narrow screens. Tab to a link and press Enter to jump; URLs retain the section fragment. Open `/react-catalog/` for the interactive catalog, `/browser/?part=button` or `/browser/?part=dialog` for isolated browser loads, `/browser/` for both, and `/vanilla-html/` for the earlier draft. `npm run check:sizes` measures gzip transfer sizes. The React figures exclude host React/React DOM; browser figures include the shared runtime. CSS is reported separately.

The versioned npm package (`@llm011/prism-ui`) is the recommended path for React consumers who need dependency resolution and types; the prebundled static assets (`dist/browser/`, `dist/styles.css`) suit consumers who only need same-origin browser ESM. Published versions and integrity hashes are listed on the registry page.

## License

MIT; see [LICENSE](LICENSE).

### Additional React controls

Use `/react/input`, `/react/textarea`, `/react/switch`, `/react/text-field`, `/react/tooltip`, and `/react/dropdown-menu` for independent imports. Input and Textarea accept native React props; label them as you would a native control. Switch retains its `label`, `checked`, and `onCheckedChange` API. Tooltip and DropdownMenu use upstream `Root` and `Trigger render={...}`; place text or menu items inside `Content`, link tooltip descriptions with matching `Trigger aria-describedby` and `Content id`, and pass `container` when styling a custom portal scope. Load `styles.css` once.
