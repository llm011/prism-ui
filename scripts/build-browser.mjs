import { build } from 'esbuild';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Browser entries are self-contained ESM bundles: React, React DOM and Base UI
// are bundled so a static host needs no npm or bundler. Shared code is emitted
// as flat `prism-chunk-*` files beside the entries (no `chunks/` subdirectory),
// so copying every `.js` file next to each other is enough for single-level
// static routes. Source maps are not emitted for these bundles.
const result = await build({
  entryPoints: {
    button: 'src/browser/button.tsx',
    dialog: 'src/browser/dialog.tsx',
    drawer: 'src/browser/drawer.tsx',
    select: 'src/browser/select.tsx',
    tabs: 'src/browser/tabs.tsx',
    popover: 'src/browser/popover.tsx',
    'alert-dialog': 'src/browser/alert-dialog.tsx',
    'preview-card': 'src/browser/preview-card.tsx',
    'radio-group': 'src/browser/radio-group.tsx',
    slider: 'src/browser/slider.tsx',
    toggle: 'src/browser/toggle.tsx',
    'toggle-group': 'src/browser/toggle-group.tsx',
    accordion: 'src/browser/accordion.tsx',
    alert: 'src/browser/alert.tsx',
    avatar: 'src/browser/avatar.tsx',
    badge: 'src/browser/badge.tsx',
    card: 'src/browser/card.tsx',
    panel: 'src/browser/panel.tsx',
    checkbox: 'src/browser/checkbox.tsx',
    'dropdown-menu': 'src/browser/dropdown-menu.tsx',
    i18n: 'src/browser/i18n.ts',
    input: 'src/browser/input.tsx',
    kbd: 'src/browser/kbd.tsx',
    pagination: 'src/browser/pagination.tsx',
    progress: 'src/browser/progress.tsx',
    separator: 'src/browser/separator.tsx',
    'scroll-area': 'src/browser/scroll-area.tsx',
    table: 'src/browser/table.tsx',
    spinner: 'src/browser/spinner.tsx',
    switch: 'src/browser/switch.tsx',
    'text-field': 'src/browser/text-field.tsx',
    textarea: 'src/browser/textarea.tsx',
    toast: 'src/browser/toast.tsx',
    tooltip: 'src/browser/tooltip.tsx',
    elements: 'src/browser/custom-elements.ts',
    lazy: 'src/browser/lazy.ts',
  },
  bundle: true, format: 'esm', splitting: true, platform: 'browser', target: 'es2022',
  minify: true, sourcemap: false, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  outdir: 'dist/browser', chunkNames: 'prism-chunk-[hash]', legalComments: 'eof', metafile: true, write: false,
});
const packages = [...new Set(Object.keys(result.metafile.inputs).flatMap((path) => {
  const match = path.match(/^node_modules\/((?:@[^/]+\/)?[^/]+)\//);
  return match ? [match[1]] : [];
}))].sort();
const notices = await Promise.all(packages.map(async (name) => {
  const dir = resolve('node_modules', name);
  const { license, version } = JSON.parse(await readFile(resolve(dir, 'package.json'), 'utf8'));
  const filename = (await readdir(dir)).find((file) => /^licen[sc]e(?:\..+)?$/i.test(file));
  if (license !== 'MIT' || !filename) throw new Error(`Review license for ${name}`);
  return `${name}@${version} (${license})\n${await readFile(resolve(dir, filename), 'utf8')}`;
}));
await rm('dist/browser', { recursive: true, force: true });
for (const file of result.outputFiles) {
  await mkdir(resolve(file.path, '..'), { recursive: true });
  await writeFile(file.path, file.contents);
}
await writeFile('dist/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'));
