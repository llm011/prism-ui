// Builds the two example pages into dist-examples/.
//
//  - vanilla-html: copies the page next to the built library files, exactly as
//    a host without a bundler would consume them.
//  - react-catalog: bundles the catalog with Vite. React is bundled into this
//    demo app so the page works offline; the library itself keeps React as an
//    optional peer dependency.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist-examples');
const dist = resolve(root, 'dist');

for (const name of ['vanilla-html', 'react-catalog', 'browser', 'prism-tags', 'browser-parity']) rmSync(resolve(out, name), { recursive: true, force: true });
mkdirSync(out, { recursive: true });

// --- vanilla-html -----------------------------------------------------------
const vanilla = resolve(out, 'vanilla-html');
mkdirSync(resolve(vanilla, 'prism'), { recursive: true });
cpSync(resolve(root, 'examples/vanilla-html/index.html'), resolve(vanilla, 'index.html'));
cpSync(resolve(root, 'examples/vanilla-html/main.js'), resolve(vanilla, 'main.js'));
cpSync(resolve(dist, 'styles.css'), resolve(vanilla, 'prism/styles.css'));
cpSync(resolve(dist, 'elements'), resolve(vanilla, 'prism/elements'), { recursive: true });

const browser = resolve(out, 'browser');
cpSync(resolve(root, 'examples/browser'), browser, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(browser, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(browser, 'styles.css'));

// Local tag shell demo: a pure static page that imports the flat browser ESM by
// relative URL. No bundler runs for this page; the files are copied verbatim.
const tags = resolve(out, 'prism-tags');
cpSync(resolve(root, 'examples/prism-tags'), tags, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(tags, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(tags, 'styles.css'));

// Browser mount parity page: every mount function from the flat browser ESM.
const parity = resolve(out, 'browser-parity');
cpSync(resolve(root, 'examples/browser-parity'), parity, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(parity, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(parity, 'styles.css'));

// --- react-catalog ----------------------------------------------------------
// React is bundled into the catalog (not loaded from a CDN) so the page works
// offline. The library itself still treats React as a peer dependency; only
// this demo app owns the copy.
const reactOut = resolve(out, 'react-catalog');
mkdirSync(resolve(reactOut, 'prism'), { recursive: true });
// Vite's library mode emits only the bundle, so the page shell, the catalog
// stylesheet and the library stylesheet are copied alongside it.
cpSync(resolve(root, 'examples/react-catalog/index.html'), resolve(reactOut, 'index.html'));
cpSync(resolve(root, 'examples/react-catalog/catalog.css'), resolve(reactOut, 'catalog.css'));
cpSync(resolve(dist, 'styles.css'), resolve(reactOut, 'prism/styles.css'));

await build({
  configFile: false,
  root: resolve(root, 'examples/react-catalog'),
  base: './',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [react()],
  build: {
    outDir: reactOut,
    emptyOutDir: false,
    lib: { entry: 'main.tsx', formats: ['es'], fileName: () => 'main.js' },
    rollupOptions: {
      output: { assetFileNames: '[name][extname]' },
    },
  },
});

console.log('examples built -> dist-examples/{react-catalog,browser,vanilla-html,prism-tags,browser-parity}');
