import { expect, test } from '@playwright/test';
import { gotoReact, section, watchPageErrors } from './helpers.js';

function parseRgb(color: string): [number, number, number] {
  const m = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  if (!m) throw new Error(`Cannot parse rgb color: ${color}`);
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function luminance([r, g, b]: [number, number, number]): number {
  const lin = [r, g, b].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * lin[0]! + 0.7152 * lin[1]! + 0.0722 * lin[2]!;
}

function contrastRatio(fg: string, bg: string): number {
  const l1 = luminance(parseRgb(fg));
  const l2 = luminance(parseRgb(bg));
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
}

test.describe('v0.5.0 overlays, toast, pagination, panel, table empty', () => {
  test('nested Drawer → Dialog → Select stacks z-index and closes only topmost on Escape', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page, 'prism');
    const host = section(page, 'v050');

    const drawerTrigger = host.getByRole('button', { name: 'Open v050 drawer' });
    await drawerTrigger.click();
    const drawer = page.locator('.prism-drawer-popup');
    await expect(drawer).toBeVisible();

    await drawer.getByRole('button', { name: 'Open nested dialog' }).click();
    const dialog = page.locator('.prism-dialog-popup');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('combobox', { name: 'Nested select' }).click();
    const selectPositioner = page.locator('.prism-select-positioner');
    await expect(selectPositioner).toBeVisible();

    const zDrawer = Number(await drawer.evaluate((el) => getComputedStyle(el).zIndex));
    const zDialog = Number(await dialog.evaluate((el) => getComputedStyle(el).zIndex));
    const zSelect = Number(await selectPositioner.evaluate((el) => getComputedStyle(el).zIndex));
    expect(zDrawer).toBeLessThan(zDialog);
    expect(zDialog).toBeLessThan(zSelect);

    // 1st Escape closes only Select.
    await page.keyboard.press('Escape');
    await expect(selectPositioner).toBeHidden();
    await expect(dialog).toBeVisible();
    await expect(drawer).toBeVisible();

    // 2nd Escape closes only Dialog; background scroll lock must remain active while Drawer is still open.
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(drawer).toBeVisible();
    const scrollLockedWhileDrawerOpen = await page.evaluate(() => {
      const html = getComputedStyle(document.documentElement);
      const body = getComputedStyle(document.body);
      return html.overflowY === 'hidden' || body.overflowY === 'hidden' || html.overflow === 'hidden' || body.overflow === 'hidden';
    });
    expect(scrollLockedWhileDrawerOpen).toBe(true);

    // 3rd Escape closes Drawer, returns focus to the trigger, and releases scroll lock.
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(drawerTrigger).toBeFocused();
    await expect.poll(() =>
      page.evaluate(() => {
        const html = getComputedStyle(document.documentElement);
        const body = getComputedStyle(document.body);
        return html.overflowY === 'hidden' || body.overflowY === 'hidden' || html.overflow === 'hidden' || body.overflow === 'hidden';
      }),
    ).toBe(false);

    expect(errors.filter((e) => !e.includes('status of 404'))).toEqual([]);
  });

  test('clicking nested Dialog backdrop closes only Dialog, leaving Drawer open', async ({ page }) => {
    await gotoReact(page, 'prism-light');
    const host = section(page, 'v050');

    await host.getByRole('button', { name: 'Open v050 drawer' }).click();
    const drawer = page.locator('.prism-drawer-popup');
    await expect(drawer).toBeVisible();

    await drawer.getByRole('button', { name: 'Open nested dialog' }).click();
    const dialog = page.locator('.prism-dialog-popup');
    await expect(dialog).toBeVisible();

    // Click near the top-left corner of the viewport (outside both centered Dialog and right Drawer).
    await page.mouse.click(20, 20);
    await expect(dialog).toBeHidden();
    await expect(drawer).toBeVisible();
  });

  test('Toast enforces aria-live, maxToasts, manual dismiss, and sits above Drawer/Dialog/Float', async ({ page }) => {
    await gotoReact(page, 'prism');
    const host = section(page, 'v050');

    await host.getByRole('button', { name: 'Toast info' }).click();
    await host.getByRole('button', { name: 'Toast danger' }).click();

    const viewport = page.getByRole('region', { name: 'Notifications' });
    const zToast = Number(await viewport.evaluate((el) => getComputedStyle(el).zIndex));
    expect(zToast).toBe(130);

    await expect(viewport.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    await expect(viewport.getByRole('alert')).toHaveAttribute('aria-live', 'assertive');

    // Enforce maxToasts=3
    await host.getByRole('button', { name: 'Toast info' }).click();
    await host.getByRole('button', { name: 'Toast danger' }).click();
    await expect(viewport.locator('.prism-toast')).toHaveCount(3);

    // Manual close removes one toast.
    await viewport.getByRole('button', { name: 'Dismiss notification' }).first().click();
    await expect(viewport.locator('.prism-toast')).toHaveCount(2);
  });

  test('Pagination supports numbered jump, ellipsis, boundaries, and cursor mode', async ({ page }) => {
    await gotoReact(page, 'prism-light');
    const host = section(page, 'v050');

    const numbered = host.getByRole('navigation', { name: 'Numbered pagination' });
    await expect(numbered.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await expect(numbered.getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute('aria-current', 'page');
    await expect(numbered.locator('.prism-pagination__ellipsis').first()).toBeVisible();

    await numbered.getByRole('button', { name: 'Page 10' }).click();
    await expect(numbered.getByRole('button', { name: 'Page 10' })).toHaveAttribute('aria-current', 'page');
    await expect(numbered.getByRole('button', { name: 'Next page' })).toBeDisabled();

    const cursor = host.getByRole('navigation', { name: 'Cursor pagination' });
    await expect(cursor).toContainText('Batch 1');
    await expect(cursor.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    await cursor.getByRole('button', { name: 'Next page' }).click();
    await expect(cursor).toContainText('Batch 2');
    await expect(cursor.getByRole('button', { name: 'Previous page' })).toBeEnabled();
  });

  test('Panel supports flush, divider, collapsible keyboard toggle, and Table empty prop', async ({ page }) => {
    await gotoReact(page, 'prism');
    const host = section(page, 'v050');
    const panel = host.getByTestId('v050-panel-flush');

    await expect(panel).toHaveAttribute('data-flush', 'true');
    await expect(panel).toHaveAttribute('data-divider', 'true');
    await expect(panel).toHaveAttribute('tabindex', '0');

    const trigger = panel.getByRole('button', { name: /Enhanced Panel/ });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');

    const body = panel.locator('.prism-panel__body');
    expect(await body.evaluate((el) => getComputedStyle(el).paddingTop)).toBe('0px');
    await expect(body.getByText('No rows in this table yet.')).toBeVisible();
  });

  for (const theme of ['prism', 'prism-light'] as const) {
    test(`WCAG AA contrast and color-scheme in ${theme}`, async ({ page }) => {
      await gotoReact(page, theme);
      const host = section(page, 'v050');

      const rootScheme = await host.evaluate((el) => getComputedStyle(el.closest('.prism-root')!).colorScheme);
      expect(rootScheme).toBe(theme === 'prism-light' ? 'light' : 'dark');

      // Check Toast + Drawer title/surface contrast against opaque fallback surface-1
      await host.getByRole('button', { name: 'Toast info' }).click();
      await host.getByRole('button', { name: 'Open v050 drawer' }).click();
      const drawer = page.locator('.prism-drawer-popup');
      await expect(drawer).toBeVisible();

      const surface1 = await page.evaluate((t) => {
        const el = document.querySelector(`[data-prism-theme="${t}"]`) ?? document.documentElement;
        return getComputedStyle(el).getPropertyValue('--prism-surface-1').trim();
      }, theme);
      const probe = async (selector: string) => {
        const fg = await page.locator(selector).first().evaluate((el) => getComputedStyle(el).color);
        // Resolve surface1 token through a temp element so rgb() parsing works on hex too.
        const bg = await page.evaluate((val) => {
          const d = document.createElement('div');
          d.style.backgroundColor = val;
          document.body.append(d);
          const c = getComputedStyle(d).backgroundColor;
          d.remove();
          return c;
        }, surface1);
        return contrastRatio(fg, bg);
      };

      expect(await probe('.prism-drawer__title')).toBeGreaterThanOrEqual(4.5);
      expect(await probe('.prism-toast__title')).toBeGreaterThanOrEqual(4.5);
      expect(await probe('.prism-pagination__summary')).toBeGreaterThanOrEqual(4.5);
      expect(await probe('.prism-panel__title')).toBeGreaterThanOrEqual(4.5);
    });
  }

  test('prefers-contrast degrades Drawer and Toast surfaces and borders', async ({ page }) => {
    await page.emulateMedia({ contrast: 'more' });
    await gotoReact(page, 'prism');
    const host = section(page, 'v050');

    await host.getByRole('button', { name: 'Toast info' }).click();
    await host.getByRole('button', { name: 'Open v050 drawer' }).click();

    const toastEl = page.locator('.prism-toast');
    const drawerEl = page.locator('.prism-drawer-popup');
    const toastFilter = await toastEl.evaluate((el) => getComputedStyle(el).backdropFilter);
    const toastBorder = await toastEl.evaluate((el) => getComputedStyle(el).borderTopColor);
    const drawerBorder = await drawerEl.evaluate((el) => getComputedStyle(el).borderTopColor);
    expect(toastFilter).toBe('none');
    // Under prefers-contrast: more, both use --prism-text-1 (#e8f3f8 = rgb(232, 243, 248))
    expect(toastBorder).toBe('rgb(232, 243, 248)');
    expect(drawerBorder).toBe('rgb(232, 243, 248)');
  });
});
