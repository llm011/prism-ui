// Builds the example pages into dist-examples/.
//
//  - vanilla-html: copies the page next to the built library files, exactly as
//    a host without a bundler would consume them.
//  - react-catalog: bundles the catalog with Vite. React is bundled into this
//    demo app so the page works offline; the library itself keeps React as an
//    optional peer dependency.
//  - components-e2e / react-e2e: harness pages for the component E2E specs.
//    The first mounts every browser mount* from the built ESM; the second
//    wires every React component to a real state owner.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import react from '@vitejs/plugin-react';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'dist-examples');
const dist = resolve(root, 'dist');

for (const name of ['vanilla-html', 'react-catalog', 'browser', 'prism-tags', 'browser-parity', 'components-e2e', 'react-e2e', 'lazy-imports', 'panels']) rmSync(resolve(out, name), { recursive: true, force: true });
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

// Lazy imports page: a plain static page whose only bootstrap is the tiny
// `lazy.js` loader; component modules are fetched on demand.
const lazyImports = resolve(out, 'lazy-imports');
cpSync(resolve(root, 'examples/lazy-imports'), lazyImports, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(lazyImports, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(lazyImports, 'styles.css'));

// Panels page: dashboard-style panel compositions using the plain stylesheet
// classes, mountPanel and the <prism-x-panel> light tag, consumed the same way
// a host such as personal-dashboard consumes dist/ via /vendor/prism/.
const panels = resolve(out, 'panels');
cpSync(resolve(root, 'examples/panels'), panels, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(panels, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(panels, 'styles.css'));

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

// --- components-e2e ---------------------------------------------------------
// Every browser mount*, mounted from the built flat ESM. The page imports the
// prebundled components by relative URL, so the test exercises the same bytes
// a host without a bundler receives.
const mounts = resolve(out, 'components-e2e');
cpSync(resolve(root, 'examples/components-e2e'), mounts, { recursive: true });
cpSync(resolve(dist, 'browser'), resolve(mounts, 'components'), { recursive: true });
cpSync(resolve(dist, 'styles.css'), resolve(mounts, 'styles.css'));

// --- react-e2e --------------------------------------------------------------
// React components wired to real state owners. Built with the same Vite setup
// as the catalog; src/ is compiled so the tests exercise the React build.
const reactE2e = resolve(out, 'react-e2e');
mkdirSync(resolve(reactE2e, 'prism'), { recursive: true });
cpSync(resolve(root, 'examples/react-e2e/index.html'), resolve(reactE2e, 'index.html'));
cpSync(resolve(root, 'examples/react-e2e/styles.css'), resolve(reactE2e, 'styles.css'));
cpSync(resolve(dist, 'styles.css'), resolve(reactE2e, 'prism/styles.css'));

await build({
  configFile: false,
  root: resolve(root, 'examples/react-e2e'),
  base: './',
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  plugins: [react()],
  build: {
    outDir: reactE2e,
    emptyOutDir: false,
    lib: { entry: 'main.tsx', formats: ['es'], fileName: () => 'main.js' },
    rollupOptions: {
      output: { assetFileNames: '[name][extname]' },
    },
  },
});

console.log('examples built -> dist-examples/{react-catalog,react-e2e,browser,vanilla-html,prism-tags,browser-parity,components-e2e,panels}');
