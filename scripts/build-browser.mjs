import { build } from 'esbuild';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const result = await build({
  entryPoints: { button: 'src/browser/button.tsx', dialog: 'src/browser/dialog.tsx' },
  bundle: true, format: 'esm', splitting: true, platform: 'browser', target: 'es2022',
  minify: true, sourcemap: true, jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' },
  outdir: 'dist/browser', chunkNames: 'chunks/[name]-[hash]', legalComments: 'eof', metafile: true, write: false,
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
