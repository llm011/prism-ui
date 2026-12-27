import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Exercises the component pages in a real browser.
 *
 * Two pages back these tests:
 *  - `/components-e2e/` mounts every `mount*` from the prebundled browser ESM.
 *  - `/react-e2e/` wires every React component to a real state owner.
 *
 * Both pages log every callback into `window.__log` (an array of strings), so
 * an assertion can pin the exact sequence of calls, not only the final state.
 */

export type Theme = 'light' | 'dark' | 'prism' | 'prism-light';

export const THEMES: Theme[] = ['light', 'dark', 'prism', 'prism-light'];

/** Records page errors so a test can assert the run stayed clean. */
export function watchPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** Reads and clears the callback log. */
export async function readLog(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const log = (window as unknown as { __log?: string[] }).__log ?? [];
    return [...log];
  });
}

export async function clearLog(page: Page): Promise<void> {
  await page.evaluate(() => {
    const log = (window as unknown as { __log?: string[] }).__log ?? [];
    log.length = 0;
  });
}

/** Opens the browser-mount harness in the requested theme. */
export async function gotoMounts(page: Page, theme: Theme = 'light'): Promise<void> {
  await page.goto(`/components-e2e/?theme=${theme}`);
  await expect(page.locator('html')).toHaveAttribute('data-prism-theme', theme);
  await page.waitForFunction(() => (window as unknown as { __mounted?: boolean }).__mounted === true);
}

/** Opens the React harness in the requested theme. */
export async function gotoReact(page: Page, theme: Theme = 'light'): Promise<void> {
  await page.goto(`/react-e2e/?theme=${theme}`);
  await expect(page.getByTestId('app').locator('[data-prism-theme]').first()).toHaveAttribute('data-prism-theme', theme);
}

/** The `[data-case=...]` section on either harness page. */
export function section(page: Page, id: string): Locator {
  return page.locator(`[data-case="${id}"]`);
}

/**
 * Palette helper: compares two computed colors and reports the WCAG contrast
 * ratio. Translucent colors are composited over the given backdrop first.
 */
export async function contrastRatio(locator: Locator, backdrop?: string): Promise<number> {
  return locator.evaluate((el, backdropColor) => {
    const parse = (value: string) => {
      const match = value.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
      return { r: match[0]!, g: match[1]!, b: match[2]!, a: match[3] ?? 1 };
    };
    const over = (fg: { r: number; g: number; b: number; a: number }, bg: { r: number; g: number; b: number }) => ({
      r: fg.r * fg.a + bg.r * (1 - fg.a),
      g: fg.g * fg.a + bg.g * (1 - fg.a),
      b: fg.b * fg.a + bg.b * (1 - fg.a),
    });
    const cs = getComputedStyle(el);
    const bg = backdropColor ? parse(backdropColor) : parse(cs.backgroundColor);
    const fg = over(parse(cs.color), bg);
    const luminance = (c: { r: number; g: number; b: number }) => {
      const channel = (value: number) => {
        const s = value / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * channel(c.r) + 0.7152 * channel(c.g) + 0.0722 * channel(c.b);
    };
    const a = luminance(fg);
    const b = luminance(bg);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, backdrop);
}

/** Bounding box of a locator, failing the test when the element has no box. */
export async function box(locator: Locator) {
  const rect = await locator.boundingBox();
  expect(rect, 'element should have a bounding box').not.toBeNull();
  return rect!;
}

/** Scrolls the element into the viewport first, then hit-tests its centre. */
export async function hitTest(locator: Locator): Promise<boolean> {
  await locator.scrollIntoViewIfNeeded();
  return locator.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    const top = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return !!top && (top === el || el.contains(top) || top.contains(el));
  });
}

/** Asserts that the element is not covered by any other element. */
export async function expectClickable(locator: Locator): Promise<void> {
  expect(await hitTest(locator), 'element should receive pointer events (not covered by an overlay)').toBe(true);
}

/** Locates the open dialog popup (Base UI Portal renders it under <body>). */
export function openDialog(page: Page): Locator {
  return page.getByRole('dialog');
}
