import { expect, test } from '@playwright/test';

// The kit must degrade gracefully when the user asks for less motion, less
// transparency, or more contrast. These preferences are simulated by the
// browser; the assertions read computed styles.

test('reduced motion removes transitions and the dialog animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/react-catalog/');

  const button = page.getByRole('button', { name: 'Secondary' });
  await expect(button).toHaveCSS('transition-duration', '0s');

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const panel = page.locator('.prism-dialog__panel');
  await expect(panel).toHaveCSS('animation-name', 'none');
});

test('motion is present by default', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/react-catalog/');
  const button = page.getByRole('button', { name: 'Secondary' });
  await expect(button).not.toHaveCSS('transition-duration', '0s');
});

/** Relative luminance of an `rgb(r, g, b)` string. */
function luminance(rgb: string): number {
  const [r, g, b] = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

/** Normalises `#rrggbb` to the `rgb(r, g, b)` form computed styles use. */
function rgbOf(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

test('high contrast removes the decorative edge and strengthens boundaries', async ({ page }) => {
  await page.goto('/react-catalog/');
  const edge = page.locator('.demo').first();
  const edgeDisplay = () => edge.evaluate((el) => getComputedStyle(el, '::before').display);
  const buttonBorder = () =>
    page.getByRole('button', { name: 'Secondary' }).evaluate((el) => getComputedStyle(el).borderTopColor);

  await page.emulateMedia({ contrast: 'no-preference' });
  expect(await edgeDisplay()).not.toBe('none');
  const normalBorder = await buttonBorder();

  await page.emulateMedia({ contrast: 'more' });
  await expect.poll(edgeDisplay).toBe('none');
  // Borders switch from a light line to full-strength text colour. Read the
  // expected value from the page rather than hard-coding a colour.
  const textColour = await page
    .locator('[data-prism-theme]')
    .first()
    .evaluate((el) => getComputedStyle(el).getPropertyValue('--prism-text-1').trim());
  // Wait for the border transition to reach the contrast threshold, not
  // merely for the first animated frame to differ from the starting colour.
  const normalLuma = luminance(normalBorder);
  await expect.poll(async () => luminance(await buttonBorder())).toBeLessThan(normalLuma / 2);
  expect(luminance(rgbOf(textColour))).toBeLessThan(normalLuma / 2);
  await expect(page.getByRole('button', { name: 'Secondary' })).toHaveCSS('outline-width', '3px');
});

test('reduced transparency removes the decorative edge where supported', async ({ page }) => {
  // Chromium does not recognise `prefers-reduced-transparency` (Safari does),
  // and Playwright cannot emulate it. Rather than pass vacuously, this test
  // only runs where the browser reports the preference as active.
  await page.goto('/react-catalog/');
  const active = await page.evaluate(() => matchMedia('(prefers-reduced-transparency: reduce)').matches);
  test.skip(!active, 'prefers-reduced-transparency is not active in this browser');

  const edge = page.locator('.demo').first();
  await expect.poll(() => edge.evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
});

test('forced colours hands colours to the operating system', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.goto('/react-catalog/');

  const secondary = page.getByRole('button', { name: 'Secondary' });
  const primary = page.getByRole('button', { name: 'Primary' });
  // In forced-colors mode the OS palette replaces author colours.
  await expect(secondary).toHaveCSS('border-color', 'rgb(0, 0, 0)');
  await expect(secondary).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  // The primary variant keeps its emphasis through the system highlight.
  expect(await primary.evaluate((el) => getComputedStyle(el).backgroundColor)).not.toBe(
    await secondary.evaluate((el) => getComputedStyle(el).backgroundColor),
  );
  // The decorative edge is removed.
  expect(await page.locator('.demo').first().evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
});

test('text meets WCAG AA contrast against its surface in every theme', async ({ page }) => {
  // Computed here rather than assumed: the palette is low-saturation by
  // design, which is exactly where contrast can quietly fail.
  const ratio = (a: string, b: string) => {
    const hi = Math.max(luminance(a), luminance(b));
    const lo = Math.min(luminance(a), luminance(b));
    return (hi + 0.05) / (lo + 0.05);
  };

  // The single dark theme is the charcoal-gold palette.
  for (const [theme, key] of [['Light', 'light'], ['Dark', 'dark']] as const) {
    await page.goto('/react-catalog/');
    await page.getByRole('button', { name: theme, exact: true }).click();
    const wrapper = page.locator('[data-prism-theme]').first();
    await expect(wrapper).toHaveAttribute('data-prism-theme', key);

    const surfaces = ['surface-app', 'surface-1', 'surface-2', 'surface-3'];
    const statuses = ['danger', 'success', 'warning', 'info'];
    const pairs = [
      ...['text-1', 'text-2', 'text-3', 'text-link', ...statuses].flatMap((ink) =>
        surfaces.map((surface) => [ink, surface] as const),
      ),
      ...statuses.map((status) => [status, `${status}-soft`] as const),
      ...['accent', 'accent-hover', 'accent-active'].map((accent) => ['accent-contrast', accent] as const),
      ['text-inverse', 'surface-inverse'] as const,
      ['text-1', 'accent-soft'] as const,
    ];
    // The dark theme's border and focus tokens are the charcoal-gold ones;
    // pin their contrast against every surface too.
    const boundaries = key === 'dark'
      ? ['border-2', 'focus-ring'].flatMap((ink) => surfaces.map((surface) => [ink, surface] as const))
      : [];
    for (const [ink, surface] of [...pairs, ...boundaries]) {
      const fg = `--prism-${ink}`;
      const bg = `--prism-${surface}`;
      const [f, b] = await wrapper.evaluate(
        (el, [fgName, bgName]) => {
          const toRgb = (name: string) => {
            const probe = document.createElement('span');
            probe.style.color = `var(${name})`;
            el.append(probe);
            const value = getComputedStyle(probe).color;
            probe.remove();
            return value;
          };
          return [toRgb(fgName), toRgb(bgName)];
        },
        [fg, bg] as const,
      );
      const minimum = ink === 'border-2' || ink === 'focus-ring' ? 3 : 4.5;
      expect(ratio(f!, b!), `${theme}: ${fg} on ${bg}`).toBeGreaterThanOrEqual(minimum);
    }
  }
});
