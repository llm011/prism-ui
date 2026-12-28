import { expect, test } from '@playwright/test';
import { clearLog, gotoReact, readLog, section, watchPageErrors } from './helpers.js';

test.describe('Tooltip and DropdownMenu upstream APIs', () => {
  test('Tooltip.Content honors side, sideOffset, align, className and renders an arrow', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page);
    const host = section(page, 'tooltip-ext');
    const trigger = host.getByRole('button', { name: 'Positioned tooltip' });
    await trigger.scrollIntoViewIfNeeded();
    await trigger.hover();

    const tip = page.locator('#tip-ext-pos');
    await expect(tip).toBeVisible();
    await expect(tip).toHaveClass(/tip-wide/);
    await expect(tip).toHaveCSS('max-width', '320px');
    await expect(tip).toHaveAttribute('role', 'tooltip');

    // Positioner received side="right" (popup sits to the right of the trigger).
    const pos = tip.locator('..');
    await expect(pos).toHaveAttribute('data-side', 'right');
    await expect(pos).toHaveClass(/tip-pos-extra/);
    await expect(tip.locator('..').locator('.prism-arrow')).toHaveCount(1);

    // sideOffset=16: popup left edge settles ~16px to the right of trigger right edge (after entry animation).
    await expect
      .poll(async () => {
        const tBox = await trigger.boundingBox();
        const pBox = await tip.boundingBox();
        if (!tBox || !pBox) return -1;
        return Math.round(pBox.x - (tBox.x + tBox.width));
      })
      .toBeGreaterThanOrEqual(14);
    const tBox = await trigger.boundingBox();
    const pBox = await tip.boundingBox();
    expect(tBox).not.toBeNull();
    expect(pBox).not.toBeNull();
    expect(pBox!.x - (tBox!.x + tBox!.width)).toBeLessThanOrEqual(20);
    // Arrow is horizontally near the right edge of trigger center and vertically centered on popup.
    const aBox = await pos.locator('.prism-arrow').boundingBox();
    expect(aBox).not.toBeNull();
    const arrowCenterY = aBox!.y + aBox!.height / 2;
    const popupCenterY = pBox!.y + pBox!.height / 2;
    expect(Math.abs(arrowCenterY - popupCenterY)).toBeLessThan(4);

    await page.keyboard.press('Escape');
    await expect(tip).not.toBeVisible();
    expect(errors.filter((message) => !message.includes('Failed to load resource'))).toEqual([]);
  });

  test('DropdownMenu composite API supports checkbox, radio, submenu, shortcut and positioning', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'dropdown-menu-ext');
    await host.getByRole('button', { name: 'Composite menu' }).click();

    const menu = page.getByRole('menu');
    await expect(menu).toBeVisible();
    await expect(menu).toHaveClass(/menu-fixed-w/);

    // Content side="top" -> popup is above trigger.
    const triggerBox = await host.getByRole('button', { name: 'Composite menu' }).boundingBox();
    const menuBox = await menu.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(menuBox).not.toBeNull();
    expect(menuBox!.y + menuBox!.height).toBeLessThan(triggerBox!.y);

    // CheckboxItem toggles without closing the menu.
    const checkbox = menu.getByRole('menuitemcheckbox', { name: 'Compact mode' });
    await expect(checkbox).toHaveAttribute('aria-checked', 'true');
    await checkbox.click();
    await expect(checkbox).toHaveAttribute('aria-checked', 'false');
    await expect(menu).toBeVisible();
    expect(await readLog(page)).toContain('cb:false');

    // RadioItem selects and keeps menu open.
    await menu.getByRole('menuitemradio', { name: 'Grid view' }).click();
    await expect(menu.getByRole('menuitemradio', { name: 'Grid view' })).toHaveAttribute('aria-checked', 'true');
    await expect(menu.getByRole('menuitemradio', { name: 'List view' })).toHaveAttribute('aria-checked', 'false');
    await expect(menu).toBeVisible();
    expect(await readLog(page)).toContain('radio:grid');

    // Submenu opens via keyboard and runs item action.
    const subTrigger = menu.getByRole('menuitem', { name: 'Server switcher' });
    await subTrigger.focus();
    await page.keyboard.press('ArrowRight');
    const subItem = page.getByRole('menuitem', { name: 'Staging' });
    await expect(subItem).toBeVisible({ timeout: 3000 });
    await subItem.click();
    expect(await readLog(page)).toContain('server:staging');
    await expect(page.getByRole('menu')).toHaveCount(0);

    expect(errors.filter((message) => !message.includes('Failed to load resource'))).toEqual([]);
  });

  test('DropdownMenu.SubContent renders inside theme scope on dark theme', async ({ page }) => {
    await gotoReact(page, 'dark');
    await page.getByRole('button', { name: 'dark', exact: true }).click();
    const host = section(page, 'dropdown-menu-ext');
    await host.getByRole('button', { name: 'Composite menu' }).scrollIntoViewIfNeeded();
    await host.getByRole('button', { name: 'Composite menu' }).click();
    await expect(page.getByRole('menu').first()).toBeVisible();
    const subTrigger = page.getByRole('menuitem', { name: 'Server switcher' });
    await subTrigger.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('menuitem', { name: 'Production' })).toBeVisible();
    const subMenu = page.getByRole('menu').last();
    await expect(subMenu).toHaveAttribute('data-prism-theme', 'dark');
  });
});
