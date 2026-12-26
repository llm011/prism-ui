# Component coverage

Reference: [shadcn Base Nova registry](https://ui.shadcn.com/r/styles/base-nova/registry.json) and [Base UI](https://base-ui.com/react/overview/quick-start). This is a trial subset, not a compatibility claim.

| Area | React entry (suffix after `/react`) | Plain HTML entry (suffix after `/browser`) |
| --- | --- | --- |
| Actions | `/button` | `/button` (`mountButton`) |
| Overlays | `/dialog`, `/tooltip`, `/dropdown-menu` | `/dialog` (`mountDialog`, text-only options); no Tooltip or Dropdown Menu mounts |
| Forms | `/checkbox`, `/select`, `/input`, `/textarea`, `/switch`, `/text-field`; the last four use native controls | Not yet; native form elements are recommended |
| Navigation | `/tabs` | Not yet |
| Layout | `/accordion` | Not yet; consider native `details` where appropriate |
| Display | `/avatar` | Not yet |
| Feedback | `/progress` | Not yet; native `progress` is an option |

## Remaining registry families

- Forms: combobox, field, form, input-group, input-otp, label, native-select, radio-group, slider. Data contracts, keyboard, validation and form participation need dedicated demos and tests.
- Actions and navigation: breadcrumb, button-group, command, context-menu, menubar, navigation-menu, pagination, sidebar, toggle, toggle-group. Avoid freezing application routing or composition APIs prematurely.
- Overlays and feedback: alert, alert-dialog, drawer, hover-card, popover, sheet, sonner, spinner, toast. Validate stacking, reduced motion and focus first.
- Display and layout: aspect-ratio, attachment, badge, bubble, calendar, card, carousel, chart, code-block, direction, empty, item, kbd, marker, message, message-scroller, questionnaire, resizable, scroll-area, separator, skeleton, table, trace. Some are compositions or bring other dependencies; evaluate actual use rather than bundle the whole registry.

The catalog's Workspace is a fictional composition, not another library export. Its wider layout keeps conversation and summary side by side, stacks them on narrow screens, and offers a density toggle independent of theme. Light and charcoal-gold dark keep opaque content surfaces; the opt-in prism theme layers translucent glass over its indigo palette and collapses that glass back to opaque surfaces under reduced transparency or high contrast. In every theme the cool/warm edge only decorates raised surfaces without tinting text or status indicators. The original custom-element entries are retained as draft references, separate from the Base UI browser mounts.
