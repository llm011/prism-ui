# Changelog

## 0.1.0 — local trial, unreleased

- Merged the Charcoal Gold palette into the single dark theme: `dark` is now charcoal with a muted gold accent, and System dark uses the same palette. The theme menu offers only Light, Dark and System. Legacy `charcoal-gold` preferences and `data-prism-theme="charcoal-gold"` attributes still resolve to `dark` via storage migration and a CSS selector alias.
- Replaced the production React Button and Dialog with Prism-styled Base UI components. Dialog now uses `Trigger render`, `Close` and `onOpenChange`.
- Added separately loadable browser ESM Button and Dialog mounts with one shared runtime and stylesheet.
- Added React Checkbox, Tabs, Accordion, Avatar and Progress subpaths and catalog examples.
- Improved text and status contrast, and kept the original custom-element draft available for comparison.
- Added a React Select subpath and a simple Playground command for the existing catalog.
- Kept Playground navigation reachable with an independent desktop scroll pane and compact narrow-screen links.
- Added Input, Textarea, Tooltip and Dropdown Menu, plus independent Switch and TextField imports.
