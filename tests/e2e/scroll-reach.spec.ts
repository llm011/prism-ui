import { expect, test } from '@playwright/test';
import { clearLog, gotoReact, gotoMounts, readLog, section, watchPageErrors } from './helpers.js';

// Real-browser coverage for onReachTop / onReachBottom boundary notifications.
// The component only reports geometry: it must not fetch, append or scroll
// itself, must stay silent on mount / no-overflow, fire once per entry and
// rearm after leaving the edge.

test.describe('React reach-edge callbacks', () => {
  test.beforeEach(async ({ page }) => {
    await gotoReact(page);
    await clearLog(page);
  });

  test('bottom and top fire on scroll, dwell without repeat and rearm', async ({ page }) => {
    const reach = section(page, 'scroll-area').locator('[data-testid="scroll-reach"]');
    const feed = reach.getByLabel('Reach feed');
    const events = reach.getByTestId('reach-events');

    // No event on mount at top, even with the threshold.
    await expect(events).toHaveText('(no events yet)');

    await feed.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(events).toContainText('bottom:');
    const first = (await events.textContent()) ?? '';

    // Dwelling at the bottom must not duplicate the notification.
    await feed.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(120);
    await expect(events).toHaveText(first);

    // Leave the edge, then re-enter: a second bottom event. Separate
    // evaluations so the browser dispatches both scroll events.
    await feed.evaluate((el) => { el.scrollTop = Math.max(0, el.scrollHeight - el.clientHeight - 120); });
    // Scroll events are dispatched as a task after the property assignment;
    // wait for the leave to be processed so the edge is rearmed.
    await page.waitForTimeout(150);
    await feed.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect.poll(async () => ((await events.textContent())?.match(/bottom:/g) ?? []).length).toBe(2);

    // Scroll back to top: top fires, then leave the edge and re-enter. Small
    // waits ensure each programmatic scroll dispatches its own event.
    await feed.evaluate((el) => { el.scrollTop = 0; });
    await expect(events).toContainText('top:0');
    await feed.evaluate((el) => { el.scrollTop = 120; });
    await page.waitForTimeout(120);
    await feed.evaluate((el) => { el.scrollTop = 0; });
    await expect.poll(async () => ((await events.textContent())?.match(/top:0/g) ?? []).length).toBe(2);

    const log = await readLog(page);
    expect(log.filter((entry) => entry === 'scroll-reach:bottom').length).toBeGreaterThanOrEqual(2);
    expect(log.filter((entry) => entry === 'scroll-reach:top').length).toBeGreaterThanOrEqual(2);
  });

  test('fires via keyboard Home/End without a wheel or programmatic scroll', async ({ page }) => {
    const reach = section(page, 'scroll-area').locator('[data-testid="scroll-reach"]');
    const feed = reach.getByLabel('Reach feed');
    await feed.focus();
    await page.keyboard.press('End');
    await expect.poll(() => feed.evaluate((el) => el.scrollTop)).toBeGreaterThan(200);
    await expect(reach.getByTestId('reach-events')).toContainText('bottom:');
    // Home may land inside the 48px threshold zone rather than exactly 0; wait
    // for the keyboard scroll itself before asserting the notification.
    await page.keyboard.press('Home');
    await expect.poll(() => feed.evaluate((el) => el.scrollTop)).toBeLessThanOrEqual(48);
    await expect(reach.getByTestId('reach-events')).toContainText('top:');
  });

  test('short non-overflowing list never fires; growing it enables edge events', async ({ page }) => {
    const short = section(page, 'scroll-area').locator('[data-testid="scroll-short"]');
    const area = short.getByLabel('Short list');
    const events = short.getByTestId('short-events');

    // At mount (2 rows, no overflow) no edge callback.
    await expect(events).toHaveText('(no events yet)');

    await short.getByRole('button', { name: 'Grow list' }).click();
    const metrics = await area.evaluate((el) => ({
      overflow: el.scrollHeight > el.clientHeight,
      max: el.scrollHeight - el.clientHeight,
    }));
    expect(metrics.overflow).toBe(true);

    // Growth itself is silent; only a real scroll to the new bottom fires.
    await expect(events).toHaveText('(no events yet)');
    await area.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(events).toContainText('short-bottom');
    await area.evaluate((el) => { el.scrollTop = 0; });
    await expect(events).toContainText('short-top');
  });

  test('append and prepend update geometry without edge events, then scrolling fires', async ({ page }) => {
    const reach = section(page, 'scroll-area').locator('[data-testid="scroll-reach"]');
    const feed = reach.getByLabel('Reach feed');
    const events = reach.getByTestId('reach-events');

    await reach.getByRole('button', { name: 'Append 3' }).click();
    await reach.getByRole('button', { name: 'Prepend 3' }).click();
    await page.waitForTimeout(100);
    // Content mutation is silent: no new event while staying at the top.
    await expect(events).toHaveText('(no events yet)');

    // Scroll to bottom after growth: bottom notification with new geometry.
    await feed.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(events).toContainText('bottom:');

    // Prepend shifted content but scroll position clamps; scroll top fires.
    await feed.evaluate((el) => { el.scrollTop = 0; });
    await expect(events).toContainText('top:0');
  });

  test('nested scrollers notify their own edges independently', async ({ page }) => {
    const wrap = section(page, 'scroll-area').locator('[data-testid="scroll-nested-reach"]');
    const inner = wrap.getByLabel('Nested inner reach');
    const outer = wrap.getByLabel('Nested outer reach');

    await inner.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect.poll(async () => readLog(page)).toContain('scroll-reach:nested-bottom');

    // Inner at bottom does not notify the outer's callbacks.
    const outerTop = await outer.evaluate((el) => el.scrollTop);
    expect(outerTop).toBe(0);

    // Outer still fits (intro + 72px inner + tail within 200px), so scrolling
    // the outer does nothing; scroll inner back to top and confirm top marker.
    await inner.evaluate((el) => { el.scrollTop = 0; });
    await expect.poll(async () => (await readLog(page)).filter((e) => e === 'scroll-reach:nested-top').length).toBeGreaterThan(0);
  });

  test('threshold fires before the exact edge (prefetch distance)', async ({ page }) => {
    // The feed uses reachThreshold=48: the bottom event should appear while
    // at least 48px of content remains.
    const reach = section(page, 'scroll-area').locator('[data-testid="scroll-reach"]');
    const feed = reach.getByLabel('Reach feed');
    await feed.evaluate((el) => {
      el.scrollTop = el.scrollHeight - el.clientHeight - 20;
    });
    await expect(reach.getByTestId('reach-events')).toContainText('bottom:');
  });
});

test.describe('Browser mount reach-edge parity', () => {
  test('mountScrollArea fires top/bottom callbacks with items and growth', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoMounts(page);
    const host = section(page, 'scroll-area');
    const reach = host.locator('#scroll-reach');
    const viewport = reach.getByLabel('Reach feed');
    const output = host.locator('#reach-out');

    await expect(output).toHaveText('(no events yet)');
    await viewport.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(output).toContainText('bottom:');

    await viewport.evaluate((el) => { el.scrollTop = 0; });
    await expect(output).toContainText('top:');

    // Append/prepend mutate the DOM (browser mount has no React state owner);
    // no event is emitted by the mutation itself.
    await host.getByRole('button', { name: 'Append 3' }).click();
    await host.getByRole('button', { name: 'Prepend 3' }).click();
    await page.waitForTimeout(100);
    const textAfterGrowth = (await output.textContent()) ?? '';
    expect(textAfterGrowth).not.toMatch(/bottom:\d+.*bottom:/);

    // Grow the short list from non-overflowing to overflowing and scroll it.
    const short = host.locator('#scroll-short').getByLabel('Short list');
    const shortOut = host.locator('#reach-short-out');
    await expect(shortOut).toHaveText('(no events yet)');
    await host.getByRole('button', { name: 'Grow short list' }).click();
    await expect.poll(() => short.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
    await expect(shortOut).toHaveText('(no events yet)');
    await short.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(shortOut).toContainText('short-bottom');
    await short.evaluate((el) => { el.scrollTop = 0; });
    await expect(shortOut).toContainText('short-top');
    expect(errors.filter((e) => !e.includes('404'))).toEqual([]);
  });
});

test.describe('Bar hugs padded shell inner edge', () => {
  test('LTR: bar right edge aligns to shell inner-right within border width; content not covered', async ({ page }) => {
    await gotoReact(page);
    const shell = section(page, 'scroll-area').locator('[data-testid="scroll-padded-shell"]');
    const area = shell.getByLabel('Padded shell scroll');
    const bar = area.locator('xpath=..').locator('xpath=./div[@aria-hidden="true" and contains(@class,"prism-scroll-area__scrollbar--vertical")]');
    await bar.waitFor();

    const geometry = await shell.evaluate((el, barEl) => {
      const shellRect = el.getBoundingClientRect();
      const shellStyle = getComputedStyle(el);
      const barRect = barEl.getBoundingClientRect();
      return {
        shellInnerRight: shellRect.right - parseFloat(shellStyle.borderRightWidth),
        barRight: barRect.right,
        barLeft: barRect.left,
      };
    }, await bar.elementHandle());
    // No padding gutter: at most the 1px border/rounding tolerance.
    expect(Math.abs(geometry.shellInnerRight - geometry.barRight)).toBeLessThanOrEqual(1.5);

    // Last content row must end before the bar's hit area.
    const lastRow = area.locator('li').last();
    const rowRight = await lastRow.evaluate((el) => el.getBoundingClientRect().right);
    expect(rowRight).toBeLessThanOrEqual(geometry.barLeft + 0.5);

    await shell.scrollIntoViewIfNeeded();
    await shell.screenshot({ path: 'test-results/scroll-shell-ltr.png' });
  });

  test('RTL: bar aligns to the logical inline-end (left in RTL) inner edge', async ({ page }) => {
    await gotoReact(page);
    const shell = section(page, 'scroll-area').locator('[data-testid="scroll-padded-shell"]');
    await shell.evaluate((el) => { el.setAttribute('dir', 'rtl'); });
    const area = shell.getByLabel('Padded shell scroll');
    const bar = area.locator('xpath=..').locator('xpath=./div[@aria-hidden="true" and contains(@class,"prism-scroll-area__scrollbar--vertical")]');
    await bar.waitFor();
    const geometry = await shell.evaluate((el, barEl) => {
      const shellRect = el.getBoundingClientRect();
      const shellStyle = getComputedStyle(el);
      const barRect = barEl.getBoundingClientRect();
      return {
        shellInnerLeft: shellRect.left + parseFloat(shellStyle.borderLeftWidth),
        barLeft: barRect.left,
        barRight: barRect.right,
      };
    }, await bar.elementHandle());
    expect(Math.abs(geometry.shellInnerLeft - geometry.barLeft)).toBeLessThanOrEqual(1.5);
  });

  test('narrow viewport keeps the same alignment and no page overflow', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 780 });
    await gotoReact(page);
    const shell = section(page, 'scroll-area').locator('[data-testid="scroll-padded-shell"]');
    const bar = shell.getByLabel('Padded shell scroll').locator('xpath=..').locator('xpath=./div[contains(@class,"prism-scroll-area__scrollbar--vertical")]');
    await bar.waitFor();
    const delta = await shell.evaluate((el, barEl) => {
      const r = el.getBoundingClientRect();
      const b = barEl.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.right - parseFloat(cs.borderRightWidth) - b.right;
    }, await bar.elementHandle());
    expect(Math.abs(delta)).toBeLessThanOrEqual(1.5);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(overflow).toBe(true);
    await shell.scrollIntoViewIfNeeded();
    await shell.screenshot({ path: 'test-results/scroll-shell-narrow.png' });
  });

  test('nested area inside a bleed shell does not inherit the outer bleed', async ({ page }) => {
    await gotoReact(page);
    const shell = section(page, 'scroll-area').locator('[data-testid="scroll-padded-shell"]');
    const inner = shell.getByLabel('Nested inside bleed shell');
    const innerRoot = inner.locator('xpath=..');
    const innerBar = innerRoot.locator('.prism-scroll-area__scrollbar--vertical');
    await innerBar.waitFor();

    // 1) The nested bar hugs its OWN root's right edge (no inherited negative
    //    margin on the nested root).
    const ownGap = await innerRoot.evaluate((el, barEl) => {
      const rootRect = el.getBoundingClientRect();
      const barRect = barEl.getBoundingClientRect();
      return rootRect.right - barRect.right;
    }, await innerBar.elementHandle());
    expect(Math.abs(ownGap)).toBeLessThanOrEqual(1.5);

    // 2) It does NOT reach the shell border edge: the outer viewport reserves
    //    shell bleed + bar track as content end padding (~22px here).
    const shellGap = await shell.evaluate((el, barEl) => {
      const shellRect = el.getBoundingClientRect();
      const shellCs = getComputedStyle(el);
      const barRect = barEl.getBoundingClientRect();
      return shellRect.right - parseFloat(shellCs.borderRightWidth) - barRect.right;
    }, await innerBar.elementHandle());
    expect(shellGap).toBeGreaterThan(15);
  });

  test('text inset is preserved for short list and disabled bar in a bleed shell', async ({ page }) => {
    await gotoReact(page);
    for (const [testid, label] of [
      ['scroll-padded-shell-short', 'Bleed short'],
      ['scroll-padded-shell-yoff', 'Bleed y-off'],
    ] as const) {
      const shell = section(page, 'scroll-area').locator(`[data-testid="${testid}"]`);
      const area = shell.getByLabel(label);
      const firstRow = area.locator('li').first();
      const inset = await shell.evaluate((el, rowEl) => {
        const shellRect = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const rowRect = rowEl.getBoundingClientRect();
        return rowRect.left - (shellRect.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft));
      }, await firstRow.elementHandle());
      // First row aligns with the shell's 12px content inset (±1px).
      expect(inset).toBeGreaterThanOrEqual(-1);
      expect(inset).toBeLessThanOrEqual(1);
    }
  });

  test('browser mount shell parity aligns the bar and keeps a hit area', async ({ page }) => {
    await gotoMounts(page);
    const host = section(page, 'scroll-area');
    const shell = host.locator('.e2e-shell').first();
    const bar = shell.getByLabel('Padded shell scroll').locator('xpath=..').locator('xpath=./div[contains(@class,"prism-scroll-area__scrollbar--vertical")]');
    await bar.waitFor();
    const delta = await shell.evaluate((el, barEl) => {
      const r = el.getBoundingClientRect();
      const b = barEl.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return r.right - parseFloat(cs.borderRightWidth) - b.right;
    }, await bar.elementHandle());
    expect(Math.abs(delta)).toBeLessThanOrEqual(1.5);
    // The bar retains its interactive hit width.
    const width = await bar.evaluate((el) => el.getBoundingClientRect().width);
    expect(width).toBeGreaterThanOrEqual(8);
  });
});
