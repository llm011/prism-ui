// Rebuilds the library and the examples whenever a source file changes, so the
// preview pages always show the current code.
//
//   npm run dev        build once, then watch
//
// Serve the result separately with `npm run preview`.
import { watch } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';

let running = false;
let queued = false;

function build() {
  if (running) {
    queued = true;
    return;
  }
  running = true;
  const started = Date.now();
  const result = spawnSync(npm, ['run', 'build'], { cwd: root, stdio: 'inherit' });
  const ms = Date.now() - started;
  console.log(result.status === 0 ? `\n[dev] built in ${ms} ms — waiting for changes\n` : `\n[dev] build failed — fix the error above\n`);
  running = false;
  if (queued) {
    queued = false;
    build();
  }
}

const watched = ['src', 'styles', 'examples', 'scripts'];
const debounce = new Map();
for (const dir of watched) {
  watch(resolve(root, dir), { recursive: true }, (_event, file) => {
    if (!file || file.includes('node_modules')) return;
    const key = String(file);
    clearTimeout(debounce.get(key));
    debounce.set(key, setTimeout(build, 80));
  });
}

console.log(`[dev] watching ${watched.join(', ')} — Ctrl+C to stop`);
build();
