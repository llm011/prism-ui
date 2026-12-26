import { expect, test } from '@playwright/test';

test('catalog renders every component section', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/react-catalog/');

  await expect(page.getByRole('heading', { name: 'Components', level: 1 })).toBeVisible();
  for (const name of ['Button', 'Dialog', 'Switch', 'Text field']) {
    await expect(page.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test('theme switch changes tokens and persists across reloads', async ({ page }) => {
  await page.goto('/react-catalog/');
  const wrapper = page.locator('[data-prism-theme]').first();

  // Read a resolved colour rather than the attribute, to prove the tokens move.
  const surface = () => wrapper.evaluate((el) => getComputedStyle(el).getPropertyValue('--prism-surface-1').trim());

  await page.getByRole('button', { name: 'Light' }).click();
  await expect(wrapper).toHaveAttribute('data-prism-theme', 'light');
  const light = await surface();

  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(wrapper).toHaveAttribute('data-prism-theme', 'dark');
  const dark = await surface();
  expect(light).not.toBe(dark);

  await page.reload();
  await expect(wrapper).toHaveAttribute('data-prism-theme', 'dark');
  expect(await surface()).toBe(dark);
});

test('system theme follows the OS preference', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: 'System' }).click();
  const wrapper = page.locator('[data-prism-theme]').first();
  await expect(wrapper).toHaveAttribute('data-prism-theme', 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(wrapper).toHaveAttribute('data-prism-theme', 'dark');
});

test('dialog opens, traps focus, and returns focus to its trigger', async ({ page }) => {
  await page.goto('/react-catalog/');
  const trigger = page.locator('#dialog button[aria-haspopup=dialog]');
  await trigger.click();

  const dialog = page.getByRole('dialog', { name: 'Rename workspace' });
  await expect(dialog).toBeVisible();
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  // Base UI moves focus into the popup after it mounts; wait for that so the
  // Tab cycle starts inside the trap instead of racing its initial focus.
  await expect.poll(() => page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))).toBe(true);

  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => {
      const el = document.activeElement;
      return el ? `${el.tagName.toLowerCase()}:${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 12)}` : 'none';
    }));
  }
  expect(seen).not.toContain('body:');
  // Close button, text field, Cancel and Rename all take part in the cycle.
  expect(new Set(seen).size).toBe(4);

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText('Closed by: escape')).toBeVisible();
});

test('dialog actions close the dialog and report what happened', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await page.getByRole('button', { name: 'Rename' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.getByText('Renamed', { exact: true })).toBeVisible();
});

test('switch and text field are operable by keyboard', async ({ page }) => {
  await page.goto('/react-catalog/');
  const email = page.getByRole('switch', { name: 'Email notifications' });
  await expect(email).toBeChecked();
  await email.focus();
  await page.keyboard.press('Space');
  await expect(email).not.toBeChecked();

  const field = page.getByLabel('Email', { exact: true });
  await field.fill('not-an-email');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await field.fill('reader@example.com');
  await expect(field).not.toHaveAttribute('aria-invalid');
});

test('layout collapses to a single column on a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/react-catalog/');
  const nav = page.getByRole('navigation', { name: 'Components' });
  const main = page.getByRole('main');
  const [navBox, mainBox] = await Promise.all([nav.boundingBox(), main.boundingBox()]);
  expect(navBox && mainBox).toBeTruthy();
  // Stacked: the main area starts below the navigation, at the same left edge.
  expect(mainBox!.y).toBeGreaterThanOrEqual(navBox!.y + navBox!.height - 1);
  expect(Math.abs(mainBox!.x - navBox!.x)).toBeLessThan(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
