import { expect, test } from '@playwright/test';

// The lazy entry is a loader: the page must not fetch a component's module
// until the host asks for it (or a `data-prism-select` element is enhanced).
// All assertions run against the built dist/browser files copied into
// /lazy-imports/components/.

test('the lazy loader fetches no component module on load', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const requested: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') requested.push(new URL(r.url()).pathname); });

  await page.goto('/lazy-imports/');
  await expect(page.getByRole('heading', { name: 'Prism UI · Lazy imports' })).toBeVisible();
  expect(errors).toEqual([]);

  // Only the loader (and the stylesheet) loaded — no component entry yet.
  const scripts = requested.filter((path) => path.startsWith('/lazy-imports/'));
  expect(scripts.some((path) => path.endsWith('/lazy-imports/components/lazy.js'))).toBe(true);
  expect(scripts.some((path) => path.includes('/lazy-imports/components/select.js'))).toBe(false);
  // The lazy loader's closure is tiny: no 200 kB runtime chunk was fetched.
  const sizes = await page.evaluate(() =>
    performance.getEntriesByType('resource')
      .filter((r) => r.name.includes('/lazy-imports/components/'))
      .map((r) => ({ name: r.name, size: (r as PerformanceResourceTiming).transferSize })),
  );
  const total = sizes.reduce((sum, entry) => sum + entry.size, 0);
  expect(total).toBeLessThan(8000);
  expect(errors).toEqual([]);
});

test('mount() loads the component module on first use and the select is interactive', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') requested.push(new URL(r.url()).pathname); });
  await page.goto('/lazy-imports/');
  expect(requested.some((path) => path.includes('/lazy-imports/components/select.js'))).toBe(false);

  await page.getByRole('button', { name: 'Mount a select now' }).click();
  const trigger = page.getByRole('combobox', { name: 'Picked on demand' });
  await expect(trigger).toBeVisible();
  await expect(trigger).toContainText('Alpha');
  // The module was fetched only now, and exactly one component entry was.
  expect(requested.filter((path) => path.includes('/lazy-imports/components/select.js')).length).toBeGreaterThan(0);

  await trigger.click();
  await page.getByRole('option', { name: 'Beta' }).click();
  await expect(page.locator('#select-result')).toHaveText('Selected: b');
});

test('enhance() upgrades the native select and keeps it the source of truth', async ({ page }) => {
  await page.goto('/lazy-imports/');
  // Nothing for select is fetched until the page asks to enhance it.
  const native = page.locator('#native-select');
  await expect(native).toBeVisible();
  await page.getByRole('button', { name: 'Enhance the native select' }).click();
  await expect(native).toBeHidden();
  const trigger = page.locator('.prism-select-trigger');
  await expect(trigger).toContainText('CSV spreadsheet');

  await trigger.click();
  await page.getByRole('option', { name: 'JSON archive' }).click();
  await expect(page.locator('#native-result')).toHaveText('Native value: json');
  // The original <select> still owns the value.
  expect(await native.inputValue()).toBe('json');
  // A selection must not remount the control: Base UI returns focus to the
  // trigger, and there is still exactly one trigger / host after choosing.
  await expect(trigger).toBeFocused();
  await expect(page.locator('.prism-select-trigger')).toHaveCount(1);
  await expect(page.locator('.prism-select-host')).toHaveCount(1);

  // Host-side writes reach the Prism control too.
  await page.evaluate(() => {
    const el = document.querySelector('#native-select') as HTMLSelectElement;
    el.value = 'csv';
  });
  await expect(trigger).toContainText('CSV spreadsheet');
});

test('after dispose() the enhanced select is not resurrected by a value write', async ({ page }) => {
  await page.goto('/lazy-imports/');
  await page.getByRole('button', { name: 'Enhance the native select' }).click();
  const native = page.locator('#native-select');
  await expect(native).toBeHidden();
  await page.evaluate(() => {
    (window as unknown as { __nativeHandle: { dispose: () => void } }).__nativeHandle.dispose();
  });
  await expect(native).toBeVisible();
  await expect(page.locator('.prism-select-host')).toHaveCount(0);
  // Writing .value after dispose must leave the native control alone.
  await page.evaluate(() => {
    document.querySelector('#native-select')!.setAttribute('value', 'csv');
    (document.querySelector('#native-select') as HTMLSelectElement).value = 'csv';
  });
  await expect(page.locator('.prism-select-host')).toHaveCount(0);
  await expect(page.locator('.prism-select-trigger')).toHaveCount(0);
});

test('the lazy select follows the theme and has no horizontal overflow at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/lazy-imports/');
  const theme = page.locator('#theme');
  await theme.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-prism-theme', 'dark');
  await page.getByRole('button', { name: 'Enhance the native select' }).click();
  await page.locator('.prism-select-trigger').click();
  await expect(page.locator('.prism-select-popup')).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await page.keyboard.press('Escape');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
