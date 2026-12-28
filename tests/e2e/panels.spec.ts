import { expect, test } from '@playwright/test';
import { THEMES } from './helpers.js';

// The /panels/ page composes dashboard panels three ways: plain `.prism-panel*`
// classes in static HTML, `mountPanel` from the flat prebundled ESM, and the
// `<prism-x-panel>` light tag shell. It loads dist/styles.css and dist/browser
// verbatim, the same way a host such as personal-dashboard consumes them.

test('the panels page renders every composition without page errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/panels/');

  await expect(page.getByRole('heading', { name: 'Prism UI · Panels' })).toBeVisible();
  // Six top-level panels plus the inset panel nested inside the inbox panel.
  await expect(page.locator('#class-panels .prism-panel')).toHaveCount(7);
  await expect(page.locator('#mounted-panels .prism-panel')).toHaveCount(3);
  const tagPanel = page.locator('prism-x-panel').first();
  await expect(tagPanel.locator('.prism-panel')).toBeVisible();
  await expect(tagPanel.locator('.prism-panel__title')).toHaveText('Tag panel');
  await expect(tagPanel.locator('.prism-panel__actions')).toHaveText('Sync');
  expect(errors).toEqual([]);
});

test('variants, sizes and interactive state are reflected in attributes and computed style', async ({ page }) => {
  await page.goto('/panels/');

  const schedule = page.locator('#class-panels [data-variant="default"]').first();
  await expect(schedule).toHaveAttribute('data-size', 'md');
  await expect(schedule.locator('.prism-panel__title')).toContainText('Schedule');
  await expect(schedule.locator('.prism-panel__footer')).toBeVisible();

  const accent = page.locator('#class-panels [data-variant="accent"]').first();
  await expect(accent).toHaveClass(/prism-edge/);
  // The accent frame is the masked pseudo-element; the border itself is
  // transparent so the gradient ring is what the eye sees.
  await expect(accent).toHaveCSS('border-top-color', 'rgba(0, 0, 0, 0)');
  const pseudo = await accent.evaluate((el) => getComputedStyle(el, '::before').content);
  expect(pseudo).not.toBe('none');

  const inset = page.locator('#class-panels [data-variant="inset"]').first();
  await expect(inset).toHaveCSS('box-shadow', 'none');

  // Size changes the padding and the title scale.
  const small = page.locator('#class-panels [data-size="sm"]').first();
  const medium = schedule;
  const smallPad = await small.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
  const mediumPad = await medium.evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
  expect(smallPad).toBeLessThan(mediumPad);

  // Interactive panels lift their border and shadow on hover.
  const interactivePanel = page.locator('#class-panels [data-interactive]').first();
  const borderBefore = await interactivePanel.evaluate((el) => getComputedStyle(el).borderTopColor);
  const shadowBefore = await interactivePanel.evaluate((el) => getComputedStyle(el).boxShadow);
  await interactivePanel.hover();
  await expect.poll(async () => interactivePanel.evaluate((el) => getComputedStyle(el).borderTopColor)).not.toBe(borderBefore);
  await expect.poll(async () => interactivePanel.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(shadowBefore);
});

test('mountPanel renders options into its container', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto('/panels/');

  const mounted = page.locator('#mounted-panel-default');
  await expect(mounted.locator('.prism-panel')).toBeVisible();
  await expect(mounted.locator('.prism-panel__title')).toHaveText('Mounted panel');
  await expect(mounted.locator('.prism-panel__description')).toHaveText('Plain mountPanel options.');
  await expect(mounted.locator('.prism-panel__actions')).toHaveText('Today');
  await expect(mounted.locator('.prism-panel__body')).toHaveText('Rendered into an application-owned container.');
  await expect(mounted.locator('.prism-panel__footer')).toHaveText('Open');

  const accent = page.locator('#mounted-panel-accent .prism-panel');
  await expect(accent).toHaveAttribute('data-variant', 'accent');
  const inset = page.locator('#mounted-panel-inset .prism-panel');
  await expect(inset).toHaveAttribute('data-variant', 'inset');
  await expect(inset).toHaveAttribute('data-size', 'sm');
  expect(errors).toEqual([]);
});

test('panels keep readable surfaces over every theme', async ({ page }) => {
  await page.goto('/panels/');
  for (const theme of THEMES) {
    await page.locator(`[data-theme="${theme}"]`).click();
    await expect(page.locator('html')).toHaveAttribute('data-prism-theme', theme);
    const panel = page.locator('#class-panels .prism-panel').first();
    const bg = await panel.evaluate((el) => getComputedStyle(el).backgroundColor);
    const fg = await panel.evaluate((el) => getComputedStyle(el).color);
    expect(bg).not.toBe(fg);
    expect(bg).not.toBe('rgba(0, 0, 0, 0)');
    // The title ink never equals the panel surface.
    const title = panel.locator('.prism-panel__title');
    expect(await title.evaluate((el) => getComputedStyle(el).color)).toBe(fg);
  }
});

test('the panels page has no horizontal overflow at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/panels/');
  await expect(page.locator('#class-panels .prism-panel').first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
