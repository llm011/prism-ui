import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'tsdown';

// The component stylesheet is embedded into the custom-element bundle so a
// host loads one file. It must not include tokens: those inherit from the
// document, and `:root` matches nothing inside a shadow root.
const componentCss = readFileSync(resolve('styles/prism.css'), 'utf8');

const shared = {
  format: 'esm' as const,
  platform: 'browser' as const,
  // Ship source maps so published consumers can debug the bundled entries.
  // Hidden maps keep the runtime clean while the .map files are still packed.
  sourcemap: 'hidden' as const,
  dts: { tsc: { vue: false } },
  outExtensions: () => ({ js: '.js', dts: '.d.ts' }),
};

export default defineConfig([
  {
    ...shared,
    entry: { index: 'src/react/index.ts', i18n: 'src/kit/i18n.tsx', 'input': 'src/react/input.tsx', 'textarea': 'src/react/textarea.tsx', 'switch': 'src/react/switch.tsx', 'text-field': 'src/react/field.tsx', 'tooltip': 'src/kit/tooltip.tsx', 'dropdown-menu': 'src/kit/dropdown-menu.tsx',  select: 'src/kit/select.tsx', button: 'src/kit/button.tsx', dialog: 'src/kit/dialog.tsx', drawer: 'src/kit/drawer.tsx', toast: 'src/kit/toast.tsx', pagination: 'src/kit/pagination.tsx', checkbox: 'src/kit/checkbox.tsx', tabs: 'src/kit/tabs.tsx', accordion: 'src/kit/accordion.tsx', avatar: 'src/kit/avatar.tsx', progress: 'src/kit/progress.tsx', 'popover': 'src/kit/popover.tsx', 'alert-dialog': 'src/kit/alert-dialog.tsx', 'preview-card': 'src/kit/preview-card.tsx', 'radio-group': 'src/kit/radio-group.tsx', 'slider': 'src/kit/slider.tsx', 'toggle': 'src/kit/toggle.tsx', 'toggle-group': 'src/kit/toggle-group.tsx', 'badge': 'src/kit/badge.tsx', 'card': 'src/kit/card.tsx', 'panel': 'src/kit/panel.tsx', 'spinner': 'src/kit/spinner.tsx', 'alert': 'src/kit/alert.tsx', 'kbd': 'src/kit/kbd.tsx', 'separator': 'src/kit/separator.tsx', 'scroll-area': 'src/kit/scroll-area.tsx', 'table': 'src/kit/table.tsx' },
    outDir: 'dist/react',
    outputOptions: { banner: '"use client";' },
    suppressWarnings: ['MODULE_LEVEL_DIRECTIVE'],
    // React stays external: the host provides it.
    deps: { neverBundle: [/^react/, /^react-dom/] },
  },
  {
    ...shared,
    entry: { index: 'src/elements/index.ts', button: 'src/elements/prism-button.ts', dialog: 'src/elements/prism-dialog.ts' },
    outDir: 'dist/elements',
    define: { __PRISM_COMPONENT_CSS__: JSON.stringify(componentCss) },
  },
]);
