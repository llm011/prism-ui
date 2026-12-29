import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';

const gzip = (input) => gzipSync(input, { level: 9 }).length;
const read = (path) => readFileSync(path);
const browser = (part) => {
  const files = new Set();
  const visit = (path) => {
    if (files.has(path)) return;
    files.add(path);
    for (const [, specifier] of read(path).toString().matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.[^'"\n]+)['"]/g)) {
      visit(resolve(dirname(path), specifier));
    }
  };
  visit(resolve(`dist/browser/${part}.js`));
  return files;
};
// Every browser mount entry: one per React component (see README / COVERAGE).
const mounts = [
  'button', 'dialog', 'drawer', 'select', 'tabs', 'popover', 'alert-dialog', 'preview-card',
  'radio-group', 'slider', 'toggle', 'toggle-group',
  'accordion', 'alert', 'avatar', 'badge', 'card', 'checkbox', 'dropdown-menu',
  'input', 'kbd', 'pagination', 'panel', 'progress', 'separator', 'scroll-area', 'spinner', 'switch', 'text-field',
  'textarea', 'toast', 'tooltip', 'table',
];
const closures = Object.fromEntries(mounts.map((part) => [part, browser(part)]));
const shared = [...closures.button].filter((f) => closures.dialog.has(f));
if (!shared.length) throw new Error('Browser entries must share a runtime chunk');
// Every component entry must stay independent of the other component entries:
// none may pull in another entry's file. The aggregate `elements` entry is the
// one exception; it is allowed to import the mount entries.
for (const part of mounts) {
  for (const other of mounts) {
    if (part !== other && [...closures[part]].some((f) => f.endsWith(`/${other}.js`))) {
      throw new Error(`Browser entry ${part} must not import ${other}`);
    }
  }
}
const sum = (files) => [...files].reduce((n, file) => n + gzip(read(file)), 0);
console.log(`Shared stylesheet: ${gzip(read('dist/styles.css'))} B gzip; browser shared JS: ${sum(shared)} B gzip`);

// The lazy loader is the whole point of `/browser/lazy`: it must load no
// component until the host asks for one. A closure that pulls in a mount entry
// (or anything the size of the shared React/Base UI runtime) defeats that and
// is a failure. A tiny bundler helper chunk is fine — it carries no runtime.
const lazyClosure = browser('lazy');
const lazyLeaks = [...lazyClosure].filter((f) => mounts.some((part) => f.endsWith(`/${part}.js`)));
if (lazyLeaks.length) {
  throw new Error(`Lazy loader must not import a component entry: ${lazyLeaks.join(', ')}`);
}
const lazyGzip = sum(lazyClosure);
if (lazyGzip > 2560) {
  throw new Error(`Lazy loader closure is ${lazyGzip} B gzip; it should stay a loader, not bundle a runtime`);
}
console.log(`lazy loader: ${gzip(read('dist/browser/lazy.js'))} B gzip entry, ${lazyGzip} B closure (component-free)`);

const reactExport = { button: 'Button', dialog: 'Dialog', drawer: 'Drawer', select: 'Select', tabs: 'Tabs', popover: 'Popover', 'alert-dialog': 'AlertDialog', 'preview-card': 'PreviewCard', 'radio-group': 'RadioGroup', slider: 'Slider', toggle: 'Toggle', 'toggle-group': 'ToggleGroup', accordion: 'Accordion', alert: 'Alert', avatar: 'Avatar', badge: 'Badge', card: 'Card', pagination: 'Pagination', panel: 'Panel', checkbox: 'Checkbox', 'dropdown-menu': 'DropdownMenu', input: 'Input', kbd: 'Kbd', progress: 'Progress', separator: 'Separator', 'scroll-area': 'ScrollArea', spinner: 'Spinner', switch: 'Switch', 'text-field': 'TextField', textarea: 'Textarea', toast: 'Toast', tooltip: 'Tooltip' };
for (const list of [['button'], ['dialog'], ['select'], ['tabs'], ['popover'], ['button', 'dialog']]) {
  const code = list.map((part) => `export { ${reactExport[part]} } from '@llm011/prism-ui/react/${part}';`).join('\n');
  const react = await build({ stdin: { contents: code, resolveDir: process.cwd() }, write: false,
    bundle: true, minify: true, format: 'esm', external: ['react', 'react-dom'],
    define: { 'process.env.NODE_ENV': '"production"' } });
  const closure = new Set(list.flatMap((part) => [...browser(part)]));
  console.log(`${list.join('+')}: React host ${gzip(react.outputFiles[0].contents)} B; browser ${sum(closure)} B total (${sum(closure) - sum(shared)} B component-only)`);
}
