import { expect, test } from '@playwright/test';

test('browser entries load independently and reuse one runtime and stylesheet', async ({ page }) => {
  for (const part of ['button', 'dialog', 'both']) {
    await page.goto(`/browser/?part=${part}`);
    await expect(page.getByRole('button', { name: 'Save' })).toHaveCount(part === 'dialog' ? 0 : 1);
    await expect(page.getByRole('button', { name: 'Open dialog' })).toHaveCount(part === 'button' ? 0 : 1);
    const paths = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname));
    expect(paths.filter((path) => path.includes('/components/chunks/'))).toHaveLength(1);
    expect(paths.filter((path) => path.endsWith('/styles.css'))).toHaveLength(1);
    expect(paths.includes('/browser/components/button.js')).toBe(part !== 'dialog');
    expect(paths.includes('/browser/components/dialog.js')).toBe(part !== 'button');
  }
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
