import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

afterEach(() => cleanup());
import { Badge } from '../../src/kit/badge.js';
import { DataTable, Table, type DataTableColumn } from '../../src/kit/table.js';
import { enhanceTable, mountTable, type BrowserTableOptions } from '../../src/browser/table.js';

interface Person extends Record<string, unknown> {
  id: number;
  name: string;
  age: number;
  joined: Date;
  status: string;
  note?: string;
}

const people: Person[] = [
  { id: 1, name: 'Ada', age: 36, joined: new Date('2020-01-01'), status: 'success' },
  { id: 2, name: 'Grace', age: 28, joined: new Date('2023-06-15'), status: 'warn' },
  { id: 3, name: 'Linus', age: 52, joined: new Date('2018-09-09'), status: 'error' },
  { id: 4, name: 'Margaret', age: 28, joined: new Date('2022-03-03'), status: 'unknown', note: 'apollo' },
];

const columnNames = (container: ParentNode) =>
  [...container.querySelectorAll('tbody tr')].map((row) => row.querySelector('td')?.textContent ?? '');

describe('Table compound primitives', () => {
  it('renders semantic thead/tbody/th scope/td and the glass root classes', () => {
    const { container } = render(
      <Table caption="People">
        <Table.Header>
          <Table.Row>
            <Table.Head>Name</Table.Head>
            <Table.Head align="right" width={80}>Age</Table.Head>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          <Table.Row selected>
            <Table.Cell>Ada</Table.Cell>
            <Table.Cell align="right">36</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>,
    );
    const root = container.querySelector('.prism-table')!;
    expect(root).toHaveClass('prism-root', 'prism-edge');
    expect(root).toHaveAttribute('data-size', 'default');
    expect(container.querySelector('.prism-table__caption')).toHaveTextContent('People');
    const ths = container.querySelectorAll('thead th');
    expect(ths).toHaveLength(2);
    expect(ths[0]).toHaveAttribute('scope', 'col');
    expect(ths[1]).toHaveAttribute('data-align', 'right');
    expect(ths[1]).toHaveStyle({ width: '80px' });
    expect(container.querySelector('tbody tr')).toHaveClass('prism-table__row', 'is-selected');
    expect(container.querySelector('tbody tr')).toHaveAttribute('data-selected', 'true');
    expect(container.querySelector('tbody td')).not.toHaveAttribute('data-align');
  });

  it('supports footer, stickyHeader, zebra and compact density attributes', () => {
    const { container } = render(
      <Table size="compact" stickyHeader zebra hover={false} edge={false} caption="Compact log">
        <Table.Header><Table.Row><Table.Head>Time</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>12:00</Table.Cell></Table.Row></Table.Body>
        <Table.Footer><Table.Row><Table.Cell>End</Table.Cell></Table.Row></Table.Footer>
      </Table>,
    );
    const root = container.querySelector('.prism-table')!;
    expect(root).toHaveClass('is-sticky', 'is-zebra');
    expect(root).not.toHaveClass('is-hover', 'prism-edge');
    expect(root).toHaveAttribute('data-size', 'compact');
    expect(container.querySelector('tfoot td')).toHaveTextContent('End');
  });

  it('sorts via the header button, exposes aria-sort and cycles asc → desc → none', () => {
    const onSortChange = vi.fn();
    const { rerender } = render(
      <Table>
        <Table.Header>
          <Table.Row><Table.Head sortable sortDirection="asc" onSortChange={onSortChange}>Age</Table.Head></Table.Row>
        </Table.Header>
        <Table.Body><Table.Row><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    const th = screen.getByRole('columnheader', { name: 'Age' });
    expect(th).toHaveAttribute('aria-sort', 'ascending');
    const button = screen.getByRole('button', { name: 'Age' });
    expect(button).toHaveClass('prism-table__sort');
    fireEvent.click(button);
    expect(onSortChange).toHaveBeenCalledTimes(1);
    rerender(
      <Table>
        <Table.Header>
          <Table.Row><Table.Head sortable sortDirection="desc" onSortChange={onSortChange}>Age</Table.Head></Table.Row>
        </Table.Header>
        <Table.Body><Table.Row><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Age' })).toHaveAttribute('aria-sort', 'descending');
    rerender(
      <Table>
        <Table.Header>
          <Table.Row><Table.Head sortable sortDirection={false} onSortChange={onSortChange}>Age</Table.Head></Table.Row>
        </Table.Header>
        <Table.Body><Table.Row><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Age' })).toHaveAttribute('aria-sort', 'none');
    // Non-sortable heads do not expose aria-sort.
    rerender(
      <Table>
        <Table.Header><Table.Row><Table.Head>Plain</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>1</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    expect(screen.getByRole('columnheader', { name: 'Plain' })).not.toHaveAttribute('aria-sort');
  });

  it('makes a clickable row a keyboard target (Enter and Space)', () => {
    const onClick = vi.fn();
    render(
      <Table>
        <Table.Header><Table.Row><Table.Head>Name</Table.Head></Table.Row></Table.Header>
        <Table.Body>
          <Table.Row onClick={onClick}><Table.Cell>Ada</Table.Cell></Table.Row>
        </Table.Body>
      </Table>,
    );
    const row = screen.getByRole('row', { name: 'Ada' });
    expect(row).toHaveAttribute('tabindex', '0');
    fireEvent.keyDown(row, { key: 'Enter' });
    fireEvent.keyDown(row, { key: ' ' });
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('shows the loading skeleton and blocks interaction while busy', () => {
    const { container } = render(
      <Table loading size="compact">
        <Table.Header><Table.Row><Table.Head>Name</Table.Head><Table.Head>Age</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>Ada</Table.Cell><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    const root = container.querySelector('.prism-table')!;
    expect(root).toHaveAttribute('aria-busy', 'true');
    expect(container.querySelectorAll('.prism-table__skeleton').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('tbody tr').length).toBe(4);
    expect(screen.queryByText('Ada')).not.toBeInTheDocument();
  });

  it('renders the empty prop when not loading and hides it while loading', () => {
    const { rerender } = render(
      <Table empty="Nothing to display">
        <Table.Header><Table.Row><Table.Head>Name</Table.Head></Table.Row></Table.Header>
      </Table>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Nothing to display');

    rerender(
      <Table loading empty="Nothing to display">
        <Table.Header><Table.Row><Table.Head>Name</Table.Head></Table.Row></Table.Header>
      </Table>,
    );
    expect(screen.queryByText('Nothing to display')).not.toBeInTheDocument();
  });
});

describe('DataTable', () => {
  const columns: Array<DataTableColumn<Person>> = [
    { key: 'name', header: 'Name', sortable: true },
    { key: 'age', header: 'Age', sortable: true, align: 'right' },
    { key: 'joined', header: 'Joined', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <Badge variant={row.status === 'success' ? 'success' : row.status === 'warn' ? 'warning' : row.status === 'error' ? 'danger' : 'secondary'}>{row.status}</Badge>,
    },
  ];

  it('renders columns, custom render and an empty state', () => {
    render(<DataTable columns={columns} rows={people} caption="Members" />);
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Members')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(people.length + 1);
    expect(screen.getAllByText('success')[0]).toHaveClass('prism-badge');
    expect(screen.getAllByText('success')[0]).toHaveAttribute('data-variant', 'success');
    expect(within(screen.getByRole('table')).queryByText('Ada')).toBeInTheDocument();
  });

  it('renders an empty message when there are no rows', () => {
    render(<DataTable columns={columns} rows={[]} empty="No people found." />);
    expect(screen.getByText('No people found.')).toBeInTheDocument();
    expect(screen.queryByText('Ada')).not.toBeInTheDocument();
  });

  it('sorts numbers, dates and strings and cycles asc → desc → none (uncontrolled)', () => {
    const { container } = render(<DataTable columns={columns} rows={people} />);
    // Untouched: original order.
    expect(columnNames(container)).toEqual(['Ada', 'Grace', 'Linus', 'Margaret']);
    const ageHeader = screen.getByRole('columnheader', { name: 'Age' });
    expect(ageHeader).toHaveAttribute('aria-sort', 'none');

    // Numeric ascending.
    fireEvent.click(within(ageHeader).getByRole('button'));
    expect(ageHeader).toHaveAttribute('aria-sort', 'ascending');
    expect(columnNames(container)).toEqual(['Grace', 'Margaret', 'Ada', 'Linus']);
    // Descending.
    fireEvent.click(within(ageHeader).getByRole('button'));
    expect(ageHeader).toHaveAttribute('aria-sort', 'descending');
    expect(columnNames(container)).toEqual(['Linus', 'Ada', 'Grace', 'Margaret']);
    // Back to the default order.
    fireEvent.click(within(ageHeader).getByRole('button'));
    expect(ageHeader).toHaveAttribute('aria-sort', 'none');
    expect(columnNames(container)).toEqual(['Ada', 'Grace', 'Linus', 'Margaret']);

    // Strings.
    const nameHeader = screen.getByRole('columnheader', { name: 'Name' });
    fireEvent.click(within(nameHeader).getByRole('button'));
    expect(columnNames(container)).toEqual(['Ada', 'Grace', 'Linus', 'Margaret']);
    fireEvent.click(within(nameHeader).getByRole('button'));
    expect(columnNames(container)).toEqual(['Margaret', 'Linus', 'Grace', 'Ada']);

    // Dates.
    const joinedHeader = screen.getByRole('columnheader', { name: 'Joined' });
    fireEvent.click(within(joinedHeader).getByRole('button'));
    expect(columnNames(container)).toEqual(['Linus', 'Ada', 'Margaret', 'Grace']);
  });

  it('puts empty (undefined/null) values last in both directions', () => {
    const { container } = render(
      <DataTable
        columns={[...columns, { key: 'note', header: 'Note', sortable: true }]}
        rows={[...people, { id: 5, name: 'Zoe', age: 20, joined: new Date('2024-01-01'), status: 'success' }]}
      />,
    );
    const noteHeader = screen.getByRole('columnheader', { name: 'Note' });
    fireEvent.click(within(noteHeader).getByRole('button'));
    const asc = columnNames(container);
    expect(asc[asc.length - 1]).toBe('Zoe');
    expect(asc[0]).toBe('Margaret');
    fireEvent.click(within(noteHeader).getByRole('button'));
    const desc = columnNames(container);
    expect(desc[desc.length - 1]).toBe('Zoe');
  });

  it('supports controlled sort + onSortChange and defaultSort', () => {
    const onSortChange = vi.fn();
    const { container, rerender } = render(
      <DataTable columns={columns} rows={people} sort={{ key: 'age', direction: 'asc' }} onSortChange={onSortChange} />,
    );
    expect(columnNames(container)).toEqual(['Grace', 'Margaret', 'Ada', 'Linus']);
    // Controlled: clicking reports the next state but does not change the view until the owner does.
    const ageHeader = screen.getByRole('columnheader', { name: 'Age' });
    fireEvent.click(within(ageHeader).getByRole('button'));
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'age', direction: 'desc' });
    expect(columnNames(container)).toEqual(['Grace', 'Margaret', 'Ada', 'Linus']);
    rerender(<DataTable columns={columns} rows={people} sort={{ key: 'age', direction: 'desc' }} onSortChange={onSortChange} />);
    expect(columnNames(container)).toEqual(['Linus', 'Ada', 'Grace', 'Margaret']);
    // Uncontrolled initial sort.
    const { container: second } = render(<DataTable columns={columns} rows={people} defaultSort={{ key: 'name', direction: 'desc' }} />);
    expect(columnNames(second)).toEqual(['Margaret', 'Linus', 'Grace', 'Ada']);
  });

  it('selects rows with a header checkbox that supports indeterminate', () => {
    const onSelectionChange = vi.fn();
    const { container } = render(
      <DataTable columns={columns} rows={people} selectable onSelectionChange={onSelectionChange} />,
    );
    const headerBox = screen.getByRole('checkbox', { name: 'Select all' });
    expect(headerBox).toHaveAttribute('aria-checked', 'false');
    const rowBoxes = screen.getAllByRole('checkbox', { name: /^Select row \d+$/ });
    expect(rowBoxes).toHaveLength(4);

    // Select row 1 → header becomes indeterminate.
    fireEvent.click(rowBoxes[0]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith([1]);
    expect(rowBoxes[0]).toHaveAttribute('aria-checked', 'true');
    expect(headerBox).toHaveAttribute('aria-checked', 'mixed');
    const firstRow = container.querySelector('tbody tr')!;
    expect(firstRow).toHaveClass('is-selected');
    expect(firstRow).toHaveAttribute('data-selected', 'true');

    // Select all → all rows checked.
    fireEvent.click(headerBox);
    expect(onSelectionChange).toHaveBeenLastCalledWith([1, 2, 3, 4]);
    expect(headerBox).toHaveAttribute('aria-checked', 'true');
    expect(screen.getAllByRole('checkbox', { name: /^Select row \d+$/ }).every((box) => box.getAttribute('aria-checked') === 'true')).toBe(true);
    // Uncheck all → nothing selected.
    fireEvent.click(headerBox);
    expect(onSelectionChange).toHaveBeenLastCalledWith([]);
    expect(headerBox).toHaveAttribute('aria-checked', 'false');
    expect(container.querySelectorAll('tbody tr.is-selected')).toHaveLength(0);

    // Unchecking a single selected row from a full selection leaves the rest.
    fireEvent.click(headerBox);
    expect(headerBox).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getAllByRole('checkbox', { name: /^Select row \d+$/ })[1]!);
    expect(onSelectionChange).toHaveBeenLastCalledWith([1, 3, 4]);
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toHaveAttribute('aria-checked', 'mixed');
  });

  it('supports controlled selectedKeys, row clicks and isRowSelected', () => {
    const onSelectionChange = vi.fn();
    const onRowClick = vi.fn();
    const { rerender } = render(
      <DataTable columns={columns} rows={people} selectable selectedKeys={[2]} onSelectionChange={onSelectionChange} onRowClick={onRowClick} />,
    );
    const rows = screen.getAllByRole('row').slice(1);
    expect(rows[1]).toHaveClass('is-selected');
    expect(rows[0]).not.toHaveClass('is-selected');
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toHaveAttribute('aria-checked', 'mixed');
    // Clicking the row invokes onRowClick but toggling a checkbox does not double-fire it.
    const box = screen.getAllByRole('checkbox', { name: /^Select row \d+$/ })[0]!;
    fireEvent.click(box);
    expect(onRowClick).not.toHaveBeenCalled();
    expect(onSelectionChange).toHaveBeenCalled();
    fireEvent.click(screen.getByText('Grace'));
    expect(onRowClick).toHaveBeenCalledTimes(1);
    expect(onRowClick.mock.calls[0]?.[0]).toMatchObject({ id: 2 });
    // Controlled: the owner decides; changing the prop updates the highlight.
    rerender(<DataTable columns={columns} rows={people} selectable selectedKeys={[3]} onSelectionChange={onSelectionChange} />);
    const updated = screen.getAllByRole('row').slice(1);
    expect(updated[2]).toHaveClass('is-selected');
    expect(updated[1]).not.toHaveClass('is-selected');
  });

  it('puts the checkbox column first and reports compact/loading state', () => {
    const { container } = render(<DataTable columns={columns} rows={people} selectable size="compact" stickyHeader loading />);
    const root = container.querySelector('.prism-table')!;
    expect(root).toHaveAttribute('data-size', 'compact');
    expect(root).toHaveClass('is-sticky', 'is-loading');
    expect(root).toHaveAttribute('aria-busy', 'true');
    // Loading: skeleton rows cover the checkbox column plus the three data columns.
    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
    expect(container.querySelectorAll('tbody tr.prism-table__row--skeleton').length).toBe(4);
  });
});

describe('mountTable', () => {
  let host: HTMLDivElement;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    host = document.createElement('div');
    document.body.append(host);
  });
  afterEach(() => {
    host.remove();
  });

  const options = (): BrowserTableOptions => ({
    caption: 'Request log',
    columns: [
      { key: 'time', header: 'Time', sortable: true },
      { key: 'channel', header: 'Channel', sortable: true },
      { key: 'status', header: 'Status', sortable: true, type: 'badge', statusMap: { ok: 'success', failed: 'danger', retry: 'warning' } },
    ],
    rows: [
      { id: 'r1', time: '12:01:00', channel: 'openai', status: 'ok' },
      { id: 'r2', time: '12:00:30', channel: 'claude', status: 'failed' },
      { id: 'r3', time: '12:02:00', channel: 'gemini', status: 'retry' },
    ],
  });

  it('mounts a sortable table with badge statuses and unmounts cleanly', async () => {
    let unmount: () => void = () => {};
    await act(async () => { unmount = mountTable(host, options()); });
    const root = host.querySelector('.prism-table')!;
    expect(root).toHaveClass('prism-table');
    expect(host.querySelector('.prism-table__caption')).toHaveTextContent('Request log');
    const rows = () => [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
    expect(rows()).toEqual(['12:01:00', '12:00:30', '12:02:00']);
    // Badge variant mapping.
    const badges = host.querySelectorAll('.prism-badge');
    expect(badges[0]).toHaveAttribute('data-variant', 'success');
    expect(badges[1]).toHaveAttribute('data-variant', 'danger');
    expect(badges[2]).toHaveAttribute('data-variant', 'warning');
    expect(badges[1]).toHaveTextContent('failed');

    // Sorting through the real UI.
    const timeButton = host.querySelector('thead th button')!;
    await act(async () => { fireEvent.click(timeButton); });
    expect(rows()).toEqual(['12:00:30', '12:01:00', '12:02:00']);
    expect(host.querySelector('thead th')).toHaveAttribute('aria-sort', 'ascending');
    await act(async () => { fireEvent.click(timeButton); });
    expect(rows()).toEqual(['12:02:00', '12:01:00', '12:00:30']);
    await act(async () => { fireEvent.click(timeButton); });
    expect(rows()).toEqual(['12:01:00', '12:00:30', '12:02:00']);

    await act(async () => { unmount(); });
    expect(host.childElementCount).toBe(0);
  });

  it('update() pushes new rows without remounting and keeps the active sort', async () => {
    const onSortChange = vi.fn();
    let handle: ReturnType<typeof mountTable> | undefined;
    await act(async () => { handle = mountTable(host, { ...options(), onSortChange }); });
    const firstRoot = host.querySelector('.prism-table');
    const timeButton = host.querySelector('thead th button')!;
    await act(async () => { fireEvent.click(timeButton); });
    await act(async () => { fireEvent.click(timeButton); });
    expect(host.querySelector('thead th')).toHaveAttribute('aria-sort', 'descending');

    const nextRows = [
      { id: 'r4', time: '12:05:00', channel: 'openai', status: 'ok' },
      { id: 'r1', time: '11:59:00', channel: 'claude', status: 'failed' },
    ];
    await act(async () => { handle!.update({ rows: nextRows, caption: 'Updated log' }); });
    // Same root element (no createRoot rebuild); caption and rows updated.
    expect(host.querySelector('.prism-table')).toBe(firstRoot);
    expect(host.querySelector('.prism-table__caption')).toHaveTextContent('Updated log');
    const rows = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
    // The descending sort on `time` is preserved across the update.
    expect(rows).toEqual(['12:05:00', '11:59:00']);
    expect(host.querySelector('thead th')).toHaveAttribute('aria-sort', 'descending');

    // A second mount on the same container tears down the previous root.
    let second: ReturnType<typeof mountTable> | undefined;
    await act(async () => { second = mountTable(host, options()); });
    expect(host.querySelectorAll('.prism-table')).toHaveLength(1);
    expect(host.querySelector('.prism-table__caption')).toHaveTextContent('Request log');
    await act(async () => { second!(); });
    expect(host.childElementCount).toBe(0);
  });

  it('renders plain-text format output safely escaped', async () => {
    await act(async () => {
      mountTable(host, {
        columns: [{ key: 'name', header: 'Name', format: (value) => String(value) }],
        rows: [{ name: '<img src=x onerror="window.__xss = true">' }],
      });
    });
    const cell = host.querySelector('tbody td')!;
    expect(cell.querySelector('img')).toBeNull();
    expect(cell.textContent).toContain('<img');
    expect((window as unknown as { __xss?: boolean }).__xss).toBeUndefined();
  });

  it('reports selection changes and supports compact density', async () => {
    const onSelectionChange = vi.fn();
    await act(async () => { mountTable(host, { ...options(), selectable: true, size: 'compact', onSelectionChange }); });
    expect(host.querySelector('.prism-table')).toHaveAttribute('data-size', 'compact');
    const boxes = host.querySelectorAll<HTMLElement>('[role="checkbox"]');
    await act(async () => { fireEvent.click(boxes[1]!); });
    expect(onSelectionChange).toHaveBeenCalledWith(['r1']);
    expect(boxes[0]).toHaveAttribute('aria-checked', 'mixed');
  });
});

describe('enhanceTable', () => {
  let wrapper: HTMLDivElement;
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <table id="source">
        <caption>Channel usage</caption>
        <thead><tr><th data-sortable>Channel</th><th>Requests</th><th>Status</th></tr></thead>
        <tbody>
          <tr><td>openai</td><td>12</td><td>ok</td></tr>
          <tr><td>claude</td><td>30</td><td>failed</td></tr>
        </tbody>
      </table>`;
    document.body.append(wrapper);
  });
  afterEach(() => {
    wrapper.remove();
  });

  it('parses the native table, hides the source and restores it on destroy', async () => {
    const table = wrapper.querySelector('table')!;
    let handle: ReturnType<typeof enhanceTable> | undefined;
    await act(async () => {
      handle = enhanceTable(table, {
        columns: [{ index: 2, type: 'badge', statusMap: { ok: 'success', failed: 'danger' } }],
      });
    });
    // The source table stays in the DOM (hidden) as the data source.
    expect(table.hidden).toBe(true);
    expect(table.parentElement).toBe(wrapper);
    const host = handle!.host;
    expect(host).toHaveAttribute('data-prism-enhanced', 'true');
    expect(host.querySelector('.prism-table__caption')).toHaveTextContent('Channel usage');
    expect([...host.querySelectorAll('thead th')].map((th) => th.textContent)).toEqual(['Channel', 'Requests', 'Status']);
    // Column 2 renders a Prism Badge via the override.
    expect(host.querySelectorAll('.prism-badge')[0]).toHaveAttribute('data-variant', 'success');
    const rows = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
    expect(rows).toEqual(['openai', 'claude']);
    // The first column is sortable from `data-sortable`.
    const channelButton = host.querySelector('thead th button')!;
    await act(async () => { fireEvent.click(channelButton); });
    const sorted = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
    expect(sorted).toEqual(['claude', 'openai']);

    // Destroy restores the source table and removes the host.
    await act(async () => { handle!(); });
    expect(table.hidden).toBe(false);
    expect(wrapper.querySelector('.prism-table-host')).toBeNull();
    expect(wrapper.querySelector('.prism-table')).toBeNull();
    expect(wrapper.querySelector('table')).toBe(table);
  });

  it('refresh() re-reads rows after the source DOM changes and setRows() pushes rows directly', async () => {
    const table = wrapper.querySelector('table')!;
    let handle: ReturnType<typeof enhanceTable> | undefined;
    await act(async () => { handle = enhanceTable(table, { observe: false }); });
    const host = handle!.host;
    // innerHTML rewrite of the source, like buddy-proxy does for its log table.
    table.querySelector('tbody')!.innerHTML = '<tr><td>gemini</td><td>7</td><td>retry</td></tr>';
    await act(async () => { handle!.refresh(); });
    const rows = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
    expect(rows).toEqual(['gemini']);
    expect(handle!.rows()).toEqual([{ id: 0, Channel: 'gemini', Requests: '7', Status: 'retry' }]);

    await act(async () => { handle!.setRows([{ id: 'x', Channel: 'manual', Requests: '1', Status: 'ok' }]); });
    expect([...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '')).toEqual(['manual']);

    await act(async () => { handle!(); });
    expect(table.hidden).toBe(false);
  });

  it('observes DOM rewrites and refreshes automatically', async () => {
    const table = wrapper.querySelector('table')!;
    let handle: ReturnType<typeof enhanceTable> | undefined;
    await act(async () => { handle = enhanceTable(table); });
    const host = handle!.host;
    table.querySelector('tbody')!.innerHTML = '<tr><td>new</td><td>1</td><td>ok</td></tr><tr><td>two</td><td>2</td><td>ok</td></tr>';
    await waitFor(() => {
      expect([...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '')).toEqual(['new', 'two']);
    });
    await act(async () => { handle!(); });
  });

  it('never hides the source table when mounting fails', () => {
    const badTable = document.createElement('table');
    badTable.innerHTML = '<thead><tr><th>x</th></tr></thead><tbody><tr><td>1</td></tr></tbody>';
    // Make the header read throw: enhancement must rethrow only after restoring
    // the source table's visibility and removing its own host.
    Object.defineProperty(badTable, 'tHead', { get() { throw new Error('boom'); } });
    wrapper.append(badTable);
    expect(() => enhanceTable(badTable)).toThrow('boom');
    expect(badTable.hidden).toBe(false);
    expect(wrapper.querySelectorAll('.prism-table-host')).toHaveLength(0);
  });
});

describe('enhanceTable sort/selection preservation', () => {
  it('refresh() keeps the active sort and selection when columns are unchanged', async () => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
      <table>
        <thead><tr><th>Name</th><th data-sortable>Score</th></tr></thead>
        <tbody>
          <tr><td>Ada</td><td>10</td></tr>
          <tr><td>Grace</td><td>30</td></tr>
        </tbody>
      </table>`;
    document.body.append(wrapper);
    const table = wrapper.querySelector('table')!;
    let handle: ReturnType<typeof enhanceTable> | undefined;
    await act(async () => { handle = enhanceTable(table, { observe: false, selectable: true }); });
    const host = handle!.host;
    const scoreHeader = (): HTMLElement => host.querySelectorAll('thead th')[2] as HTMLElement;
    // Sort descending by Score.
    await act(async () => { fireEvent.click(scoreHeader().querySelector('button')!); });
    await act(async () => { fireEvent.click(scoreHeader().querySelector('button')!); });
    expect(scoreHeader()).toHaveAttribute('aria-sort', 'descending');
    // Select the first row.
    const boxes = (): NodeListOf<HTMLElement> => host.querySelectorAll('[role="checkbox"]');
    await act(async () => { fireEvent.click(boxes()[1]!); });
    const selectedBefore = host.querySelectorAll('tbody tr.is-selected').length;
    expect(selectedBefore).toBe(1);

    // Rewrite rows in the source and refresh: sort and selection survive.
    table.querySelector('tbody')!.innerHTML = '<tr><td>Linus</td><td>20</td></tr><tr><td>Ada</td><td>10</td></tr><tr><td>Grace</td><td>30</td></tr>';
    await act(async () => { handle!.refresh(); });
    expect(scoreHeader()).toHaveAttribute('aria-sort', 'descending');
    // With the checkbox column first, the name cell is the second cell.
    expect([...host.querySelectorAll<HTMLTableRowElement>('tbody tr')].map((tr) => tr.cells[1]?.textContent)).toEqual(['Grace', 'Linus', 'Ada']);
    // The selection (Ada) survived the refresh too.
    expect([...host.querySelectorAll('tbody tr')].map((tr) => tr.classList.contains('is-selected'))).toEqual([false, false, true]);
    await act(async () => { handle!(); });
    wrapper.remove();
  });
});

describe('isRowSelected stays separate from selection state', () => {
  it('uses isRowSelected only for the row highlight, not the checkbox or header state', () => {
    const { container } = render(
      <DataTable
        columns={[{ key: 'name', header: 'Name' }]}
        rows={[{ id: 1, name: 'Ada' }, { id: 2, name: 'Grace' }]}
        selectable
        isRowSelected={(row) => row.id === 2}
      />,
    );
    const rows = container.querySelectorAll('tbody tr');
    expect(rows[0]).not.toHaveClass('is-selected');
    expect(rows[1]).toHaveClass('is-selected');
    // External highlight does not tick the checkbox or the header select-all.
    const header = screen.getByRole('checkbox', { name: 'Select all' });
    expect(header).toHaveAttribute('aria-checked', 'false');
    const boxes = [...container.querySelectorAll<HTMLElement>('tbody [role="checkbox"]')];
    expect(boxes[1]).toHaveAttribute('aria-checked', 'false');
    // Selecting all ticks both rows and keeps the external highlight.
    fireEvent.click(header);
    expect(header).toHaveAttribute('aria-checked', 'true');
    expect([...container.querySelectorAll<HTMLElement>('tbody [role="checkbox"]')].every((b) => b.getAttribute('aria-checked') === 'true')).toBe(true);
  });
});

describe('dividers', () => {
  it('defaults to row dividers and exposes grid / none through classes and data attributes', () => {
    const { container, rerender } = render(
      <Table>
        <Table.Header><Table.Row><Table.Head>Name</Table.Head><Table.Head>Age</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>Ada</Table.Cell><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    const root = () => container.querySelector('.prism-table')!;
    expect(root()).toHaveAttribute('data-dividers', 'rows');

    rerender(
      <Table dividers="grid">
        <Table.Header><Table.Row><Table.Head>Name</Table.Head><Table.Head>Age</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>Ada</Table.Cell><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    expect(root()).toHaveAttribute('data-dividers', 'grid');

    rerender(
      <Table dividers="none">
        <Table.Header><Table.Row><Table.Head>Name</Table.Head><Table.Head>Age</Table.Head></Table.Row></Table.Header>
        <Table.Body><Table.Row><Table.Cell>Ada</Table.Cell><Table.Cell>36</Table.Cell></Table.Row></Table.Body>
      </Table>,
    );
    expect(root()).toHaveAttribute('data-dividers', 'none');
  });

  it('DataTable forwards dividers, and mountTable accepts it in options', async () => {
    const { container } = render(
      <DataTable columns={[{ key: 'name', header: 'Name' }]} rows={[{ id: 1, name: 'Ada' }]} dividers="grid" />,
    );
    expect(container.querySelector('.prism-table')).toHaveAttribute('data-dividers', 'grid');

    const host = document.createElement('div');
    document.body.append(host);
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    let unmount: (() => void) | undefined;
    await act(async () => {
      unmount = mountTable(host, {
        columns: [{ key: 'name', header: 'Name' }],
        rows: [{ id: 1, name: 'Ada' }],
        dividers: 'none',
      });
    });
    expect(host.querySelector('.prism-table')).toHaveAttribute('data-dividers', 'none');
    await act(async () => { unmount?.(); });
    host.remove();
  });

  it('grid dividers are actually painted between cells in the browser stylesheet', () => {
    // The stylesheet is compiled into dist/styles.css; inspect the rule text so
    // a future selector refactor cannot silently drop the vertical border.
    const css = readFileSync(resolve(process.cwd(), 'dist/styles.css'), 'utf8');
    expect(css).toMatch(/data-dividers='grid'\][^{]*\{[^}]*border-right:\s*1px solid/);
    expect(css).toMatch(/data-dividers='none'\][^{]*\{[^}]*border-bottom:\s*0/);
  });
});
