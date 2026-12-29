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
// "liquid glass / refraction" reference language: a deep indigo night,
// layered translucent surfaces and a restrained cyan→violet→amber spectral
// edge. Every text/control colour is chosen for contrast on the *opaque*
// semantic surfaces; the glass fills below are a decorative layer that never
// carries essential text on its own, and collapse to solid under
// reduced-transparency/forced-colors fallbacks in prism.css.
const prism = {
  'surface-app': '#0a0e24',
  'surface-1': '#151b3d',
  'surface-2': '#1c2350',
  'surface-3': '#272f63',
  'surface-inverse': '#e9edff',
  'text-1': '#eef1ff',
  'text-2': '#b6c0e6',
  'text-3': '#a8b2e2',
  'text-inverse': '#151b3d',
  'text-link': '#86dcff',
  'border-1': '#333c72',
  'border-2': '#8b95c9',
  'edge-cool': '#67e8f9',
  'edge-mid': '#a78bfa',
  'edge-warm': '#f0b47a',
  // Translucent indigo glass over the app background. At 72-88% alpha the
  // composited result stays dark enough for all text tokens to keep AA.
  'glass-surface': 'rgba(24, 30, 70, 0.72)',
  'glass-surface-strong': 'rgba(30, 37, 84, 0.88)',
  'glass-border': 'rgba(178, 190, 255, 0.28)',
  // Translucent control fill; still dark enough at 66% alpha over the aurora.
  'control-surface': 'rgba(28, 34, 74, 0.66)',
  'control-surface-hover': 'rgba(44, 52, 104, 0.82)',
  'scrim': 'rgba(5, 8, 22, 0.62)',
  'accent': '#8b8cf5',
  'accent-hover': '#a3a4ff',
  'accent-active': '#7c7fe6',
  'accent-contrast': '#12142f',
  'accent-soft': '#262d61',
  'accent-ring': '#b3b6ff',
  'success': '#5fd3a0',
  'success-soft': '#102c24',
  'warning': '#f2c45c',
  'warning-soft': '#312717',
  'danger': '#ff8f98',
  'danger-soft': '#381b25',
  'info': '#86dcff',
  'info-soft': '#10283f',
  'focus-ring': '#b3b6ff',
} as const satisfies SemanticTokens;

// Prism Light (day glass) — the daylight counterpart to prism. It keeps the
// same layered-glass construction (translucent fills, backdrop blur, aurora,
// spectral edge) but over a bright indigo-tinted paper. Like prism it is
// explicit only: System never resolves to it.
//
// The opaque surfaces are the contrast guarantee: every ink below is verified
// WCAG AA against surface-app/1/2/3. The glass fills sit on top of those
// opaque surfaces, so the worst case is the translucent white sheet over an
// aurora peak — still AA (see tests/e2e/prism-theme.spec.ts).
const prismLight = {
  'surface-app': '#edf2fb',
  'surface-1': '#ffffff',
  'surface-2': '#f5f7fd',
  'surface-3': '#e8edf8',
  'surface-inverse': '#1b2238',
  'text-1': '#151c2f',
  'text-2': '#3b4863',
  'text-3': '#4d5b78',
  'text-inverse': '#ffffff',
  'text-link': '#3a4ec4',
  'border-1': '#d3dcee',
  'border-2': '#b4c0dd',
  'edge-cool': '#4ea9cf',
  'edge-mid': '#8a7de0',
  'edge-warm': '#d99a5e',
  // Translucent white glass over the tinted app surface. At 72-88% alpha the
  // composited sheet stays bright enough for the dark inks above.
  'glass-surface': 'rgba(255, 255, 255, 0.72)',
  'glass-surface-strong': 'rgba(255, 255, 255, 0.88)',
  'glass-border': 'rgba(70, 90, 160, 0.18)',
  // Translucent control fill; still bright enough at 62% alpha over the aurora.
  'control-surface': 'rgba(255, 255, 255, 0.62)',
  'control-surface-hover': 'rgba(255, 255, 255, 0.82)',
  // A cool indigo veil rather than a night scrim.
  'scrim': 'rgba(30, 41, 82, 0.28)',
  'accent': '#4a58c8',
  'accent-hover': '#3f4cb5',
  'accent-active': '#35419e',
  'accent-contrast': '#ffffff',
  'accent-soft': '#e6eafb',
  'accent-ring': 'rgba(74, 88, 200, 0.55)',
  'success': '#1c6b47',
  'success-soft': '#e3f3ea',
  'warning': '#7c530d',
  'warning-soft': '#f6eedc',
  'danger': '#ad2c2c',
  'danger-soft': '#f8e6e6',
  'info': '#2b5cb8',
  'info-soft': '#e4ecf8',
  'focus-ring': '#4a58c8',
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
    'backdrop-filter': 'blur(18px) saturate(1.25)',
    // Specular top-light of a sheet of glass, masked to the top of a surface.
    'glass-sheen':
      'linear-gradient(160deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 30%, rgba(255,255,255,0) 58%)',
    // Ambient night aurora behind the layered glass. Alpha stays low enough
    // that translucent surfaces over it keep AA contrast; the base
    // surface-app colour is painted underneath by the consuming rule.
    'app-aurora': [
      'radial-gradient(42rem 26rem at 12% -8%, rgba(86, 124, 255, 0.28), transparent 62%)',
      'radial-gradient(38rem 24rem at 92% 4%, rgba(124, 92, 255, 0.24), transparent 60%)',
      'radial-gradient(46rem 30rem at 78% 108%, rgba(46, 202, 224, 0.16), transparent 62%)',
      'radial-gradient(30rem 20rem at 0% 100%, rgba(240, 180, 122, 0.10), transparent 60%)',
    ].join(', '),
    // Deeper indigo elevation for glass layers.
    'shadow-lg': '0 18px 50px rgba(3, 6, 22, 0.55), 0 2px 10px rgba(3, 6, 22, 0.35)',
    // Near-opaque night veil when transparency is reduced / contrast raised.
    'scrim-strong': 'rgba(5, 8, 22, 0.92)',
    // The signature refraction edge: a restrained cyan → violet → amber
    // spectral line, slightly stronger than the other themes.
    'edge-opacity': '0.8',
    'edge-gradient':
      'linear-gradient(90deg, transparent 0%, var(--prism-edge-cool) 22%, var(--prism-edge-mid) 50%, var(--prism-edge-warm) 78%, transparent 100%)',
  },
  // The daylight twin: same glass construction, light values. Kept slightly
  // lower than the night edge because the same gauge reads heavier on paper.
  'prism-light': {
    'backdrop-filter': 'blur(18px) saturate(1.25)',
    'glass-sheen':
      'linear-gradient(160deg, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.18) 30%, rgba(255,255,255,0) 58%)',
    // Low-alpha daylight aurora behind the light glass. Kept subtle so the
    // app surface is not tinted muddy; the white sheet over any peak still
    // composites to a bright, AA-readable backdrop.
    'app-aurora': [
      'radial-gradient(42rem 26rem at 12% -8%, rgba(86, 124, 255, 0.18), transparent 62%)',
      'radial-gradient(38rem 24rem at 92% 4%, rgba(124, 92, 255, 0.14), transparent 60%)',
      'radial-gradient(46rem 30rem at 78% 108%, rgba(46, 202, 224, 0.10), transparent 62%)',
      'radial-gradient(30rem 20rem at 0% 100%, rgba(240, 180, 122, 0.08), transparent 60%)',
    ].join(', '),
    // Cool, soft elevation for glass on paper.
    'shadow-lg': '0 18px 48px rgba(30, 41, 82, 0.14), 0 2px 8px rgba(30, 41, 82, 0.06)',
    // A light indigo veil when transparency is reduced or contrast raised —
    // never the night scrim.
    'scrim-strong': 'rgba(232, 237, 248, 0.92)',
    'edge-opacity': '0.7',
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
