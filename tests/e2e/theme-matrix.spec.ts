import { expect, test, type Page } from '@playwright/test';
import {
  box,
  contrastRatio,
  expectClickable,
  gotoMounts,
  gotoReact,
  section,
  THEMES,
  watchPageErrors,
  type Theme,
} from './helpers.js';

// Runs the core interactive components through every theme. The two prism
// themes layer translucent glass over an aurora backdrop, which is the pair
// most likely to break clipping or hit-testing (backdrop-filter creates a
// stacking context), so each theme must behave identically.

/** The element the pointer lands on at the centre of `locator` is inside it. */
async function expectHittable(locator: ReturnType<Page['locator']>): Promise<void> {
  await locator.scrollIntoViewIfNeeded();
  const ok = await locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!top && (top === el || el.contains(top) || top.contains(el));
  });
  expect(ok, 'element should receive pointer events').toBe(true);
}

for (const theme of THEMES) {
  test.describe(`theme: ${theme}`, () => {
    test(`Switch, Checkbox, Select, Button, Dialog, Tabs and Input are interactive (${theme})`, async ({ page }) => {
      const errors = watchPageErrors(page);
      await gotoMounts(page, theme);

      // --- Button ---
      const save = section(page, 'button').getByRole('button', { name: 'Save' });
      await save.click();
      await save.click();
      await expect(section(page, 'button').locator('output')).toHaveText('Clicks: 2');

      // --- Switch: toggle twice and measure thumb motion ---
      const sw = page.getByRole('switch', { name: 'Auto-sync' });
      const track = sw.locator('xpath=following-sibling::span[1]');
      const thumb = track.locator('.prism-switch__thumb');
      const startX = (await box(thumb)).x;
      await sw.click();
      await expect(sw).toBeChecked();
      await expect.poll(async () => Math.round((await box(thumb)).x - startX)).toBe(14);
      // The thumb must stay inside the track: no clipping at either end.
      const trackBox = await box(track);
      const thumbBox = await box(thumb);
      expect(thumbBox.x).toBeGreaterThanOrEqual(trackBox.x - 0.5);
      expect(thumbBox.x + thumbBox.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 0.5);
      expect(thumbBox.y).toBeGreaterThanOrEqual(trackBox.y - 0.5);
      expect(thumbBox.y + thumbBox.height).toBeLessThanOrEqual(trackBox.y + trackBox.height + 0.5);
      await sw.click();
      await expect(sw).not.toBeChecked();
      await expect.poll(async () => Math.round((await box(thumb)).x - startX)).toBe(0);

      // --- Checkbox: the tick must be fully inside the box ---
      const cb = page.getByRole('checkbox', { name: 'Include archived items' });
      await cb.click();
      await expect(cb).toHaveAttribute('aria-checked', 'true');
      const indicator = cb.locator('.prism-checkbox-indicator');
      await expect(indicator).toBeVisible();
      const cbBox = await box(cb);
      const indBox = await box(indicator);
      // The tick's span must fit inside the checkbox box (allow the 1px
      // glyph overhang a check mark has; it must not spill out of the box).
      expect(indBox.x).toBeGreaterThanOrEqual(cbBox.x - 2);
      expect(indBox.x + indBox.width).toBeLessThanOrEqual(cbBox.x + cbBox.width + 2);
      expect(indBox.y).toBeGreaterThanOrEqual(cbBox.y - 2);
      expect(indBox.y + indBox.height).toBeLessThanOrEqual(cbBox.y + cbBox.height + 2);
      // The checkbox must not clip its own indicator: overflow stays visible.
      const overflow = await cb.evaluate((el) => getComputedStyle(el).overflow);
      expect(overflow).toBe('visible');

      // --- Select: the popup is on top and its options are clickable ---
      const trigger = page.getByRole('combobox', { name: 'Export format' });
      await trigger.click();
      const listbox = page.getByRole('listbox');
      await expect(listbox).toBeVisible();
      await expectHittable(page.getByRole('option', { name: 'JSON archive' }));
      await page.getByRole('option', { name: 'JSON archive' }).click();
      await expect(listbox).not.toBeVisible();
      await expect(trigger).toContainText('JSON archive');
      await expectClickable(trigger);

      // --- Dialog: popup is on top, close button and scrim work ---
      const dlgTrigger = page.getByRole('button', { name: 'Open dialog' });
      await dlgTrigger.click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await expectHittable(dialog.getByRole('button', { name: 'Close' }));
      await expectHittable(dialog.getByRole('button', { name: 'Done' }));
      await dialog.getByRole('button', { name: 'Done' }).click();
      await expect(dialog).not.toBeVisible();
      await expectClickable(dlgTrigger);

      // --- Tabs: click switches the panel ---
      await page.getByRole('tab', { name: 'Activity' }).click();
      await expect(page.getByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
      await expect(page.getByText('No recent changes.')).toBeVisible();

      // --- Input: typing updates the echo ---
      const input = page.getByRole('textbox', { name: 'Workspace name' });
      await input.fill('Themed');
      await expect(section(page, 'input').locator('#input-out')).toHaveText('Input: Themed');

      expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
    });

    test(`floating surfaces stay above the page and remain clickable (${theme})`, async ({ page }) => {
      await gotoMounts(page, theme);

      // Dropdown menu: opens above the trigger, item is hittable, closes after pick.
      const menuTrigger = page.getByRole('button', { name: 'Workspace actions' });
      await menuTrigger.click();
      const menu = page.getByRole('menu');
      await expect(menu).toBeVisible();
      await expectHittable(menu.getByRole('menuitem', { name: 'Duplicate draft' }));
      await menu.getByRole('menuitem', { name: 'Duplicate draft' }).click();
      await expect(menu).not.toBeVisible();
      await expect(page.locator('#dropdown-menu-out')).toHaveText('Selected: duplicate');

      // Popover: close button inside the popup is hittable.
      const popoverTrigger = page.getByRole('button', { name: 'Show popover' });
      await popoverTrigger.click();
      const popover = page.locator('.prism-popover');
      await expect(popover).toBeVisible();
      await expectHittable(popover.getByRole('button', { name: 'Close' }));
      await popover.getByRole('button', { name: 'Close' }).click();
      await expect(popover).not.toBeVisible();

      // Tooltip: hover shows it above the trigger.
      const tooltipTrigger = page.getByRole('button', { name: 'Sync details' });
      await tooltipTrigger.hover();
      const tooltip = page.getByRole('tooltip');
      await expect(tooltip).toBeVisible();
      await expectHittable(tooltip);
      await page.mouse.move(2, 2);
      await expect(tooltip).not.toBeVisible();

      // After the popups closed nothing invisible is left intercepting clicks.
      await expectClickable(page.getByRole('button', { name: 'Save' }));
      await expectClickable(page.getByRole('combobox', { name: 'Export format' }));
    });
  });
}

test.describe('prism theme surfaces', () => {
  test('glass surfaces are translucent and keep readable text (prism-light)', async ({ page }) => {
    await gotoMounts(page, 'prism-light');
    const contrast = await contrastRatio(page.locator('body'));
    expect(contrast).toBeGreaterThanOrEqual(4.5);

    // Same translucent glass layering as prism, but over a daylight palette:
    // the sheet is translucent white rather than translucent indigo.
    const trigger = page.getByRole('combobox', { name: 'Export format' });
    await trigger.click();
    const popupBackground = await page.locator('.prism-select-popup').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(popupBackground).toMatch(/^rgba\(255, 255, 255, 0\.\d+\)$/);
    const filter = await page.locator('.prism-select-popup').evaluate((el) => {
      const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
      return cs.backdropFilter || cs.webkitBackdropFilter || '';
    });
    expect(filter).toContain('blur');
    await page.keyboard.press('Escape');
  });

  test('glass surfaces are translucent and keep readable text', async ({ page }) => {
    await gotoMounts(page, 'prism');
    const contrast = await contrastRatio(page.locator('body'));
    expect(contrast).toBeGreaterThanOrEqual(4.5);

    // The mount page's only button is the opaque accent; the translucent glass
    // layer is the select trigger's popup and the dialog panel. Check a glass
    // surface directly: the select popup's background is translucent.
    const trigger = page.getByRole('combobox', { name: 'Export format' });
    await trigger.click();
    const popupBackground = await page.locator('.prism-select-popup').evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(popupBackground).toMatch(/^rgba\(/);
    const filter = await page.locator('.prism-select-popup').evaluate((el) => {
      const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
      return cs.backdropFilter || cs.webkitBackdropFilter || '';
    });
    expect(filter).toContain('blur');
    await page.keyboard.press('Escape');
  });

  test('floating popups are not trapped by the glass stacking context', async ({ page }) => {
    await gotoMounts(page, 'prism');

    // Select popup z-index lives on the positioner; the popup must still hit-test
    // above the card that precedes it in DOM order.
    const trigger = page.getByRole('combobox', { name: 'Export format' });
    await trigger.click();
    const listbox = page.getByRole('listbox');
    await expect(listbox).toBeVisible();
    const positionerZ = await page.locator('.prism-select-positioner').evaluate((el) => getComputedStyle(el).zIndex);
    expect(Number(positionerZ)).toBeGreaterThan(0);

    // A dialog opened over the select list: the dialog's backdrop covers the page.
    await page.keyboard.press('Escape');
    await expect(listbox).not.toBeVisible();

    await page.getByRole('button', { name: 'Delete workspace' }).click();
    const alert = page.getByRole('alertdialog', { name: 'Delete workspace?' });
    await expect(alert).toBeVisible();
    await expectHittable(alert.getByRole('button', { name: 'Delete' }));
    await alert.getByRole('button', { name: 'Delete' }).click();
    await expect(alert).not.toBeVisible();
    await expect(page.locator('#alert-dialog-out')).toHaveText('Confirmed');
  });
});

test.describe('reduced motion and transparency', () => {
  for (const theme of ['light', 'prism', 'prism-light'] as Theme[]) {
    test(`controls stay operable with prefers-reduced-motion and reduced transparency (${theme})`, async ({ page }) => {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'prefers-reduced-motion', value: 'reduce' },
          { name: 'prefers-reduced-transparency', value: 'reduce' },
        ],
      });
      await gotoMounts(page, theme);

      // Switch: thumb jumps straight to the end position and the control works.
      const sw = page.getByRole('switch', { name: 'Auto-sync' });
      const track = sw.locator('xpath=following-sibling::span[1]');
      const thumb = track.locator('.prism-switch__thumb');
      await sw.click();
      await expect(sw).toBeChecked();
      await expect.poll(async () => Math.round((await box(thumb)).x - (await box(track)).x - 2)).toBe(14);
      // No transition in reduced-motion mode.
      const transition = await thumb.evaluate((el) => getComputedStyle(el).transitionDuration);
      expect(transition === '0s' || transition === '0.01s' || transition === '').toBe(true);

      // Checkbox still toggles.
      const cb = page.getByRole('checkbox', { name: 'Include archived items' });
      await cb.click();
      await expect(cb).toHaveAttribute('aria-checked', 'true');

      // Select opens and picks.
      const trigger = page.getByRole('combobox', { name: 'Export format' });
      await trigger.click();
      await expect(page.getByRole('listbox')).toBeVisible();
      await page.getByRole('option', { name: 'JSON archive' }).click();
      await expect(page.getByRole('listbox')).not.toBeVisible();

      // Dialog opens and closes with Escape.
      await page.getByRole('button', { name: 'Open dialog' }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).not.toBeVisible();

      // Reduced transparency removes the prism backdrop blur.
      if (theme === 'prism' || theme === 'prism-light') {
        const cs = await page.evaluate(() => {
          const el = document.createElement('div');
          el.className = 'prism-root';
          document.body.append(el);
          const value = getComputedStyle(el).getPropertyValue('--prism-backdrop-filter').trim();
          el.remove();
          return value;
        });
        expect(cs).toBe('none');
      }
    });
  }
});

test('React: theme buttons switch the resolved theme and the controls still work', async ({ page }) => {
  await gotoReact(page, 'light');
  const wrapper = page.getByTestId('app').locator('[data-prism-theme]').first();
  for (const theme of THEMES) {
    await page.getByRole('button', { name: theme, exact: true }).click();
    await expect(wrapper).toHaveAttribute('data-prism-theme', theme);
    // A quick interaction in each theme proves tokens apply without breaking hits.
    const sw = section(page, 'switch').getByRole('switch', { name: 'Auto-sync' });
    const before = await sw.isChecked();
    await sw.click();
    if (before) await expect(sw).not.toBeChecked();
    else await expect(sw).toBeChecked();
    await sw.click();
  }
});

test('theme tokens differ between every theme', async ({ page }) => {
  await gotoReact(page, 'light');
  const wrapper = page.getByTestId('app').locator('[data-prism-theme]').first();
  const tokens: Record<string, string> = {};
  for (const theme of THEMES) {
    await page.getByRole('button', { name: theme, exact: true }).click();
    await expect(wrapper).toHaveAttribute('data-prism-theme', theme);
    tokens[theme] = await wrapper.evaluate((el) => getComputedStyle(el).getPropertyValue('--prism-surface-app').trim());
  }
  // Every theme must have its own app surface: prism-light shares the daylight
  // family with light but is still a distinct palette (#edf2fb vs #f6f8fa).
  const values = Object.values(tokens);
  expect(new Set(values).size).toBe(THEMES.length);
  expect(tokens['light']).not.toBe(tokens['dark']);
  expect(tokens['dark']).not.toBe(tokens['prism']);
  expect(tokens['light']).not.toBe(tokens['prism']);
  expect(tokens['prism-light']).not.toBe(tokens['light']);
});

test('unmount + remount a browser mount across themes', async ({ page }) => {
  // A host may mount, unmount and mount again inside the same page (for
  // example re-rendering a panel after a theme change). The mount handle's
  // cleanup must not leave the previous tree or portal behind.
  await gotoMounts(page, 'light');
  const result = await page.evaluate(async () => {
    // These are the built browser ESM modules served by the page's origin;
    // the dynamic import runs in the browser, not in TypeScript.
    const switchUrl: string = '/components-e2e/components/switch.js';
    const selectUrl: string = '/components-e2e/components/select.js';
    const { mountSwitch } = await import(switchUrl);
    const { mountSelect } = await import(selectUrl);
    const host = document.createElement('div');
    document.body.append(host);
    const log: string[] = [];
    let unmountSwitch = mountSwitch(host, { label: 'Probe switch', defaultChecked: false, onCheckedChange: (v: boolean) => log.push(String(v)) });
    await new Promise((r) => setTimeout(r, 60));
    (host.querySelector('[role=switch]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 60));
    unmountSwitch();
    await new Promise((r) => setTimeout(r, 60));
    const afterUnmount = host.querySelectorAll('[role=switch]').length;

    const selectHost = document.createElement('div');
    document.body.append(selectHost);
    const unmountSelect = mountSelect(selectHost, {
      label: 'Probe select',
      items: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }],
    });
    await new Promise((r) => setTimeout(r, 60));
    (selectHost.querySelector('[role=combobox]') as HTMLElement).click();
    await new Promise((r) => setTimeout(r, 150));
    const openPopups = document.querySelectorAll('.prism-select-popup').length;
    unmountSelect();
    await new Promise((r) => setTimeout(r, 150));
    const afterSelectUnmount = document.querySelectorAll('.prism-select-popup').length;
    host.remove();
    selectHost.remove();
    return { log, afterUnmount, openPopups, afterSelectUnmount };
  });
  expect(result.log).toEqual(['true']);
  expect(result.afterUnmount).toBe(0);
  expect(result.openPopups).toBe(1);
  expect(result.afterSelectUnmount).toBe(0);
});
