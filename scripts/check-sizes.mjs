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
// Every browser mount entry: the original 11 plus the 16 added for parity
// with the 27 React components (see README / COVERAGE).
const mounts = [
  'button', 'dialog', 'select', 'tabs', 'popover', 'alert-dialog', 'preview-card',
  'radio-group', 'slider', 'toggle', 'toggle-group',
  'accordion', 'alert', 'avatar', 'badge', 'card', 'checkbox', 'dropdown-menu',
  'input', 'kbd', 'progress', 'separator', 'spinner', 'switch', 'text-field',
  'textarea', 'tooltip', 'table',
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
const reactExport = { button: 'Button', dialog: 'Dialog', select: 'Select', tabs: 'Tabs', popover: 'Popover', 'alert-dialog': 'AlertDialog', 'preview-card': 'PreviewCard', 'radio-group': 'RadioGroup', slider: 'Slider', toggle: 'Toggle', 'toggle-group': 'ToggleGroup', accordion: 'Accordion', alert: 'Alert', avatar: 'Avatar', badge: 'Badge', card: 'Card', checkbox: 'Checkbox', 'dropdown-menu': 'DropdownMenu', input: 'Input', kbd: 'Kbd', progress: 'Progress', separator: 'Separator', spinner: 'Spinner', switch: 'Switch', 'text-field': 'TextField', textarea: 'Textarea', tooltip: 'Tooltip' };
for (const list of [['button'], ['dialog'], ['select'], ['tabs'], ['popover'], ['button', 'dialog']]) {
  const code = list.map((part) => `export { ${reactExport[part]} } from '@llm011/prism-ui/react/${part}';`).join('\n');
  const react = await build({ stdin: { contents: code, resolveDir: process.cwd() }, write: false,
    bundle: true, minify: true, format: 'esm', external: ['react', 'react-dom'],
    define: { 'process.env.NODE_ENV': '"production"' } });
  const closure = new Set(list.flatMap((part) => [...browser(part)]));
  console.log(`${list.join('+')}: React host ${gzip(react.outputFiles[0].contents)} B; browser ${sum(closure)} B total (${sum(closure) - sum(shared)} B component-only)`);
}
