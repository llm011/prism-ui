// Browser ESM playground — strictly lazy: NEVER statically import from ./components/.
// Preserves tests/e2e/browser.spec.ts contracts for ?part=button|dialog|select|tabs|both.

const CATALOG = [
  // Actions
  { id: 'button', name: 'Button', fn: 'mountButton', group: 'Actions' },
  { id: 'dropdown-menu', name: 'Dropdown Menu', fn: 'mountDropdownMenu', group: 'Actions' },
  { id: 'toggle', name: 'Toggle', fn: 'mountToggle', group: 'Actions' },
  { id: 'toggle-group', name: 'Toggle Group', fn: 'mountToggleGroup', group: 'Actions' },
  // Overlays
  { id: 'dialog', name: 'Dialog', fn: 'mountDialog', group: 'Overlays' },
  { id: 'alert-dialog', name: 'Alert Dialog', fn: 'mountAlertDialog', group: 'Overlays' },
  { id: 'drawer', name: 'Drawer', fn: 'mountDrawer', group: 'Overlays' },
  { id: 'popover', name: 'Popover', fn: 'mountPopover', group: 'Overlays' },
  { id: 'preview-card', name: 'Preview Card', fn: 'mountPreviewCard', group: 'Overlays' },
  { id: 'tooltip', name: 'Tooltip', fn: 'mountTooltip', group: 'Overlays' },
  { id: 'toast', name: 'Toast', fn: 'mountToast', group: 'Overlays' },
  // Forms
  { id: 'select', name: 'Select', fn: 'mountSelect', group: 'Forms' },
  { id: 'input', name: 'Input', fn: 'mountInput', group: 'Forms' },
  { id: 'textarea', name: 'Textarea', fn: 'mountTextarea', group: 'Forms' },
  { id: 'text-field', name: 'Text Field', fn: 'mountTextField', group: 'Forms' },
  { id: 'checkbox', name: 'Checkbox', fn: 'mountCheckbox', group: 'Forms' },
  { id: 'radio-group', name: 'Radio Group', fn: 'mountRadioGroup', group: 'Forms' },
  { id: 'switch', name: 'Switch', fn: 'mountSwitch', group: 'Forms' },
  { id: 'slider', name: 'Slider', fn: 'mountSlider', group: 'Forms' },
  // Navigation
  { id: 'tabs', name: 'Tabs', fn: 'mountTabs', group: 'Navigation' },
  { id: 'pagination', name: 'Pagination', fn: 'mountPagination', group: 'Navigation' },
  { id: 'accordion', name: 'Accordion', fn: 'mountAccordion', group: 'Navigation' },
  // Display & Feedback
  { id: 'card', name: 'Card', fn: 'mountCard', group: 'Display & Feedback' },
  { id: 'panel', name: 'Panel', fn: 'mountPanel', group: 'Display & Feedback' },
  { id: 'table', name: 'Table', fn: 'mountTable', group: 'Display & Feedback' },
  { id: 'avatar', name: 'Avatar', fn: 'mountAvatar', group: 'Display & Feedback' },
  { id: 'badge', name: 'Badge', fn: 'mountBadge', group: 'Display & Feedback' },
  { id: 'alert', name: 'Alert', fn: 'mountAlert', group: 'Display & Feedback' },
  { id: 'progress', name: 'Progress', fn: 'mountProgress', group: 'Display & Feedback' },
  { id: 'spinner', name: 'Spinner', fn: 'mountSpinner', group: 'Display & Feedback' },
  { id: 'kbd', name: 'Kbd', fn: 'mountKbd', group: 'Display & Feedback' },
  { id: 'separator', name: 'Separator', fn: 'mountSeparator', group: 'Display & Feedback' },
  { id: 'scroll-area', name: 'Scroll Area', fn: 'mountScrollArea', group: 'Display & Feedback' },
];

const CORE_IDS = new Set(['button', 'dialog', 'select', 'tabs']);

const SNIPPETS = {
  button: `import { mountButton } from './components/button.js';

mountButton(document.querySelector('#button'), {
  label: 'Save',
  variant: 'primary',
  onClick: () => console.log('Saved'),
});`,
  dialog: `import { mountDialog } from './components/dialog.js';

mountDialog(document.querySelector('#dialog'), {
  trigger: 'Open dialog',
  title: 'Review settings',
  description: 'This example uses fictional settings.',
  body: 'Your changes are ready to review.',
});`,
  select: `import { mountSelect } from './components/select.js';

mountSelect(document.querySelector('#select'), {
  label: 'Export format',
  placeholder: 'Choose a format',
  defaultValue: 'csv',
  items: [
    { value: 'csv', label: 'CSV spreadsheet' },
    { value: 'json', label: 'JSON archive' },
  ],
  onValueChange: (value) => console.log(value),
});`,
  tabs: `import { mountTabs } from './components/tabs.js';

mountTabs(document.querySelector('#tabs'), {
  ariaLabel: 'Sample views',
  defaultValue: 'overview',
  items: [
    { value: 'overview', label: 'Overview', content: 'Workspace summary' },
    { value: 'activity', label: 'Activity', content: 'No recent changes.' },
  ],
  onValueChange: (value) => console.log(value),
});`,
};

const defaultSnippet = (entry) => `import { ${entry.fn} } from './components/${entry.id}.js';

${entry.fn}(document.querySelector('#mount'), {
  // see src/browser/${entry.id}.tsx for full options
});`;

// --- Theme switcher (select + synced 4-button strip) ------------------------
// Starts on 'system' (no data-prism-theme attribute) to respect OS preference
// and preserve tests/e2e/browser.spec.ts.
const themeSelect = document.querySelector('#theme');
const themeButtons = [...document.querySelectorAll('[data-theme-btn]')];

const syncThemeButtons = (value) => {
  for (const button of themeButtons) {
    const active = button.dataset.themeBtn === value;
    button.toggleAttribute('data-pressed', active);
    button.setAttribute('aria-pressed', String(active));
  }
};

const applyTheme = (value) => {
  if (value === 'system') delete document.documentElement.dataset.prismTheme;
  else document.documentElement.dataset.prismTheme = value;
  themeSelect.value = value;
  syncThemeButtons(value);
};

themeSelect.addEventListener('change', () => applyTheme(themeSelect.value));
for (const button of themeButtons) {
  button.addEventListener('click', () => applyTheme(button.dataset.themeBtn));
}
syncThemeButtons(themeSelect.value);

// --- Helpers ----------------------------------------------------------------
const copyText = async (button, text, doneLabel) => {
  const original = button.textContent;
  try {
    await navigator.clipboard.writeText(text);
    button.textContent = doneLabel;
  } catch {
    button.textContent = 'Copy unavailable';
  }
  setTimeout(() => { button.textContent = original; }, 1400);
};

const showSnippet = (code) => {
  const section = document.querySelector('#snippet-section');
  const pre = document.querySelector('#snippet-code');
  const btn = document.querySelector('#copy-snippet');
  if (!section || !pre) return;
  pre.textContent = code;
  section.hidden = false;
  btn?.addEventListener('click', () => copyText(btn, code, 'Copied!'));
};

const renderDirectory = (activePart) => {
  const root = document.querySelector('#directory-root');
  if (!root) return;
  const groups = [...new Set(CATALOG.map((item) => item.group))];
  root.replaceChildren();
  for (const group of groups) {
    const heading = document.createElement('p');
    heading.className = 'section-title';
    heading.textContent = group;
    root.append(heading);

    const grid = document.createElement('div');
    grid.className = 'grid';
    for (const item of CATALOG.filter((entry) => entry.group === group)) {
      const link = document.createElement('a');
      link.href = `?part=${item.id}`;
      link.className = 'prism-panel prism-root prism-edge span-3 dir-card';
      link.dataset.variant = item.id === activePart ? 'accent' : 'default';
      link.dataset.size = 'sm';
      link.dataset.interactive = '';
      if (item.id === activePart) {
        link.classList.add('dir-card--active');
        link.setAttribute('aria-current', 'page');
      }

      const header = document.createElement('header');
      header.className = 'prism-panel__header';
      const title = document.createElement('h3');
      title.className = 'prism-panel__title';
      title.textContent = item.name;
      const desc = document.createElement('p');
      desc.className = 'prism-panel__description';
      desc.textContent = `${item.fn}()`;
      header.append(title, desc);
      link.append(header);
      grid.append(link);
    }
    root.append(grid);
  }
};

// --- Route handling ---------------------------------------------------------
const part = new URLSearchParams(location.search).get('part');
const coreTitle = document.querySelector('#core-title');
const coreGrid = document.querySelector('#core-grid');
const detailSection = document.querySelector('#detail-section');
const directorySection = document.querySelector('#directory-section');

for (const chip of document.querySelectorAll('[data-part-link]')) {
  const key = chip.dataset.partLink;
  if ((!part && key === 'all') || (part === 'both' && key === 'all') || part === key) {
    chip.setAttribute('aria-current', 'page');
  }
}

const isExtraPart = part && !CORE_IDS.has(part) && part !== 'both';
const extraEntry = isExtraPart ? CATALOG.find((entry) => entry.id === part) : null;

const setCardVisibility = (id, show) => {
  const card = document.querySelector(`#card-${id}`);
  if (card) card.hidden = !show;
};

const promoteSingleCore = (id) => {
  const card = document.querySelector(`#card-${id}`);
  if (card) {
    card.classList.remove('span-6');
    card.classList.add('span-12');
    card.dataset.variant = 'accent';
  }
};

if (extraEntry) {
  // Single non-core module view: load ONLY that module.
  coreTitle.hidden = true;
  coreGrid.hidden = true;
  detailSection.hidden = false;
  document.querySelector('#detail-name').textContent = extraEntry.name;
  document.querySelector('#detail-meta').textContent = `./components/${extraEntry.id}.js · ${extraEntry.fn}`;
  const shareBtn = document.querySelector('#copy-share-url');
  shareBtn?.addEventListener('click', () => copyText(shareBtn, location.href, 'Copied!'));

  const target = document.querySelector('#detail-mount');
  const status = document.querySelector('#detail-result');
  const report = (text) => { status.textContent = text; };

  await mountExtra(extraEntry.id, target, report);
  showSnippet(defaultSnippet(extraEntry));
  renderDirectory(extraEntry.id);
} else {
  // Existing contract for ?part=button|dialog|select|tabs|both or default.
  const showButton = part !== 'dialog' && part !== 'select' && part !== 'tabs';
  const showDialog = part !== 'button' && part !== 'select' && part !== 'tabs';
  const showSelect = part !== 'button' && part !== 'dialog' && part !== 'tabs';
  const showTabs = part !== 'button' && part !== 'dialog' && part !== 'select';

  setCardVisibility('button', showButton);
  setCardVisibility('dialog', showDialog);
  setCardVisibility('select', showSelect);
  setCardVisibility('tabs', showTabs);

  if (CORE_IDS.has(part)) {
    promoteSingleCore(part);
    coreTitle.textContent = `Module preview · ${part}`;
    showSnippet(SNIPPETS[part]);
    directorySection.hidden = true;
  } else {
    renderDirectory(null);
  }

  if (showButton) {
    const { mountButton } = await import('./components/button.js');
    mountButton(document.querySelector('#button'), {
      label: 'Save',
      variant: 'primary',
      onClick: () => {
        document.querySelector('#result').textContent = 'Saved';
      },
    });
  }
  if (showDialog) {
    const { mountDialog } = await import('./components/dialog.js');
    mountDialog(document.querySelector('#dialog'), {
      trigger: 'Open dialog',
      title: 'Review settings',
      description: 'This example uses fictional settings.',
      body: 'Your changes are ready to review.',
    });
  }
  if (showSelect) {
    const { mountSelect } = await import('./components/select.js');
    mountSelect(document.querySelector('#select'), {
      label: 'Export format',
      placeholder: 'Choose a format',
      defaultValue: 'csv',
      items: [
        { value: 'csv', label: 'CSV spreadsheet' },
        { value: 'json', label: 'JSON archive' },
        { value: 'legacy', label: 'Legacy format (unavailable)', disabled: true },
      ],
      onValueChange: (value) => {
        document.querySelector('#select-result').textContent = `Selected: ${value}`;
      },
    });
  }
  if (showTabs) {
    const { mountTabs } = await import('./components/tabs.js');
    mountTabs(document.querySelector('#tabs'), {
      ariaLabel: 'Sample views',
      defaultValue: 'overview',
      items: [
        { value: 'overview', label: 'Overview', content: 'Workspace summary' },
        { value: 'activity', label: 'Activity', content: 'No recent changes.' },
      ],
      onValueChange: (value) => {
        document.querySelector('#tabs-result').textContent = `Tab: ${value}`;
      },
    });
  }
}

async function mountExtra(id, target, report) {
  switch (id) {
    case 'accordion': {
      const { mountAccordion } = await import('./components/accordion.js');
      mountAccordion(target, {
        items: [
          { value: 'one', title: 'What is Prism UI?', content: 'A multi-theme Base UI composition.' },
          { value: 'two', title: 'Does it need a bundler?', content: 'No; browser mounts load as flat ESM.' },
        ],
        onValueChange: (v) => report(`Open: ${v ?? 'none'}`),
      });
      break;
    }
    case 'alert': {
      const { mountAlert } = await import('./components/alert.js');
      mountAlert(target, { variant: 'info', title: 'Heads up', description: 'This component uses the prism glass surface tokens.' });
      break;
    }
    case 'alert-dialog': {
      const { mountAlertDialog } = await import('./components/alert-dialog.js');
      mountAlertDialog(target, {
        trigger: 'Delete draft',
        title: 'Delete this draft?',
        description: 'This action cannot be undone.',
        confirmLabel: 'Delete',
        tone: 'danger',
        onConfirm: () => report('Confirmed delete'),
      });
      break;
    }
    case 'avatar': {
      const { mountAvatar } = await import('./components/avatar.js');
      mountAvatar(target, { fallback: 'PR', alt: 'Prism UI' });
      break;
    }
    case 'badge': {
      const { mountBadge } = await import('./components/badge.js');
      mountBadge(target, { text: 'Prism v0.6.2', variant: 'primary' });
      break;
    }
    case 'card': {
      const { mountCard } = await import('./components/card.js');
      mountCard(target, { title: 'Glass card', description: 'A raised prism surface.', body: 'Compose content without a framework.', edge: true });
      break;
    }
    case 'checkbox': {
      const { mountCheckbox } = await import('./components/checkbox.js');
      mountCheckbox(target, { label: 'Include archived items', onCheckedChange: (c) => report(`Checked: ${c}`) });
      break;
    }
    case 'drawer': {
      const { mountDrawer } = await import('./components/drawer.js');
      mountDrawer(target, { trigger: 'Open drawer', title: 'Details', description: 'Slide-over sheet surface.', body: 'Review workspace notes here.' });
      break;
    }
    case 'dropdown-menu': {
      const { mountDropdownMenu } = await import('./components/dropdown-menu.js');
      mountDropdownMenu(target, {
        trigger: 'Workspace actions',
        items: [
          { label: 'Duplicate draft', value: 'duplicate' },
          { label: 'Queue a summary', value: 'summary' },
          { label: 'Archive', value: 'archive', disabled: true },
        ],
        onSelect: (v) => report(`Selected: ${v}`),
      });
      break;
    }
    case 'input': {
      const { mountInput } = await import('./components/input.js');
      mountInput(target, { placeholder: 'Workspace name', ariaLabel: 'Workspace name', onChange: (v) => report(`Value: ${v}`) });
      break;
    }
    case 'kbd': {
      const { mountKbd } = await import('./components/kbd.js');
      mountKbd(target, { text: 'Cmd + K' });
      break;
    }
    case 'pagination': {
      const { mountPagination } = await import('./components/pagination.js');
      let currentPage = 2;
      let dispose = () => {};
      const render = () => {
        dispose();
        dispose = mountPagination(target, {
          page: currentPage,
          totalPages: 8,
          onPageChange: (p) => {
            currentPage = p;
            report(`Page: ${p}`);
            render();
          },
        });
      };
      render();
      break;
    }
    case 'panel': {
      const { mountPanel } = await import('./components/panel.js');
      mountPanel(target, {
        variant: 'accent',
        title: 'Schedule',
        description: 'Next events at a glance.',
        actions: 'Today',
        body: 'No events left today.',
        footer: 'Open',
      });
      break;
    }
    case 'popover': {
      const { mountPopover } = await import('./components/popover.js');
      mountPopover(target, { trigger: 'Show popover', title: 'Quick info', description: 'Anchored floating glass panel.' });
      break;
    }
    case 'preview-card': {
      const { mountPreviewCard } = await import('./components/preview-card.js');
      mountPreviewCard(target, { trigger: 'Hover for preview', title: 'Prism UI', description: 'Zero-bundler browser ESM modules.' });
      break;
    }
    case 'progress': {
      const { mountProgress } = await import('./components/progress.js');
      mountProgress(target, { value: 64, label: 'Upload progress' });
      break;
    }
    case 'radio-group': {
      const { mountRadioGroup } = await import('./components/radio-group.js');
      mountRadioGroup(target, {
        ariaLabel: 'Density',
        defaultValue: 'cozy',
        items: [
          { value: 'compact', label: 'Compact' },
          { value: 'cozy', label: 'Cozy' },
          { value: 'relaxed', label: 'Relaxed' },
        ],
        onValueChange: (v) => report(`Selected: ${v}`),
      });
      break;
    }
    case 'scroll-area': {
      const { mountScrollArea } = await import('./components/scroll-area.js');
      mountScrollArea(target, {
        label: 'Activity rows',
        style: { blockSize: '160px', inlineSize: 'min(100%, 24rem)' },
        items: Array.from({ length: 16 }, (_, i) => `Row ${i + 1} · Sample entry`),
      });
      break;
    }
    case 'separator': {
      const { mountSeparator } = await import('./components/separator.js');
      mountSeparator(target, { orientation: 'horizontal' });
      break;
    }
    case 'slider': {
      const { mountSlider } = await import('./components/slider.js');
      mountSlider(target, { label: 'Opacity', min: 0, max: 100, step: 5, defaultValue: 70, onValueChange: (v) => report(`Value: ${v}`) });
      break;
    }
    case 'spinner': {
      const { mountSpinner } = await import('./components/spinner.js');
      mountSpinner(target, { size: 'md', label: 'Loading' });
      break;
    }
    case 'switch': {
      const { mountSwitch } = await import('./components/switch.js');
      mountSwitch(target, { label: 'Auto-sync', defaultChecked: true, onCheckedChange: (c) => report(`Checked: ${c}`) });
      break;
    }
    case 'table': {
      const { mountTable } = await import('./components/table.js');
      mountTable(target, {
        caption: 'Request log',
        columns: [
          { key: 'channel', header: 'Channel', sortable: true },
          { key: 'requests', header: 'Requests', sortable: true, align: 'right' },
          { key: 'status', header: 'Status', sortable: true, type: 'badge', statusMap: { ok: 'success', warn: 'warning', failed: 'danger' } },
        ],
        rows: [
          { id: 'openai', channel: 'openai', requests: 128, status: 'ok' },
          { id: 'claude', channel: 'claude', requests: 42, status: 'warn' },
          { id: 'local', channel: 'local', requests: 19, status: 'failed' },
        ],
        selectable: true,
        onSortChange: (sort) => report(sort ? `Sort: ${sort.key} ${sort.direction}` : 'Sort: none'),
      });
      break;
    }
    case 'text-field': {
      const { mountTextField } = await import('./components/text-field.js');
      mountTextField(target, { label: 'Project name', placeholder: 'prism-app', description: 'Shown in the workspace switcher.', onChange: (v) => report(`Value: ${v}`) });
      break;
    }
    case 'textarea': {
      const { mountTextarea } = await import('./components/textarea.js');
      mountTextarea(target, { placeholder: 'Release notes…', rows: 4, ariaLabel: 'Notes', onChange: (v) => report(`Length: ${v.length}`) });
      break;
    }
    case 'toast': {
      const { mountToast } = await import('./components/toast.js');
      const host = document.createElement('div');
      const trigger = document.createElement('button');
      trigger.type = 'button';
      trigger.className = 'prism-button';
      trigger.dataset.variant = 'primary';
      trigger.textContent = 'Show toast';
      target.append(trigger, host);
      const handle = mountToast(host, {
        initialToasts: [{ title: 'Theme updated', description: 'Glass surfaces are active.', variant: 'success' }],
      });
      trigger.addEventListener('click', () => {
        handle.toast.info('Saved snapshot', { description: 'Mounted via browser/toast.js' });
        report('Toast dispatched');
      });
      break;
    }
    case 'toggle': {
      const { mountToggle } = await import('./components/toggle.js');
      mountToggle(target, { label: 'Bold', onPressedChange: (p) => report(`Pressed: ${p}`) });
      break;
    }
    case 'toggle-group': {
      const { mountToggleGroup } = await import('./components/toggle-group.js');
      mountToggleGroup(target, {
        ariaLabel: 'Text alignment',
        defaultValue: ['left'],
        items: [
          { value: 'left', label: 'Left' },
          { value: 'center', label: 'Center' },
          { value: 'right', label: 'Right' },
        ],
        onValueChange: (v) => report(`Active: ${v.join(', ') || 'none'}`),
      });
      break;
    }
    case 'tooltip': {
      const { mountTooltip } = await import('./components/tooltip.js');
      mountTooltip(target, { trigger: 'Hover or focus me', content: 'Updates are queued locally until reconnect.' });
      break;
    }
    default:
      report(`Unknown module: ${id}`);
  }
}
