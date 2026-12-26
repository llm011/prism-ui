# Changelog

All notable changes to `@llm011/prism-ui`. Entries are keyed by the released version; the version in `package.json` is the single source of truth and must equal the git tag `v<version>`.

## 0.2.0 — 2026-12-26

- Added the opt-in **Prism (棱镜)** night-glass theme (`data-prism-theme="prism"`, `ThemeProvider` preference `'prism'`). System never resolves to it. It layers translucent glass surfaces (`--prism-glass-*`, `--prism-control-surface*`), backdrop blur, an ambient aurora and a cyan→violet→amber spectral edge over an indigo palette; light and dark alias the glass tokens to their opaque surfaces.
- Prism text and control colours are verified WCAG AA against the opaque semantic surfaces. `prefers-reduced-transparency` and `prefers-contrast: more` collapse prism glass to solid surfaces, including inside custom-element shadow roots via `:host-context`.
- The React dialog backdrop receives the resolved theme attribute so its scrim token follows the portal theme.
- Added 13 React components, each with an independent `/react/<name>` subpath and re-exported from the `/react` barrel: `Popover`, `AlertDialog`, `PreviewCard` (hover card), `RadioGroup`, `Slider`, `Toggle`, `ToggleGroup`, `Badge`, `Card`, `Alert`, `Spinner`, `Kbd` and `Separator`. All read the `--prism-*` semantic tokens in the light, dark and prism themes and keep the reduced-motion, reduced-transparency, high-contrast and forced-colors fallbacks.
- Browser mounts now cover all 27 React components one-to-one: added `mountAccordion`, `mountAlert`, `mountAvatar`, `mountBadge`, `mountCard`, `mountCheckbox`, `mountDropdownMenu`, `mountInput`, `mountKbd`, `mountProgress`, `mountSeparator`, `mountSpinner`, `mountSwitch`, `mountTextField`, `mountTextarea` and `mountTooltip` with `/browser/<name>` exports. Prism now documents just two entry points — React and browser mounts — and the display components are used through `mount*` rather than a separate class-only route.
- Added prebundled browser mounts: `mountSelect` (`/browser/select`, finally covering plain HTML Select), `mountTabs`, `mountPopover`, `mountAlertDialog`, `mountPreviewCard`, `mountRadioGroup`, `mountSlider`, `mountToggle`, `mountToggleGroup`. They need no npm, bundler or host React.
- Added the Shadow-DOM-free light tag shell `/browser/elements`: `definePrismMountElements()` / `mountElements()` register idempotent `prism-x-*` custom elements that mount the same `mount*` functions into their own light DOM, observe their attributes, dispatch bubbling `prism-*` events and clean up React roots on disconnect.
- Browser ESM is now emitted as flat `prism-chunk-*.js` files beside the entries (no `chunks/` subdirectory) and without sourcemaps, so the `.js` files can be copied flat into a single-level static directory. All browser imports are same-directory relative specifiers; no bare imports remain.
- `Badge`, `Card`, `Alert`, `Spinner`, `Kbd` and `Separator` are available as browser mounts (`mountBadge`, `mountCard`, `mountAlert`, `mountSpinner`, `mountKbd`, `mountSeparator`); the shared stylesheet classes they render remain internal styling.
- `src/elements` (`<prism-button>` / `<prism-dialog>`) is marked as a frozen legacy draft: it stays exported for backward compatibility but receives no new components; the light tag shell uses the `prism-x-*` prefix so the names never collide.
- The interactive catalog and a new static `/prism-tags/` example cover the new components in the light, dark and prism themes.
- Fixed browser mount state bugs found by full Playwright E2E across all 27 components (`mountCheckbox` uncontrolled clicks, controlled `mountSwitch` value updates, and `mountSelect` controlled updates — `mountSwitch` and `mountSelect` now return handles with an `update()` method).

## 0.0.1 — initial public release

- First published release of `@llm011/prism-ui`.
- Merged the Charcoal Gold palette into the single dark theme: `dark` is now charcoal with a muted gold accent, and System dark uses the same palette. The theme menu offers only Light, Dark and System. Legacy `charcoal-gold` preferences and `data-prism-theme="charcoal-gold"` attributes still resolve to `dark` via storage migration and a CSS selector alias.
- Production React Button and Dialog built on Prism-styled Base UI components. Dialog uses `Trigger render`, `Close` and `onOpenChange`.
- Separately loadable browser ESM Button and Dialog mounts with one shared runtime and stylesheet.
- React Checkbox, Tabs, Accordion, Avatar and Progress subpaths and catalog examples.
- React Select subpath and a Playground command for the catalog.
- Input, Textarea, Tooltip and Dropdown Menu, plus independent Switch and TextField imports.
- Custom-element draft entries (`/elements`) retained for comparison.
- Builds ship source maps for the React, elements and browser entries.
