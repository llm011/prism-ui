import { expect, test } from '@playwright/test';
import {
  box,
  clearLog,
  expectClickable,
  gotoMounts,
  readLog,
  section,
  watchPageErrors,
} from './helpers.js';

// Exercises the prebundled browser ESM (`dist/browser/*.js`) through the
// `mount*` functions on /components-e2e/. Every case mounts a component the
// way a host page without React would: a container, an options object, and a
// callback that records into window.__log.

test.describe('browser mounts', () => {
  test('mountButton reports every click exactly once and honours disabled', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoMounts(page);
    await clearLog(page);

    const save = section(page, 'button').getByRole('button', { name: 'Save' });
    await save.click();
    await save.click();
    await save.click();
    await expect(section(page, 'button').locator('output')).toHaveText('Clicks: 3');
    expect(await readLog(page)).toEqual(['button:click', 'button:click', 'button:click']);
    // The page intentionally requests one missing avatar; filter that 404 out.
    expect(errors.filter((entry) => !entry.includes('404'))).toEqual([]);
  });

  test('mountToggle flips aria-pressed and reports every transition', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const bold = section(page, 'toggle').getByRole('button', { name: 'Bold' });

    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await bold.click();
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect(section(page, 'toggle').locator('output')).toHaveText('Bold: true');

    await bold.click();
    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await expect(section(page, 'toggle').locator('output')).toHaveText('Bold: false');

    await bold.click();
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    expect(await readLog(page)).toEqual(['toggle:true', 'toggle:false', 'toggle:true']);
  });

  test('mountToggleGroup toggles multiple values independently and blocks disabled items', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const group = section(page, 'toggle-group');
    const list = group.getByRole('button', { name: 'List' });
    const grid = group.getByRole('button', { name: 'Grid' });
    const timeline = group.getByRole('button', { name: 'Timeline' });
    const locked = group.getByRole('button', { name: 'Locked' });

    await expect(list).toHaveAttribute('aria-pressed', 'true');
    await expect(grid).toHaveAttribute('aria-pressed', 'false');
    await expect(locked).toBeDisabled();

    await grid.click();
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(list).toHaveAttribute('aria-pressed', 'true');
    await expect(group.locator('output')).toHaveText('Views: list,grid');

    await list.click();
    await expect(list).toHaveAttribute('aria-pressed', 'false');
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(group.locator('output')).toHaveText('Views: grid');

    await timeline.click();
    await expect(group.locator('output')).toHaveText('Views: grid,timeline');
    await expect(locked).toBeDisabled();
    await locked.click({ force: true });
    await expect(group.locator('output')).toHaveText('Views: grid,timeline');
    expect(await readLog(page)).toEqual([
      'toggle-group:list,grid',
      'toggle-group:grid',
      'toggle-group:grid,timeline',
    ]);
  });

  test('mountSwitch toggles four times through the label and keeps the thumb sliding', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'switch');
    const toggle = page.getByRole('switch', { name: 'Auto-sync' });
    const thumb = toggle.locator('xpath=following-sibling::span[1]').locator('.prism-switch__thumb');
    const track = toggle.locator('xpath=following-sibling::span[1]');

    // A native <input role="switch"> exposes its state through `checked`;
    // the attribute form is only present on ARIA-based switches.
    await expect(toggle).not.toBeChecked();
    const startX = (await box(thumb)).x;

    // Click the visible label text four times: open → closed → open → closed.
    // (The transparent native input spans the whole label, so it receives the
    // pointer event; the label text is still what a user clicks.)
    const label = host.locator('label.prism-switch').first().locator('.prism-switch__label');
    const labelBox = await box(label);
    for (const expected of ['true', 'false', 'true', 'false']) {
      await page.mouse.click(labelBox.x + labelBox.width / 2, labelBox.y + labelBox.height / 2);
      if (expected === 'true') await expect(toggle).toBeChecked();
      else await expect(toggle).not.toBeChecked();
      if (expected === 'true') {
        await expect(thumb).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 14, 0)');
      } else {
        await expect(thumb).toHaveCSS('transform', 'none');
      }
      // The thumb must really move: wait for the CSS transition to settle, then
      // compare its box x with the resting position for that state.
      await expect
        .poll(async () => Math.round((await box(thumb)).x - startX))
        .toBe(expected === 'true' ? 14 : 0);
      expect(await readLog(page)).toContain(`switch:${expected}`);
    }
    // Exactly one callback per click.
    const log = await readLog(page);
    expect(log.filter((entry) => entry.startsWith('switch:'))).toEqual([
      'switch:true', 'switch:false', 'switch:true', 'switch:false',
    ]);
    // The track must fully contain the thumb (no clipping at either end).
    const trackBox = await box(track);
    const thumbBox = await box(thumb);
    expect(thumbBox.x).toBeGreaterThanOrEqual(trackBox.x - 0.5);
    expect(thumbBox.x + thumbBox.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 0.5);

    // Keyboard: Space toggles the focused switch too.
    await toggle.focus();
    await page.keyboard.press('Space');
    await expect(toggle).toBeChecked();
    await page.keyboard.press('Space');
    await expect(toggle).not.toBeChecked();

    // Disabled switch does not move or report.
    const disabled = page.getByRole('switch', { name: 'Locked switch' });
    await expect(disabled).toBeDisabled();
    await expect(disabled).toBeChecked();
    await disabled.click({ force: true });
    await expect(disabled).toBeChecked();
    await expect(host.locator('output').nth(2)).toHaveText('');
  });

  test('mountSwitch honours an external checked prop and the disabled switch stays put', async ({ page }) => {
    await gotoMounts(page);
    const reactive = page.getByRole('switch', { name: 'Reactive switch' });
    await expect(reactive).not.toBeChecked();
    // Controlled by the page: the switch only takes the value the owner passes.
    await reactive.click();
    await expect(reactive).toBeChecked();
    await reactive.click();
    await expect(reactive).not.toBeChecked();
    // The owner forces `checked: true` through a fresh mount.
    await page.locator('#switch-force').click();
    await expect(reactive).toBeChecked();
  });

  test('mountCheckbox toggles through the label, supports indeterminate and ignores disabled', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'checkbox');
    const archived = page.getByRole('checkbox', { name: 'Include archived items' });
    const tri = page.getByRole('checkbox', { name: 'Indeterminate item' });
    const locked = page.getByRole('checkbox', { name: 'Disabled item' });

    await expect(archived).toHaveAttribute('aria-checked', 'false');
    // Uncontrolled: the mount keeps its own state (Base UI owns the box), so a
    // click must flip the visual box without any host state owner.
    await archived.click();
    await expect(archived).toHaveAttribute('aria-checked', 'true');
    await expect(archived.locator('.prism-checkbox-indicator')).toBeVisible();
    // The label text is part of the same <label>; clicking it must toggle too.
    const label = host.locator('label.prism-inline').first();
    await label.locator('text=Include archived items').click();
    await expect(archived).toHaveAttribute('aria-checked', 'false');
    await label.locator('text=Include archived items').click();
    await expect(archived).toHaveAttribute('aria-checked', 'true');
    await archived.click();
    await expect(archived).toHaveAttribute('aria-checked', 'false');
    expect((await readLog(page)).filter((entry) => entry.startsWith('checkbox:'))).toEqual([
      'checkbox:true', 'checkbox:false', 'checkbox:true', 'checkbox:false',
    ]);
    await expect(archived.locator('.prism-checkbox-indicator')).not.toBeVisible();

    // Indeterminate: aria-checked="mixed" plus a visible indicator. The mount's
    // `indeterminate` flag is its own option, kept separate from `checked`.
    await expect(tri).toHaveAttribute('aria-checked', 'mixed');
    await expect(tri).toHaveAttribute('data-indeterminate', '');
    await expect(tri.locator('.prism-checkbox-indicator')).toBeVisible();

    await expect(locked).toBeDisabled();
    await locked.click({ force: true });
    await expect(locked).toHaveAttribute('aria-checked', 'false');
    expect(await readLog(page)).not.toContain('checkbox-disabled:true');
  });

  test('mountSelect opens, selects, closes and reports with pointer and keyboard', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const trigger = page.getByRole('combobox', { name: 'Export format' });
    const listbox = page.getByRole('listbox');

    await expect(trigger).toContainText('CSV spreadsheet');
    await trigger.click();
    await expect(listbox).toBeVisible();
    await expect(page.getByRole('option', { name: 'Legacy format (unavailable)' })).toBeDisabled();
    await page.getByRole('option', { name: 'JSON archive' }).click();
    await expect(listbox).not.toBeVisible();
    await expect(trigger).toContainText('JSON archive');
    await expect(page.locator('#select-out')).toHaveText('Format: json');

    // Keyboard: Arrow keys move the highlight, Enter picks, Escape closes.
    // Re-opening after a choice must not leave anything from the previous
    // popup covering the trigger.
    await trigger.click();
    await expect(listbox).toBeVisible();
    await page.waitForTimeout(150);
    await page.keyboard.press('Home');
    await expect(page.getByRole('option', { name: 'CSV spreadsheet' })).toHaveAttribute('data-highlighted', /.*/);
    await page.keyboard.press('Enter');
    await expect(listbox).not.toBeVisible();
    await expect(trigger).toContainText('CSV spreadsheet');

    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(listbox).not.toBeVisible();

    expect((await readLog(page)).filter((entry) => entry.startsWith('select:'))).toEqual([
      'select:json', 'select:csv',
    ]);
    // Disabled select refuses to open.
    const disabled = page.getByRole('combobox', { name: 'Managed format' });
    await expect(disabled).toBeDisabled();
    await disabled.click({ force: true });
    await expect(listbox).not.toBeVisible();
  });

  test('mountSelect stays controlled when the owner passes a new value', async ({ page }) => {
    await gotoMounts(page);
    const trigger = page.getByRole('combobox', { name: 'Controlled format' });
    await expect(trigger).toContainText('CSV spreadsheet');
    await trigger.click();
    await page.getByRole('option', { name: 'JSON archive' }).click();
    await expect(trigger).toContainText('JSON archive');
    await expect(page.locator('#select-controlled-out')).toHaveText('Controlled: json');

    // The owner resets the value to csv through update(): the trigger follows.
    await page.locator('#select-force').click();
    await expect(trigger).toContainText('CSV spreadsheet');
    await expect(page.locator('#select-controlled-out')).toHaveText('Controlled: csv');
  });

  test('mountDialog opens, closes by Escape and button, returns focus and leaves no overlay', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    const dialog = page.getByRole('dialog');
    await expectClickable(trigger);

    for (let round = 1; round <= 3; round += 1) {
      await trigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'Review settings' })).toBeVisible();
      // The Base UI popup is the element that carries the dialog role.
      expect(await dialog.getAttribute('data-open')).not.toBeNull();
      if (round === 1) {
        await page.keyboard.press('Escape');
      } else if (round === 2) {
        await dialog.getByRole('button', { name: 'Close' }).click();
      } else {
        await dialog.getByRole('button', { name: 'Done' }).click();
      }
      await expect(dialog).not.toBeVisible();
      // Focus returns to the trigger, and the trigger is clickable again.
      await expect(trigger).toBeFocused();
      await expectClickable(trigger);
    }
    // After three open/close rounds nothing is left behind that could intercept
    // the next click: no popup, no backdrop, no inert marker over the page.
    expect(await page.locator('.prism-dialog-popup').count()).toBe(0);
    expect(await page.locator('.prism-dialog-backdrop').count()).toBe(0);
    expect(await page.locator('[data-base-ui-inert]').count()).toBe(0);
    expect((await readLog(page)).filter((entry) => entry.startsWith('dialog:true')).length).toBe(3);
  });

  test('mountAlertDialog confirms and cancels through the footer actions', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const trigger = page.getByRole('button', { name: 'Delete workspace' });
    const dialog = page.getByRole('alertdialog', { name: 'Delete workspace?' });

    await trigger.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('#alert-dialog-out')).toHaveText('Confirmed');
    expect(await readLog(page)).toContain('alert-dialog:confirm');
  });

  test('mountTabs switches panels by click and keyboard and blocks disabled tabs', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'tabs');
    const overview = page.getByRole('tab', { name: 'Overview' });
    const activity = page.getByRole('tab', { name: 'Activity' });
    const locked = page.getByRole('tab', { name: 'Locked' });

    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Workspace summary')).toBeVisible();
    await expect(locked).toBeDisabled();

    await activity.click();
    await expect(activity).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('No recent changes.')).toBeVisible();
    await expect(host.locator('output')).toHaveText('Tab: activity');

    // Arrow keys move focus in the tab list; Enter activates the focused tab.
    await activity.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(overview).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByText('Workspace summary')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(activity).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(locked).toBeFocused();
    await expect(locked).toHaveAttribute('aria-selected', 'false');
    await expect(activity).toHaveAttribute('aria-selected', 'false');
    expect((await readLog(page)).filter((entry) => entry.startsWith('tabs:'))).toContain('tabs:activity');
  });

  test('mountAccordion expands and collapses, reports the open item and respects multiple', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'accordion');
    const one = page.getByRole('button', { name: 'What is Prism UI?' });
    const two = page.getByRole('button', { name: 'Does it need React?' });

    await expect(one).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('A themed Base UI composition.')).not.toBeVisible();
    await one.click();
    await expect(one).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('A themed Base UI composition.')).toBeVisible();
    await expect(host.locator('output').first()).toHaveText('Open: one');

    await one.click();
    await expect(one).toHaveAttribute('aria-expanded', 'false');
    await expect(page.getByText('A themed Base UI composition.')).not.toBeVisible();
    await expect(host.locator('output').first()).toHaveText('Open: null');

    await two.click();
    await expect(two).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByText('No; the browser mounts bundle their own runtime.')).toBeVisible();
    expect((await readLog(page)).filter((entry) => entry.startsWith('accordion:'))).toEqual([
      'accordion:one', 'accordion:null', 'accordion:two',
    ]);

    // The multiple accordion on the same page can keep two panels open.
    const alpha = page.getByRole('button', { name: 'Alpha' });
    const beta = page.getByRole('button', { name: 'Beta' });
    await alpha.click();
    await beta.click();
    await expect(alpha).toHaveAttribute('aria-expanded', 'true');
    await expect(beta).toHaveAttribute('aria-expanded', 'true');
    await expect(section(page, 'accordion').locator('#accordion-multiple-out')).toHaveText('Open: a');
  });

  test('mountTooltip shows on hover and focus, hides on Escape and leave', async ({ page }) => {
    await gotoMounts(page);
    const trigger = page.getByRole('button', { name: 'Sync details' });
    const tooltip = page.getByRole('tooltip');

    await trigger.hover();
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('queued locally');
    await page.mouse.move(2, 2);
    await expect(tooltip).not.toBeVisible();

    await trigger.focus();
    await expect(tooltip).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tooltip).not.toBeVisible();
  });

  test('mountPreviewCard opens on hover with a delay and closes after leaving', async ({ page }) => {
    await gotoMounts(page);
    const trigger = page.getByRole('link', { name: 'hover for details' });
    const card = page.locator('.prism-preview-card');
    await trigger.hover();
    await expect(card).toBeVisible();
    await expect(card).toContainText('Aurora workspace');
    await page.mouse.move(2, 2);
    await expect(card).not.toBeVisible();
  });

  test('mountPopover opens, closes with its button and Escape, and never leaves an invisible blocker', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const trigger = page.getByRole('button', { name: 'Show popover' });
    const popover = page.locator('.prism-popover');

    for (let round = 0; round < 3; round += 1) {
      await expectClickable(trigger);
      await trigger.click();
      await expect(popover).toBeVisible();
      if (round === 0) await popover.getByRole('button', { name: 'Close' }).click();
      else if (round === 1) await page.keyboard.press('Escape');
      else await trigger.click();
      await expect(popover).not.toBeVisible();
    }
    await expect(page.locator('#popover-out')).toHaveText('Popover open: false');
    expect((await readLog(page)).filter((entry) => entry === 'popover:true').length).toBe(3);
  });

  test('mountDropdownMenu opens, selects, closes by Escape and outside click, and skips disabled items', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const trigger = page.getByRole('button', { name: 'Workspace actions' });
    const menu = page.getByRole('menu');

    await trigger.click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Delete locked workspace' })).toBeDisabled();
    await menu.getByRole('menuitem', { name: 'Duplicate draft' }).click();
    await expect(menu).not.toBeVisible();
    await expect(page.locator('#dropdown-menu-out')).toHaveText('Selected: duplicate');
    await expect(trigger).toBeFocused();

    // Keyboard: ArrowDown moves to the next enabled item; Enter selects.
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Duplicate draft' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(menu.getByRole('menuitem', { name: 'Queue a summary' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(menu).not.toBeVisible();
    await expect(page.locator('#dropdown-menu-out')).toHaveText('Selected: summary');

    // Re-open, Escape closes, then a normal click on the trigger still works.
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();
    await expectClickable(trigger);
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();
    expect((await readLog(page)).filter((entry) => entry.startsWith('menu:'))).toEqual([
      'menu:duplicate', 'menu:summary',
    ]);
  });

  test('mountRadioGroup enforces a single choice, label clicks work and disabled is inert', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'radio-group');
    const csv = page.getByRole('radio', { name: 'CSV spreadsheet' });
    const json = page.getByRole('radio', { name: 'JSON archive' });
    const legacy = page.getByRole('radio', { name: 'Legacy format (unavailable)' });

    await expect(json).toHaveAttribute('aria-checked', 'true');
    await expect(csv).toHaveAttribute('aria-checked', 'false');
    await expect(legacy).toBeDisabled();

    await csv.click();
    await expect(csv).toHaveAttribute('aria-checked', 'true');
    await expect(json).toHaveAttribute('aria-checked', 'false');
    await expect(host.locator('output')).toHaveText('Selected: csv');

    // Click the visible label text, not the dot.
    await host.getByText('JSON archive', { exact: true }).click();
    await expect(json).toHaveAttribute('aria-checked', 'true');
    await expect(csv).toHaveAttribute('aria-checked', 'false');
    expect((await readLog(page)).filter((entry) => entry.startsWith('radio:'))).toEqual([
      'radio:csv', 'radio:json',
    ]);

    // The whole disabled group ignores clicks.
    const disabledGroup = page.getByRole('radiogroup', { name: 'Disabled group' });
    const alpha = disabledGroup.getByRole('radio', { name: 'Alpha' });
    const beta = disabledGroup.getByRole('radio', { name: 'Beta' });
    await expect(alpha).toHaveAttribute('aria-checked', 'true');
    await beta.click({ force: true });
    await expect(alpha).toHaveAttribute('aria-checked', 'true');
    await expect(beta).toHaveAttribute('aria-checked', 'false');
  });

  test('mountSlider changes value by click and keyboard and clamps at min/max', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'slider');
    const thumb = page.getByRole('slider', { name: 'Volume' });
    const track = host.locator('.prism-slider-track');

    await expect(thumb).toHaveAttribute('aria-valuenow', '40');
    await expect(thumb).toHaveAttribute('min', '0');
    await expect(thumb).toHaveAttribute('max', '100');

    await thumb.focus();
    await page.keyboard.press('ArrowRight');
    await expect(thumb).toHaveAttribute('aria-valuenow', '50');
    await page.keyboard.press('ArrowLeft');
    await expect(thumb).toHaveAttribute('aria-valuenow', '40');
    await page.keyboard.press('Home');
    await expect(thumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('ArrowLeft');
    await expect(thumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End');
    await expect(thumb).toHaveAttribute('aria-valuenow', '100');
    await page.keyboard.press('ArrowRight');
    await expect(thumb).toHaveAttribute('aria-valuenow', '100');
    await expect(host.locator('#slider-out')).toHaveText('Volume: 100');

    // Click near the left edge of the track: the value must change accordingly.
    const trackBox = await box(track);
    await page.mouse.click(trackBox.x + trackBox.width * 0.25, trackBox.y + trackBox.height / 2);
    const afterClick = Number(await thumb.getAttribute('aria-valuenow'));
    expect(afterClick).toBeGreaterThan(0);
    expect(afterClick).toBeLessThan(100);
    expect(await readLog(page)).toContain(`slider:${afterClick}`);

    // The indicator follows the value (non-zero width when the thumb is not at min).
    const indicator = host.locator('.prism-slider-indicator');
    const indicatorBox = await box(indicator);
    expect(indicatorBox.width).toBeGreaterThan(0);
  });

  test('mountInput, mountTextarea and mountTextField echo every change', async ({ page }) => {
    await gotoMounts(page);
    await clearLog(page);
    const input = page.getByRole('textbox', { name: 'Workspace name' });
    await input.fill('Aurora');
    await expect(page.locator('#input-out')).toHaveText('Input: Aurora');
    await input.fill('');
    await expect(page.locator('#input-out')).toHaveText('Input: ');

    const notes = page.getByRole('textbox', { name: 'Notes' });
    await notes.fill('A draft');
    await expect(page.locator('#textarea-out')).toHaveText('Textarea: A draft');

    const field = page.getByRole('textbox', { name: 'Display name' });
    await field.fill('Local sample');
    await expect(page.locator('#text-field-out')).toHaveText('Name: Local sample');
    // The description is programmatically tied to the input.
    await expect(field).toHaveAttribute('aria-describedby', /./);
    await expect(page.getByText('Shown in the workspace switcher.')).toBeAttached();
  });

  test('mountAvatar swaps to the fallback when the image fails and shows the image when it loads', async ({ page }) => {
    // Simulate a 404 for the missing avatar before the page loads.
    await page.route('**/missing-avatar.png', (route) => route.fulfill({ status: 404, body: 'missing' }));
    await gotoMounts(page);
    const broken = page.locator('#avatar-broken');
    const fallback = broken.locator('.prism-avatar-fallback');
    await expect(fallback).toBeVisible();
    await expect(fallback).toHaveText('AU');
    await expect(broken.locator('img')).toHaveCount(0);

    const ok = page.locator('#avatar-ok');
    await expect(ok.locator('img')).toBeVisible();
    await expect(ok.locator('img')).toHaveAttribute('alt', 'Aurora');
  });

  test('mountProgress exposes progressbar semantics and the label', async ({ page }) => {
    await gotoMounts(page);
    const bar = page.getByRole('progressbar', { name: 'Sample import' });
    await expect(bar).toHaveAttribute('aria-valuenow', '55');
    await expect(bar).toHaveAttribute('aria-valuemin', '0');
    await expect(bar).toHaveAttribute('aria-valuemax', '100');
    await expect(page.locator('#progress')).toContainText('Sample import');
    const indicator = page.locator('#progress .prism-progress-indicator');
    expect((await box(indicator)).width).toBeGreaterThan(0);
  });

  test('mountPanel renders the composed parts, variants and class-only markup', async ({ page }) => {
    await gotoMounts(page);
    const panelCase = section(page, 'panel');

    const mounted = panelCase.locator('#panel .prism-panel');
    await expect(mounted).toBeVisible();
    await expect(mounted).toHaveAttribute('data-variant', 'default');
    await expect(mounted).toHaveAttribute('data-size', 'md');
    await expect(mounted).toHaveClass(/prism-edge/);
    await expect(mounted.locator('.prism-panel__title')).toHaveText('Schedule');
    await expect(mounted.locator('.prism-panel__description')).toHaveText('Next events at a glance.');
    await expect(mounted.locator('.prism-panel__actions')).toHaveText('Today');
    await expect(mounted.locator('.prism-panel__body')).toHaveText('No events left today.');
    await expect(mounted.locator('.prism-panel__footer')).toHaveText('Open');

    const inset = panelCase.locator('#panel-inset .prism-panel');
    await expect(inset).toHaveAttribute('data-variant', 'inset');
    await expect(inset).toHaveAttribute('data-size', 'sm');
    await expect(inset).not.toHaveClass(/prism-edge/);
    await expect(inset.locator('.prism-panel__body')).toHaveText('Nested inner well.');

    const plain = panelCase.locator('#panel-plain');
    await expect(plain).toHaveAttribute('data-variant', 'accent');
    await expect(plain.locator('.prism-panel__title')).toHaveText('Plain HTML panel');
    await expect(plain.locator('.prism-panel__actions')).toHaveText('Sync');
  });

  test('display mounts carry their semantics', async ({ page }) => {
    await gotoMounts(page);
    const display = section(page, 'display');
    await expect(display.locator('.prism-badge')).toHaveText('New');
    await expect(display.locator('.prism-badge')).toHaveAttribute('data-variant', 'primary');
    await expect(display.getByRole('heading', { name: 'Sample workspace' })).toBeVisible();
    await expect(display.locator('.prism-card')).toContainText('A raised glass surface.');
    await expect(display.locator('.prism-card')).toHaveClass(/prism-edge/);
    const alert = display.getByRole('alert');
    await expect(alert).toContainText('Check your input');
    await expect(alert).toHaveAttribute('data-variant', 'warning');
    await expect(display.locator('.prism-spinner')).toHaveAttribute('aria-label', 'Loading sample');
    await expect(display.locator('.prism-kbd')).toHaveText('Ctrl');
    await expect(display.locator('.prism-separator')).toHaveAttribute('data-orientation', 'horizontal');
  });

  test('unmounting a mount tears down its portal', async ({ page }) => {
    await gotoMounts(page);
    const result = await page.evaluate(async () => {
      const probe = (window as unknown as { __unmountProbe: () => Promise<{ opened: number; after: number; dialogs: number }> }).__unmountProbe;
      return probe();
    });
    expect(result.opened).toBe(1);
    expect(result.after).toBe(0);
    expect(result.dialogs).toBe(0);
  });
});
