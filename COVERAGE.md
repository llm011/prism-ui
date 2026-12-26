# Component coverage

Reference: [shadcn Base Nova registry](https://ui.shadcn.com/r/styles/base-nova/registry.json) and [Base UI](https://base-ui.com/react/overview/quick-start). This is a trial subset, not a compatibility claim.

Three ways to consume a component:

- **React** — `@llm011/prism-ui/react/<name>` (or the barrel `@llm011/prism-ui/react`).
- **Plain HTML mount** — `@llm011/prism-ui/browser/<name>` exports `mount<Name>(el, options)`; no bundler or host React needed.
- **Plain HTML tag shell** — `@llm011/prism-ui/browser/elements` registers Shadow-DOM-free `<prism-x-*>` custom elements (and `mountElements()` for one-line startup). Tags dispatch bubbling `prism-*` events and accept JS callbacks as properties.

| Area | React entry (suffix after `/react`) | Plain HTML mount (`/browser`) | Plain HTML tag shell (`/browser/elements`) |
| --- | --- | --- | --- |
| Actions | `/button`, `/toggle`, `/toggle-group` | `/button` (`mountButton`), `/toggle` (`mountToggle`), `/toggle-group` (`mountToggleGroup`) | `<prism-x-toggle>`, `<prism-x-toggle-group>` |
| Overlays | `/dialog`, `/alert-dialog`, `/popover`, `/preview-card`, `/tooltip`, `/dropdown-menu` | `/dialog` (`mountDialog`), `/alert-dialog` (`mountAlertDialog`), `/popover` (`mountPopover`), `/preview-card` (`mountPreviewCard`); no Tooltip or Dropdown Menu mounts | `<prism-x-popover>`, `<prism-x-alert-dialog>`, `<prism-x-preview-card>` |
| Forms | `/checkbox`, `/radio-group`, `/slider`, `/select`, `/input`, `/textarea`, `/switch`, `/text-field`; the last three use native controls | `/select` (`mountSelect`), `/radio-group` (`mountRadioGroup`), `/slider` (`mountSlider`) | `<prism-x-select>`, `<prism-x-radio-group>`, `<prism-x-slider>` |
| Navigation | `/tabs` | `/tabs` (`mountTabs`) | `<prism-x-tabs>` |
| Layout | `/accordion`, `/card`, `/separator` | `.prism-card*` and `.prism-separator` classes | — |
| Display | `/avatar`, `/badge`, `/kbd` | `.prism-badge` and `.prism-kbd` classes | — |
| Feedback | `/progress`, `/alert`, `/spinner` | `.prism-alert*` and `.prism-spinner` classes | — |

### Styled class-only components (no React runtime)

`Badge`, `Card`, `Alert`, `Spinner`, `Kbd` and `Separator` are styled from plain HTML with the shared stylesheet (`styles.css`): `<span class="prism-badge" data-variant="primary">`, `.prism-card` / `.prism-card__title` / `.prism-card__description` / `.prism-card__content` / `.prism-card__footer` (add `prism-edge` for the refraction hairline), `.prism-alert[data-variant="info|success|warning|danger"]` with `.prism-alert__title` / `.prism-alert__description`, `.prism-spinner[data-size="sm|md|lg"]`, `<kbd class="prism-kbd">`, and `.prism-separator[data-orientation="horizontal|vertical"]`. The React components of the same names render these exact classes.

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
| `<prism-x-radio-group>` | `mountRadioGroup` |
| `<prism-x-slider>` | `mountSlider` |
| `<prism-x-toggle>` | `mountToggle` |
| `<prism-x-toggle-group>` | `mountToggleGroup` |

## Remaining registry families

- Forms: combobox, field, form, input-group, input-otp, label, native-select. Data contracts, keyboard, validation and form participation need dedicated demos and tests.
- Actions and navigation: breadcrumb, button-group, command, context-menu, menubar, navigation-menu, pagination, sidebar. Avoid freezing application routing or composition APIs prematurely.
- Overlays and feedback: drawer, sheet, sonner, toast. Validate stacking, reduced motion and focus first.
- Display and layout: aspect-ratio, attachment, bubble, calendar, carousel, chart, code-block, direction, empty, item, marker, message, message-scroller, questionnaire, resizable, scroll-area, skeleton, table, trace. Some are compositions or bring other dependencies; evaluate actual use rather than bundle the whole registry.

The catalog's Workspace is a fictional composition, not another library export. Its wider layout keeps conversation and summary side by side, stacks them on narrow screens, and offers a density toggle independent of theme. Light and charcoal-gold dark keep opaque content surfaces; the opt-in prism theme layers translucent glass over its indigo palette and collapses that glass back to opaque surfaces under reduced transparency or high contrast. In every theme the cool/warm edge only decorates raised surfaces without tinting text or status indicators. The original custom-element entries (`/elements`) are retained as frozen draft references, separate from the Base UI browser mounts.
