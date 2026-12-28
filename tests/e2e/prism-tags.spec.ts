import { expect, test } from '@playwright/test';

// A pure static page (no bundler) loads the flat prebundled browser ESM via a
// plain <script type="module">. It registers the light-DOM tag shell and also
// calls mountSelect directly.

test('the static page loads prebundled modules with no bare imports and renders the tag shell', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const requests: string[] = [];
  page.on('request', (r) => { if (r.resourceType() === 'script') requests.push(new URL(r.url()).pathname); });

  await page.goto('/prism-tags/');
  await expect(page.getByRole('combobox', { name: 'Export format' })).toBeVisible();
  await expect(page.locator('prism-x-tabs')).toContainText('Workspace summary');
  expect(errors).toEqual([]);

  // Every script is served from the flat components directory, no chunks/ folder.
  const componentScripts = requests.filter((path) => path.startsWith('/prism-tags/components/'));
  expect(componentScripts.length).toBeGreaterThan(0);
  expect(componentScripts.every((path) => /^\/prism-tags\/components\/([A-Za-z0-9_-]+\.js)$/.test(path))).toBe(true);
  const indexHtml = await page.content();
  expect(indexHtml).not.toMatch(/from\s*["']react["']/);
});

test('light DOM prism-x-select dispatches prism-change and follows the theme', async ({ page }) => {
  await page.goto('/prism-tags/');
  const select = page.locator('prism-x-select');
  const trigger = select.getByRole('combobox', { name: 'Export format' });
  await expect(trigger).toContainText('CSV spreadsheet');
  await trigger.click();
  await page.getByRole('option', { name: 'JSON archive' }).click();
  await expect(page.locator('#select-result')).toHaveText('Selected: json');

  // Theme switch changes the popup surface.
  const theme = page.locator('#theme');
  await theme.selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-prism-theme', 'dark');
  await trigger.click();
  const popup = page.locator('.prism-select-popup');
  await expect(popup).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await page.keyboard.press('Escape');
  await theme.selectOption('prism');
  await trigger.click();
  await expect(popup).toHaveCSS('background-color', /^rgba\(30, 37, 84, 0\.88\)$/);
  await page.keyboard.press('Escape');
});

test('prism-x-panel renders its attributes and re-renders when an observed attribute changes', async ({ page }) => {
  await page.goto('/prism-tags/');
  const tag = page.locator('prism-x-panel');
  const panel = tag.locator('.prism-panel');
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute('data-variant', 'accent');
  await expect(panel).toHaveAttribute('data-size', 'sm');
  await expect(tag.locator('.prism-panel__title')).toHaveText('Schedule');
  await expect(tag.locator('.prism-panel__description')).toHaveText('Next events at a glance.');
  await expect(tag.locator('.prism-panel__actions')).toHaveText('Today');
  await expect(tag.locator('.prism-panel__body')).toHaveText('No events left today.');
  await expect(tag.locator('.prism-panel__footer')).toHaveText('Open');

  await page.evaluate(() => {
    document.querySelector('prism-x-panel')!.setAttribute('title', 'Updated schedule');
  });
  await expect(tag.locator('.prism-panel__title')).toHaveText('Updated schedule');
});

test('prism-x-tabs, prism-x-toggle and prism-x-slider are interactive through properties and events', async ({ page }) => {
  await page.goto('/prism-tags/');
  const tabs = page.locator('prism-x-tabs');
  await tabs.getByRole('tab', { name: 'Activity' }).click();
  await expect(page.locator('#tabs-result')).toHaveText('Tab: activity');
  await expect(tabs).toContainText('No recent changes.');

  const toggle = page.locator('prism-x-toggle');
  await toggle.getByRole('button', { name: 'Bold' }).click();
  await expect(page.locator('#controls-result')).toContainText('Toggle pressed: true');

  const slider = page.locator('prism-x-slider');
  const thumb = slider.getByRole('slider', { name: 'Volume' });
  await thumb.focus();
  await thumb.press('ArrowRight');
  await expect(page.locator('#controls-result')).toContainText('Slider: 45');

  // Property assignment also receives the callback.
  await page.evaluate(() => {
    const el = document.querySelector('prism-x-toggle') as HTMLElement & { onPressedChange?: (v: boolean) => void };
    (window as unknown as { toggles: boolean[] }).toggles = [];
    el.onPressedChange = (value: boolean) => { (window as unknown as { toggles: boolean[] }).toggles.push(value); };
  });
  await toggle.getByRole('button', { name: 'Bold' }).click();
  expect(await page.evaluate(() => (window as unknown as { toggles: boolean[] }).toggles)).toEqual([false]);
});

test('mountSelect in the static module script works without React in the page', async ({ page }) => {
  await page.goto('/prism-tags/');
  const mount = page.locator('#mount-select');
  const trigger = mount.getByRole('combobox', { name: 'Mount select' });
  await expect(trigger).toContainText('Alpha');
  await trigger.click();
  await page.getByRole('option', { name: 'Beta' }).click();
  await expect(page.locator('#mount-select-result')).toHaveText('Mounted select: b');
  // The page never defines a global React.
  expect(await page.evaluate(() => typeof (window as { React?: unknown }).React)).toBe('undefined');
});

test('the page loads with 320px viewport without horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/prism-tags/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
