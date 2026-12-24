/**
 * Prism UI design tokens — the single source of truth.
 *
 * Everything visual derives from this file. `scripts/build-tokens.mjs` compiles
 * it into `dist/tokens.css` (for any host) and `dist/tokens.js` (for JS hosts).
 *
 * Naming rules:
 *  - Every custom property is prefixed `--prism-` so the kit can coexist with a
 *    host's own variables (including Tailwind/shadcn-style `--background`).
 *  - Components consume semantic tokens only (`--prism-surface-1`,
 *    `--prism-text-1`, ...). Raw palette values exist to define them.
 *  - Values are deliberately low-saturation. The "prism" idea shows up as a
 *    thin, cool-to-warm edge highlight, not as tinted surfaces.
 */

/** Raw palette. Never referenced by components directly. */
const palette = {
  // Neutrals, slightly cool. Tool software reads better cool than warm.
  gray0: '#ffffff',
  gray50: '#f6f8fa',
  gray100: '#eef1f4',
  gray150: '#e3e7ec',
  gray200: '#d6dce3',
  gray300: '#b9c2cd',
  gray400: '#96a2b2',
  gray500: '#5f6e80',
  gray600: '#526173',
  gray700: '#3d4a5a',
  gray800: '#2a3442',
  gray850: '#212a36',
  gray900: '#171e28',
  gray950: '#0f141c',

  // Prism edge: a cool end and a warm end, both desaturated.
  edgeCool: '#8fb8d8',
  edgeWarm: '#d8b48f',

  // Accent: muted indigo. Carries "interactive" without shouting.
  indigo300: '#a9b8f0',
  indigo400: '#8fa2e8',
  indigo500: '#556bc0',
  indigo600: '#4a5fb3',
  indigo700: '#4053a3',

  // Status hues, muted. Each is paired with a tested soft background.
  green600: '#2c744e',
  amber600: '#836018',
  red600: '#a83f3e',
} as const;

export type ThemeName = 'light' | 'dark';

/** Semantic token names. Components may only reference these. */
export const semanticTokenNames = [
  // Surfaces, back to front. Opaque by default.
  'surface-app',
  'surface-1',
  'surface-2',
  'surface-3',
  'surface-inverse',
  // Text
  'text-1',
  'text-2',
  'text-3',
  'text-inverse',
  'text-link',
  // Lines and edges
  'border-1',
  'border-2',
  'edge-cool',
  'edge-warm',
  // Interactive
  'accent',
  'accent-hover',
  'accent-active',
  'accent-contrast',
  'accent-soft',
  'accent-ring',
  // Status
  'success',
  'success-soft',
  'warning',
  'warning-soft',
  'danger',
  'danger-soft',
  'info',
  'info-soft',
  // Focus
  'focus-ring',
] as const;

export type SemanticTokenName = (typeof semanticTokenNames)[number];
export type SemanticTokens = Record<SemanticTokenName, string>;

const light = {
  'surface-app': palette.gray50,
  'surface-1': palette.gray0,
  'surface-2': palette.gray50,
  'surface-3': palette.gray100,
  'surface-inverse': palette.gray800,
  'text-1': palette.gray900,
  'text-2': palette.gray600,
  'text-3': palette.gray500,
  'text-inverse': palette.gray50,
  'text-link': palette.indigo600,
  'border-1': palette.gray200,
  'border-2': palette.gray300,
  'edge-cool': palette.edgeCool,
  'edge-warm': palette.edgeWarm,
  'accent': palette.indigo500,
  'accent-hover': palette.indigo600,
  'accent-active': palette.indigo700,
  'accent-contrast': palette.gray0,
  'accent-soft': '#e8ecf8',
  'accent-ring': 'rgba(85, 107, 192, 0.55)',
  'success': palette.green600,
  'success-soft': '#e4f2ea',
  'warning': palette.amber600,
  'warning-soft': '#f7eedb',
  'danger': palette.red600,
  'danger-soft': '#f8e6e6',
  'info': palette.indigo600,
  'info-soft': '#e9edfb',
  'focus-ring': palette.indigo500,
} as const satisfies SemanticTokens;

// The single dark theme is the charcoal-gold palette: warm charcoal surfaces
// with a muted gold accent. Status inks and their soft backgrounds keep their
// existing semantic hues.
const dark = {
  'surface-app': '#171513',
  'surface-1': '#211e1a',
  'surface-2': '#2a2622',
  'surface-3': '#332e29',
  'surface-inverse': '#f3ebe1',
  'text-1': '#f3ebe1',
  'text-2': '#d8cdc0',
  'text-3': '#bcb0a1',
  'text-inverse': '#211e1a',
  'text-link': '#b4c8e7',
  'border-1': '#49413a',
  'border-2': '#8b7e70',
  'edge-cool': '#93877a',
  'edge-warm': '#c6ad89',
  'accent': '#d3aa61',
  'accent-hover': '#e5bf7b',
  'accent-active': '#b99858',
  'accent-contrast': '#201a13',
  'accent-soft': '#38322c',
  'accent-ring': '#dbc27f',
  'success': '#5fb98a',
  'success-soft': '#16291f',
  'warning': '#d6a548',
  'warning-soft': '#2c2416',
  'danger': '#eb8180',
  'danger-soft': '#301a1a',
  'info': palette.indigo300,
  'info-soft': '#232b45',
  'focus-ring': '#dbc27f',
} as const satisfies SemanticTokens;

export const themes: Record<ThemeName, Readonly<SemanticTokens>> = { light, dark };

/** Non-color tokens shared by all themes. */
export const primitives = {
  radius: {
    sm: '4px',
    md: '6px',
    lg: '10px',
    full: '9999px',
  },
  font: {
    sans:
      'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
    mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  },
  type: {
    'size-xs': '0.75rem',
    'size-sm': '0.8125rem',
    'size-md': '0.875rem',
    'size-lg': '1rem',
  },
  motion: {
    fast: '120ms',
    base: '180ms',
    slow: '280ms',
    ease: 'cubic-bezier(0.2, 0, 0, 1)',
  },
  shadow: {
    sm: '0 1px 2px rgba(15, 20, 28, 0.08)',
    md: '0 4px 16px rgba(15, 20, 28, 0.12)',
    lg: '0 12px 40px rgba(0, 0, 0, 0.22)',
  },
} as const;

export type PrismTokens = Readonly<typeof primitives>;
