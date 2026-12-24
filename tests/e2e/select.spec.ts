import { expect, test } from '@playwright/test';

test('Select uses upstream mouse and keyboard selection and restores trigger focus', async ({ page }) => {
  await page.goto('/react-catalog/#select');
  const trigger = page.getByRole('combobox', { name: 'Export format', exact: true });
  await trigger.click();
  await expect(page.getByRole('option', { name: 'Legacy format (unavailable)' })).toBeDisabled();
  await page.getByRole('option', { name: 'JSON archive' }).click();
  await expect(trigger).toContainText('JSON archive');
  await expect(trigger).toBeFocused();
  await page.mouse.move(0, 0);
  await trigger.press('Space');
  // Wait for the floating focus manager to move focus inside the popup.
  await expect.poll(() => page.evaluate(() =>
    !!document.activeElement?.closest('.prism-select-popup'))).toBe(true);
  // Move from a known item rather than relying on the pointer's last hover.
  const first = page.getByRole('option', { name: 'CSV spreadsheet' });
  const selected = page.getByRole('option', { name: 'JSON archive' });
  const long = page.getByRole('option', { name: /Portable document/ });
  await page.keyboard.press('Home');
  await expect(first).toHaveAttribute('data-highlighted', '');
  await page.keyboard.press('ArrowDown');
  await expect(selected).toHaveAttribute('data-highlighted', '');
  await page.keyboard.press('ArrowDown');
  await expect(long).toHaveAttribute('data-highlighted', '');
  await page.keyboard.press('Enter');
  await expect(trigger).toContainText('Portable document');
  await expect(trigger).toBeFocused();
  await trigger.press('Space');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect(trigger).toBeFocused();
});

test('Select respects portal theme and fits long options in a 320px viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/react-catalog/#select');
  const trigger = page.getByRole('combobox', { name: 'Export format', exact: true });
  const popup = page.locator('.prism-select-popup');
  for (const [theme, color] of [['Light', 'rgb(255, 255, 255)'], ['Dark', 'rgb(33, 30, 26)']]) {
    await page.getByRole('button', { name: theme, exact: true }).click();
    await trigger.click();
    await expect(popup).toHaveCSS('background-color', color!);
    // Base UI computes the floating position after the popup mounts.
    await expect.poll(async () => {
      const bounds = await popup.boundingBox();
      return !!bounds && bounds.width > 0 && bounds.x >= 0 && bounds.x + bounds.width <= 320;
    }).toBe(true);
    const long = page.getByRole('option', { name: /Portable document/ });
    const text = long.locator('.prism-select-item-text');
    expect(await text.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await long.click();
    expect(await trigger.locator('.prism-select-value').evaluate((el) =>
      el.scrollWidth > el.clientWidth && getComputedStyle(el).textOverflow === 'ellipsis')).toBe(true);
  }
});
