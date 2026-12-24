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
const button = browser('button');
const dialog = browser('dialog');
const shared = [...button].filter((f) => dialog.has(f));
if (!shared.length || [...button].some((f) => f.endsWith('/dialog.js')) || [...dialog].some((f) => f.endsWith('/button.js'))) {
  throw new Error('Browser entries must share a runtime without importing each other');
}
const sum = (files) => [...files].reduce((n, file) => n + gzip(read(file)), 0);
console.log(`Shared stylesheet: ${gzip(read('dist/styles.css'))} B gzip; browser shared JS: ${sum(shared)} B gzip`);
for (const parts of [['button'], ['dialog'], ['button', 'dialog']]) {
  const code = parts.map((part) => `export { ${part === 'button' ? 'Button' : 'Dialog'} } from '@llm011/prism-ui/react/${part}';`).join('\n');
  const react = await build({ stdin: { contents: code, resolveDir: process.cwd() }, write: false,
    bundle: true, minify: true, format: 'esm', external: ['react', 'react-dom'],
    define: { 'process.env.NODE_ENV': '"production"' } });
  const closure = new Set(parts.flatMap((part) => [...browser(part)]));
  console.log(`${parts.join('+')}: React host ${gzip(react.outputFiles[0].contents)} B; browser ${sum(closure)} B total (${sum(closure) - sum(shared)} B component-only)`);
}
