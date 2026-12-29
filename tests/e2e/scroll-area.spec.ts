import { expect, test, type Locator } from '@playwright/test';
import { box, clearLog, gotoReact, gotoMounts, readLog, section, watchPageErrors } from './helpers.js';

// Real-browser coverage for the composed ScrollArea: native scrolling, the
// custom scrollbar visibility/geometry, keyboard reachability, programmatic
// scroll via viewportRef, nested/horizontal areas and narrow/mobile layout.

/** The primary 20-row vertical fixture in the React harness case. */
function mainArea(host: Locator): Locator {
  return host.getByLabel('Scroll area fixture');
}

test.describe('React ScrollArea', () => {
  test('scrolls natively, reports scroll events and updates geometry', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoReact(page);
    await clearLog(page);
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);

    await expect(viewport).toBeVisible();
    // Content (20 rows) overflows the 180px box.
    const metrics = await viewport.evaluate((el) => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight);

    // Native wheel scrolling fires the viewport handler and the log.
    await viewport.hover();
    await page.mouse.wheel(0, 250);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(50);
    const log = await readLog(page);
    expect(log.filter((entry) => entry.startsWith('scroll-area:'))).not.toEqual([]);
    await expect(host.getByTestId('scroll-position')).toContainText(/scrollTop: \d+/);
    // The shared harness intentionally 404s one missing avatar.
    expect(errors.filter((entry) => !entry.includes('404'))).toEqual([]);
  });

  test('viewportRef-driven buttons scroll to top and bottom', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);

    await host.getByRole('button', { name: 'Bottom' }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);

    await host.getByRole('button', { name: 'Top' }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);
  });

  test('the viewport is keyboard-focusable and scrolls with keyboard', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);

    await viewport.focus();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('End');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    await page.keyboard.press('Home');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);

    // Focus ring is visible and clipped inside the root (negative offset).
    await expect(viewport).toHaveCSS('outline-style', 'solid');
  });

  test('the custom vertical scrollbar appears with overflow and the thumb tracks scroll', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);
    const root = viewport.locator('xpath=..');
    const bar = root.locator('.prism-scroll-area__scrollbar--vertical');
    const thumb = bar.locator('.prism-scroll-area__thumb');

    await expect(bar).toBeVisible();
    await expect(thumb).toBeVisible();
    // Base UI positions the thumb with a transform; it moves with scroll.
    const transformAtTop = await thumb.evaluate((el) => el.style.transform);
    expect(transformAtTop).toMatch(/translate3d\(0(?:px|, 0px)/);

    await viewport.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect.poll(() => thumb.evaluate((el) => el.style.transform)).not.toBe(transformAtTop);
  });

  test('the bar stays hidden when content fits and the viewport leaves tab order', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const fitting = host.locator('.prism-scroll-area').filter({ has: page.getByLabel('Fitting scroll area') });
    const viewport = fitting.getByLabel('Fitting scroll area');
    await expect(viewport).toBeVisible();
    await expect.poll(() => viewport.evaluate((el) => el.scrollHeight <= el.clientHeight)).toBe(true);
    // Base UI removes the bar when there is no overflow.
    await expect(fitting.locator('.prism-scroll-area__scrollbar')).toHaveCount(0);
    await expect(fitting).not.toHaveAttribute('data-has-overflow-y');
    // Non-scrollable viewports are removed from the tab order.
    await expect(viewport).toHaveAttribute('tabindex', '-1');
  });

  test('nested scroll areas scroll independently', async ({ page }) => {
    await gotoReact(page);
    const nested = section(page, 'scroll-area').locator('[data-testid="scroll-nested"]');
    const inner = nested.getByLabel('Inner scroll area');
    const outer = nested.getByLabel('Outer scroll area');

    await expect(inner).toBeVisible();
    await inner.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => inner.evaluate((el) => el.scrollTop)).toBeGreaterThan(40);
    // The outer area fits its content, so its scroll position stays zero.
    expect(await outer.evaluate((el) => el.scrollTop)).toBe(0);

    // Hovering the outer area (outside the inner viewport) and scrolling does
    // not move the inner area.
    await outer.hover();
    const innerTop = await inner.evaluate((el) => el.scrollTop);
    await page.mouse.wheel(0, 120);
    await expect.poll(() => inner.evaluate((el) => el.scrollTop)).toBe(innerTop);
  });

  test('horizontalScrollbar renders and the viewport scrolls horizontally', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const viewport = host.getByLabel('Horizontal scroll area');
    const root = viewport.locator('xpath=..');
    const bar = root.locator('.prism-scroll-area__scrollbar--horizontal');

    await expect(bar).toBeVisible();
    const metrics = await viewport.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }));
    expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth);

    await viewport.evaluate((el) => { el.scrollLeft = 200; });
    await expect.poll(() => viewport.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);
  });

  test('hover visibility fades the bar at rest and reveals it on hover/scroll', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const area = host.getByLabel('Hover visibility scroll area');
    const viewport = area;
    const bar = area.locator('xpath=..').locator('.prism-scroll-area__scrollbar--vertical');
    await area.scrollIntoViewIfNeeded();
    // Base UI removes the bar until overflow is measured.
    await expect(bar).toBeVisible();

    // At rest the bar is present but transparent (opacity 0), so it still
    // occupies the track and does not shift layout.
    await expect(bar).toHaveCSS('opacity', '0');
    // The invisible strip must not swallow pointer/wheel events at rest.
    await expect(bar).toHaveCSS('pointer-events', 'none');
    const barBox = await box(bar);
    const hitAtRest = await page.evaluate(({ x, y }: { x: number; y: number }) => {
      const el = document.elementFromPoint(x, y);
      return el?.closest('.prism-scroll-area__scrollbar') ? 'bar' : 'viewport-or-content';
    }, { x: barBox.x + barBox.width / 2, y: barBox.y + barBox.height / 2 });
    expect(hitAtRest).toBe('viewport-or-content');
    await viewport.hover();
    await expect(bar).toHaveCSS('opacity', '1');

    // Scrolling keeps it visible even if the pointer is over the viewport.
    await page.mouse.wheel(0, 160);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
    await expect(bar).toHaveCSS('opacity', '1');
    await expect(bar).toHaveCSS('pointer-events', 'auto');
  });

  test('disabling the vertical bar still allows keyboard and wheel scrolling', async ({ page }) => {
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const area = host.getByLabel('Bar disabled scroll area');
    const viewport = area;

    await expect(area.locator('xpath=..').locator('.prism-scroll-area__scrollbar--vertical')).toHaveCount(0);
    await viewport.focus();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('End');
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);

    await viewport.evaluate((el) => { el.scrollTop = 0; });
    await viewport.hover();
    await page.mouse.wheel(0, 120);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  });

  test('nested visibility modes are scoped to each area (always inner stays visible)', async ({ page }) => {
    await gotoReact(page);
    const wrap = section(page, 'scroll-area').locator('[data-testid="scroll-nested-hover-always"]');
    const innerViewport = wrap.getByLabel('Always inner in hover outer');
    const innerRoot = innerViewport.locator('xpath=..');
    const innerBar = innerRoot.locator('.prism-scroll-area__scrollbar--vertical');
    const outerRoot = wrap.getByLabel('Hover outer always inner').locator('xpath=..');

    await innerBar.waitFor();
    // Idle: the outer is hover-mode but the inner is always-mode, so its own
    // direct bar must stay opaque (the old descendant selector hid it).
    await expect(innerBar).toHaveCSS('opacity', '1');

    // Hovering the outer blank area must not reveal the inner's bar through
    // an ancestor selector; it is already always-visible, so just confirm the
    // outer's hover class does not force opacity on the inner bar.
    const outerBox = await box(outerRoot);
    await page.mouse.move(outerBox.x + 12, outerBox.y + 8);
    await page.waitForTimeout(150);
    await expect(innerBar).toHaveCSS('opacity', '1');
  });

  test('two hover-mode nested areas: hovering outer blank does not show the inner bar', async ({ page }) => {
    await gotoReact(page);
    const wrap = section(page, 'scroll-area').locator('[data-testid="scroll-nested-hover-hover"]');
    const innerViewport = wrap.getByLabel('Hover inner in hover outer');
    const innerRoot = innerViewport.locator('xpath=..');
    const innerBar = innerRoot.locator('.prism-scroll-area__scrollbar--vertical');
    const outerRoot = wrap.getByLabel('Hover outer hover inner').locator('xpath=..');

    await innerBar.waitFor();
    await expect(innerBar).toHaveCSS('opacity', '0');

    // Hover the outer intro strip, outside the inner viewport.
    const outerBox = await box(outerRoot);
    await page.mouse.move(outerBox.x + 20, outerBox.y + 14);
    await page.waitForTimeout(200);
    await expect(innerBar).toHaveCSS('opacity', '0');

    // Hovering the inner itself reveals its bar (direct-child selector).
    await innerViewport.hover();
    await expect(innerBar).toHaveCSS('opacity', '1');
  });
});

test.describe('ScrollArea browser mount', () => {
  test('mountScrollArea renders the same structure and exposes viewport/scrollTo', async ({ page }) => {
    const errors = watchPageErrors(page);
    await gotoMounts(page);
    await clearLog(page);
    const host = section(page, 'scroll-area');
    const viewport = host.getByLabel('Scroll area fixture');

    await expect(viewport).toBeVisible();
    // Scope to the primary mount: the section now hosts reach/shell/short mounts.
    await expect(host.locator('#scroll-area .e2e-scroll-item')).toHaveCount(20);

    await host.getByRole('button', { name: 'Scroll bottom' }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
    await expect(host.locator('#scroll-area-out')).toContainText('scrollTop:');

    await host.getByRole('button', { name: 'Scroll top' }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0);

    const log = await readLog(page);
    expect(log.some((entry) => entry.startsWith('scroll-area:'))).toBe(true);
    expect(errors.filter((entry) => !entry.includes('404'))).toEqual([]);
  });

  test('the mounted thumb is hit-testable and dragging it scrolls the viewport', async ({ page }) => {
    await gotoMounts(page);
    const host = section(page, 'scroll-area');
    const viewport = host.getByLabel('Scroll area fixture');
    const thumb = host.locator('#scroll-area').locator('.prism-scroll-area__scrollbar--vertical .prism-scroll-area__thumb');

    await expect(thumb).toBeVisible();
    await thumb.scrollIntoViewIfNeeded();
    const thumbBox = await box(thumb);
    const before = await viewport.evaluate((el) => el.scrollTop);
    // Drag the thumb down the track after the section is in view.
    const startX = thumbBox.x + thumbBox.width / 2;
    const startY = thumbBox.y + thumbBox.height / 2;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX, startY + 140, { steps: 10 });
    await page.mouse.up();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(before + 20);
  });

  test('the horizontal browser mount renders a horizontal bar', async ({ page }) => {
    await gotoMounts(page);
    const host = section(page, 'scroll-area');
    const viewport = host.getByLabel('Horizontal scroll area');
    const bar = viewport.locator('xpath=..').locator('.prism-scroll-area__scrollbar--horizontal');
    await expect(bar).toBeVisible();
    await expect(host.locator('.e2e-scroll-x > div')).toHaveCount(10);
  });
});

test.describe('ScrollArea responsive and motion', () => {
  test('keeps the page width bounded at 320px and scrolls internally', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto('/react-e2e/');
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);
    await expect(viewport).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(overflow).toBe(true);
    await viewport.hover();
    await page.mouse.wheel(0, 200);
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  });

  test('works with reduced motion: scrollTo instant and thumb transition disabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoReact(page);
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);
    const thumb = host.locator('.prism-scroll-area__scrollbar--vertical .prism-scroll-area__thumb').first();
    await expect(thumb).toHaveCSS('transition-duration', '0s');
    await host.getByRole('button', { name: 'Bottom' }).click();
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(100);
  });

  test('touch swipe scrolls the viewport on a mobile viewport', async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: 390, height: 780 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    await page.goto('/react-e2e/');
    const host = section(page, 'scroll-area');
    const viewport = mainArea(host);
    await expect(viewport).toBeVisible();
    await viewport.scrollIntoViewIfNeeded();
    const rect = await box(viewport);
    const x = rect.x + rect.width / 2;
    const y = rect.y + rect.height / 2;
    // Dispatch a real touch gesture through CDP: Playwright's touchscreen only
    // exposes tap, and mouse events in a mobile context do not drive momentum
    // scrolling the way a touch drag does.
    const client = await page.context().newCDPSession(page);
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 8; step += 1) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y - (step * 15) }],
      });
      await page.waitForTimeout(16);
    }
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    });
    await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
    await context.close();
  });

  test('custom bar colours follow the dark and prism themes', async ({ page }) => {
    for (const theme of ['dark', 'prism'] as const) {
      await page.goto(`/components-e2e/?theme=${theme}`);
      const host = section(page, 'scroll-area');
      const thumb = host.locator('.prism-scroll-area__scrollbar--vertical .prism-scroll-area__thumb').first();
      await expect(thumb).toBeVisible();
      const bg = await thumb.evaluate((el) => getComputedStyle(el).backgroundColor);
      expect(bg).not.toBe('rgba(0, 0, 0, 0)');
      expect(bg).not.toBe('rgb(255, 255, 255)');
    }
  });
});
