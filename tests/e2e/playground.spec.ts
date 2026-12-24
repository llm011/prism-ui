import { expect, test } from '@playwright/test';

test('desktop keeps the sidebar in place while both panes can reach their bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 400 });
  await page.goto('/react-catalog/');
  const nav = page.getByRole('navigation', { name: 'Components' });
  const main = page.getByRole('main');
  const initial = await nav.boundingBox();
  await main.focus();
  await page.keyboard.press('PageDown');
  await expect.poll(() => main.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect(await nav.boundingBox()).toEqual(initial);
  expect(await nav.evaluate((el) => el.scrollTop)).toBe(0);
  const last = nav.getByRole('link', { name: 'Workspace' });
  await last.focus();
  await expect.poll(() => nav.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(last).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#workspace$/);
  await expect(last).toHaveAttribute('aria-current', 'location');
  await expect(page.getByRole('heading', { name: 'Workspace', exact: true })).toBeInViewport();
  expect(await nav.boundingBox()).toEqual(initial);
});

test('compact navigation stays in one row and its last link is keyboard reachable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 });
  await page.goto('/react-catalog/#select');
  const nav = page.getByRole('navigation', { name: 'Components' });
  const current = nav.getByRole('link', { name: 'Select' });
  await expect(current).toHaveAttribute('aria-current', 'location');
  const last = nav.getByRole('link', { name: 'Workspace' });
  await last.focus();
  await expect.poll(() => nav.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Workspace', exact: true })).toBeInViewport();
  await expect(nav).toBeInViewport();
  expect((await nav.boundingBox())!.height).toBeLessThan(60);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test('new controls preserve native and upstream interactions in both themes', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('textbox', { name: 'Notes' }).fill('A long draft for the workspace.');
  await expect(page.getByText('31 / 240 characters')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Managed source' })).toBeDisabled();
  const tooltip = page.getByRole('button', { name: 'Sync details' });
  await page.getByRole('textbox', { name: 'Notes' }).focus();
  await page.keyboard.press('Tab');
  await expect(tooltip).toBeFocused();
  await expect(page.getByRole('tooltip')).toContainText('queued locally');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).not.toBeVisible();
  const trigger = page.locator('#menu button[aria-haspopup=menu]');
  for (const [theme, color] of [['Light', 'rgb(255, 255, 255)'], ['Dark', 'rgb(33, 30, 26)']] as const) {
    await page.getByRole('button', { name: theme, exact: true }).click();
    await trigger.press('ArrowDown');
    const menu = page.getByRole('menu');
    await expect(menu).toHaveCSS('background-color', color);
    await expect(menu.getByRole('menuitem', { name: 'Delete locked workspace' })).toBeDisabled();
    await page.keyboard.press('Home');
    await expect(menu.getByRole('menuitem', { name: 'Duplicate draft' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: /Queue a summary/ })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).not.toBeVisible();
    await expect(trigger).toBeFocused();
    await expect(page.getByText('Summary queued.')).toBeVisible();
  }
});
