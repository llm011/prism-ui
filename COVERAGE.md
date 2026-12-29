# Component coverage

Reference: [shadcn Base Nova registry](https://ui.shadcn.com/r/styles/base-nova/registry.json) and [Base UI](https://base-ui.com/react/overview/quick-start). This is a trial subset, not a compatibility claim.

Two ways to consume a component:

- **React** — `@llm011/prism-ui/react/<name>` (or the barrel `@llm011/prism-ui/react`).
- **Browser mount** — `@llm011/prism-ui/browser/<name>` exports `mount<Name>(el, options)`; no bundler or host React needed. The optional `@llm011/prism-ui/browser/elements` light tag shell (`<prism-x-*>` custom elements) is a thin layer over the same mounts.

Every React component has a matching browser mount, so the two entries cover the same 33 components:

| Area | React entry (suffix after `/react`) | Browser mount (`/browser`) |
| --- | --- | --- |
| Actions | `/button`, `/toggle`, `/toggle-group` | `/button` (`mountButton`), `/toggle` (`mountToggle`), `/toggle-group` (`mountToggleGroup`) |
| Overlays | `/dialog`, `/drawer`, `/alert-dialog`, `/popover`, `/preview-card`, `/tooltip`, `/dropdown-menu` | `/dialog` (`mountDialog`), `/drawer` (`mountDrawer`), `/alert-dialog` (`mountAlertDialog`), `/popover` (`mountPopover`), `/preview-card` (`mountPreviewCard`), `/tooltip` (`mountTooltip`), `/dropdown-menu` (`mountDropdownMenu`) |
| Forms | `/checkbox`, `/radio-group`, `/slider`, `/select`, `/input`, `/textarea`, `/switch`, `/text-field` | `/checkbox` (`mountCheckbox`), `/radio-group` (`mountRadioGroup`), `/slider` (`mountSlider`), `/select` (`mountSelect`), `/input` (`mountInput`), `/textarea` (`mountTextarea`), `/switch` (`mountSwitch`), `/text-field` (`mountTextField`) |
| Navigation | `/tabs`, `/pagination` | `/tabs` (`mountTabs`), `/pagination` (`mountPagination`) |
| Layout | `/accordion`, `/card`, `/panel`, `/separator`, `/scroll-area` | `/accordion` (`mountAccordion`), `/card` (`mountCard`), `/panel` (`mountPanel`), `/separator` (`mountSeparator`), `/scroll-area` (`mountScrollArea`) |
| Display | `/avatar`, `/badge`, `/kbd` | `/avatar` (`mountAvatar`), `/badge` (`mountBadge`), `/kbd` (`mountKbd`) |
| Feedback | `/progress`, `/alert`, `/spinner`, `/toast` | `/progress` (`mountProgress`), `/alert` (`mountAlert`), `/spinner` (`mountSpinner`), `/toast` (`mountToast`) |
| Data | `/table` (`Table` + `DataTable`) | `/table` (`mountTable`, plus `enhanceTable`) |

The displayed components render the same shared stylesheet classes (`.prism-badge`, `.prism-card__*`, `.prism-alert__*`, `.prism-spinner`, `.prism-kbd`, `.prism-separator`, `.prism-scroll-area*`) through their `mount*` functions; those classes exist only as the styling behind the components, not as a separate usage route.

`ScrollArea` is the composed Base UI scroll primitive: it renders Root, the focusable Viewport (native scroller with the native bar hidden), an optional vertical/horizontal Scrollbar with Thumb, and Corner. `viewportRef` exposes the real scroll element for `scrollTo`/geometry and observer roots; `onScroll` is the native viewport scroll handler. `onReachTop`/`onReachBottom` fire once per edge entry (rearm on leave, `reachThreshold` in px) with silent geometry rebasing on resize/append — notifications only, no fetch/scroll loop. The bar is hidden automatically when content fits; `scrollbarVisibility: 'always' | 'hover'` controls persistence, with direct-child-scoped selectors for nested independence. Padded shells opt in per area via the `prism-scroll-area--bleed` class plus `--prism-scroll-area-bleed`; shell inset compensation is independent of the overflow-only bar track and does not inherit into nested areas. Disabling an axis bar does not disable native scrolling, and bars are themed on `--prism-*` tokens with reduced-motion, high-contrast and forced-colors fallbacks. The browser mount accepts React nodes or escaped-text `items`, forwards the same edge props, and returns `.viewport` and `.scrollTo(...)` on its unmount handle.

### Lazy imports (`/browser/lazy`)

`definePrismLazy()` is the on-demand loader: `mount(name, container, options)` fetches `browser/<name>.js` the first time it is called, `enhance(select)` upgrades a native `<select>` in place (keeping it the source of truth), and `observe(root)` enhances `select[data-prism-select]` elements added later. The loader itself carries no component or runtime — its closure is under 8 kB and the component modules are the same flat entries. See README for the full API.

### Light tag shell (`/browser/elements`)

`/browser/elements` registers Shadow-DOM-free `<prism-x-*>` custom elements that mount the same `mount*` functions into their own light DOM. Tags dispatch bubbling `prism-*` events and accept JS callbacks as properties. It is an optional layer over the browser mounts; the 30 `mount*` functions remain the direct API.

### Legacy draft elements (frozen)

`/elements` still exports the early `<prism-button>` and `<prism-dialog>` custom elements. They are a **legacy draft** built on Shadow DOM, not on Base UI, and are **frozen**: no new components are added there. Keep them only for existing consumers; new integrations should use `/react/*` or `/browser/*` (including the `prism-x-*` light tag shell). The tags do not collide: draft tags use the bare `prism-button` / `prism-dialog` names, the light shell uses `prism-x-*`.

Tag name → mount function (light shell, `src/browser/custom-elements.ts`):

| Tag | Mount function |
| --- | --- |
| `<prism-x-select>` | `mountSelect` |
| `<prism-x-tabs>` | `mountTabs` |
| `<prism-x-popover>` | `mountPopover` |
| `<prism-x-alert-dialog>` | `mountAlertDialog` |
| `<prism-x-preview-card>` | `mountPreviewCard` |
| `<prism-x-panel>` | `mountPanel` |
| `<prism-x-radio-group>` | `mountRadioGroup` |
| `<prism-x-slider>` | `mountSlider` |
| `<prism-x-toggle>` | `mountToggle` |
| `<prism-x-toggle-group>` | `mountToggleGroup` |

### Component E2E coverage

Every component is exercised in a real browser through Playwright, not only through
snapshots: `tests/e2e/mounts-components.spec.ts` drives the `mount*` functions from the
built `dist/browser/*.js` bundles (the `/components-e2e/` page), and
`tests/e2e/react-components.spec.ts` drives the React components wired to real state
owners (the `/react-e2e/` page). `tests/e2e/theme-matrix.spec.ts` repeats the core
interactions in `light`, `dark` and `prism` (including reduced-motion and reduced-transparency
emulation).

| Component | Browser mount E2E | React E2E | Theme matrix |
| --- | --- | --- | --- |
| Button | click count, disabled | onClick, disabled | ✓ |
| Toggle | aria-pressed, callback | controlled / uncontrolled | |
| ToggleGroup | multiple, disabled item | multiple + single | |
| Switch | 4× label click, thumb motion, disabled, controlled update | 4× click, thumb motion, external prop | ✓ |
| Checkbox | box + label click, indeterminate, disabled | controlled + label + indeterminate | ✓ |
| Select | pointer, keyboard, disabled item, controlled update | controlled + keyboard + outside reset | ✓ |
| Dialog | 3× open/close, Escape, close button, focus return, no stale overlay | same | ✓ |
| AlertDialog | cancel / confirm | cancel / confirm | |
| Tabs | click, arrow keys, disabled tab | click, arrow keys, disabled tab | ✓ |
| Accordion | expand / collapse, multiple | expand / collapse | |
| Tooltip | hover / focus / Escape, side/align/sideOffset + Arrow | hover / focus / Escape | ✓ |
| PreviewCard | hover + delay, leave | hover, leave | |
| Popover | close button / Escape / trigger, no blocker | same | ✓ |
| DropdownMenu | pointer, arrows, Escape, disabled item, Group/Label, Checkbox/Radio, Submenu | pointer, arrows, outside click, checkbox/radio/submenu keyboard | ✓ |
| RadioGroup | single choice, label click, disabled group | single choice, label, arrows | |
| Slider | keyboard, click, min/max clamp | keyboard, click, clamp | |
| Input / Textarea / TextField | typing echoes, description linking | controlled value echo, invalid state | ✓ (Input) |
| Avatar | 404 → fallback, loaded image | broken image fallback | |
| Progress | progressbar semantics, indicator width | progressbar semantics | |
| Badge / Card / Alert / Spinner / Kbd / Separator | semantics only | semantics only | |
| Panel | parts, variants/sizes, class-only markup, interactive hover, themes, 320px | parts + action callbacks + nested inset | ✓ (`panels.spec.ts`) |
| Table / DataTable | sort cycle + aria-sort, row selection, compact ≤32px, dividers rows/grid/none, enhanceTable refresh/restore, all themes | controlled sort, selection, keyboard header, sticky header, horizontal scroll, divider toggle | ✓ |

Unmounting a mount (the returned function) tears down portals: the suite opens a dialog and
a select, calls unmount, and asserts no popup or backdrop remains.

## Remaining registry families

- Forms: combobox, field, form, input-group, input-otp, label, native-select. Data contracts, keyboard, validation and form participation need dedicated demos and tests.
- Actions and navigation: breadcrumb, button-group, command, context-menu, menubar, navigation-menu, pagination, sidebar. Avoid freezing application routing or composition APIs prematurely.
- Overlays and feedback: drawer, sheet, sonner, toast. Validate stacking, reduced motion and focus first.
- Display and layout: aspect-ratio, attachment, bubble, calendar, carousel, chart, code-block, direction, empty, item, marker, message, message-scroller, questionnaire, resizable, scroll-area, skeleton, table, trace. Some are compositions or bring other dependencies; evaluate actual use rather than bundle the whole registry.

The catalog's Workspace is a fictional composition, not another library export. Its wider layout keeps conversation and summary side by side, stacks them on narrow screens, and offers a density toggle independent of theme. Light and charcoal-gold dark keep opaque content surfaces; the opt-in prism theme layers translucent glass over its indigo palette and collapses that glass back to opaque surfaces under reduced transparency or high contrast. In every theme the cool/warm edge only decorates raised surfaces without tinting text or status indicators. The original custom-element entries (`/elements`) are retained as frozen draft references, separate from the Base UI browser mounts.
