import { expect, test } from '@playwright/test';

// The new overlay/floating components use the same portal theme mechanism as
// Select and Dropdown Menu: the popup carries `data-prism-theme` so its surface
// and ink resolve inside the portal. These tests pin readable, non-transparent
// surfaces in each theme and the core interactions.

const SURFACE = {
  Light: 'rgb(255, 255, 255)',
  Dark: 'rgb(33, 30, 26)',
} as const;

test('Popover opens in every theme with a readable popup surface', async ({ page }) => {
  await page.goto('/react-catalog/#popover');
  const trigger = page.locator('#popover').getByRole('button', { name: 'Show popover' }).first();
  const popup = page.locator('.prism-popover');

  for (const [theme, expected] of [['Light', SURFACE.Light], ['Dark', SURFACE.Dark]] as const) {
    await page.getByRole('button', { name: theme, exact: true }).click();
    await trigger.click();
    await expect(popup).toBeVisible();
    await expect(popup).toHaveCSS('background-color', expected);
    const color = await popup.evaluate((el) => getComputedStyle(el).color);
    expect(color).not.toBe('rgba(0, 0, 0, 0)');
    await page.keyboard.press('Escape');
    await expect(popup).not.toBeVisible();
  }

  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  await trigger.click();
  await expect(popup).toBeVisible();
  // Prism uses translucent glass over the aurora; still opaque enough to read.
  const prismBg = await popup.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(prismBg).toMatch(/^rgba\(18, 38, 52, 0\.86\)$/);
  const prismText = await popup.evaluate((el) => getComputedStyle(el).color);
  expect(prismText).toBe('rgb(232, 243, 248)');
  await page.keyboard.press('Escape');
});

test('Alert Dialog opens, names itself and closes from its action', async ({ page }) => {
  await page.goto('/react-catalog/#alert-dialog');
  const section = page.locator('#alert-dialog');
  await section.getByRole('button', { name: 'Delete workspace' }).click();
  const dialog = page.getByRole('alertdialog', { name: 'Delete workspace?' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAccessibleDescription('This removes the sample workspace. It cannot be undone.');
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(section.getByRole('button', { name: 'Delete workspace' })).toBeFocused();
});

test('Radio Group, Slider, Toggle and Toggle Group respond to pointer and keyboard', async ({ page }) => {
  await page.goto('/react-catalog/#radio-group');
  const json = page.getByRole('radio', { name: 'JSON archive' });
  await json.click();
  await expect(json).toBeChecked();
  await expect(page.locator('#radio-group p')).toHaveText('Selected: json');

  const slider = page.getByRole('slider', { name: 'Volume' });
  await slider.focus();
  await slider.press('ArrowRight');
  await expect(page.locator('#slider p')).toHaveText('Volume: 41');

  const bold = page.locator('#toggle').getByRole('button', { name: 'Bold' });
  await bold.click();
  await expect(bold).toHaveAttribute('aria-pressed', 'true');
  await expect(bold).toHaveAttribute('data-pressed', '');
  await expect(page.locator('#toggle p')).toHaveText('Bold: on');

  const grid = page.locator('#toggle-group').getByRole('button', { name: 'Grid' });
  await grid.click();
  await expect(grid).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#toggle-group p')).toHaveText('Views: list, grid');
});

test('styled display components keep readable ink in the prism theme', async ({ page }) => {
  await page.goto('/react-catalog/#alert');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  const alert = page.locator('#alert .prism-alert').first();
  await expect(alert).toBeVisible();
  const bg = await alert.evaluate((el) => getComputedStyle(el).backgroundColor);
  const color = await alert.evaluate((el) => getComputedStyle(el).color);
  expect(bg).not.toBe(color);
  await expect(page.locator('#card .prism-card')).toBeVisible();
  await expect(page.locator('#badge .prism-badge').first()).toBeVisible();
  await expect(page.locator('#spinner .prism-spinner').first()).toBeVisible();
  await expect(page.locator('#kbd .prism-kbd').first()).toBeVisible();
  await expect(page.locator('#separator .prism-separator').first()).toBeVisible();
});
