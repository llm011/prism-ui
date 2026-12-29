import { StrictMode, useEffect, useRef, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Accordion, Alert, AlertDialog, Avatar, Badge, Button, Card, Checkbox, DataTable, Dialog, DropdownMenu, Input, Kbd, Panel, Popover, PreviewCard, Progress, RadioGroup, ScrollArea, Select, Separator, Slider, Spinner, Table, Textarea, Tooltip, Tabs, Switch, TextField, ThemeProvider, Toggle, ToggleGroup, useTheme } from '../../src/react/index.js';

const sections = [
  { id: 'button', group: 'Actions', name: 'Button' },
  { id: 'dialog', group: 'Overlays', name: 'Dialog' },
  { id: 'menu', group: 'Actions', name: 'Dropdown Menu' },
  { id: 'tooltip', group: 'Overlays', name: 'Tooltip' },
  { id: 'inputs', group: 'Forms', name: 'Input and Textarea' },
  { id: 'switch', group: 'Forms', name: 'Switch' },
  { id: 'select', group: 'Forms', name: 'Select' },
  { id: 'field', group: 'Forms', name: 'Text field' },
  { id: 'checkbox', group: 'Forms', name: 'Checkbox' },
  { id: 'tabs', group: 'Navigation', name: 'Tabs' },
  { id: 'accordion', group: 'Layout', name: 'Accordion' },
  { id: 'avatar', group: 'Display', name: 'Avatar' },
  { id: 'progress', group: 'Feedback', name: 'Progress' },
  { id: 'popover', group: 'Overlays', name: 'Popover' },
  { id: 'alert-dialog', group: 'Overlays', name: 'Alert Dialog' },
  { id: 'preview-card', group: 'Overlays', name: 'Preview Card' },
  { id: 'radio-group', group: 'Forms', name: 'Radio Group' },
  { id: 'slider', group: 'Forms', name: 'Slider' },
  { id: 'toggle', group: 'Actions', name: 'Toggle' },
  { id: 'toggle-group', group: 'Actions', name: 'Toggle Group' },
  { id: 'alert', group: 'Feedback', name: 'Alert' },
  { id: 'badge', group: 'Display', name: 'Badge' },
  { id: 'card', group: 'Layout', name: 'Card' },
  { id: 'panel', group: 'Layout', name: 'Panel' },
  { id: 'table', group: 'Display', name: 'Table' },
  { id: 'spinner', group: 'Feedback', name: 'Spinner' },
  { id: 'kbd', group: 'Display', name: 'Kbd' },
  { id: 'separator', group: 'Layout', name: 'Separator' },
  { id: 'scroll-area', group: 'Layout', name: 'Scroll Area' },
  { id: 'workspace', group: 'Examples', name: 'Workspace' },
] as const;

type SectionId = (typeof sections)[number]['id'];

function Catalog() {
  const [current, setCurrent] = useState<SectionId>('button');
  useEffect(() => {
    const syncHash = () => {
      const section = sections.find(({ id }) => `#${id}` === location.hash);
      setCurrent(section?.id ?? 'button');
      if (section) document.getElementById(section.id)?.scrollIntoView({ block: 'start' });
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);
  const { preference, setPreference } = useTheme();

  return (
    <div className="catalog">
      <header className="catalog__bar">
        <div className="catalog__brand">
          <span className="catalog__mark" aria-hidden="true" />
          Prism UI
          <span className="catalog__version">catalog</span>
        </div>
        <div role="group" aria-label="Theme" className="catalog__themes">
          {([['light', 'Light'], ['dark', 'Dark'], ['prism', '棱镜'], ['prism-light', '日光棱镜'], ['system', 'System']] as const).map(([option, label]) => (
            <Button
              key={option}
              size="sm"
              variant={preference === option ? 'primary' : 'secondary'}
              aria-pressed={preference === option}
              onClick={() => setPreference(option)}
            >
              {label}
            </Button>
          ))}
        </div>
      </header>

      <div className="catalog__body">
        <nav className="catalog__nav" aria-label="Components" tabIndex={0}>
          {Array.from(new Set(sections.map((section) => section.group))).map((group) => (
            <div key={group}>
              <h2>{group}</h2>
              {sections
                .filter((s) => s.group === group)
                .map((s) => (
                  <a
                    key={s.id}
                    className="catalog__link"
                    href={`#${s.id}`}
                    aria-current={current === s.id ? 'location' : undefined}
                  >
                    {s.name}
                  </a>
                ))}
            </div>
          ))}
        </nav>

        <main className="catalog__main" id="main" tabIndex={0}>
          <div className="catalog__content">
          <h1 className="catalog__title">Components</h1>
          <p className="catalog__lede">
            Low-saturation surfaces, a thin prism edge, and motion that stays out of the way.
          </p>
          <ButtonDemo />
          <DialogDemo />
          <SwitchDemo />
          <FieldDemo />
          <SelectDemo />
          <ControlsDemos />
          <MoreDemos />
          <OverlayDemos />
          <FormDemos />
          <ActionDemos />
          <DisplayDemos />
          <TableDemos />
          </div>
        </main>
      </div>
    </div>
  );
}

function Demo({ id, name, meta, column, note, children }: {
  id: string;
  name: string;
  meta: string;
  column?: boolean;
  note?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="demo prism-edge" id={id} tabIndex={-1} aria-labelledby={`${id}-title`}>
      <div className="demo__head">
        <h2 className="demo__name" id={`${id}-title`}>
          {name}
        </h2>
        <code className="demo__meta">{meta}</code>
      </div>
      <div className={`demo__stage${column ? ' demo__stage--column' : ''}`}>
        {children}
        {note ? <p className="demo__note">{note}</p> : null}
      </div>
    </section>
  );
}

function ControlsDemos() {
  const [action, setAction] = useState('No action yet.');
  const [notes, setNotes] = useState('');
  return <>
    <Demo id="inputs" name="Input and Textarea" meta="Native inputs" column>
      <label className="catalog__control">Display label<Input placeholder="Workspace name" maxLength={60} /></label>
      <label className="catalog__control">Notes<Textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={240} /></label>
      <p className="demo__status">{notes.length} / 240 characters</p>
      <label className="catalog__control">Managed source<Input disabled value="Managed by the workspace" /></label>
    </Demo>
    <Demo id="tooltip" name="Tooltip" meta="Hover or keyboard focus">
      <Tooltip.Provider delay={250}>
        <Tooltip.Root>
          <Tooltip.Trigger aria-describedby="sync-tooltip" render={<Button />}>Sync details</Tooltip.Trigger>
          <Tooltip.Content id="sync-tooltip">Updates are queued locally until the workspace reconnects. Your draft stays available while offline.</Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>
    </Demo>
    <Demo id="menu" name="Dropdown Menu" meta="Base UI Menu" column>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger render={<Button />}>Workspace actions</DropdownMenu.Trigger>
        <DropdownMenu.Content>
          <DropdownMenu.Item onClick={() => setAction('Draft duplicated.')}>Duplicate draft</DropdownMenu.Item>
          <DropdownMenu.Item onClick={() => setAction('Summary queued.')}>Queue a summary with the complete validation history and workspace notes</DropdownMenu.Item>
          <DropdownMenu.Item disabled>Delete locked workspace</DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Root>
      <p role="status" className="demo__status">{action}</p>
    </Demo>
  </>;
}

function MoreDemos() {
  const [progress, setProgress] = useState(35);
  const [messages, setMessages] = useState(['The sample workspace is ready.']);
  const [draft, setDraft] = useState('');
  const [compact, setCompact] = useState(false);
  return <>
    <Demo id="checkbox" name="Checkbox" meta="Base UI Checkbox"><label className="prism-inline"><Checkbox.Root><Checkbox.Indicator>✓</Checkbox.Indicator></Checkbox.Root> Include archived items</label></Demo>
    <Demo id="tabs" name="Tabs" meta="Base UI Tabs"><Tabs.Root defaultValue="overview"><Tabs.List aria-label="Workspace views"><Tabs.Tab value="overview">Overview</Tabs.Tab><Tabs.Tab value="activity">Activity</Tabs.Tab></Tabs.List><Tabs.Panel value="overview">Workspace summary</Tabs.Panel><Tabs.Panel value="activity">No recent changes.</Tabs.Panel></Tabs.Root></Demo>
    <Demo id="accordion" name="Accordion" meta="Base UI Accordion"><Accordion.Root><Accordion.Item value="details"><Accordion.Header><Accordion.Trigger>Details</Accordion.Trigger></Accordion.Header><Accordion.Panel>Review the sample workspace settings.</Accordion.Panel></Accordion.Item></Accordion.Root></Demo>
    <Demo id="avatar" name="Avatar" meta="Base UI Avatar"><Avatar.Root aria-hidden="true"><Avatar.Fallback>AU</Avatar.Fallback></Avatar.Root><span>Aurora workspace</span></Demo>
    <Demo id="progress" name="Progress" meta="Base UI Progress"><Progress.Root value={progress}><Progress.Label>Sample import</Progress.Label><Progress.Value /><Progress.Track><Progress.Indicator /></Progress.Track></Progress.Root><Button onClick={() => setProgress((value) => value === 100 ? 0 : Math.min(100, value + 20))}>Advance import</Button></Demo>
    <Demo id="workspace" name="Workspace" meta="Fictional chat and console" column>
      <Button aria-pressed={compact} onClick={() => setCompact(!compact)}>Compact spacing</Button>
      <div className="workspace-sample" data-compact={compact}>
        <section aria-label="Sample conversation"><h3>Conversation</h3><ul aria-live="polite">{messages.map((message, i) => <li key={i}>{message}</li>)}</ul>
          <form onSubmit={(event) => { event.preventDefault(); if (draft.trim()) { setMessages([...messages, draft.trim()]); setDraft(''); } }}><TextField label="Message" value={draft} onChange={setDraft} /><Button type="submit" variant="primary">Send</Button></form>
        </section>
        <section aria-label="Sample console"><h3>Run summary</h3><dl><dt>Source</dt><dd>Sample dataset</dd><dt>Validation</dt><dd>Passed</dd><dt>Queue</dt><dd>Ready</dd></dl></section>
      </div>
    </Demo>
  </>;
}

function ButtonDemo() {
  const [count, setCount] = useState(0);
  return (
    <Demo id="button" name="Button" meta="<Button variant size>" note={`Clicked ${count} times.`}>
      <Button onClick={() => setCount((c) => c + 1)}>Secondary</Button>
      <Button variant="primary" onClick={() => setCount((c) => c + 1)}>
        Primary
      </Button>
      <Button variant="danger">Danger</Button>
      <Button disabled>Disabled</Button>
      <Button size="sm">Small</Button>
      <Button size="lg">Large</Button>
    </Demo>
  );
}

function DialogDemo() {
  const [lastAction, setLastAction] = useState<string>('Not opened yet');
  return (
    <Demo
      id="dialog"
      name="Dialog"
      meta="<Dialog><Dialog.Trigger/><Dialog.Content/></Dialog>"
      note={lastAction}
    >
      <Dialog onOpenChange={(open, { reason }) => { if (!open && reason !== 'close-press') setLastAction(`Closed by: ${reason === 'escape-key' ? 'escape' : reason}`); }}>
        <Dialog.Trigger render={<Button variant="primary" />}>Open dialog</Dialog.Trigger>
        <Dialog.Content
          title="Rename workspace"
          description="This name is shown to everyone in the workspace."
          footer={<DialogActions onAction={setLastAction} />}
        >
          <TextField label="Workspace name" defaultValue="Aurora" />
        </Dialog.Content>
      </Dialog>
    </Demo>
  );
}

function DialogActions({ onAction }: { onAction: (label: string) => void }) {
  return <>
    <Dialog.Close render={<Button />}>Cancel</Dialog.Close>
    <Dialog.Close render={<Button variant="primary" />} onClick={() => onAction('Renamed')}>Rename</Dialog.Close>
  </>;
}

function SwitchDemo() {
  const [email, setEmail] = useState(true);
  const [digest, setDigest] = useState(false);
  return (
    <Demo id="switch" name="Switch" meta="<Switch checked onCheckedChange label>" column>
      <Switch checked={email} onCheckedChange={setEmail} label="Email notifications" />
      <Switch checked={digest} onCheckedChange={setDigest} label="Weekly digest" />
      <Switch checked={false} onCheckedChange={() => {}} label="Unavailable" disabled />
    </Demo>
  );
}

function FieldDemo() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  return (
    <Demo id="field" name="Text field" meta="<TextField label description invalid>" column>
      <TextField label="Display name" value={name} onChange={setName} placeholder="e.g. Aurora" />
      <TextField
        label="Email"
        type="email"
        value={email}
        onChange={setEmail}
        invalid={email.length > 0 && !emailValid}
        description={email.length > 0 && !emailValid ? 'Enter a valid email address.' : 'Used for sign-in.'}
      />
    </Demo>
  );
}

const root = document.getElementById('root')!;
root.innerHTML = '';
createRoot(root).render(
  <StrictMode>
    <ThemeProvider>
      <Catalog />
    </ThemeProvider>
  </StrictMode>,
);

const exportFormats = [
  { value: 'csv', label: 'CSV spreadsheet' },
  { value: 'json', label: 'JSON archive' },
  { value: 'long', label: 'Portable document with an unusually long name and extended accessibility metadata' },
  { value: 'legacy', label: 'Legacy format (unavailable)', disabled: true },
];

function SelectDemo() {
  return <Demo id="select" name="Select" meta="Base UI Select" column>
    <Select.Root items={exportFormats} defaultValue="csv" name="format">
      <Select.Label>Export format</Select.Label>
      <Select.Trigger><Select.Value /></Select.Trigger>
      <Select.Content>
        {exportFormats.map(({ value, label, disabled }) => <Select.Item key={value} value={value} disabled={disabled}>{label}</Select.Item>)}
      </Select.Content>
    </Select.Root>
    <Select.Root items={exportFormats} defaultValue="json" disabled>
      <Select.Label>Managed export format</Select.Label>
      <Select.Trigger><Select.Value /></Select.Trigger>
    </Select.Root>
  </Demo>;
}

function OverlayDemos() {
  const [popoverState, setPopoverState] = useState('Not opened yet');
  return <>
    <Demo id="popover" name="Popover" meta="<Popover><Popover.Trigger/><Popover.Content/></Popover>" column>
      <Popover onOpenChange={(open) => setPopoverState(open ? 'Opened' : 'Closed')}>
        <Popover.Trigger render={<Button />}>Show popover</Popover.Trigger>
        <Popover.Content title="Popover title" description="Supporting text for the popover." footer={<Popover.Close>Close</Popover.Close>}>
          <p style={{ margin: 0 }}>The popover keeps the theme scope inside its portal.</p>
        </Popover.Content>
      </Popover>
      <p role="status" className="demo__status">{popoverState}</p>
    </Demo>
    <Demo id="alert-dialog" name="Alert Dialog" meta="<AlertDialog><AlertDialog.Content/></AlertDialog>" column>
      <AlertDialog>
        <AlertDialog.Trigger render={<Button variant="danger" />}>Delete workspace</AlertDialog.Trigger>
        <AlertDialog.Content
          title="Delete workspace?"
          description="This removes the sample workspace. It cannot be undone."
          tone="danger"
          footer={<>
            <AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
            <AlertDialog.Action>Delete</AlertDialog.Action>
          </>}
        >
          This is a fictional workspace.
        </AlertDialog.Content>
      </AlertDialog>
    </Demo>
    <Demo id="preview-card" name="Preview Card" meta="<PreviewCard><PreviewCard.Trigger/><PreviewCard.Content/></PreviewCard>" column>
      <span>Aurora workspace — <PreviewCard>
        <PreviewCard.Trigger href="#preview-card">hover for details</PreviewCard.Trigger>
        <PreviewCard.Content>
          <p className="prism-preview-card__title">Aurora workspace</p>
          <p className="prism-preview-card__description">A fictional workspace used by the catalog.</p>
        </PreviewCard.Content>
      </PreviewCard></span>
    </Demo>
  </>;
}

function FormDemos() {
  const [format, setFormat] = useState('json');
  const [volume, setVolume] = useState(40);
  return <>
    <Demo id="radio-group" name="Radio Group" meta="Base UI RadioGroup" column>
      <RadioGroup.Root name="sample-format" value={format} onValueChange={(value) => setFormat(String(value))} aria-label="Sample format">
        <RadioGroup.Item value="csv" label="CSV spreadsheet" />
        <RadioGroup.Item value="json" label="JSON archive" />
        <RadioGroup.Item value="legacy" label="Legacy format (unavailable)" disabled />
      </RadioGroup.Root>
      <p role="status" className="demo__status">Selected: {format}</p>
    </Demo>
    <Demo id="slider" name="Slider" meta="Base UI Slider" column>
      <Slider.Root value={volume} onValueChange={(value) => setVolume(Array.isArray(value) ? value[0]! : value)}>
        <Slider.Label>Volume</Slider.Label>
        <Slider.Value />
        <Slider.Control>
          <Slider.Track>
            <Slider.Indicator />
            <Slider.Thumb aria-label="Volume" />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>
      <p role="status" className="demo__status">Volume: {volume}</p>
    </Demo>
  </>;
}

function ActionDemos() {
  const [bold, setBold] = useState(false);
  const [view, setView] = useState(['list']);
  return <>
    <Demo id="toggle" name="Toggle" meta="Base UI Toggle">
      <Toggle pressed={bold} onPressedChange={setBold}>Bold</Toggle>
      <Toggle>Italic</Toggle>
      <Toggle disabled>Link</Toggle>
      <p role="status" className="demo__status">Bold: {bold ? 'on' : 'off'}</p>
    </Demo>
    <Demo id="toggle-group" name="Toggle Group" meta="Base UI ToggleGroup">
      <ToggleGroup.Root multiple value={view} onValueChange={(next) => setView(next)} aria-label="Sample views">
        <ToggleGroup.Item value="list">List</ToggleGroup.Item>
        <ToggleGroup.Item value="grid">Grid</ToggleGroup.Item>
        <ToggleGroup.Item value="timeline">Timeline</ToggleGroup.Item>
      </ToggleGroup.Root>
      <p role="status" className="demo__status">Views: {view.join(', ') || 'none'}</p>
    </Demo>
  </>;
}

function DisplayDemos() {
  return <>
    <Demo id="alert" name="Alert" meta="<Alert variant>" column>
      <Alert variant="info"><Alert.Title>Heads up</Alert.Title><Alert.Description>Updates are queued locally until you reconnect.</Alert.Description></Alert>
      <Alert variant="success"><Alert.Title>Saved</Alert.Title><Alert.Description>The workspace settings were stored.</Alert.Description></Alert>
      <Alert variant="warning"><Alert.Title>Check your input</Alert.Title><Alert.Description>Some fields still need attention.</Alert.Description></Alert>
      <Alert variant="danger"><Alert.Title>Sync failed</Alert.Title><Alert.Description>We could not reach the sample service.</Alert.Description></Alert>
    </Demo>
    <Demo id="badge" name="Badge" meta="<Badge variant>">
      <Badge>Secondary</Badge>
      <Badge variant="primary">Primary</Badge>
      <Badge variant="success">Success</Badge>
      <Badge variant="warning">Warning</Badge>
      <Badge variant="danger">Danger</Badge>
      <Badge variant="outline">Outline</Badge>
    </Demo>
    <Demo id="card" name="Card" meta="<Card><Card.Header/><Card.Content/><Card.Footer/></Card>" column>
      <Card style={{ width: 'min(100%, 22rem)' }}>
        <Card.Header>
          <Card.Title>Sample workspace</Card.Title>
          <Card.Description>A raised glass surface for related content.</Card.Description>
        </Card.Header>
        <Card.Content>Cards group a small summary with its actions.</Card.Content>
        <Card.Footer>
          <Button size="sm">Dismiss</Button>
          <Button size="sm" variant="primary">Open</Button>
        </Card.Footer>
      </Card>
    </Demo>
    <Demo id="panel" name="Panel" meta="<Panel><Panel.Header/><Panel.Body/><Panel.Footer/></Panel>" column
      note="Variants: default / accent / inset · sizes: sm / md / lg · interactive lifts the border and shadow on hover.">
      <div className="panel-sample">
        <Panel style={{ width: 'min(100%, 22rem)' }}>
          <Panel.Header>
            <Panel.Title>Schedule<Badge variant="secondary">3</Badge></Panel.Title>
            <Panel.Description>Next events at a glance.</Panel.Description>
            <Panel.Actions>
              <Button size="sm">Today</Button>
            </Panel.Actions>
          </Panel.Header>
          <Panel.Body>No events left today.</Panel.Body>
          <Panel.Footer>
            <Button size="sm" variant="primary">Open calendar</Button>
          </Panel.Footer>
        </Panel>
        <Panel variant="accent" style={{ width: 'min(100%, 22rem)' }}>
          <Panel.Header>
            <Panel.Title>Inbox</Panel.Title>
            <Panel.Description>Unread messages across channels.</Panel.Description>
            <Panel.Actions><Button size="sm">Sync</Button></Panel.Actions>
          </Panel.Header>
          <Panel.Body>
            <Panel variant="inset" size="sm">
              <Panel.Body>2 messages need a reply before noon.</Panel.Body>
            </Panel>
            <span>Mention from the review channel, 12:01.</span>
          </Panel.Body>
        </Panel>
        <Panel variant="accent" size="lg" interactive style={{ width: 'min(100%, 22rem)' }}>
          <Panel.Header>
            <Panel.Title>Agents</Panel.Title>
            <Panel.Description>Interactive panel — hover or focus to lift.</Panel.Description>
          </Panel.Header>
          <Panel.Body>3 tasks running · 1 waiting for review.</Panel.Body>
        </Panel>
      </div>
    </Demo>
    <Demo id="spinner" name="Spinner" meta="<Spinner size>" note="Uses prefers-reduced-motion.">
      <Spinner size="sm" label="Loading small" />
      <Spinner label="Loading" />
      <Spinner size="lg" label="Loading large" />
    </Demo>
    <Demo id="kbd" name="Kbd" meta="<Kbd>">
      <span>Press <Kbd>Ctrl</Kbd> + <Kbd>K</Kbd> to search.</span>
    </Demo>
    <Demo id="separator" name="Separator" meta="<Separator orientation>" column>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', minHeight: '2rem' }}>
        <span>Left</span>
        <Separator orientation="vertical" />
        <span>Right</span>
      </div>
      <Separator />
    </Demo>
    <ScrollAreaDemo />
  </>;
}

const scrollRows = Array.from({ length: 24 }, (_, index) => `Row ${index + 1} · fixture detail for the scroll area`);

function ScrollAreaDemo() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [scrollY, setScrollY] = useState(0);
  const [geometry, setGeometry] = useState('');
  const [feed, setFeed] = useState<Array<{ id: number; label: string }>>(
    () => Array.from({ length: 12 }, (_, index) => ({ id: index, label: `Feed row ${index + 1}` })),
  );
  const [reachLog, setReachLog] = useState<string[]>([]);
  const nextId = useRef(12);
  const reachRef = useRef<{ top: boolean; bottom: boolean }>({ top: false, bottom: false });

  useEffect(() => {
    const update = () => {
      const el = viewportRef.current;
      if (el) setGeometry(`${el.scrollHeight}px content / ${el.clientHeight}px viewport`);
    };
    update();
    const observer = new ResizeObserver(update);
    if (viewportRef.current) observer.observe(viewportRef.current);
    return () => observer.disconnect();
  }, []);

  const appendRows = (count: number, prepend = false) => {
    setFeed((current) => {
      const added = Array.from({ length: count }, () => {
        const id = nextId.current++;
        return { id, label: `${prepend ? 'Prepended' : 'Appended'} row ${id + 1}` };
      });
      return prepend ? [...added, ...current] : [...current, ...added];
    });
  };

  const recordReach = (edge: 'top' | 'bottom') => {
    // Synthetic async host: host owns the in-flight/has-more guard.
    if (reachRef.current[edge]) return;
    reachRef.current[edge] = true;
    setReachLog((log) => [...log, `${edge} · ${new Date().toISOString().slice(11, 19)}`]);
    window.setTimeout(() => { reachRef.current[edge] = false; }, 600);
  };

  return (
    <Demo
      id="scroll-area"
      name="Scroll Area"
      meta="<ScrollArea onReachTop onReachBottom reachThreshold>"
      column
      note="Boundary callbacks fire once per edge entry and rearm after leaving; the component never fetches or scrolls for you. Append/prepend buttons simulate host data updates."
    >
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start', width: '100%' }}>
        <ScrollArea
          viewportRef={viewportRef}
          aria-label="Recent activity"
          className="scroll-demo"
          style={{ blockSize: 220, inlineSize: 'min(100%, 26rem)' }}
          reachThreshold={48}
          onScroll={(event) => setScrollY(Math.round(event.currentTarget.scrollTop))}
          onReachTop={() => recordReach('top')}
          onReachBottom={() => recordReach('bottom')}
        >
          <ul className="scroll-demo__list">
            {scrollRows.map((row) => <li key={row}>{row}</li>)}
          </ul>
        </ScrollArea>
        <div style={{ display: 'grid', gap: 8, minWidth: '12rem' }}>
          <Button size="sm" onClick={() => viewportRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}>
            Scroll to top
          </Button>
          <Button size="sm" onClick={() => viewportRef.current?.scrollTo({ top: viewportRef.current?.scrollHeight ?? 0, behavior: 'smooth' })}>
            Scroll to bottom
          </Button>
          <p className="demo__status">scrollTop: {scrollY}px</p>
          <p className="demo__status">{geometry}</p>
        </div>
      </div>

      <div className="scroll-demo__feed">
        <div className="scroll-demo__feed-head">
          <strong>Reach feed</strong>
          <span className="demo__status">{feed.length} rows</span>
        </div>
        <ScrollArea
          aria-label="Reach feed"
          className="scroll-demo scroll-demo--feed"
          style={{ blockSize: 160, inlineSize: '100%', maxWidth: '34rem' }}
          reachThreshold={60}
          onReachTop={() => recordReach('top')}
          onReachBottom={() => recordReach('bottom')}
        >
          <ul className="scroll-demo__list">
            {feed.map((row) => <li key={row.id}>{row.label}</li>)}
          </ul>
        </ScrollArea>
        <div className="scroll-demo__actions">
          <Button size="sm" onClick={() => appendRows(3)}>Append 3 rows</Button>
          <Button size="sm" onClick={() => appendRows(3, true)}>Prepend 3 rows</Button>
          <Button size="sm" onClick={() => setReachLog([])}>Clear log</Button>
        </div>
        <ol className="scroll-demo__log" aria-live="polite">
          {reachLog.length === 0
            ? <li className="demo__status">No edge events yet.</li>
            : reachLog.map((entry, index) => <li key={`${entry}-${index}`}>{entry}</li>)}
        </ol>
      </div>
    </Demo>
  );
}

type ChannelRow = {
  id: number;
  channel: string;
  model: string;
  latency: string;
  status: 'ok' | 'warn' | 'error';
  at: string;
};

const channelRows: ChannelRow[] = [
  { id: 1, channel: 'openai', model: 'gpt-4.1', latency: '412 ms', status: 'ok', at: '12:01:00' },
  { id: 2, channel: 'claude', model: 'claude-sonnet', latency: '1.2 s', status: 'warn', at: '12:00:30' },
  { id: 3, channel: 'gemini', model: 'gemini-2.5', latency: '—', status: 'error', at: '12:02:00' },
  { id: 4, channel: 'openai', model: 'gpt-4o-mini', latency: '220 ms', status: 'ok', at: '12:03:10' },
];

const statusVariant = { ok: 'success', warn: 'warning', error: 'danger' } as const;

function TableDemos() {
  const [selected, setSelected] = useState<Array<string | number>>([2]);
  const [tableDividers, setTableDividers] = useState<'rows' | 'grid' | 'none'>('rows');
  const [primitiveSort, setPrimitiveSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'at', direction: 'asc' });
  const reportStatus = ['ok', 'ok', 'warn', 'error'] as const;
  const logRows = Array.from({ length: 24 }, (_, index) => ({
    id: index + 1,
    time: `12:${String(index).padStart(2, '0')}:00`,
    channel: ['openai', 'claude', 'gemini', 'openai'][index % 4]!,
    tokens: 120 + index * 37,
    status: reportStatus[index % 4]!,
  }));
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>({ key: 'at', direction: 'asc' });
  return <>
    <Demo id="table" name="Table" meta="<Table> · <DataTable>" column>
      <p className="demo__note">Primitive table with a sortable header, zebra rows and compact density.</p>
      <div className="demo__row" role="group" aria-label="Cell dividers">
        {(['rows', 'grid', 'none'] as const).map((option) => (
          <Button key={option} size="sm" variant={tableDividers === option ? 'primary' : 'secondary'} aria-pressed={tableDividers === option} onClick={() => setTableDividers(option)}>
            {option === 'rows' ? 'Row dividers' : option === 'grid' ? 'Grid dividers' : 'No dividers'}
          </Button>
        ))}
      </div>
      <Table
        size="compact"
        stickyHeader
        zebra
        dividers={tableDividers}
        caption="Request log"
        style={{ width: '100%' }}
      >
        <Table.Header>
          <Table.Row>
            <Table.Head
              sortable
              sortDirection={primitiveSort?.key === 'at' ? primitiveSort.direction : false}
              onSortChange={() => setPrimitiveSort((current) => (current?.key === 'at' ? (current.direction === 'asc' ? { key: 'at', direction: 'desc' } : null) : { key: 'at', direction: 'asc' }))}
            >
              Time
            </Table.Head>
            <Table.Head>Channel</Table.Head>
            <Table.Head align="right">Latency</Table.Head>
            <Table.Head>Status</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {channelRows.map((row) => (
            <Table.Row key={row.id}>
              <Table.Cell>{row.at}</Table.Cell>
              <Table.Cell>{row.channel}</Table.Cell>
              <Table.Cell align="right">{row.latency}</Table.Cell>
              <Table.Cell><Badge variant={statusVariant[row.status]}>{row.status}</Badge></Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>

      <p className="demo__note">DataTable: controlled sort + row selection with a header checkbox, custom render and status badges.</p>
      <DataTable
        caption="Channel usage"
        columns={[
          { key: 'channel', header: 'Channel', sortable: true },
          { key: 'model', header: 'Model', sortable: true, hideBelow: 'md' },
          { key: 'latency', header: 'Latency', sortable: true, align: 'right' },
          {
            key: 'status',
            header: 'Status',
            sortable: true,
            render: (row: ChannelRow) => <Badge variant={statusVariant[row.status]}>{row.status}</Badge>,
          },
        ]}
        rows={channelRows}
        selectable
        sort={sort}
        onSortChange={setSort}
        selectedKeys={selected}
        onSelectionChange={setSelected}
        style={{ width: '100%' }}
      />
      <p role="status" className="demo__status">
        Selected: {selected.length ? selected.join(', ') : 'none'} · Sorted by {sort ? `${sort.key} ${sort.direction}` : 'default'}
      </p>

      <p className="demo__note">Compact high-density log table (24 rows, 28px rows) for the buddy-proxy style log view.</p>
      <DataTable
        caption="Recent requests (compact)"
        size="compact"
        stickyHeader
        columns={[
          { key: 'time', header: 'Time', sortable: true },
          { key: 'channel', header: 'Channel', sortable: true },
          { key: 'tokens', header: 'Tokens', sortable: true, align: 'right' },
          {
            key: 'status',
            header: 'Status',
            sortable: true,
            render: (row: { status: 'ok' | 'warn' | 'error' }) => <Badge variant={statusVariant[row.status]}>{row.status}</Badge>,
          },
        ]}
        rows={logRows}
        style={{ width: '100%', maxWidth: '38rem' }}
      />
    </Demo>
  </>;
}
