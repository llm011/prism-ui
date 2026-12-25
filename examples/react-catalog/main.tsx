import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Accordion, Avatar, Button, Checkbox, Dialog, DropdownMenu, Input, Progress, Select, Textarea, Tooltip, Tabs, Switch, TextField, ThemeProvider, useTheme } from '../../src/react/index.js';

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
          {([['light', 'Light'], ['dark', 'Dark'], ['prism', '棱镜'], ['system', 'System']] as const).map(([option, label]) => (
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
