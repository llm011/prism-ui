import { expect, test } from '@playwright/test';

test('browser entries load independently and reuse flat shared chunks and one stylesheet', async ({ page }) => {
  const runtimeByPart: Record<string, string> = {};
  for (const part of ['button', 'dialog', 'both']) {
    await page.goto(`/browser/?part=${part}`);
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(part === 'dialog' ? 0 : 1);
    await expect(page.getByRole('button', { name: 'Open dialog' })).toHaveCount(part === 'button' ? 0 : 1);
    const paths = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname));
    const chunks = paths.filter((path) => path.includes('/components/prism-chunk-'));
    // Shared chunks live flat beside the entries, never in a subdirectory.
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks.every((path) => /^\/browser\/components\/prism-chunk-[A-Za-z0-9_-]+\.js$/.test(path))).toBe(true);
    expect(paths.filter((path) => path.endsWith('/styles.css'))).toHaveLength(1);
    expect(paths.includes('/browser/components/button.js')).toBe(part !== 'dialog');
    expect(paths.includes('/browser/components/dialog.js')).toBe(part !== 'button');
    // `part=both` (the default page) loads every mount; the part-scoped pages
    // never pull in the other entries' component files.
    if (part === 'button') {
      expect(paths).not.toContain('/browser/components/dialog.js');
      expect(paths).not.toContain('/browser/components/select.js');
      expect(paths).not.toContain('/browser/components/tabs.js');
    }
    if (part === 'dialog') {
      expect(paths).not.toContain('/browser/components/button.js');
      expect(paths).not.toContain('/browser/components/select.js');
      expect(paths).not.toContain('/browser/components/tabs.js');
    }
    // The React runtime is the largest chunk; it is loaded once per page.
    const sizes = await page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).map((r) => [new URL(r.name).pathname, r.encodedBodySize] as const));
    const runtime = sizes.filter(([path]) => path.includes('/components/prism-chunk-')).sort((a, b) => b[1] - a[1])[0]![0];
    runtimeByPart[part] = runtime;
  }
  expect(runtimeByPart.dialog).toBe(runtimeByPart.button);
  expect(runtimeByPart.both).toBe(runtimeByPart.button);
});

test('browser dialog respects system and explicit themes and restores focus on Escape', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/browser/');
  const theme = page.getByLabel('Theme');
  const trigger = page.locator('#dialog button');
  const panel = page.getByRole('dialog', { name: 'Review settings' });
  await trigger.click();
  await expect(panel).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    expect(await panel.evaluate((node) => node.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(panel).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await theme.selectOption('light');
  await trigger.click();
  await expect(panel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(trigger).toBeFocused();
  await theme.selectOption('dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await trigger.click();
  await expect(panel).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await page.keyboard.press('Escape');
  await theme.selectOption('system');
  await trigger.click();
  await expect(panel).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('catalog additions respond to keyboard and pointer', async ({ page }) => {
  await page.goto('/react-catalog/');
  const check = page.getByRole('checkbox', { name: 'Include archived items' });
  await check.focus();
  await page.keyboard.press('Space');
  await expect(check).toBeChecked();
  await page.getByRole('tab', { name: 'Overview' }).focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('tabpanel', { name: 'Activity' })).toBeVisible();
  await page.getByRole('button', { name: 'Details', exact: true }).click();
  await expect(page.getByText('Review the sample workspace settings.')).toBeVisible();
  await page.getByRole('button', { name: 'Advance import' }).click();
  await expect(page.getByRole('progressbar', { name: 'Sample import' })).toHaveAttribute('aria-valuenow', '55');
  await page.getByRole('button', { name: 'Compact spacing' }).click();
  await expect(page.locator('.workspace-sample')).toHaveAttribute('data-compact', 'true');
  await page.getByRole('textbox', { name: 'Message' }).fill('Local sample');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Local sample', { exact: true })).toBeVisible();
});

test('browser select and tabs mounts load independently and share the runtime chunk', async ({ page }) => {
  for (const part of ['select', 'tabs']) {
    await page.goto(`/browser/?part=${part}`);
    await expect(page.locator(part === 'select' ? '#select button' : '#tabs [role="tab"]').first()).toBeVisible();
    const paths = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname));
    const chunks = paths.filter((path) => path.includes('/components/prism-chunk-'));
    expect(chunks.length).toBeGreaterThanOrEqual(1);
    expect(chunks.every((path) => /^\/browser\/components\/prism-chunk-[A-Za-z0-9_-]+\.js$/.test(path))).toBe(true);
    expect(paths.includes(`/browser/components/${part}.js`)).toBe(true);
    // Neither entry pulls in the other components.
    for (const other of ['button', 'dialog', ...['select', 'tabs'].filter((p) => p !== part)]) {
      expect(paths).not.toContain(`/browser/components/${other}.js`);
    }
  }
  // The large React runtime chunk is the same file for select and tabs.
  const runtime = async () => {
    const list = await page.evaluate(() => (performance.getEntriesByType('resource') as PerformanceResourceTiming[])
      .map((r) => [new URL(r.name).pathname, r.encodedBodySize] as const));
    return list.filter(([path]) => path.includes('/components/prism-chunk-')).sort((a, b) => b[1] - a[1])[0]![0];
  };
  await page.goto('/browser/?part=select');
  await expect(page.locator('#select button')).toBeVisible();
  const selectRuntime = await runtime();
  await page.goto('/browser/?part=tabs');
  await expect(page.locator('#tabs [role="tab"]').first()).toBeVisible();
  expect(await runtime()).toBe(selectRuntime);
});

test('browser mountSelect selects an option and mountTabs switches tabs', async ({ page }) => {
  await page.goto('/browser/?part=select');
  const trigger = page.getByRole('combobox', { name: 'Export format' });
  await expect(trigger).toContainText('CSV spreadsheet');
  await trigger.click();
  await page.getByRole('option', { name: 'JSON archive' }).click();
  await expect(page.locator('#select-result')).toHaveText('Selected: json');
  await expect(trigger).toContainText('JSON archive');

  await page.goto('/browser/?part=tabs');
  const activity = page.getByRole('tab', { name: 'Activity' });
  await activity.click();
  await expect(page.locator('#tabs-result')).toHaveText('Tab: activity');
  await expect(page.getByRole('tabpanel', { name: 'Activity' })).toBeVisible();
});
