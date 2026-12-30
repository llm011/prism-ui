/**
 * React component E2E harness.
 *
 * This page plays the role the catalog does for humans: every interactive
 * component is wired to a real state owner (controlled props) so the E2E
 * tests can click through the same code path a host application would use.
 * It compiles from src/ rather than dist/ on purpose: the tests exercise the
 * React build Vite produces from the source, while `examples/components-e2e`
 * exercises the prebundled browser ESM.
 */
import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Accordion,
  Alert,
  AlertDialog,
  Avatar,
  Badge,
  Button,
  Card,
  Checkbox,
  DataTable,
  Dialog,
  Drawer,
  DropdownMenu,
  I18nProvider,
  Input,
  Kbd,
  Pagination,
  Panel,
  Popover,
  PreviewCard,
  Progress,
  RadioGroup,
  ScrollArea,
  Select,
  Separator,
  Slider,
  Spinner,
  Switch,
  Table,
  Tabs,
  Textarea,
  TextField,
  ThemeProvider,
  ToastProvider,
  toast,
  Toggle,
  ToggleGroup,
  Tooltip,
  useTheme,
  useToast,
  type ThemePreference,
} from '../../src/react/index.js';

const log: string[] = [];
(window as unknown as { __log: string[] }).__log = log;
function record(entry: string) {
  log.push(entry);
}

function Case({ id, title, column, children }: { id: string; title: string; column?: boolean; children: ReactNode }) {
  return (
    <section data-case={id} data-column={column ? '' : undefined}>
      <h2>{title}</h2>
      <div className="case__stage">{children}</div>
    </section>
  );
}

const selectItems = [
  { value: 'csv', label: 'CSV spreadsheet' },
  { value: 'json', label: 'JSON archive' },
  { value: 'legacy', label: 'Legacy format (unavailable)', disabled: true },
];

function App() {
  const [theme, setTheme] = useState<ThemePreference>(() => {
    const query = new URLSearchParams(location.search).get('theme');
    return query === 'dark' || query === 'prism' || query === 'prism-light' || query === 'system' || query === 'light' ? query : 'light';
  });
  useEffect(() => {
    (window as unknown as { __setTheme?: (next: ThemePreference) => void }).__setTheme = setTheme;
  }, []);

  // Button
  const [buttonCount, setButtonCount] = useState(0);

  // Toggle
  const [pressed, setPressed] = useState(false);

  // ToggleGroup (multiple)
  const [views, setViews] = useState<string[]>(['list']);
  // ToggleGroup (single)
  const [singleView, setSingleView] = useState<string>('list');

  // Switch (controlled, per-keystroke state owner)
  const [autoSync, setAutoSync] = useState(false);
  const [autoSyncLog, setAutoSyncLog] = useState<string[]>([]);
  // Uncontrolled switch: the component owns its state.
  const [defaultSyncLog, setDefaultSyncLog] = useState<string[]>([]);
  // Switch driven by an external button that flips the `checked` prop
  const [forced, setForced] = useState(false);
  const [lockedSwitch, setLockedSwitch] = useState(true);

  // Checkbox
  const [archived, setArchived] = useState(false);
  const [uncontrolledCheckLog, setUncontrolledCheckLog] = useState<string[]>([]);
  const [tri, setTri] = useState(false);
  const [triIndeterminate, setTriIndeterminate] = useState(true);
  const [lockedCheck, setLockedCheck] = useState(false);

  // Select
  const [format, setFormat] = useState('csv');
  const [selectLog, setSelectLog] = useState<string[]>([]);
  const [controlledFormat, setControlledFormat] = useState('csv');

  // Dialog / AlertDialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogEvents, setDialogEvents] = useState('');
  const [alertOpen, setAlertOpen] = useState(false);

  // Tabs
  const [tab, setTab] = useState('overview');
  const [tabLog, setTabLog] = useState<string[]>([]);

  // Accordion
  const [acc, setAcc] = useState<string[]>([]);

  // Popover / DropdownMenu
  const [popoverState, setPopoverState] = useState('closed');
  const [action, setAction] = useState('No action yet.');
  const [menuLog, setMenuLog] = useState('');

  // Radio / Slider
  const [radio, setRadio] = useState('json');
  const [volume, setVolume] = useState(40);
  const [sliderLog, setSliderLog] = useState<string[]>([]);

  // Inputs
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [fieldValue, setFieldValue] = useState('');

  // Table
  const [tableSort, setTableSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [tableSelected, setTableSelected] = useState<Array<string | number>>([]);

  // ScrollArea
  const scrollViewportRef = useRef<HTMLDivElement | null>(null);
  const [scrollPosition, setScrollPosition] = useState(0);
  const [reachFeed, setReachFeed] = useState<number[]>(() => Array.from({ length: 14 }, (_, i) => i + 1));
  const reachFeedId = useRef(14);
  const [reachEvents, setReachEvents] = useState<string[]>([]);
  const [shortFeed, setShortFeed] = useState<number[]>([1, 2]);
  const [shortEvents, setShortEvents] = useState<string[]>([]);
  const [pageNum, setPageNum] = useState(1);
  const [cursorPage, setCursorPage] = useState(1);
  const [panelOpen, setPanelOpen] = useState(false);
  const [nestedFormat, setNestedFormat] = useState<string | null>('csv');

  const handleReach = (edge: 'top' | 'bottom') => (info: { scrollTop: number; threshold: number }) => {
    setReachEvents((events) => [...events, `${edge}:${Math.round(info.scrollTop)}`]);
    record(`scroll-reach:${edge}`);
  };

  const appendFeedRows = (prepend: boolean) => {
    setReachFeed((current) => {
      const added = Array.from({ length: 3 }, () => {
        reachFeedId.current += 1;
        return reachFeedId.current;
      });
      return prepend ? [...added, ...current] : [...current, ...added];
    });
  };

  return (
    <div data-testid="app">
      <header className="toolbar">
        <h1>Prism UI · component E2E (React)</h1>
        <div role="group" aria-label="Theme">
          {(['light', 'dark', 'prism', 'prism-light', 'system'] as const).map((option) => (
            <Button key={option} size="sm" variant={theme === option ? 'primary' : 'secondary'}
              aria-pressed={theme === option} onClick={() => setTheme(option)}>
              {option}
            </Button>
          ))}
        </div>
      </header>

      <ThemeProvider defaultPreference={theme}>
        <ThemeGate preference={theme} />
        <main className="cases">
          <Case id="button" title="Button">
            <Button onClick={() => { setButtonCount((c) => { record(`button:${c + 1}`); return c + 1; }); }}>Secondary</Button>
            <Button variant="primary" onClick={() => { setButtonCount((c) => { record(`button:${c + 1}`); return c + 1; }); }}>Primary</Button>
            <Button variant="danger">Danger</Button>
            <Button disabled onClick={() => record('button:disabled')}>Disabled</Button>
            <p className="status">Clicked {buttonCount} times.</p>
          </Case>

          <Case id="toggle" title="Toggle">
            <Toggle pressed={pressed} onPressedChange={(next) => { setPressed(next); record(`toggle:${next}`); }}>Bold</Toggle>
            <Toggle>Italic</Toggle>
            <Toggle disabled>Link</Toggle>
            <p className="status">Bold: {pressed ? 'on' : 'off'}</p>
          </Case>

          <Case id="toggle-group" title="Toggle Group">
            <ToggleGroup.Root multiple value={views} onValueChange={(next) => { setViews(next); record(`toggle-group:${next.join(',')}`); }} aria-label="Sample views">
              <ToggleGroup.Item value="list">List</ToggleGroup.Item>
              <ToggleGroup.Item value="grid">Grid</ToggleGroup.Item>
              <ToggleGroup.Item value="timeline">Timeline</ToggleGroup.Item>
              <ToggleGroup.Item value="locked" disabled>Locked</ToggleGroup.Item>
            </ToggleGroup.Root>
            <ToggleGroup.Root value={[singleView]} onValueChange={(next) => { setSingleView(next[0] ?? ''); record(`toggle-group-single:${next.join(',')}`); }} aria-label="Single views">
              <ToggleGroup.Item value="list">List</ToggleGroup.Item>
              <ToggleGroup.Item value="grid">Grid</ToggleGroup.Item>
            </ToggleGroup.Root>
            <p className="status">Views: {views.join(', ') || 'none'}</p>
            <p className="status">Single: {singleView || 'none'}</p>
          </Case>

          <Case id="switch" title="Switch" column>
            <Switch checked={autoSync} onCheckedChange={(next) => { setAutoSync(next); setAutoSyncLog((l) => [...l, String(next)]); record(`switch:${next}`);
            }} label="Auto-sync" />
            <Switch defaultChecked={false} onCheckedChange={(next) => { setDefaultSyncLog((l) => [...l, String(next)]); record(`switch-default:${next}`); }} label="Default switch" />
            <Switch checked={forced} onCheckedChange={(next) => { setForced(next); record(`switch-forced:${next}`); }} label="Forced switch" />
            <Switch checked={lockedSwitch} onCheckedChange={(next) => { setLockedSwitch(next); record(`switch-locked:${next}`); }} label="Locked switch" disabled />
            <p className="status">Auto-sync: {autoSync ? 'on' : 'off'} · log: {autoSyncLog.join(' → ') || '(none)'}</p>
            <p className="status">Default: {defaultSyncLog.join(' → ') || '(none)'}</p>
            <p className="status">Forced: {forced ? 'on' : 'off'}</p>
            <Button size="sm" onClick={() => setForced((v) => !v)}>Toggle forced from outside</Button>
          </Case>

          <Case id="checkbox" title="Checkbox" column>
            <label className="prism-inline">
              <Checkbox.Root checked={archived} onCheckedChange={(next) => { setArchived(next); record(`checkbox:${next}`); }}>
                <Checkbox.Indicator>✓</Checkbox.Indicator>
              </Checkbox.Root>
              Include archived items
            </label>
            <label className="prism-inline">
              <Checkbox.Root defaultChecked onCheckedChange={(next) => { setUncontrolledCheckLog((l) => [...l, String(next)]); record(`checkbox-default:${next}`); }}>
                <Checkbox.Indicator>✓</Checkbox.Indicator>
              </Checkbox.Root>
              Default-checked item
            </label>
            <label className="prism-inline">
              <Checkbox.Root
                checked={tri}
                indeterminate={triIndeterminate}
                onCheckedChange={(next) => { setTri(next); setTriIndeterminate(false); record(`checkbox-indeterminate:${next}`); }}
              >
                <Checkbox.Indicator>✓</Checkbox.Indicator>
              </Checkbox.Root>
              Indeterminate item
            </label>
            <label className="prism-inline">
              <Checkbox.Root checked={lockedCheck} disabled onCheckedChange={(next) => { setLockedCheck(next); record(`checkbox-disabled:${next}`); }}>
                <Checkbox.Indicator>✓</Checkbox.Indicator>
              </Checkbox.Root>
              Disabled item
            </label>
            <p className="status">Archived: {archived ? 'on' : 'off'} · Tri: {tri ? 'on' : 'off'} · Indeterminate: {triIndeterminate ? 'yes' : 'no'} · Default log: {uncontrolledCheckLog.join(' → ') || '(none)'}</p>
          </Case>

          <Case id="select" title="Select" column>
            <Select.Root items={selectItems} value={format} onValueChange={(value) => { setFormat(String(value)); setSelectLog((l) => [...l, String(value)]); record(`select:${value}`); }}>
              <Select.Label>Export format</Select.Label>
              <Select.Trigger><Select.Value /></Select.Trigger>
              <Select.Content>
                {selectItems.map(({ value, label, disabled }) => (
                  <Select.Item key={value} value={value} disabled={disabled}>{label}</Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
            <Select.Root items={selectItems} value={controlledFormat} onValueChange={(value) => { setControlledFormat(String(value)); record(`select-controlled:${value}`); }}>
              <Select.Label>Controlled format</Select.Label>
              <Select.Trigger><Select.Value /></Select.Trigger>
              <Select.Content>
                {selectItems.map(({ value, label, disabled }) => (
                  <Select.Item key={value} value={value} disabled={disabled}>{label}</Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
            <Select.Root items={selectItems} defaultValue="csv" onValueChange={(value) => record(`select-default:${value}`)}>
              <Select.Label>Default format</Select.Label>
              <Select.Trigger><Select.Value /></Select.Trigger>
              <Select.Content>
                {selectItems.map(({ value, label, disabled }) => (
                  <Select.Item key={value} value={value} disabled={disabled}>{label}</Select.Item>
                ))}
              </Select.Content>
            </Select.Root>
            <Select.Root items={selectItems} defaultValue="json" disabled>
              <Select.Label>Managed format</Select.Label>
              <Select.Trigger><Select.Value /></Select.Trigger>
            </Select.Root>
            <p className="status">Format: {format} · log: {selectLog.join(' → ') || '(none)'}</p>
            <Button size="sm" onClick={() => setFormat('json')}>Set json from outside</Button>
            <Button size="sm" onClick={() => setControlledFormat('csv')}>Reset controlled</Button>
          </Case>

          <Case id="dialog" title="Dialog">
            <Dialog open={dialogOpen} onOpenChange={(open, details) => { setDialogOpen(open); setDialogEvents(`${open}:${details.reason}`); record(`dialog:${open}:${details.reason}`); }}>
              <Dialog.Trigger render={<Button variant="primary" />}>Open dialog</Dialog.Trigger>
              <Dialog.Content title="Rename workspace" description="This name is shown to everyone in the workspace."
                footer={<>
                  <Dialog.Close render={<Button />}>Cancel</Dialog.Close>
                  <Dialog.Close render={<Button variant="primary" />} onClick={() => record('dialog:rename')}>Rename</Dialog.Close>
                </>}>
                <TextField label="Workspace name" defaultValue="Aurora" />
              </Dialog.Content>
            </Dialog>
            <p className="status">Dialog: {dialogEvents || 'not opened'}</p>
            <Button size="sm" onClick={() => setDialogOpen(true)}>Open dialog from outside</Button>
          </Case>

          <Case id="alert-dialog" title="Alert Dialog">
            <AlertDialog open={alertOpen} onOpenChange={(open) => { setAlertOpen(open); record(`alert-dialog:${open}`); }}>
              <AlertDialog.Trigger render={<Button variant="danger" />}>Delete workspace</AlertDialog.Trigger>
              <AlertDialog.Content title="Delete workspace?" description="This removes the sample workspace. It cannot be undone." tone="danger"
                footer={<>
                  <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
                  <AlertDialog.Action onClick={() => record('alert-dialog:confirm')}>Delete</AlertDialog.Action>
                </>}>
                This is a fictional workspace.
              </AlertDialog.Content>
            </AlertDialog>
          </Case>

          <Case id="tabs" title="Tabs">
            <Tabs.Root value={tab} onValueChange={(value) => { setTab(String(value)); setTabLog((l) => [...l, String(value)]); record(`tabs:${value}`); }}>
              <Tabs.List aria-label="Workspace views">
                <Tabs.Tab value="overview">Overview</Tabs.Tab>
                <Tabs.Tab value="activity">Activity</Tabs.Tab>
                <Tabs.Tab value="locked" disabled>Locked</Tabs.Tab>
              </Tabs.List>
              <Tabs.Panel value="overview">Workspace summary</Tabs.Panel>
              <Tabs.Panel value="activity">No recent changes.</Tabs.Panel>
              <Tabs.Panel value="locked">Locked panel</Tabs.Panel>
            </Tabs.Root>
            <p className="status">Tab: {tab} · log: {tabLog.join(' → ') || '(none)'}</p>
          </Case>

          <Case id="accordion" title="Accordion" column>
            <Accordion.Root value={acc} onValueChange={(value) => { setAcc(value as string[]); record(`accordion:${(value as string[]).join(',')}`); }}>
              <Accordion.Item value="details">
                <Accordion.Header><Accordion.Trigger>Details</Accordion.Trigger></Accordion.Header>
                <Accordion.Panel>Review the sample workspace settings.</Accordion.Panel>
              </Accordion.Item>
              <Accordion.Item value="billing">
                <Accordion.Header><Accordion.Trigger>Billing</Accordion.Trigger></Accordion.Header>
                <Accordion.Panel>Invoices are fictional.</Accordion.Panel>
              </Accordion.Item>
            </Accordion.Root>
            <p className="status">Open: {acc.join(', ') || 'none'}</p>
          </Case>

          <Case id="tooltip" title="Tooltip">
            <Tooltip.Provider delay={100}>
              <Tooltip.Root>
                <Tooltip.Trigger aria-describedby="sync-tooltip" render={<Button />}>Sync details</Tooltip.Trigger>
                <Tooltip.Content id="sync-tooltip">Updates are queued locally until the workspace reconnects.</Tooltip.Content>
              </Tooltip.Root>
            </Tooltip.Provider>
          </Case>

          <Case id="popover" title="Popover" column>
            <Popover onOpenChange={(open) => { setPopoverState(open ? 'opened' : 'closed'); record(`popover:${open}`); }}>
              <Popover.Trigger render={<Button />}>Show popover</Popover.Trigger>
              <Popover.Content title="Popover title" description="Supporting text for the popover." footer={<Popover.Close>Close</Popover.Close>}>
                <p style={{ margin: 0 }}>The popover keeps the theme scope inside its portal.</p>
              </Popover.Content>
            </Popover>
            <p className="status">Popover: {popoverState}</p>
          </Case>

          <Case id="tooltip-ext" title="Tooltip positioning and arrow">
            <Tooltip.Provider delay={50}>
              <Tooltip.Root>
                <Tooltip.Trigger aria-describedby="tip-ext-pos" render={<Button />}>Positioned tooltip</Tooltip.Trigger>
                <Tooltip.Content
                  id="tip-ext-pos"
                  side="right"
                  align="center"
                  sideOffset={16}
                  className="tip-wide"
                  positionerClassName="tip-pos-extra"
                  arrow
                  style={{ maxWidth: '20rem' }}
                >
                  Timeline event details with extended width and arrow.
                </Tooltip.Content>
              </Tooltip.Root>
            </Tooltip.Provider>
          </Case>

          <Case id="dropdown-menu-ext" title="Dropdown Menu composite" column>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger render={<Button />}>Composite menu</DropdownMenu.Trigger>
              <DropdownMenu.Content side="top" align="start" sideOffset={8} className="menu-fixed-w" arrow>
                <DropdownMenu.Group>
                  <DropdownMenu.Label>Appearance</DropdownMenu.Label>
                  <DropdownMenu.CheckboxItem defaultChecked onCheckedChange={(v) => record(`cb:${v}`)}>
                    Compact mode
                  </DropdownMenu.CheckboxItem>
                  <DropdownMenu.RadioGroup defaultValue="list" onValueChange={(v) => record(`radio:${v}`)}>
                    <DropdownMenu.RadioItem value="list">List view</DropdownMenu.RadioItem>
                    <DropdownMenu.RadioItem value="grid">Grid view</DropdownMenu.RadioItem>
                  </DropdownMenu.RadioGroup>
                </DropdownMenu.Group>
                <DropdownMenu.Separator />
                <DropdownMenu.Sub>
                  <DropdownMenu.SubTrigger>Server switcher</DropdownMenu.SubTrigger>
                  <DropdownMenu.SubContent>
                    <DropdownMenu.Item onClick={() => record('server:prod')}>Production</DropdownMenu.Item>
                    <DropdownMenu.Item onClick={() => record('server:staging')}>Staging</DropdownMenu.Item>
                  </DropdownMenu.SubContent>
                </DropdownMenu.Sub>
                <DropdownMenu.Item onClick={(e) => { e.stopPropagation(); record('plain-click'); }}>
                  Inline action
                  <DropdownMenu.Shortcut>⌘K</DropdownMenu.Shortcut>
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
          </Case>

          <Case id="dropdown-menu" title="Dropdown Menu" column>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger render={<Button />}>Workspace actions</DropdownMenu.Trigger>
              <DropdownMenu.Content>
                <DropdownMenu.Item onClick={() => { setAction('Draft duplicated.'); setMenuLog('duplicate'); record('menu:duplicate'); }}>Duplicate draft</DropdownMenu.Item>
                <DropdownMenu.Item onClick={() => { setAction('Summary queued.'); setMenuLog('summary'); record('menu:summary'); }}>Queue a summary</DropdownMenu.Item>
                <DropdownMenu.Item disabled>Delete locked workspace</DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Root>
            <p role="status" className="status">{action} · {menuLog}</p>
          </Case>

          <Case id="preview-card" title="Preview Card">
            <span>Aurora workspace — <PreviewCard>
              <PreviewCard.Trigger href="#preview-card" delay={100} closeDelay={100}>hover for details</PreviewCard.Trigger>
              <PreviewCard.Content>
                <p className="prism-preview-card__title">Aurora workspace</p>
                <p className="prism-preview-card__description">A fictional workspace used by the catalog.</p>
              </PreviewCard.Content>
            </PreviewCard></span>
          </Case>

          <Case id="radio-group" title="Radio Group" column>
            <RadioGroup.Root name="sample-format" value={radio} onValueChange={(value) => { setRadio(String(value)); record(`radio:${value}`); }} aria-label="Sample format">
              <RadioGroup.Item value="csv" label="CSV spreadsheet" />
              <RadioGroup.Item value="json" label="JSON archive" />
              <RadioGroup.Item value="legacy" label="Legacy format (unavailable)" disabled />
            </RadioGroup.Root>
            <RadioGroup.Root defaultValue="a" disabled aria-label="Disabled group">
              <RadioGroup.Item value="a" label="Alpha" />
              <RadioGroup.Item value="b" label="Beta" />
            </RadioGroup.Root>
            <p className="status">Selected: {radio}</p>
          </Case>

          <Case id="slider" title="Slider" column>
            <Slider.Root value={volume} step={10} min={0} max={100} onValueChange={(value) => {
              const next = Array.isArray(value) ? value[0]! : value;
              setVolume(next);
              setSliderLog((l) => [...l, String(next)]);
              record(`slider:${next}`);
            }}>
              <Slider.Label>Volume</Slider.Label>
              <Slider.Value />
              <Slider.Control>
                <Slider.Track>
                  <Slider.Indicator />
                  <Slider.Thumb aria-label="Volume" />
                </Slider.Track>
              </Slider.Control>
            </Slider.Root>
            <p className="status">Volume: {volume} · log: {sliderLog.join(' → ') || '(none)'}</p>
          </Case>

          <Case id="inputs" title="Input, Textarea and Text field" column>
            <label className="prism-field">
              <span className="prism-field__label">Workspace name</span>
              <Input placeholder="Workspace name" value={name} onChange={(event) => { setName(event.currentTarget.value); record(`input:${event.currentTarget.value}`); }} />
            </label>
            <label className="prism-field">
              <span className="prism-field__label">Notes</span>
              <Textarea rows={3} value={notes} onChange={(event) => { setNotes(event.currentTarget.value); record(`textarea:${event.currentTarget.value}`); }} />
            </label>
            <TextField label="Display name" value={fieldValue} onChange={(value) => { setFieldValue(value); record(`text-field:${value}`); }} description="Shown in the workspace switcher." />
            <TextField label="Email" type="email" value="" onChange={() => {}} invalid description="Enter a valid email address." />
            <p className="status">Name: {name || '(empty)'} · Notes: {notes || '(empty)'} · Field: {fieldValue || '(empty)'}</p>
          </Case>

          <Case id="table" title="Table" column>
            <Table size="compact" stickyHeader caption="Primitive request log" style={{ width: '100%', maxWidth: '34rem' }}>
              <Table.Header>
                <Table.Row>
                  <Table.Head sortable sortDirection="asc">Time</Table.Head>
                  <Table.Head>Channel</Table.Head>
                  <Table.Head align="right">Latency</Table.Head>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                <Table.Row><Table.Cell>12:01:00</Table.Cell><Table.Cell>openai</Table.Cell><Table.Cell align="right">412 ms</Table.Cell></Table.Row>
                <Table.Row selected><Table.Cell>12:00:30</Table.Cell><Table.Cell>claude</Table.Cell><Table.Cell align="right">1.2 s</Table.Cell></Table.Row>
                <Table.Row><Table.Cell>12:02:00</Table.Cell><Table.Cell>gemini</Table.Cell><Table.Cell align="right">—</Table.Cell></Table.Row>
              </Table.Body>
            </Table>
            <DataTable<{ id: string; channel: string; requests: number; status: string }>
              caption="Channel usage"
              columns={[
                { key: 'channel', header: 'Channel', sortable: true },
                { key: 'requests', header: 'Requests', sortable: true, align: 'right' },
                { key: 'status', header: 'Status', sortable: true, render: (row: { status: string }) => <Badge variant={row.status === 'ok' ? 'success' : row.status === 'warn' ? 'warning' : 'danger'}>{row.status}</Badge> },
              ]}
              rows={[
                { id: 'openai', channel: 'openai', requests: 12, status: 'ok' },
                { id: 'claude', channel: 'claude', requests: 30, status: 'warn' },
                { id: 'gemini', channel: 'gemini', requests: 7, status: 'error' },
              ]}
              selectable
              sort={tableSort}
              onSortChange={(next) => { setTableSort(next as { key: string; direction: 'asc' | 'desc' } | null); record(`table:sort:${next ? `${next.key}:${next.direction}` : 'none'}`); }}
              selectedKeys={tableSelected}
              onSelectionChange={(keys) => { setTableSelected(keys); record(`table:select:${keys.join(',')}`); }}
              style={{ width: '100%', maxWidth: '34rem' }}
            />
            <p className="status">Table selected: {tableSelected.join(',') || 'none'} · sort: {tableSort ? `${tableSort.key} ${tableSort.direction}` : 'none'}</p>
          </Case>

          <Case id="panel" title="Panel" column>
            <Panel style={{ width: 'min(100%, 22rem)' }}>
              <Panel.Header>
                <Panel.Title>Schedule<Badge variant="secondary">3</Badge></Panel.Title>
                <Panel.Description>Next events at a glance.</Panel.Description>
                <Panel.Actions>
                  <Button size="sm" onClick={() => record('panel:action')}>Today</Button>
                </Panel.Actions>
              </Panel.Header>
              <Panel.Body>No events left today.</Panel.Body>
              <Panel.Footer>
                <Button size="sm" variant="primary" onClick={() => record('panel:open')}>Open calendar</Button>
              </Panel.Footer>
            </Panel>
            <Panel variant="accent" size="sm" interactive style={{ width: 'min(100%, 22rem)' }}>
              <Panel.Header><Panel.Title>Inbox</Panel.Title><Panel.Description>Unread messages.</Panel.Description></Panel.Header>
              <Panel.Body>
                <Panel variant="inset" size="sm"><Panel.Body>2 messages need a reply.</Panel.Body></Panel>
              </Panel.Body>
            </Panel>
          </Case>

          <Case id="scroll-area" title="Scroll Area" column>
            <ScrollArea
              viewportRef={scrollViewportRef}
              aria-label="Scroll area fixture"
              className="scroll-case"
              style={{ blockSize: 180, inlineSize: '100%', maxWidth: '30rem' }}
              onScroll={(event) => {
                const top = event.currentTarget.scrollTop;
                setScrollPosition(top);
                record(`scroll-area:${Math.round(top)}`);
              }}
            >
              <ul className="scroll-case__list">
                {Array.from({ length: 20 }, (_, index) => (
                  <li key={index}>Row {index + 1}</li>
                ))}
              </ul>
            </ScrollArea>
            <div className="row">
              <Button size="sm" onClick={() => scrollViewportRef.current?.scrollTo({ top: 0 })}>Top</Button>
              <Button size="sm" onClick={() => scrollViewportRef.current?.scrollTo({ top: scrollViewportRef.current.scrollHeight })}>Bottom</Button>
            </div>
            <p className="status" data-testid="scroll-position">scrollTop: {Math.round(scrollPosition)}</p>

            <ScrollArea
              aria-label="Fitting scroll area"
              className="scroll-case"
              style={{ blockSize: 120, inlineSize: '100%', maxWidth: '30rem' }}
            >
              <ul className="scroll-case__list">
                <li>Only two rows</li>
                <li>and they fit</li>
              </ul>
            </ScrollArea>

            <ScrollArea
              aria-label="Hover visibility scroll area"
              className="scroll-case"
              scrollbarVisibility="hover"
              style={{ blockSize: 140, inlineSize: '100%', maxWidth: '30rem' }}
            >
              <ul className="scroll-case__list">
                {Array.from({ length: 12 }, (_, index) => <li key={index}>Hover row {index + 1}</li>)}
              </ul>
            </ScrollArea>

            <ScrollArea
              aria-label="Bar disabled scroll area"
              className="scroll-case"
              verticalScrollbar={false}
              style={{ blockSize: 140, inlineSize: '100%', maxWidth: '30rem' }}
            >
              <ul className="scroll-case__list">
                {Array.from({ length: 12 }, (_, index) => <li key={index}>No-bar row {index + 1}</li>)}
              </ul>
            </ScrollArea>

            <div className="scroll-nested" data-testid="scroll-nested-hover-always">
              <p className="status">Outer hover mode, inner always mode:</p>
              <ScrollArea
                aria-label="Hover outer always inner"
                className="scroll-case"
                scrollbarVisibility="hover"
                style={{ blockSize: 200, inlineSize: '100%', maxWidth: '30rem' }}
              >
                <div style={{ padding: 8 }}>
                  <p className="status">Outer intro</p>
                  <ScrollArea
                    aria-label="Always inner in hover outer"
                    className="scroll-case scroll-nested__inner"
                    scrollbarVisibility="always"
                    style={{ blockSize: 72, inlineSize: '100%' }}
                  >
                    <ul className="scroll-case__list">
                      {Array.from({ length: 12 }, (_, index) => <li key={index}>Always row {index + 1}</li>)}
                    </ul>
                  </ScrollArea>
                </div>
              </ScrollArea>
            </div>

            <div className="scroll-nested" data-testid="scroll-nested-hover-hover">
              <p className="status">Both hover mode; hovering outer blank must not reveal inner bar:</p>
              <ScrollArea
                aria-label="Hover outer hover inner"
                className="scroll-case"
                scrollbarVisibility="hover"
                style={{ blockSize: 200, inlineSize: '100%', maxWidth: '30rem' }}
              >
                <div style={{ padding: 8 }}>
                  <p className="status">Outer intro</p>
                  <ScrollArea
                    aria-label="Hover inner in hover outer"
                    className="scroll-case scroll-nested__inner"
                    scrollbarVisibility="hover"
                    style={{ blockSize: 72, inlineSize: '100%' }}
                  >
                    <ul className="scroll-case__list">
                      {Array.from({ length: 12 }, (_, index) => <li key={index}>Hover row {index + 1}</li>)}
                    </ul>
                  </ScrollArea>
                </div>
              </ScrollArea>
            </div>

            <div data-testid="scroll-reach">
              <p className="status">Reach feed (append/prepend, threshold 48):</p>
              <ScrollArea
                aria-label="Reach feed"
                className="scroll-case"
                style={{ blockSize: 150, inlineSize: '100%', maxWidth: '30rem' }}
                reachThreshold={48}
                onReachTop={handleReach('top')}
                onReachBottom={handleReach('bottom')}
              >
                <ul className="scroll-case__list">
                  {reachFeed.map((id) => <li key={id}>Feed row {id}</li>)}
                </ul>
              </ScrollArea>
              <div className="row">
                <Button size="sm" onClick={() => appendFeedRows(false)}>Append 3</Button>
                <Button size="sm" onClick={() => appendFeedRows(true)}>Prepend 3</Button>
              </div>
              <p className="status" data-testid="reach-events">
                {reachEvents.length ? reachEvents.join(' → ') : '(no events yet)'}
              </p>
            </div>

            <div data-testid="scroll-nested-reach">
              <p className="status">Nested reach (inner scrolls independently):</p>
              <ScrollArea
                aria-label="Nested outer reach"
                className="scroll-case"
                style={{ blockSize: 200, inlineSize: '100%', maxWidth: '30rem' }}
                onReachTop={handleReach('top')}
                onReachBottom={handleReach('bottom')}
              >
                <div style={{ padding: 8 }}>
                  <p className="status">Outer intro</p>
                  <ScrollArea
                    aria-label="Nested inner reach"
                    className="scroll-case scroll-nested__inner"
                    style={{ blockSize: 72, inlineSize: '100%' }}
                    onReachTop={() => record('scroll-reach:nested-top')}
                    onReachBottom={() => record('scroll-reach:nested-bottom')}
                  >
                    <ul className="scroll-case__list">
                      {Array.from({ length: 12 }, (_, index) => <li key={index}>Nested row {index + 1}</li>)}
                    </ul>
                  </ScrollArea>
                  <p className="status">Outer tail</p>
                </div>
              </ScrollArea>
            </div>

            <div data-testid="scroll-padded-shell" className="scroll-shell">
              <p className="status">Padded shell (12px padding + 1px border); bar hugs the inner right edge:</p>
              <ScrollArea
                aria-label="Padded shell scroll"
                className="scroll-shell__area prism-scroll-area--bleed"
                style={{ blockSize: 150 }}
                reachThreshold={0}
                onReachBottom={() => record('scroll-reach:padded-bottom')}
              >
                <ul className="scroll-case__list">
                  {Array.from({ length: 14 }, (_, index) => <li key={index}>Shell row {index + 1}</li>)}
                </ul>
                <ScrollArea
                  aria-label="Nested inside bleed shell"
                  className="scroll-case scroll-shell__nested"
                  style={{ blockSize: 54, marginInlineEnd: 0 }}
                >
                  <ul className="scroll-case__list">
                    {Array.from({ length: 8 }, (_, index) => <li key={index}>Nested row {index + 1}</li>)}
                  </ul>
                </ScrollArea>
              </ScrollArea>
            </div>

            <div data-testid="scroll-padded-shell-short" className="scroll-shell">
              <p className="status">Bleed area, short list: text inset stays at shell padding:</p>
              <ScrollArea
                aria-label="Bleed short"
                className="prism-scroll-area--bleed scroll-shell__area"
                style={{ blockSize: 90 }}
              >
                <ul className="scroll-case__list">
                  <li>Only one row</li>
                </ul>
              </ScrollArea>
            </div>

            <div data-testid="scroll-padded-shell-yoff" className="scroll-shell">
              <p className="status">Bleed area, vertical bar disabled: text inset unchanged:</p>
              <ScrollArea
                aria-label="Bleed y-off"
                className="prism-scroll-area--bleed scroll-shell__area"
                verticalScrollbar={false}
                style={{ blockSize: 120 }}
              >
                <ul className="scroll-case__list">
                  {Array.from({ length: 12 }, (_, index) => <li key={index}>No-bar row {index + 1}</li>)}
                </ul>
              </ScrollArea>
            </div>

            <div data-testid="scroll-short">
              <p className="status">Short list (does not overflow; no edge events):</p>
              <ScrollArea
                aria-label="Short list"
                className="scroll-case"
                style={{ blockSize: 120, inlineSize: '100%', maxWidth: '30rem' }}
                reachThreshold={0}
                onReachTop={() => setShortEvents((events) => [...events, 'short-top'])}
                onReachBottom={() => setShortEvents((events) => [...events, 'short-bottom'])}
              >
                <ul className="scroll-case__list">
                  {shortFeed.map((id) => <li key={id}>Short row {id}</li>)}
                </ul>
              </ScrollArea>
              <Button size="sm" onClick={() => setShortFeed((rows) => [...rows, ...Array.from({ length: 10 }, (_, i) => rows.length + i + 1)])}>
                Grow list
              </Button>
              <p className="status" data-testid="short-events">{shortEvents.length ? shortEvents.join(' → ') : '(no events yet)'}</p>
            </div>

            <ScrollArea
              aria-label="Horizontal scroll area"
              className="scroll-case"
              horizontalScrollbar
              style={{ blockSize: 96, inlineSize: '100%', maxWidth: '30rem' }}
              onScroll={(event) => record(`scroll-area-x:${Math.round(event.currentTarget.scrollLeft)}`)}
            >
              <div className="scroll-case__wide">
                {Array.from({ length: 12 }, (_, index) => (
                  <span key={index}>Column {index + 1} · wide fixture content</span>
                ))}
              </div>
            </ScrollArea>

            <div className="scroll-nested" data-testid="scroll-nested">
              <p className="status">Outer area fits; the inner panel scrolls independently:</p>
              <ScrollArea
                aria-label="Outer scroll area"
                className="scroll-case"
                style={{ blockSize: 260, inlineSize: '100%', maxWidth: '30rem' }}
              >
                <div style={{ padding: 8 }}>
                  <p className="status">Outer intro</p>
                  <ScrollArea
                    aria-label="Inner scroll area"
                    className="scroll-case scroll-nested__inner"
                    style={{ blockSize: 80, inlineSize: '100%' }}
                  >
                    <ul className="scroll-case__list">
                      {Array.from({ length: 12 }, (_, index) => <li key={index}>Inner row {index + 1}</li>)}
                    </ul>
                  </ScrollArea>
                  <p className="status">Outer tail</p>
                </div>
              </ScrollArea>
            </div>
          </Case>

          <Case id="v050" title="v0.5.0 Drawer / Toast / Pagination / Panel / Table empty" column>
            <ToastProvider maxToasts={3} defaultDuration={0}>
              <div className="row" style={{ flexWrap: 'wrap' }}>
                <Drawer>
                  <Drawer.Trigger className="prism-button" data-variant="primary">Open v050 drawer</Drawer.Trigger>
                  <Drawer.Content
                    side="right"
                    size="md"
                    title="Nested Overlay Drawer"
                    description="Verify z-index and Escape stack."
                    footer={<Drawer.Close className="prism-button">Close drawer</Drawer.Close>}
                  >
                    <p>Drawer body text for contrast check.</p>
                    <Dialog>
                      <Dialog.Trigger className="prism-button">Open nested dialog</Dialog.Trigger>
                      <Dialog.Content title="Nested Dialog" description="Inside the drawer.">
                        <div className="row">
                          <Select.Root
                            items={[
                              { value: 'csv', label: 'CSV' },
                              { value: 'json', label: 'JSON' },
                            ]}
                            value={nestedFormat}
                            onValueChange={(value) => setNestedFormat(value == null ? null : String(value))}
                          >
                            <Select.Trigger aria-label="Nested select">
                              <Select.Value placeholder="Choose format" />
                            </Select.Trigger>
                            <Select.Content>
                              <Select.Item value="csv">CSV</Select.Item>
                              <Select.Item value="json">JSON</Select.Item>
                            </Select.Content>
                          </Select.Root>
                          <Tooltip.Root>
                            <Tooltip.Trigger className="prism-button" data-size="sm">Nested tooltip</Tooltip.Trigger>
                            <Tooltip.Content>Tooltip above dialog</Tooltip.Content>
                          </Tooltip.Root>
                        </div>
                      </Dialog.Content>
                    </Dialog>
                  </Drawer.Content>
                </Drawer>

                <Button onClick={() => toast.info('Saved snapshot', { description: 'All changes synced.' })}>
                  Toast info
                </Button>
                <Button variant="danger" onClick={() => toast.danger('Request failed', { action: <Button size="sm">Retry</Button> })}>
                  Toast danger
                </Button>
              </div>

              <div className="row" style={{ flexWrap: 'wrap', maxWidth: '100%' }}>
                <Pagination
                  aria-label="Numbered pagination"
                  page={pageNum}
                  total={200}
                  pageSize={20}
                  showSummary
                  onPageChange={setPageNum}
                />
                <Pagination
                  aria-label="Cursor pagination"
                  hasPrev={cursorPage > 1}
                  hasNext={cursorPage < 3}
                  onPrev={() => setCursorPage((p) => Math.max(1, p - 1))}
                  onNext={() => setCursorPage((p) => Math.min(3, p + 1))}
                  summary={`Batch ${cursorPage}`}
                />
              </div>

              <Panel
                data-testid="v050-panel-flush"
                flush
                divider
                stickyHeader
                interactive
                collapsible
                open={panelOpen}
                onOpenChange={setPanelOpen}
                aria-label="Enhanced panel"
                style={{ width: '100%', maxWidth: '100%' }}
              >
                <Panel.Header>
                  <Panel.Title icon={<span>◆</span>}>Enhanced Panel</Panel.Title>
                  <Panel.Description>Flush body with divider and collapsible trigger.</Panel.Description>
                </Panel.Header>
                <Panel.Body>
                  <Table empty="No rows in this table yet.">
                    <Table.Header>
                      <Table.Row>
                        <Table.Head>Symbol</Table.Head>
                        <Table.Head align="right">Volume</Table.Head>
                      </Table.Row>
                    </Table.Header>
                  </Table>
                </Panel.Body>
                <Panel.Footer>Panel footer</Panel.Footer>
              </Panel>
            </ToastProvider>
          </Case>

          <Case id="i18n-zh" title="i18n zh-CN" column>
            <I18nProvider locale="zh-CN">
              <ToastProvider position="bottom-left" registerGlobal={false}>
                <div className="row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Dialog>
                    <Dialog.Trigger className="prism-button">打开中文弹窗</Dialog.Trigger>
                    <Dialog.Content title="中文弹窗">弹窗内容</Dialog.Content>
                  </Dialog>
                  <Drawer>
                    <Drawer.Trigger className="prism-button">打开中文抽屉</Drawer.Trigger>
                    <Drawer.Content title="中文抽屉">抽屉内容</Drawer.Content>
                  </Drawer>
                  <ZhToastTrigger />
                </div>
                <Pagination page={2} total={45} pageSize={20} showSummary />
                <Panel loading data-testid="i18n-zh-panel">
                  <Panel.Header><Panel.Title>中文面板</Panel.Title></Panel.Header>
                  <Panel.Body>内容</Panel.Body>
                </Panel>
                <DataTable
                  columns={[
                    { key: 'name', header: '名称' },
                    { key: 'active', header: '启用' },
                  ]}
                  rows={[]}
                  selectable
                />
                <DataTable
                  columns={[
                    { key: 'name', header: '名称' },
                    { key: 'active', header: '启用' },
                  ]}
                  rows={[{ id: 1, name: '节点 A', active: true }]}
                  selectable
                />
                <Spinner />
              </ToastProvider>
            </I18nProvider>
          </Case>

          <Case id="display" title="Display" column>
            <Avatar.Root aria-hidden="true"><Avatar.Fallback>AU</Avatar.Fallback></Avatar.Root>
            <Avatar.Root>
              <Avatar.Image src="/missing-avatar.png" alt="Missing avatar" />
              <Avatar.Fallback>AU</Avatar.Fallback>
            </Avatar.Root>
            <Progress.Root value={35}><Progress.Label>Sample import</Progress.Label><Progress.Value /><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root>
            <Alert variant="info"><Alert.Title>Heads up</Alert.Title><Alert.Description>Updates are queued locally until you reconnect.</Alert.Description></Alert>
            <Badge variant="primary">Primary</Badge>
            <Badge>Secondary</Badge>
            <Card style={{ width: 'min(100%, 22rem)' }}>
              <Card.Header><Card.Title>Sample workspace</Card.Title><Card.Description>A raised glass surface for related content.</Card.Description></Card.Header>
              <Card.Content>Cards group a small summary with its actions.</Card.Content>
            </Card>
            <Spinner size="sm" label="Loading small" />
            <Spinner label="Loading" />
            <Kbd>Ctrl</Kbd>
            <Separator />
            <Separator orientation="vertical" />
          </Case>
        </main>
      </ThemeProvider>
    </div>
  );
}

function ZhToastTrigger() {
  const { toast: localToast } = useToast();
  return (
    <Button onClick={() => localToast.success('已保存')}>触发中文通知</Button>
  );
}

/** Keeps the ThemeProvider's resolved theme in sync with the page's theme buttons. */
function ThemeGate({ preference }: { preference: ThemePreference }) {
  const { setPreference } = useTheme();
  const applied = useRef<ThemePreference | null>(null);
  useEffect(() => {
    if (applied.current === preference) return;
    applied.current = preference;
    setPreference(preference);
  }, [preference, setPreference]);
  return null;
}

const root = document.getElementById('root')!;
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
