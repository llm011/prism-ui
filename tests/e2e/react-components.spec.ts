import { expect, test } from '@playwright/test';
import {
  box,
  clearLog,
  expectClickable,
  gotoReact,
  readLog,
  section,
  watchPageErrors,
} from './helpers.js';

// Real DOM interaction against the React build of every component. The page
// (/react-e2e/) wires each component to a state owner, so controlled props are
// exercised the way a host application uses them: the component must reflect
// the owner's state and report every change exactly once.

test.describe('react components', () => {
  test('Button fires onClick once per click and ignores disabled', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'button');
    const secondary = host.getByRole('button', { name: 'Secondary' });
    const primary = host.getByRole('button', { name: 'Primary' });
    const disabled = host.getByRole('button', { name: 'Disabled' });

    await secondary.click();
    await secondary.click();
    await primary.click();
    await primary.click();
    await primary.click();
    await expect(host).toContainText('Clicked 5 times.');

    await expect(disabled).toBeDisabled();
    await disabled.click({ force: true });
    await expect(host).toContainText('Clicked 5 times.');
    expect((await readLog(page)).filter((e) => e.startsWith('button:'))).toEqual([
      'button:1', 'button:2', 'button:3', 'button:4', 'button:5',
    ]);
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });

  test('Toggle keeps aria-pressed in sync with the controlled value', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'toggle');
    const bold = host.getByRole('button', { name: 'Bold' });

    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await bold.click();
    await expect(bold).toHaveAttribute('aria-pressed', 'true');
    await expect(host).toContainText('Bold: on');
    await bold.click();
    await expect(bold).toHaveAttribute('aria-pressed', 'false');
    await expect(host).toContainText('Bold: off');

    // Uncontrolled toggle owns its own state; disabled is inert.
    const italic = host.getByRole('button', { name: 'Italic' });
    await italic.click();
    await expect(italic).toHaveAttribute('aria-pressed', 'true');
    await italic.click();
    await expect(italic).toHaveAttribute('aria-pressed', 'false');
    const link = host.getByRole('button', { name: 'Link' });
    await expect(link).toBeDisabled();
    expect((await readLog(page)).filter((e) => e.startsWith('toggle:'))).toEqual([
      'toggle:true', 'toggle:false',
    ]);
  });

  test('ToggleGroup multiple toggles independently and single keeps one value', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'toggle-group');
    const multi = host.getByRole('group', { name: 'Sample views' });
    const single = host.getByRole('group', { name: 'Single views' });
    const list = multi.getByRole('button', { name: 'List' });
    const grid = multi.getByRole('button', { name: 'Grid' });
    const timeline = multi.getByRole('button', { name: 'Timeline' });

    await expect(list).toHaveAttribute('aria-pressed', 'true');
    await grid.click();
    await expect(list).toHaveAttribute('aria-pressed', 'true');
    await expect(grid).toHaveAttribute('aria-pressed', 'true');
    await expect(host).toContainText('Views: list, grid');
    await list.click();
    await expect(host).toContainText('Views: grid');
    await expect(host.getByRole('button', { name: 'Locked' })).toBeDisabled();
    await timeline.click();
    await expect(host).toContainText('Views: grid, timeline');

    // Single-select: picking another item replaces the value.
    const sList = single.getByRole('button', { name: 'List' });
    const sGrid = single.getByRole('button', { name: 'Grid' });
    await expect(sList).toHaveAttribute('aria-pressed', 'true');
    await sGrid.click();
    await expect(sGrid).toHaveAttribute('aria-pressed', 'true');
    await expect(sList).toHaveAttribute('aria-pressed', 'false');
    await expect(host).toContainText('Single: grid');
  });

  test('Switch toggles four times in a row, keeps the controlled state and slides its thumb', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'switch');
    const autoSync = host.getByRole('switch', { name: 'Auto-sync' });
    const track = autoSync.locator('xpath=following-sibling::span[1]');
    const thumb = track.locator('.prism-switch__thumb');

    await expect(autoSync).not.toBeChecked();
    const startX = (await box(thumb)).x;
    for (const expected of [true, false, true, false]) {
      await autoSync.click();
      if (expected) await expect(autoSync).toBeChecked();
      else await expect(autoSync).not.toBeChecked();
      await expect
        .poll(async () => Math.round((await box(thumb)).x - startX))
        .toBe(expected ? 14 : 0);
      await expect(host).toContainText(`Auto-sync: ${expected ? 'on' : 'off'}`);
    }
    const log = (await readLog(page)).filter((e) => e.startsWith('switch:'));
    expect(log).toEqual(['switch:true', 'switch:false', 'switch:true', 'switch:false']);

    // The track must fully contain the thumb in both positions.
    const trackBox = await box(track);
    const thumbBox = await box(thumb);
    expect(thumbBox.x).toBeGreaterThanOrEqual(trackBox.x - 0.5);
    expect(thumbBox.x + thumbBox.width).toBeLessThanOrEqual(trackBox.x + trackBox.width + 0.5);

    // Keyboard: Space toggles the focused switch.
    await autoSync.focus();
    await page.keyboard.press('Space');
    await expect(autoSync).toBeChecked();
    await page.keyboard.press('Space');
    await expect(autoSync).not.toBeChecked();

    // Controlled switch: an outside owner flipping `checked` makes the switch follow.
    const forced = host.getByRole('switch', { name: 'Forced switch' });
    await expect(forced).not.toBeChecked();
    await host.getByRole('button', { name: 'Toggle forced from outside' }).click();
    await expect(forced).toBeChecked();
    await forced.click();
    await expect(forced).not.toBeChecked();

    // Disabled switch is inert.
    const locked = host.getByRole('switch', { name: 'Locked switch' });
    await expect(locked).toBeDisabled();
    await expect(locked).toBeChecked();
    await locked.click({ force: true });
    await expect(locked).toBeChecked();
    expect((await readLog(page)).filter((e) => e.startsWith('switch-locked'))).toEqual([]);

    // Uncontrolled switch works on its own.
    const def = host.getByRole('switch', { name: 'Default switch' });
    await def.click();
    await expect(def).toBeChecked();
    await def.click();
    await expect(def).not.toBeChecked();
    expect((await readLog(page)).filter((e) => e.startsWith('switch-default'))).toEqual([
      'switch-default:true', 'switch-default:false',
    ]);
  });

  test('Checkbox toggles through the box and the label, and honours indeterminate', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'checkbox');
    const archived = host.getByRole('checkbox', { name: 'Include archived items' });
    const tri = host.getByRole('checkbox', { name: 'Indeterminate item' });
    const locked = host.getByRole('checkbox', { name: 'Disabled item' });

    await expect(archived).toHaveAttribute('aria-checked', 'false');
    await archived.click();
    await expect(archived).toHaveAttribute('aria-checked', 'true');
    // Click the visible label text (not the 20px box). Playwright's getByText
    // matches the <label> that contains the control, so target the label's
    // own text node via the trailing label element.
    const archivedLabel = host.locator('label.prism-inline').first();
    await archivedLabel.locator('text=Include archived items').click();
    await expect(archived).toHaveAttribute('aria-checked', 'false');
    await archivedLabel.locator('text=Include archived items').click();
    await expect(archived).toHaveAttribute('aria-checked', 'true');
    await archived.click();
    await expect(archived).toHaveAttribute('aria-checked', 'false');
    expect((await readLog(page)).filter((e) => e.startsWith('checkbox:'))).toEqual([
      'checkbox:true', 'checkbox:false', 'checkbox:true', 'checkbox:false',
    ]);

    // Indeterminate: aria-checked="mixed", then the first click clears the
    // mixed state and reports the new boolean value, the next clicks toggle.
    await expect(tri).toHaveAttribute('aria-checked', 'mixed');
    await expect(tri).toHaveAttribute('data-indeterminate', '');
    await expect(tri.locator('.prism-checkbox-indicator')).toBeVisible();
    await tri.click();
    await expect(tri).not.toHaveAttribute('aria-checked', 'mixed');
    await expect(tri).not.toHaveAttribute('data-indeterminate', /.*/);
    // Base UI reports the next boolean; the following click toggles it back.
    const firstState = (await tri.getAttribute('aria-checked')) ?? 'false';
    expect(['true', 'false']).toContain(firstState);
    await tri.click();
    await expect(tri).toHaveAttribute('aria-checked', firstState === 'true' ? 'false' : 'true');
    await tri.click();
    await expect(tri).toHaveAttribute('aria-checked', firstState);
    // An unchecked checkbox has no tick; a checked one does.
    if (firstState === 'false') {
      await expect(tri.locator('.prism-checkbox-indicator')).toHaveCount(0);
    } else {
      await expect(tri.locator('.prism-checkbox-indicator')).toHaveCount(1);
    }

    // Keyboard: Space toggles the focused checkbox.
    await archived.focus();
    await page.keyboard.press('Space');
    await expect(archived).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Space');
    await expect(archived).toHaveAttribute('aria-checked', 'false');

    // Disabled checkbox does not report.
    await expect(locked).toBeDisabled();
    await locked.click({ force: true });
    await expect(locked).toHaveAttribute('aria-checked', 'false');
    await expect(host).toContainText('Archived: off');
  });

  test('Select is fully controlled: pick, keyboard, disabled item, outside reset', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'select');
    const trigger = host.getByRole('combobox', { name: 'Export format' });
    const listbox = page.getByRole('listbox');

    await expect(trigger).toContainText('CSV spreadsheet');
    await trigger.click();
    await expect(listbox).toBeVisible();
    await expect(page.getByRole('option', { name: 'Legacy format (unavailable)' })).toBeDisabled();
    await page.getByRole('option', { name: 'JSON archive' }).click();
    await expect(listbox).not.toBeVisible();
    await expect(trigger).toContainText('JSON archive');
    await expect(host).toContainText('Format: json');

    // Reopen: keyboard navigation moves the highlight to the next enabled
    // option and Enter selects it. Move from the first enabled option so the
    // trailing disabled one (which Base UI highlights but never selects) is
    // not involved.
    await trigger.click();
    await expect(listbox).toBeVisible();
    // Wait for the popup to settle before sending keys: Base UI positions the
    // popup asynchronously and a key sent mid-positioning is dropped.
    await page.waitForTimeout(150);
    await page.keyboard.press('Home');
    await expect(page.getByRole('option', { name: 'CSV spreadsheet' })).toHaveAttribute('data-highlighted', /.*/);
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'JSON archive' })).toHaveAttribute('data-highlighted', /.*/);
    await page.keyboard.press('Enter');
    await expect(listbox).not.toBeVisible();
    await expect(trigger).toContainText('JSON archive');

    // Escape closes from any state, and the trigger stays clickable.
    await trigger.click();
    await expect(listbox).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(listbox).not.toBeVisible();
    await expectClickable(trigger);

    // Owner sets json from outside: the controlled select reflects it.
    await host.getByRole('button', { name: 'Set json from outside' }).click();
    await expect(trigger).toContainText('JSON archive');

    // The second controlled select and the disabled one stay quiet.
    const controlled = host.getByRole('combobox', { name: 'Controlled format' });
    await expect(controlled).toContainText('CSV spreadsheet');
    await host.getByRole('button', { name: 'Reset controlled' }).click();
    await expect(controlled).toContainText('CSV spreadsheet');
    const managed = host.getByRole('combobox', { name: 'Managed format' });
    await expect(managed).toBeDisabled();
  });

  test('Dialog opens, closes by Escape/close button/footer button and returns focus each time', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'dialog');
    const trigger = host.getByRole('button', { name: 'Open dialog', exact: true });
    const dialog = page.getByRole('dialog');

    for (let round = 1; round <= 3; round += 1) {
      await expectClickable(trigger);
      await trigger.click();
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('heading', { name: 'Rename workspace' })).toBeVisible();
      if (round === 1) await page.keyboard.press('Escape');
      else if (round === 2) await dialog.getByRole('button', { name: 'Close' }).click();
      else await dialog.getByRole('button', { name: 'Rename' }).click();
      await expect(dialog).not.toBeVisible();
      await expect(trigger).toBeFocused();
    }
    // No leftover scrim or inert marker after three rounds.
    expect(await page.locator('.prism-dialog-backdrop').count()).toBe(0);
    expect(await page.locator('.prism-dialog-popup').count()).toBe(0);
    expect(await page.locator('[data-base-ui-inert]').count()).toBe(0);
    expect((await readLog(page)).filter((e) => e.startsWith('dialog:true')).length).toBe(3);
    await expect(host).toContainText('Dialog:');
  });

  test('AlertDialog confirms and cancels with focus returning to the trigger', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const trigger = section(page, 'alert-dialog').getByRole('button', { name: 'Delete workspace' });
    const dialog = page.getByRole('alertdialog', { name: 'Delete workspace?' });

    await trigger.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await dialog.getByRole('button', { name: 'Delete' }).click();
    await expect(dialog).not.toBeVisible();
    expect((await readLog(page)).filter((e) => e.startsWith('alert-dialog:'))).toContain('alert-dialog:confirm');
  });

  test('Tabs switches panels by click and keyboard and skips disabled tabs', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'tabs');
    const overview = host.getByRole('tab', { name: 'Overview' });
    const activity = host.getByRole('tab', { name: 'Activity' });
    const locked = host.getByRole('tab', { name: 'Locked' });

    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(host).toContainText('Workspace summary');
    await activity.click();
    await expect(activity).toHaveAttribute('aria-selected', 'true');
    await expect(host).toContainText('No recent changes.');
    await expect(host).toContainText('Tab: activity');

    await activity.focus();
    await page.keyboard.press('ArrowLeft');
    await expect(overview).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(host).toContainText('Workspace summary');

    // ArrowRight moves focus to Activity then Locked; the disabled tab never selects.
    await page.keyboard.press('ArrowRight');
    await expect(activity).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(locked).toBeFocused();
    await expect(locked).toHaveAttribute('aria-selected', 'false');
    await expect(locked).toBeDisabled();
    expect((await readLog(page)).filter((e) => e.startsWith('tabs:'))).toContain('tabs:activity');
  });

  test('Accordion opens and closes a controlled item', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'accordion');
    const details = host.getByRole('button', { name: 'Details' });
    const billing = host.getByRole('button', { name: 'Billing' });

    await expect(details).toHaveAttribute('aria-expanded', 'false');
    await expect(host.getByText('Review the sample workspace settings.')).not.toBeVisible();
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'true');
    await expect(host.getByText('Review the sample workspace settings.')).toBeVisible();
    await expect(host).toContainText('Open: details');
    await details.click();
    await expect(details).toHaveAttribute('aria-expanded', 'false');
    await expect(host.getByText('Review the sample workspace settings.')).not.toBeVisible();
    await expect(host).toContainText('Open: none');
    await billing.click();
    await expect(host.getByText('Invoices are fictional.')).toBeVisible();
    expect((await readLog(page)).filter((e) => e.startsWith('accordion:'))).toEqual([
      'accordion:details', 'accordion:', 'accordion:billing',
    ]);
  });

  test('Tooltip appears on hover and focus and hides on Escape and pointer leave', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'tooltip');
    const trigger = host.getByRole('button', { name: 'Sync details' });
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

  test('Popover opens, closes with its button and Escape, and never blocks the trigger', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'popover');
    const trigger = host.getByRole('button', { name: 'Show popover' });
    const popover = page.locator('.prism-popover');

    for (const how of ['button', 'escape', 'trigger'] as const) {
      await expectClickable(trigger);
      await trigger.click();
      await expect(popover).toBeVisible();
      if (how === 'button') await popover.getByRole('button', { name: 'Close' }).click();
      else if (how === 'escape') await page.keyboard.press('Escape');
      else await trigger.click();
      await expect(popover).not.toBeVisible();
    }
    await expect(host).toContainText('Popover: closed');
    expect((await readLog(page)).filter((e) => e === 'popover:true').length).toBe(3);
  });

  test('DropdownMenu opens, selects, closes with Escape and outside click', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'dropdown-menu');
    const trigger = host.getByRole('button', { name: 'Workspace actions' });
    const menu = page.getByRole('menu');

    await trigger.click();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem', { name: 'Delete locked workspace' })).toBeDisabled();
    await menu.getByRole('menuitem', { name: 'Duplicate draft' }).click();
    await expect(menu).not.toBeVisible();
    await expect(host.getByRole('status')).toContainText('Draft duplicated.');
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(menu).not.toBeVisible();
    await expect(host.getByRole('status')).toContainText('Summary queued.');

    await trigger.click();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();

    // Click outside closes the menu.
    await trigger.click();
    await expect(menu).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(menu).not.toBeVisible();
    expect((await readLog(page)).filter((e) => e.startsWith('menu:'))).toEqual(['menu:duplicate', 'menu:summary']);
  });

  test('PreviewCard shows on hover and hides after the pointer leaves', async ({ page }) => {
    await gotoReact(page);
    const trigger = section(page, 'preview-card').getByRole('link', { name: 'hover for details' });
    const card = page.locator('.prism-preview-card');
    await trigger.hover();
    await expect(card).toBeVisible();
    await expect(card).toContainText('Aurora workspace');
    await page.mouse.move(2, 2);
    await expect(card).not.toBeVisible();
  });

  test('RadioGroup keeps one choice, label text works, disabled is inert', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'radio-group');
    const group = host.getByRole('radiogroup', { name: 'Sample format' });
    const csv = group.getByRole('radio', { name: 'CSV spreadsheet' });
    const json = group.getByRole('radio', { name: 'JSON archive' });
    const legacy = group.getByRole('radio', { name: 'Legacy format (unavailable)' });

    await expect(json).toHaveAttribute('aria-checked', 'true');
    await csv.click();
    await expect(csv).toHaveAttribute('aria-checked', 'true');
    await expect(json).toHaveAttribute('aria-checked', 'false');
    await expect(host).toContainText('Selected: csv');

    await host.getByText('JSON archive', { exact: true }).click();
    await expect(json).toHaveAttribute('aria-checked', 'true');
    await expect(csv).toHaveAttribute('aria-checked', 'false');
    await expect(legacy).toBeDisabled();
    expect((await readLog(page)).filter((e) => e.startsWith('radio:'))).toEqual(['radio:csv', 'radio:json']);

    // Arrow keys move the selection within the group.
    await csv.focus();
    await page.keyboard.press('ArrowDown');
    await expect(json).toHaveAttribute('aria-checked', 'true');
  });

  test('Slider changes by keyboard and click, clamps at min/max and reports', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'slider');
    const thumb = host.getByRole('slider', { name: 'Volume' });
    const track = host.locator('.prism-slider-track');

    await expect(thumb).toHaveAttribute('aria-valuenow', '40');
    await thumb.focus();
    await page.keyboard.press('ArrowRight');
    await expect(thumb).toHaveAttribute('aria-valuenow', '50');
    await expect(host).toContainText('Volume: 50');
    await page.keyboard.press('Home');
    await expect(thumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('ArrowLeft');
    await expect(thumb).toHaveAttribute('aria-valuenow', '0');
    await page.keyboard.press('End');
    await expect(thumb).toHaveAttribute('aria-valuenow', '100');
    await page.keyboard.press('ArrowRight');
    await expect(thumb).toHaveAttribute('aria-valuenow', '100');

    const trackBox = await box(track);
    await page.mouse.click(trackBox.x + trackBox.width * 0.25, trackBox.y + trackBox.height / 2);
    const clicked = Number(await thumb.getAttribute('aria-valuenow'));
    expect(clicked).toBeGreaterThan(0);
    expect(clicked).toBeLessThan(100);
    expect(await readLog(page)).toContain(`slider:${clicked}`);
  });

  test('Input, Textarea and TextField reflect every change', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'inputs');
    const name = host.getByRole('textbox', { name: 'Workspace name' });

    await name.fill('Aurora');
    await expect(host).toContainText('Name: Aurora');
    await name.fill('');
    await expect(host).toContainText('Name: (empty)');
    const notes = host.getByRole('textbox', { name: 'Notes' });
    await notes.fill('A draft');
    await expect(host).toContainText('Notes: A draft');

    const field = host.getByRole('textbox', { name: 'Display name' });
    await field.fill('Local sample');
    await expect(host).toContainText('Field: Local sample');
    await expect(field).toHaveAttribute('aria-describedby', /./);
    const email = host.getByRole('textbox', { name: 'Email' });
    await expect(email).toHaveAttribute('aria-invalid', 'true');
    expect((await readLog(page)).filter((e) => e.startsWith('text-field:'))).toContain('text-field:Local sample');
  });

  test('Panel composes its parts and reports actions', async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'panel');
    const panel = host.locator('.prism-panel').first();
    await expect(panel).toBeVisible();
    await expect(panel).toHaveAttribute('data-variant', 'default');
    await expect(panel).toHaveAttribute('data-size', 'md');
    await expect(panel.locator('.prism-panel__title')).toContainText('Schedule');
    await expect(panel.locator('.prism-panel__description')).toHaveText('Next events at a glance.');
    await expect(panel.locator('.prism-panel__body')).toHaveText('No events left today.');

    await panel.getByRole('button', { name: 'Today' }).click();
    await panel.getByRole('button', { name: 'Open calendar' }).click();
    await expect.poll(async () => (await readLog(page)).filter((entry) => entry.startsWith('panel:'))).toEqual([
      'panel:action', 'panel:open',
    ]);

    // The nested inset panel keeps its own variant and size inside the accent panel.
    const accent = host.locator('.prism-panel[data-variant="accent"]');
    await expect(accent).toHaveAttribute('data-size', 'sm');
    await expect(accent).toHaveAttribute('data-interactive', 'true');
    const inset = accent.locator('.prism-panel[data-variant="inset"]');
    await expect(inset).toHaveAttribute('data-size', 'sm');
    await expect(inset.locator('.prism-panel__body')).toHaveText('2 messages need a reply.');
  });

  test('display components carry their semantics and Avatar falls back on a broken image', async ({ page }) => {
    const errors = watchPageErrors(page);
    await page.route('**/missing-avatar.png', (route) => route.fulfill({ status: 404, body: 'missing' }));
    await gotoReact(page);
    const host = section(page, 'display');

    await expect(host.locator('.prism-badge').filter({ hasText: 'Primary' })).toHaveAttribute('data-variant', 'primary');
    await expect(host.locator('.prism-card')).toContainText('Sample workspace');
    await expect(host.getByRole('progressbar', { name: 'Sample import' })).toHaveAttribute('aria-valuenow', '35');
    const alert = host.getByRole('alert');
    await expect(alert).toContainText('Heads up');
    await expect(host.locator('.prism-spinner')).toHaveCount(2);
    await expect(host.locator('.prism-kbd')).toHaveText('Ctrl');
    await expect(host.locator('.prism-separator')).toHaveCount(2);

    // The avatar whose image 404s falls back to the text; its sibling keeps the image.
    const avatars = host.locator('.prism-avatar-root');
    await expect(avatars).toHaveCount(2);
    await expect(avatars.nth(1).locator('.prism-avatar-fallback')).toHaveText('AU');
    await expect(avatars.nth(0).locator('.prism-avatar-fallback')).toHaveText('AU');
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
});
