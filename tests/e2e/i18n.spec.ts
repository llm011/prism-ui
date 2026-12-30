import { expect, test } from '@playwright/test';
import { gotoReact, section, watchPageErrors } from './helpers.js';

test.describe('v0.6.0 i18n zh-CN', () => {
  test('renders localized Chinese labels and ARIA attributes with no English leftovers', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page, 'prism');
    const host = section(page, 'i18n-zh');

    // Pagination
    const nav = host.getByRole('navigation', { name: '分页' });
    await expect(nav).toBeVisible();
    await expect(nav).toContainText('21–40 / 共 45 条');
    await expect(nav.getByRole('button', { name: '上一页' })).toBeVisible();
    await expect(nav.getByRole('button', { name: '下一页' })).toBeVisible();
    await expect(nav.getByRole('button', { name: '第 2 页' })).toHaveAttribute('aria-current', 'page');

    // Panel & Spinner
    await expect(host.getByTestId('i18n-zh-panel')).toContainText('加载中…');
    await expect(host.getByRole('status', { name: '加载中' })).toBeVisible();

    // DataTable empty, select all, select row, boolean Yes/No
    await expect(host.getByText('暂无数据')).toBeVisible();
    await expect(host.getByRole('checkbox', { name: '全选' }).first()).toBeVisible();
    await expect(host.getByRole('checkbox', { name: '选择第 1 行' })).toBeVisible();
    await expect(host.getByText('是')).toBeVisible();

    // Dialog close button
    await host.getByRole('button', { name: '打开中文弹窗' }).click();
    const dialog = page.locator('.prism-dialog-popup');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: '关闭' })).toBeVisible();
    await dialog.getByRole('button', { name: '关闭' }).click();
    await expect(dialog).toBeHidden();

    // Drawer close button
    await host.getByRole('button', { name: '打开中文抽屉' }).click();
    const drawer = page.locator('.prism-drawer-popup');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('button', { name: '关闭' })).toBeVisible();
    await drawer.getByRole('button', { name: '关闭' }).click();
    await expect(drawer).toBeHidden();

    // Toast region & dismiss button
    await host.getByRole('button', { name: '触发中文通知' }).click();
    const toastRegion = page.getByRole('region', { name: '通知' });
    await expect(toastRegion).toBeVisible();
    await expect(toastRegion).toContainText('已保存');
    await toastRegion.getByRole('button', { name: '关闭通知' }).click();
    await expect(toastRegion.locator('.prism-toast')).toHaveCount(0);

    // Ensure no hardcoded English labels leaked inside the zh-CN subtree.
    const text = await host.innerText();
    expect(text).not.toMatch(/\b(Previous|Next|Loading…|No rows\.|Notifications|Dismiss notification)\b/);

    expect(errors.filter((e) => !e.includes('status of 404'))).toEqual([]);
  });
});
