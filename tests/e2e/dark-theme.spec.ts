import { expect, test } from '@playwright/test';

// The charcoal-gold palette is the single dark theme. These tests pin its
// signature colours on overlays and controls, and the compatibility mapping
// for the retired "charcoal-gold" preference.

test('the theme menu exposes Light, Dark, Prism, Prism Light and System', async ({ page }) => {
  await page.goto('/react-catalog/');
  const group = page.getByRole('group', { name: 'Theme' });
  await expect(group.getByRole('button')).toHaveText(['Light', 'Dark', '棱镜', '日光棱镜', 'System']);
  await expect(page.getByRole('button', { name: '炭黑金', exact: true })).toHaveCount(0);
});

test('explicit Dark renders the charcoal-gold palette and keeps themed overlays on a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto('/react-catalog/');
  const dark = page.getByRole('button', { name: 'Dark', exact: true });
  const root = page.locator('#root > [data-prism-theme]');
  await expect(root).toHaveAttribute('data-prism-theme', 'light');
  await dark.click();
  await expect(dark).toHaveAttribute('aria-pressed', 'true');
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');
  await page.reload();
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');

  const primary = page.locator('#button').getByRole('button', { name: 'Primary', exact: true });
  await expect(primary).toHaveCSS('background-color', 'rgb(211, 170, 97)');
  await primary.hover();
  await expect(primary).toHaveCSS('background-color', 'rgb(229, 191, 123)');
  await page.keyboard.press('Tab');
  await primary.focus();
  await expect(primary).toHaveCSS('outline-color', 'rgb(219, 194, 127)');
  await primary.press('Enter');
  await expect(page.locator('#button')).toContainText('Clicked 1 times.');

  const select = page.getByRole('combobox', { name: 'Export format', exact: true });
  await select.click();
  const selectPopup = page.locator('.prism-select-popup');
  await expect(selectPopup).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await expect(page.getByRole('option', { name: 'CSV spreadsheet' })).toHaveCSS('background-color', 'rgb(56, 50, 44)');
  await page.getByRole('option', { name: 'JSON archive' }).click();
  await expect(select).toContainText('JSON archive');

  const menuTrigger = page.getByRole('button', { name: 'Workspace actions' });
  await menuTrigger.click();
  const menu = page.getByRole('menu');
  await expect(menu).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await page.getByRole('menuitem', { name: 'Duplicate draft' }).click();
  await expect(page.getByText('Draft duplicated.')).toBeVisible();

  const opener = page.getByRole('button', { name: 'Open dialog' });
  await opener.click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveCSS('background-color', 'rgb(33, 30, 26)');
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(opener).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('a legacy stored charcoal-gold preference maps to dark and keeps the gold palette', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/react-catalog/');
  await page.evaluate(() => window.localStorage.setItem('prism-ui.theme', 'charcoal-gold'));
  await page.reload();

  const root = page.locator('#root > [data-prism-theme]');
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');
  // The legacy value is canonicalised on read-back/persist.
  expect(await page.evaluate(() => window.localStorage.getItem('prism-ui.theme'))).toBe('dark');
  await expect(page.getByRole('button', { name: 'Dark', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.locator('#button').getByRole('button', { name: 'Primary', exact: true }),
  ).toHaveCSS('background-color', 'rgb(211, 170, 97)');
});

test('System follows the OS and uses the charcoal-gold palette in dark mode', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: 'System', exact: true }).click();
  const root = page.locator('#root > [data-prism-theme]');
  await expect(root).toHaveAttribute('data-prism-theme', 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');
  await expect(
    page.locator('#button').getByRole('button', { name: 'Primary', exact: true }),
  ).toHaveCSS('background-color', 'rgb(211, 170, 97)');
});
