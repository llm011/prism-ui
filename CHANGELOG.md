# Changelog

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

## 0.1.0 — local trial, unreleased

- Local trial iteration of the same draft; never published to npm.
