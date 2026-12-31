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
 *
 * Four themes ship: `light`, the charcoal-gold `dark`, the opt-in `prism`
 * (棱镜) night-glass palette and its daylight counterpart `prism-light` (day
 * glass). Both prism themes are explicit only; System still resolves to
 * light/dark. They add layered translucent "glass" fills on top of opaque
 * semantic surfaces, which remain the contrast guarantee.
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

export type ThemeName = 'light' | 'dark' | 'prism' | 'prism-light';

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
  'edge-mid',
  'edge-warm',
  // Layered glass surfaces (prism theme; opaque equivalents in light/dark)
  'glass-surface',
  'glass-surface-strong',
  'glass-border',
  'control-surface',
  'control-surface-hover',
  // Overlay veil
  'scrim',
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
  'edge-mid': '#9aa8e6',
  'edge-warm': palette.edgeWarm,
  // Light has no glass layering; the "glass" tokens resolve to the same
  // opaque surfaces so a component can reference them in every theme.
  'glass-surface': palette.gray0,
  'glass-surface-strong': palette.gray0,
  'glass-border': palette.gray200,
  // Controls keep their exact pre-glass fills in light theme.
  'control-surface': palette.gray0,
  'control-surface-hover': palette.gray100,
  'scrim': 'rgba(15, 20, 28, 0.45)',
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
  'edge-mid': '#b3a184',
  'edge-warm': '#c6ad89',
  // The charcoal-gold dark theme stays opaque; glass tokens alias its
  // solid layers so the same component rules work in every theme.
  'glass-surface': '#211e1a',
  'glass-surface-strong': '#211e1a',
  'glass-border': '#49413a',
  // Controls keep their exact pre-glass fills in the charcoal theme.
  'control-surface': '#211e1a',
  'control-surface-hover': '#332e29',
  // Keep the existing backdrop exactly as shipped for the charcoal theme.
  'scrim': 'rgba(15, 20, 28, 0.45)',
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

// Prism (棱镜) — the third, opt-in theme. An original interpretation of the
// "liquid glass / refraction" reference language: a deep ocean midnight
// canvas, layered translucent titanium-cyan surfaces and a restrained
// ice-cyan -> ocean-blue -> champagne-amber spectral edge (no violet/purple).
// Every text/control colour is chosen for contrast on the *opaque* semantic
// surfaces; the glass fills below are a decorative layer that never carries
// essential text on its own, and collapse to solid under
// reduced-transparency/forced-colors fallbacks in prism.css.
const prism = {
  'surface-app': '#07131a',
  'surface-1': '#0e1e28',
  'surface-2': '#142836',
  'surface-3': '#1c3647',
  'surface-inverse': '#e6f2f7',
  'text-1': '#e8f3f8',
  'text-2': '#b2cad6',
  'text-3': '#98b6c7',
  'text-inverse': '#0e1e28',
  'text-link': '#67d4ef',
  'border-1': '#284556',
  'border-2': '#6a8fa3',
  'edge-cool': '#4fd8eb',
  'edge-mid': '#4a9ed8',
  'edge-warm': '#e5b978',
  // Translucent titanium-cyan glass over the deep ocean backdrop.
  'glass-surface': 'rgba(14, 30, 42, 0.72)',
  'glass-surface-strong': 'rgba(18, 38, 52, 0.86)',
  'glass-border': 'rgba(128, 198, 224, 0.26)',
  // Translucent control fill; still dark enough at 66% alpha over the aurora.
  'control-surface': 'rgba(18, 38, 52, 0.66)',
  'control-surface-hover': 'rgba(28, 56, 74, 0.82)',
  'scrim': 'rgba(4, 12, 18, 0.62)',
  'accent': '#4bb8db',
  'accent-hover': '#69c9e8',
  'accent-active': '#3aa4c7',
  'accent-contrast': '#071822',
  'accent-soft': '#153647',
  'accent-ring': '#7cd3ee',
  'success': '#5bd3a4',
  'success-soft': '#0f2e26',
  'warning': '#edc268',
  'warning-soft': '#2e2616',
  'danger': '#f48a94',
  'danger-soft': '#341d23',
  'info': '#67d4ef',
  'info-soft': '#0e2c3e',
  'focus-ring': '#7cd3ee',
} as const satisfies SemanticTokens;

// Prism Light (glacier day glass) — the daylight counterpart to prism. It
// keeps the same layered-glass construction (translucent fills, backdrop blur,
// aurora, spectral edge) over a cool ice-cyan paper with zero violet/purple.
//
// The opaque surfaces are the contrast guarantee: every ink below is verified
// WCAG AA against surface-app/1/2/3. The glass fills sit on top of those
// opaque surfaces, so the worst case is the translucent white sheet over an
// aurora peak — still AA (see tests/e2e/prism-theme.spec.ts).
const prismLight = {
  'surface-app': '#e5eff4',
  'surface-1': '#ffffff',
  'surface-2': '#f2f7fa',
  'surface-3': '#e3edf3',
  'surface-inverse': '#12232f',
  'text-1': '#10212c',
  'text-2': '#334d5e',
  'text-3': '#466173',
  'text-inverse': '#ffffff',
  'text-link': '#0b5b85',
  'border-1': '#cbdbe4',
  'border-2': '#a2bccb',
  'edge-cool': '#38a8c7',
  'edge-mid': '#2f7cb3',
  'edge-warm': '#d29b58',
  // Two distinct translucent white glass layers over the cooler ice paper.
  // Regular containers (Panel/Card/Table) sit on glass-surface (0.58) so the
  // aurora and backdrop blur read clearly; floating overlays sit on
  // glass-surface-strong (0.74) for crisp separation and AA text contrast.
  'glass-surface': 'rgba(255, 255, 255, 0.58)',
  'glass-surface-strong': 'rgba(255, 255, 255, 0.74)',
  'glass-border': 'rgba(24, 96, 134, 0.22)',
  // Translucent control fill; still bright enough at 52% alpha over the aurora.
  'control-surface': 'rgba(255, 255, 255, 0.52)',
  'control-surface-hover': 'rgba(255, 255, 255, 0.76)',
  // A cool deep-ocean veil rather than a purple/indigo scrim.
  'scrim': 'rgba(14, 34, 48, 0.28)',
  'accent': '#0f5f8c',
  'accent-hover': '#0d5279',
  'accent-active': '#0a4566',
  'accent-contrast': '#ffffff',
  'accent-soft': '#dfeff7',
  'accent-ring': 'rgba(15, 95, 140, 0.45)',
  'success': '#1a6a4d',
  'success-soft': '#e1f2eb',
  'warning': '#7e530e',
  'warning-soft': '#f6eedc',
  'danger': '#a92e32',
  'danger-soft': '#f7e6e7',
  'info': '#0e5f87',
  'info-soft': '#e0eff7',
  'focus-ring': '#0f5f8c',
} as const satisfies SemanticTokens;

export const themes: Record<ThemeName, Readonly<SemanticTokens>> = { light, dark, prism, 'prism-light': prismLight };

/**
 * Per-theme non-color effects. These are intentionally kept out of
 * `SemanticTokens` (whose values are validated as colours) but are still
 * generated into the same `data-prism-theme` blocks so the theme is the single
 * source of truth. Components consume `--prism-glass-blur` /
 * `--prism-glass-sheen` only when the theme asks for glass.
 */
const defaultEdgeGradient =
  'linear-gradient(90deg, transparent 0%, var(--prism-edge-cool) 28%, var(--prism-edge-warm) 72%, transparent 100%)';

export const themeEffects = {
  light: {
    'glass-sheen': 'none',
    'glass-highlight': 'none',
    'panel-shadow': 'none',
    'app-aurora': 'none',
    'backdrop-filter': 'none',
    'edge-opacity': '0.55',
    'edge-gradient': defaultEdgeGradient,
    'shadow-lg': '0 12px 40px rgba(0, 0, 0, 0.22)',
    // Reduced-transparency/contrast scrim. Kept identical to the historical
    // hard-coded value so light renders unchanged.
    'scrim-strong': 'rgb(15, 20, 28, 0.92)',
  },
  dark: {
    'glass-sheen': 'none',
    'glass-highlight': 'none',
    'panel-shadow': 'none',
    'app-aurora': 'none',
    'backdrop-filter': 'none',
    'edge-opacity': '0.55',
    'edge-gradient': defaultEdgeGradient,
    'shadow-lg': '0 12px 40px rgba(0, 0, 0, 0.22)',
    'scrim-strong': 'rgb(15, 20, 28, 0.92)',
  },
  prism: {
    // `none` in the other themes so no backdrop filtering is created unless
    // the prism theme is active.
    'backdrop-filter': 'blur(18px) saturate(1.3)',
    // Subtle cool-cyan specular top-light of a sheet of glass.
    'glass-sheen':
      'linear-gradient(160deg, rgba(205, 240, 255, 0.14) 0%, rgba(180, 226, 245, 0.04) 30%, rgba(255, 255, 255, 0) 58%)',
    'glass-highlight': 'none',
    'panel-shadow': 'none',
    // Ambient deep-ocean aurora behind the layered glass (no violet/purple).
    'app-aurora': [
      'radial-gradient(42rem 26rem at 12% -8%, rgba(28, 138, 192, 0.26), transparent 62%)',
      'radial-gradient(38rem 24rem at 92% 4%, rgba(36, 174, 182, 0.20), transparent 60%)',
      'radial-gradient(46rem 30rem at 78% 108%, rgba(52, 196, 214, 0.15), transparent 62%)',
      'radial-gradient(30rem 20rem at 0% 100%, rgba(229, 185, 120, 0.10), transparent 60%)',
    ].join(', '),
    // Deep ocean elevation for glass layers.
    'shadow-lg': '0 18px 50px rgba(2, 10, 16, 0.58), 0 2px 10px rgba(2, 10, 16, 0.36)',
    // Near-opaque ocean veil when transparency is reduced / contrast raised.
    'scrim-strong': 'rgba(4, 12, 18, 0.92)',
    // The signature refraction edge: ice-cyan -> ocean-blue -> champagne-amber.
    'edge-opacity': '0.82',
    'edge-gradient':
      'linear-gradient(90deg, transparent 0%, var(--prism-edge-cool) 22%, var(--prism-edge-mid) 50%, var(--prism-edge-warm) 78%, transparent 100%)',
  },
  // The glacier daylight twin: same glass construction, cool cyan-blue values,
  // zero violet/purple.
  'prism-light': {
    'backdrop-filter': 'blur(18px) saturate(1.4)',
    // Subtle ice-cyan -> white -> pale champagne diagonal sheen so glass reads
    // clearly on a bright surface without any lavender cast.
    'glass-sheen':
      'linear-gradient(155deg, rgba(255, 255, 255, 0.72) 0%, rgba(214, 240, 248, 0.30) 30%, rgba(248, 242, 228, 0.14) 54%, rgba(255, 255, 255, 0) 76%)',
    // Crisp 1px top inner specular edge + soft bottom ocean-slate lip.
    'glass-highlight': 'inset 0 1px 0 rgba(255, 255, 255, 0.85), inset 0 -1px 0 rgba(24, 96, 134, 0.06)',
    // Soft ocean-slate ambient elevation for glass panels on daylight paper.
    'panel-shadow': '0 4px 18px rgba(14, 38, 56, 0.08), 0 1px 2px rgba(14, 38, 56, 0.05)',
    // Diffused daylight glacier aurora (sky cyan-blue + ice mint + champagne).
    'app-aurora': [
      'radial-gradient(42rem 26rem at 12% -8%, rgba(56, 168, 214, 0.26), transparent 62%)',
      'radial-gradient(38rem 24rem at 92% 4%, rgba(44, 184, 180, 0.20), transparent 60%)',
      'radial-gradient(46rem 30rem at 78% 108%, rgba(92, 188, 222, 0.17), transparent 62%)',
      'radial-gradient(30rem 20rem at 0% 100%, rgba(226, 182, 120, 0.13), transparent 60%)',
    ].join(', '),
    // Cool, soft elevation for glass on paper.
    'shadow-lg': '0 18px 48px rgba(14, 38, 56, 0.14), 0 2px 8px rgba(14, 38, 56, 0.06)',
    // A light ocean-tinted veil when transparency is reduced or contrast raised.
    'scrim-strong': 'rgba(227, 237, 243, 0.92)',
    'edge-opacity': '0.86',
    'edge-gradient':
      'linear-gradient(90deg, transparent 0%, var(--prism-edge-cool) 22%, var(--prism-edge-mid) 50%, var(--prism-edge-warm) 78%, transparent 100%)',
  },
} as const satisfies Record<ThemeName, Readonly<Record<string, string>>>;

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
  // Stacking order: Drawer < Dialog < Float (Select/Popover/Tooltip/Menu) < Submenu < Toast.
  z: {
    drawer: '90',
    dialog: '100',
    float: '110',
    sub: '120',
    toast: '130',
  },
} as const;

export type PrismTokens = Readonly<typeof primitives>;
