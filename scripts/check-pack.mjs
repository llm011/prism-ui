// Verifies the tarball before anything is published.
//   1. `npm pack` contains only intended files.
//   2. No packed file contains personal identity, absolute paths or internal
//      configuration.
//   3. package.json metadata is publish-ready.
//
// Exit code 1 when any check fails. Run with `npm run check:pack`.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'));

let failed = false;
const fail = (message) => {
  console.error(`  FAIL ${message}`);
  failed = true;
};

// --- 1. File list -----------------------------------------------------------
const pack = JSON.parse(execFileSync('npm', ['pack', '--dry-run', '--json'], { cwd: root, encoding: 'utf8' }))[0];
const files = pack.files.map((f) => f.path).sort();

console.log(`pack: ${pkg.name}@${pkg.version}`);
console.log(`  ${files.length} files, ${(pack.unpackedSize / 1024).toFixed(1)} kB unpacked, ${(pack.size / 1024).toFixed(1)} kB tarred`);
for (const file of files) console.log(`    ${file}`);

// Screenshots are published as README assets; only image files are allowed
// under that directory so a stray .DS_Store or scratch file cannot slip in.
const isScreenshot = (file) => /^assets\/screenshots\/[^/]+\.(png|jpe?g|gif|webp)$/i.test(file);
const allowed = (file) =>
  file === 'package.json' || file === 'README.md' || file === 'LICENSE' || file === 'CHANGELOG.md' || file === 'COVERAGE.md' || file.startsWith('dist/') || isScreenshot(file);
for (const file of files) {
  if (!allowed(file)) fail(`unexpected file in pack: ${file}`);
}

// Binary assets are rendered by README, never scanned as text.
const isBinary = (file) => /\.(png|jpe?g|gif|webp|ico|woff2?|ttf)$/i.test(file);
for (const required of [
  'package.json',
  'README.md',
  'LICENSE',
  'dist/react/index.js',
  'dist/react/index.d.ts',
  'dist/react/i18n.js',
  'dist/react/i18n.d.ts',
  'dist/elements/index.js',
  'dist/elements/index.d.ts',
  'dist/styles.css',
  'dist/tokens.css',
  'dist/browser/button.js',
  'dist/browser/i18n.js',
  'dist/browser/dialog.js',
  'dist/browser/drawer.js',
  'dist/react/drawer.js',
  'dist/browser/toast.js',
  'dist/react/toast.js',
  'dist/browser/pagination.js',
  'dist/react/pagination.js',
  'dist/browser/select.js',
  'dist/browser/tabs.js',
  'dist/browser/accordion.js',
  'dist/browser/alert.js',
  'dist/browser/avatar.js',
  'dist/browser/badge.js',
  'dist/browser/card.js',
  'dist/browser/panel.js',
  'dist/react/panel.js',
  'dist/browser/checkbox.js',
  'dist/browser/dropdown-menu.js',
  'dist/browser/input.js',
  'dist/browser/kbd.js',
  'dist/browser/progress.js',
  'dist/browser/separator.js',
  'dist/browser/scroll-area.js',
  'dist/browser/table.js',
  'dist/react/scroll-area.js',
  'dist/react/table.js',
  'dist/browser/spinner.js',
  'dist/browser/switch.js',
  'dist/browser/text-field.js',
  'dist/browser/textarea.js',
  'dist/browser/tooltip.js',
  'dist/browser/elements.js',
  'dist/browser/lazy.js',
  'dist/react/popover.js',
  'dist/react/alert-dialog.js',
  'dist/react/preview-card.js',
  'dist/THIRD-PARTY-NOTICES.txt',
]) {
  if (!files.includes(required)) fail(`missing from pack: ${required}`);
}

// --- 2. Content -------------------------------------------------------------
// Patterns are deliberately broad. A hit is a reason to look, not proof of a
// problem, so each one names what it matched.
const patterns = {
  'absolute path': /(^|[\s"'`(=:])\/(Users|home|private|var|tmp|etc|opt)\/[A-Za-z0-9._-]+/i,
  'email address': /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/,
  'private key': /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  'AWS access key': /\bAKIA[0-9A-Z]{16}\b/,
  'bearer token': /Bearer\s+[A-Za-z0-9._-]{16,}/,
  'API key': /\bsk-[A-Za-z0-9]{20,}\b/,
  'GitHub token': /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  'private IP address': /\b(10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3})\b/,
  'loopback address': /\b(localhost|127\.0\.0\.1)\b/,
  'machine name': /\b[A-Za-z0-9-]+\.local\b/,
  // Relative "foo.js.map" references are expected now that maps are shipped;
  // only absolute URLs or filesystem paths would leak host details.
  'source map reference': /sourceMappingURL=(?:https?:|file:|\/)/,
};

console.log('\ncontent scan:');
let hits = 0;
for (const file of files) {
  if (isBinary(file)) continue;
  const text = readFileSync(resolve(root, file), 'utf8');
  const found = Object.entries(patterns).filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
  if (found.length) {
    hits += 1;
    fail(`${file} contains ${found.join(', ')}`);
  }
}
if (!hits) console.log('  no identity, path or configuration matches');

// --- 3. Metadata ------------------------------------------------------------
console.log('\nmetadata:');
const expectField = (label, condition, detail) => {
  if (condition) console.log(`  ok   ${label}`);
  else fail(`${label}: ${detail}`);
};

expectField('name is scoped and lowercase', /^@[a-z0-9-]+\/[a-z0-9-]+$/.test(pkg.name ?? ''), 'expected @scope/name');
expectField('version is a stable semver', /^\d+\.\d+\.\d+$/.test(pkg.version ?? ''), pkg.version);
expectField('license is set', typeof pkg.license === 'string', 'missing license');
expectField('description is set', typeof pkg.description === 'string' && pkg.description.length > 20, 'missing description');
expectField('no author email', !/@/.test(JSON.stringify(pkg.author ?? '')), 'author contains an email');
expectField('no email in repository, homepage or bugs', !/@/.test(JSON.stringify([pkg.repository, pkg.homepage, pkg.bugs])), 'a URL field contains an email');
// The package publishes to two registries (npmjs.org and GitHub Packages),
// selected with the CLI --registry flag; do not pin a registry in package.json.
expectField('publish access is public', pkg.publishConfig?.access === 'public', 'publishConfig.access');
expectField('no registry pinned in publishConfig', pkg.publishConfig?.registry === undefined, 'publishConfig.registry must not be pinned');
expectField('every export path exists in the pack', Object.keys(pkg.exports ?? {}).every((key) => {
  const target = pkg.exports[key];
  const paths = typeof target === 'string' ? [target] : Object.values(target);
  return paths.every((p) => files.includes(p.replace(/^\.\//, '')));
}), 'an exports target is not packed');
expectField('React is an optional peer', pkg.peerDependenciesMeta?.react?.optional === true, 'react must be optional');
expectField('only Base UI is a direct runtime dependency', Object.keys(pkg.dependencies ?? {}).join() === '@base-ui/react', 'unexpected runtime dependency');

console.log(failed ? '\npack check: FAILED' : '\npack check: OK');
process.exit(failed ? 1 : 0);
