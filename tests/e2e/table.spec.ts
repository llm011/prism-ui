import { expect, test, type Page } from '@playwright/test';
import { box, contrastRatio, gotoMounts, gotoReact, section, THEMES, watchPageErrors } from './helpers.js';

// Table / DataTable: real browser interaction for the React catalog story, the
// React E2E harness and the prebundled browser mounts (mountTable / enhanceTable).

/** Polls a locator's text contents until they match (the DOM re-renders after state updates). */
const waitText = async (locator: ReturnType<Page['locator']>, expected: string[]) => {
  await expect.poll(async () => locator.allTextContents()).toEqual(expected);
};

test.describe('React catalog', () => {
  test('sorts by clicking the header, supports the keyboard and reports aria-sort', async ({ page }) => {
    await page.goto('/react-catalog/#table');
    const table = page.locator('#table .prism-table').first();
    const timeHeader = table.getByRole('columnheader', { name: 'Time' });
    await expect(timeHeader).toHaveAttribute('aria-sort', 'ascending');
    const button = timeHeader.getByRole('button');
    // Keyboard activation: focus the header button and press Enter. The demo is
    // uncontrolled here, so each press cycles asc → desc → none → asc.
    await button.focus();
    await expect(button).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(timeHeader).toHaveAttribute('aria-sort', 'descending');
    await page.keyboard.press('Enter');
    await expect(timeHeader).toHaveAttribute('aria-sort', 'none');
    await page.keyboard.press('Enter');
    await expect(timeHeader).toHaveAttribute('aria-sort', 'ascending');

    // DataTable in the same section: click the Channel header once.
    const dataTable = page.locator('#table .prism-table').nth(1);
    const channelHeader = dataTable.getByRole('columnheader', { name: 'Channel' });
    await channelHeader.getByRole('button').click();
    await expect(channelHeader).toHaveAttribute('aria-sort', 'ascending');
    // Rows sorted alphabetically: claude, gemini, openai, openai.
    const channelCells = () => dataTable.locator('tbody tr td:nth-child(2)');
    await waitText(channelCells(), ['claude', 'gemini', 'openai', 'openai']);
    await channelHeader.getByRole('button').click();
    await expect(channelHeader).toHaveAttribute('aria-sort', 'descending');
    await waitText(channelCells(), ['openai', 'openai', 'gemini', 'claude']);
  });

  test('selects rows with the header checkbox, including the indeterminate state', async ({ page }) => {
    await page.goto('/react-catalog/#table');
    const dataTable = page.locator('#table .prism-table').nth(1);
    const selectAll = dataTable.getByRole('checkbox', { name: 'Select all', exact: true });
    // The demo starts with row 2 selected → header is mixed.
    await expect(selectAll).toHaveAttribute('aria-checked', 'mixed');
    const rowBoxes = dataTable.getByRole('checkbox', { name: /^Select row \d+$/ });
    await rowBoxes.nth(0).click();
    await expect(dataTable.locator('tbody tr').nth(0)).toHaveClass(/is-selected/);
    await selectAll.click();
    await expect(selectAll).toHaveAttribute('aria-checked', 'true');
    await expect(dataTable.locator('tbody tr.is-selected')).toHaveCount(4);
    await selectAll.click();
    await expect(selectAll).toHaveAttribute('aria-checked', 'false');
    await expect(dataTable.locator('tbody tr.is-selected')).toHaveCount(0);
  });

  test('compact rows measure ≤ 32px and stay readable', async ({ page }) => {
    await page.goto('/react-catalog/#table');
    const compact = page.locator('#table .prism-table[data-size="compact"]').first();
    await expect(compact).toBeVisible();
    const rowBox = await box(compact.locator('tbody tr').first());
    expect(rowBox.height).toBeLessThanOrEqual(32);
    expect(rowBox.height).toBeGreaterThanOrEqual(24);
    // A full 24-row log table renders 20+ rows in one viewport.
    const log = page.locator('#table .prism-table[data-size="compact"]').nth(1);
    expect(await log.locator('tbody tr').count()).toBeGreaterThanOrEqual(20);
    const logRow = await box(log.locator('tbody tr').first());
    expect(logRow.height).toBeLessThanOrEqual(32);
  });

  test('scrolls horizontally inside its own container without overflowing the stage', async ({ page }) => {
    await page.setViewportSize({ width: 420, height: 720 });
    await page.goto('/react-catalog/#table');
    const scroller = page.locator('#table .prism-table__scroll').first();
    // Narrow viewport + long cell content → the scroller scrolls, the page does not.
    const overflow = await page.locator('#table .demo__stage').evaluate((stage) => stage.scrollWidth > stage.clientWidth + 1);
    expect(overflow).toBe(false);
    const scrollable = await scroller.evaluate((el) => getComputedStyle(el).overflowX);
    expect(['auto', 'scroll']).toContain(scrollable);
    // The table stays inside the document width.
    const docOverflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    expect(docOverflow).toBe(false);
  });

  test('sticky header stays pinned when the table scrolls', async ({ page }) => {
    await page.goto('/react-catalog/#table');
    const log = page.locator('#table .prism-table[data-size="compact"]').nth(1);
    // Give the scroller a bounded height so it scrolls vertically.
    await log.locator('.prism-table__scroll').evaluate((el) => { (el as HTMLElement).style.maxHeight = '160px'; });
    const header = log.locator('thead th').first();
    const before = await box(header);
    await log.locator('.prism-table__scroll').evaluate((el) => { el.scrollTop = 120; });
    const after = await box(header);
    expect(Math.abs(after.y - before.y)).toBeLessThan(2);
    expect(await log.locator('.prism-table__scroll').evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test('cell dividers toggle between rows, grid and none while painting real borders', async ({ page }) => {
    await page.goto('/react-catalog/#table');
    const table = page.locator('#table .prism-table').first();
    const group = page.locator('#table .demo__row').first();
    const bodyRow = table.locator('tbody tr').first();
    const firstCell = bodyRow.locator('td').first();
    const secondCell = bodyRow.locator('td').nth(1);
    const cellBorder = (locator: ReturnType<Page['locator']>) => locator.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { rightWidth: cs.borderRightWidth, bottomColor: cs.borderBottomColor, rightColor: cs.borderRightColor, bottomWidth: cs.borderBottomWidth };
    });

    // Default: horizontal row rules only.
    await expect(table).toHaveAttribute('data-dividers', 'rows');
    expect((await cellBorder(firstCell)).rightWidth).toBe('0px');
    expect((await cellBorder(firstCell)).bottomWidth).toBe('1px');
    expect((await cellBorder(firstCell)).bottomColor).not.toBe('rgba(0, 0, 0, 0)');

    // Grid: vertical rules between cells plus row rules.
    await group.getByRole('button', { name: 'Grid dividers' }).click();
    await expect(table).toHaveAttribute('data-dividers', 'grid');
    expect((await cellBorder(firstCell)).rightWidth).toBe('1px');
    expect((await cellBorder(secondCell)).rightWidth).toBe('1px');
    expect((await cellBorder(bodyRow.locator('td').last())).rightWidth).toBe('0px');
    expect((await cellBorder(firstCell)).bottomWidth).toBe('1px');
    expect((await cellBorder(table.locator('thead th').first())).rightWidth).toBe('1px');

    // None: the body rules disappear, the sticky header keeps its bottom rule.
    await group.getByRole('button', { name: 'No dividers' }).click();
    await expect(table).toHaveAttribute('data-dividers', 'none');
    expect((await cellBorder(firstCell)).rightWidth).toBe('0px');
    expect((await cellBorder(firstCell)).bottomWidth).toBe('0px');
    expect((await cellBorder(table.locator('thead th').first())).bottomWidth).toBe('1px');
  });
});

test.describe('React harness', () => {
  test('controlled sort and selection report back to the owner', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page);
    const host = section(page, 'table');
    const dataTable = host.locator('.prism-table').nth(1);
    await dataTable.getByRole('columnheader', { name: 'Requests' }).getByRole('button').click();
    await expect(dataTable.getByRole('columnheader', { name: 'Requests' })).toHaveAttribute('aria-sort', 'ascending');
    await expect(host).toContainText('sort: requests asc');
    // Requests ascending: gemini 7, openai 12, claude 30.
    await waitText(dataTable.locator('tbody tr td:nth-child(3)'), ['7', '12', '30']);
    await dataTable.getByRole('checkbox', { name: 'Select row 1', exact: true }).click();
    await expect(host).toContainText('Table selected: openai');
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
});

for (const theme of THEMES) {
  test(`mountTable is interactive and readable in the ${theme} theme`, async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoMounts(page, theme);
    const host = section(page, 'table');
    const table = host.locator('#table .prism-table');
    await expect(table).toBeVisible();
    await expect(table.locator('.prism-badge').first()).toHaveAttribute('data-variant', 'success');
    // Text contrast inside the table body: the cell is transparent, so pick the
    // nearest opaque ancestor (the table's glass layer over surface-app) as the
    // backdrop. In light/dark this is the opaque surface-1; in the glass themes
    // the translucent table surface resolves over its own opaque surface-1.
    const backdrop = await table.locator('tbody td').first().evaluate((el) => {
      let node: HTMLElement | null = el as HTMLElement;
      while (node) {
        const value = getComputedStyle(node).backgroundColor;
        const alpha = value.match(/[\d.]+/g)?.map(Number)[3] ?? 1;
        if (alpha >= 1 && value !== 'rgba(0, 0, 0, 0)' && value !== 'transparent') return value;
        node = node.parentElement;
      }
      return 'rgb(255, 255, 255)';
    });
    const bodyContrast = await contrastRatio(table.locator('tbody td').first(), backdrop);
    expect(bodyContrast).toBeGreaterThanOrEqual(4.5);

    // Sort via the header button in a real browser.
    const requestsHeader = table.getByRole('columnheader', { name: 'Requests' });
    await requestsHeader.getByRole('button').click();
    await expect(requestsHeader).toHaveAttribute('aria-sort', 'ascending');
    await waitText(table.locator('tbody tr td:nth-child(2)'), ['gemini', 'openai', 'claude']);
    await requestsHeader.getByRole('button').click();
    await expect(requestsHeader).toHaveAttribute('aria-sort', 'descending');
    await waitText(table.locator('tbody tr td:nth-child(2)'), ['claude', 'openai', 'gemini']);

    // Selection.
    const rowBox = table.locator('tbody tr').first().locator('.prism-checkbox-root');
    await rowBox.click();
    await expect(table.locator('tbody tr').first()).toHaveClass(/is-selected/);
    await expect(table.getByRole('checkbox', { name: 'Select all', exact: true })).toHaveAttribute('aria-checked', 'mixed');

    // Compact rows measure ≤ 32px in every theme.
    const compact = host.locator('#table-compact .prism-table');
    const compactRow = await box(compact.locator('tbody tr').first());
    expect(compactRow.height).toBeLessThanOrEqual(32);
    expect(compactRow.height).toBeGreaterThanOrEqual(24);

    // Dividers: the browser mount passes `dividers` through and paints the grid.
    const dividers = host.locator('#table-dividers .prism-table');
    await expect(dividers).toHaveAttribute('data-dividers', 'grid');
    const gridCell = dividers.locator('tbody tr').first().locator('td').first();
    expect(await gridCell.evaluate((el) => getComputedStyle(el).borderRightWidth)).toBe('1px');

    // Empty state.
    await expect(host.locator('#table-empty .prism-table')).toContainText('No requests yet.');
    // The native source table is hidden while enhanced, and its Prism replacement is visible.
    await expect(host.locator('#table-source')).toBeHidden();
    await expect(host.locator('.prism-table-host .prism-table')).toBeVisible();
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
}

test.describe('browser mounts', () => {
  test('mountTable update() pushes rows without remounting and keeps the sort', async ({ page }) => {
    await gotoMounts(page, 'dark');
    const table = section(page, 'table').locator('#table .prism-table');
    const requestsHeader = table.getByRole('columnheader', { name: 'Requests' });
    await requestsHeader.getByRole('button').click();
    await expect(requestsHeader).toHaveAttribute('aria-sort', 'ascending');
    await section(page, 'table').locator('#table-update').click();
    await expect(table.locator('.prism-table__caption')).toHaveText('Request log (updated)');
    // The existing descending/ascending sort survives the update.
    await expect(requestsHeader).toHaveAttribute('aria-sort', 'ascending');
    await waitText(table.locator('tbody tr td:nth-child(2)'), ['gemini', 'openai', 'claude']);
    await expect(section(page, 'table').locator('#table-out')).toContainText('Sort: requests asc');
  });

  test('enhanceTable hides the source table, refreshes on innerHTML rewrite and restores on destroy', async ({ page }) => {
    await gotoMounts(page, 'light');
    const result = await page.evaluate(async () => {
      const w = window as unknown as {
        __tableEnhance: { (): void; refresh(): void; setRows(rows: Array<Record<string, unknown>>): void; host: HTMLElement; rows(): unknown[] };
        __tableSource: HTMLTableElement;
      };
      const handle = w.__tableEnhance;
      const source = w.__tableSource;
      const host = handle.host;
      // Wait for the enhanced React tree to paint before reading it.
      for (let i = 0; i < 60 && host.querySelectorAll('tbody tr').length < 2; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
      const before = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
      // Simulate buddy-proxy rewriting the table via innerHTML.
      source.querySelector('tbody')!.innerHTML = '<tr><td>gemini</td><td>7</td><td>warn</td></tr>';
      handle.refresh();
      for (let i = 0; i < 60 && host.querySelectorAll('tbody tr').length !== 1; i += 1) await new Promise((resolve) => setTimeout(resolve, 10));
      const after = [...host.querySelectorAll('tbody tr')].map((tr) => tr.querySelector('td')?.textContent ?? '');
      const hidden = source.hidden;
      handle();
      await new Promise((resolve) => setTimeout(resolve, 60));
      return { before, after, hidden, restored: !source.hidden, hostGone: !host.isConnected };
    });
    expect(result.before).toEqual(['openai', 'claude']);
    expect(result.after).toEqual(['gemini']);
    expect(result.hidden).toBe(true);
    expect(result.restored).toBe(true);
    expect(result.hostGone).toBe(true);
  });
});

test('browser-parity page includes the mounted table', async ({ page }) => {
  await page.goto('/browser-parity/');
  const table = page.locator('#table .prism-table');
  await expect(table).toBeVisible();
  await expect(page.locator('text=Request log')).toBeVisible();
  await expect(table.locator('.prism-badge').first()).toHaveAttribute('data-variant', 'success');
  await table.getByRole('columnheader', { name: 'Requests' }).getByRole('button').click();
  await expect(page.locator('#table-result')).toHaveText('Sort: requests asc');
});

test('horizontally overflowing table without max-height chains vertical wheel scroll to its parent', async ({ page }) => {
  await page.setViewportSize({ width: 480, height: 600 });
  await page.goto('/react-catalog/#table');
  const scroll = page.locator('#table .prism-table__scroll').first();
  await expect(scroll).toBeVisible();

  await expect(scroll).toHaveCSS('overscroll-behavior-x', 'contain');
  await expect(scroll).toHaveCSS('overscroll-behavior-y', 'auto');

  // Wrap the table inside a dedicated vertical scroller while forcing
  // horizontal overflow with no max-height on .prism-table__scroll.
  const box = await page.evaluate(() => {
    const scroller = document.querySelector<HTMLElement>('#table .prism-table__scroll');
    const tableEl = scroller?.closest<HTMLElement>('.prism-table');
    if (!scroller || !tableEl) throw new Error('missing table scroll container');
    scroller.style.setProperty('--prism-table-max-height', 'none');
    scroller.style.maxHeight = 'none';
    const inner = scroller.querySelector<HTMLElement>('table');
    if (inner) inner.style.minWidth = '1200px';

    const outer = document.createElement('div');
    outer.id = 'wheel-parent-test';
    outer.style.cssText = 'position:fixed;inset:0;height:360px;width:360px;overflow-y:auto;z-index:9999;background:var(--prism-surface-app);';
    const filler = document.createElement('div');
    filler.style.height = '1200px';
    outer.append(tableEl, filler);
    document.body.append(outer);
    const rect = scroller.getBoundingClientRect();
    return {
      overflowsX: scroller.scrollWidth > scroller.clientWidth,
      x: rect.left + rect.width / 2,
      y: rect.top + Math.min(rect.height / 2, 120),
    };
  });

  expect(box.overflowsX).toBe(true);
  await page.mouse.move(box.x, box.y);
  await page.mouse.wheel(0, 300);
  await expect.poll(() =>
    page.evaluate(() => document.getElementById('wheel-parent-test')?.scrollTop ?? 0),
  ).toBeGreaterThan(0);
});
