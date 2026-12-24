import { expect, test } from '@playwright/test';

for (const [theme, width] of [['Light', 1100], ['Dark', 320]] as const) {
  test(`Playground component acceptance: ${theme}, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 720 });
    await page.goto('/react-catalog/');
    await page.getByRole('button', { name: theme, exact: true }).click();
    const section = (id: string) => page.locator(`#${id}`);
    const button = (id: string, name: string) => section(id).getByRole('button', { name, exact: true });
    const focus = async (control: ReturnType<typeof button>) => {
      await page.keyboard.press('Tab');
      await control.focus();
      await expect(control).toBeFocused();
    };

    const secondary = button('button', 'Secondary');
    await secondary.hover();
    await focus(secondary);
    await secondary.press('Enter');
    await expect(section('button')).toContainText('Clicked 1 times.');
    await expect(button('button', 'Disabled')).toBeDisabled();
    expect((await button('button', 'Large').boundingBox())!.height).toBeGreaterThan((await button('button', 'Small').boundingBox())!.height);

    await button('dialog', 'Open dialog').click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('textbox')).toBeVisible();
    await dialog.getByRole('textbox').fill('A local draft');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(button('dialog', 'Open dialog')).toBeFocused();

    const toggle = section('switch').getByRole('switch', { name: 'Email notifications' });
    await focus(toggle);
    await toggle.press('Space');
    await expect(toggle).not.toBeChecked();
    await expect(section('switch').getByRole('switch', { name: 'Unavailable' })).toBeDisabled();
    const email = section('field').getByRole('textbox', { name: 'Email' });
    await email.fill('invalid-address');
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    await email.fill('sample@example.com');
    await expect(email).not.toHaveAttribute('aria-invalid', 'true');

    const combo = page.getByRole('combobox', { name: 'Export format', exact: true });
    const disabled = page.getByRole('combobox', { name: 'Managed export format' });
    await expect(disabled).toBeDisabled();
    await combo.hover();
    await focus(combo);
    await expect(combo).toHaveCSS('outline-width', '2px');
    for (const trigger of [combo, disabled]) {
      const icon = trigger.locator('.prism-select-icon svg');
      await expect(icon).toHaveCSS('width', '16px');
      const [control, glyph] = await Promise.all([trigger.boundingBox(), icon.boundingBox()]);
      expect(Math.abs(control!.y + control!.height / 2 - glyph!.y - glyph!.height / 2)).toBeLessThan(1);
      expect(control!.x + control!.width - glyph!.x - glyph!.width).toBeCloseTo(11, 0);
    }
    await combo.press('Space');
    await expect(page.getByRole('option', { name: /Legacy format/ })).toBeDisabled();
    await page.getByRole('option', { name: 'JSON archive' }).click();
    await expect(combo).toContainText('JSON archive');

    await section('inputs').getByRole('textbox', { name: 'Display label' }).fill('A long display label for review');
    await section('inputs').getByRole('textbox', { name: 'Notes' }).fill('First line\nSecond line');
    await expect(section('inputs')).toContainText('22 / 240');
    await expect(section('inputs').getByRole('textbox', { name: 'Managed source' })).toBeDisabled();
    await button('tooltip', 'Sync details').hover();
    const tip = page.getByRole('tooltip');
    await expect(tip).toBeVisible();
    await expect(tip).toContainText('queued locally');
    await button('menu', 'Workspace actions').click();
    await expect(page.getByRole('menuitem', { name: 'Delete locked workspace' })).toBeDisabled();
    await page.getByRole('menuitem', { name: /Queue a summary/ }).click();
    await expect(section('menu').getByRole('status')).toHaveText('Summary queued.');

    const checkbox = section('checkbox').getByRole('checkbox');
    await focus(checkbox);
    await checkbox.press('Space');
    await expect(checkbox).toBeChecked();
    await section('tabs').getByRole('tab', { name: 'Overview' }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await expect(section('tabs').getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
    await button('accordion', 'Details').click();
    await expect(section('accordion')).toContainText('Review the sample workspace settings.');
    await button('accordion', 'Details').click();
    await expect(button('accordion', 'Details')).toHaveAttribute('aria-expanded', 'false');
    await expect(section('avatar').locator('.prism-avatar-fallback')).toHaveText('AU');
    await button('progress', 'Advance import').click();
    await expect(section('progress').getByRole('progressbar')).toHaveAttribute('aria-valuenow', '55');
    await expect(section('progress').locator('.prism-progress-indicator')).toHaveCSS('background-color', /rgb/);
    await button('workspace', 'Compact spacing').click();
    await expect(section('workspace').locator('.workspace-sample')).toHaveAttribute('data-compact', 'true');
    await section('workspace').getByRole('textbox', { name: 'Message' }).fill('A fictional message');
    await button('workspace', 'Send').click();
    await expect(section('workspace').getByText('A fictional message')).toBeVisible();

    const overflows = await page.locator('.demo__stage').evaluateAll((stages) => stages
      .filter((stage) => stage.scrollWidth > stage.clientWidth + 1)
      .map((stage) => stage.closest('section')?.id));
    expect(overflows).toEqual([]);
  });
}
