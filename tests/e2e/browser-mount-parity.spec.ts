import { expect, test } from '@playwright/test';

// Exercises the mount* functions added for parity with the 27 React components.
// The page at /browser-parity/ calls each mount directly from the flat
// prebundled browser ESM, so these tests cover real browser interaction with
// no host framework.

test('browser mounts render without page errors and stay independent of each other', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

  await page.goto('/browser-parity/');
  await expect(page.getByRole('button', { name: 'Workspace actions' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sync details' })).toBeVisible();
  await expect(page.getByRole('checkbox', { name: 'Include archived items' })).toBeVisible();
  await expect(page.locator('.prism-badge').filter({ hasText: 'New' })).toBeVisible();
  await expect(page.locator('.prism-card')).toBeVisible();
  await expect(page.locator('#panel .prism-panel')).toBeVisible();
  await expect(page.locator('#panel .prism-panel__title')).toHaveText('Schedule');
  await expect(page.locator('.prism-progress-indicator')).toBeVisible();
  await expect(page.locator('.prism-separator')).toBeVisible();

  const paths = await page.evaluate(() => performance.getEntriesByType('resource').map((r) => new URL(r.name).pathname));
  expect(paths.some((path) => path.includes('/browser-parity/components/dropdown-menu.js'))).toBe(true);
  // Mounts share the runtime chunk and never import each other.
  expect(paths.some((path) => path.endsWith('/browser-parity/components/accordion.js'))).toBe(true);
  expect(paths.some((path) => path.endsWith('/browser-parity/components/tooltip.js'))).toBe(true);
  expect(paths.some((path) => path.endsWith('/browser-parity/components/select.js'))).toBe(false);
  expect(errors).toEqual([]);
});

test('browser mountDropdownMenu opens with the pointer and the keyboard and reports the choice', async ({ page }) => {
  await page.goto('/browser-parity/');
  const trigger = page.getByRole('button', { name: 'Workspace actions' });
  await trigger.click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(menu.getByRole('menuitem', { name: 'Delete locked workspace' })).toBeDisabled();
  await page.keyboard.press('Home');
  await expect(menu.getByRole('menuitem', { name: 'Duplicate draft' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(menu.getByRole('menuitem', { name: 'Queue a summary' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(menu).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(page.locator('#menu-result')).toHaveText('Selected: summary');

  await trigger.click();
  await page.getByRole('menuitem', { name: 'Duplicate draft' }).click();
  await expect(page.locator('#menu-result')).toHaveText('Selected: duplicate');
});

test('browser mountTooltip shows on focus and hides on Escape', async ({ page }) => {
  await page.goto('/browser-parity/');
  const trigger = page.getByRole('button', { name: 'Sync details' });
  const tooltip = page.getByRole('tooltip');
  await trigger.focus();
  await expect(tooltip).toContainText('queued locally');
  await page.keyboard.press('Escape');
  await expect(tooltip).not.toBeVisible();
});

test('browser mountCheckbox, mountSwitch and mountTextField respond to the pointer and typing', async ({ page }) => {
  await page.goto('/browser-parity/');
  const checkbox = page.getByRole('checkbox', { name: 'Include archived items' });
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page.locator('#toggle-result')).toHaveText('Checkbox: true');

  const toggle = page.getByRole('switch', { name: 'Auto-sync' });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(page.locator('#toggle-result')).toHaveText('Switch: false');

  const name = page.getByRole('textbox', { name: 'Workspace name' });
  await name.fill('Local sample');
  await expect(page.locator('#field-result')).toHaveText('Name: Local sample');

  const notes = page.getByRole('textbox', { name: 'Notes' });
  await notes.fill('A draft');
  await expect(page.locator('#field-result')).toHaveText('Notes: A draft');
});

test('browser mountAccordion opens an item and reports it', async ({ page }) => {
  await page.goto('/browser-parity/');
  const trigger = page.getByRole('button', { name: 'What is Prism UI?' });
  await trigger.click();
  await expect(page.locator('#accordion-result')).toHaveText('Open: one');
  await expect(page.getByText('A themed Base UI composition.')).toBeVisible();
});
