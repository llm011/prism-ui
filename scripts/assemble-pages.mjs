// Assembles the GitHub Pages site into a directory outside the build output.
//
// `npm run build` writes every example page into dist-examples/. This script
// copies that directory and adds the one page GitHub Pages needs at its root:
// deploy/pages/index.html. All links in the assembled site are relative, so
// the result works both at `https://<owner>.github.io/prism-ui/` and when
// dist-examples is served on its own (the local playground on port 4173).
//
//   node scripts/assemble-pages.mjs          -> _site/
//   node scripts/assemble-pages.mjs <dir>    -> <dir>/
//
// The directory is removed first and then recreated, so a failed copy leaves no
// stale site behind. It is not an atomic swap: if the copy fails halfway the
// directory is incomplete. CI never uploads it in that case — the step fails
// first — so no partial site can be published.
import { cpSync, existsSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const examples = resolve(root, 'dist-examples');
const site = resolve(root, process.argv[2] ?? '_site');
const entry = resolve(root, 'deploy/pages/index.html');

if (!existsSync(examples)) {
  console.error('dist-examples/ is missing. Run `npm run build` first.');
  process.exit(1);
}
if (!existsSync(entry)) {
  console.error('deploy/pages/index.html is missing.');
  process.exit(1);
}

rmSync(site, { recursive: true, force: true });
cpSync(examples, site, { recursive: true });
cpSync(entry, resolve(site, 'index.html'));

console.log(`pages site assembled -> ${site}`);
