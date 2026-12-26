import { expect, test } from '@playwright/test';

// The opt-in "prism" (棱镜) night-glass theme. Unlike light/dark it layers
// translucent surfaces over an aurora backdrop, so the tests pin three things:
// the palette resolves and persists, glass layers are actually translucent
// while text keeps AA contrast over the composited surfaces, and the
// accessibility fallbacks collapse the glass when transparency is reduced.

const PRISM_ACCENT = 'rgb(139, 140, 245)';
const PRISM_PRIMARY_INK = 'rgb(18, 20, 47)';

test('prism is an explicit preference, persists, and is never chosen by System', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/react-catalog/');
  const root = page.locator('#root > [data-prism-theme]');
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');

  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism');
  await expect(page.getByRole('button', { name: '棱镜', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('prism-ui.theme'))).toBe('prism');

  await page.reload();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism');

  // System must not resolve to prism even when the OS is dark.
  await page.getByRole('button', { name: 'System', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();
});

test('prism buttons, dialog and popups use glass tokens with readable ink', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();

  const primary = page.locator('#button').getByRole('button', { name: 'Primary', exact: true });
  await expect(primary).toHaveCSS('background-color', PRISM_ACCENT);
  await expect(primary).toHaveCSS('color', PRISM_PRIMARY_INK);

  // Secondary controls use a translucent indigo fill rather than the opaque
  // light/dark surface token.
  const secondary = page.locator('#button').getByRole('button', { name: 'Secondary', exact: true });
  const bg = await secondary.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toMatch(/^rgba\(\d+, \d+, \d+, 0\.\d+\)$/);

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // The Base UI popup itself carries .prism-dialog__panel and is the strong
  // glass layer; it applies backdrop blur.
  await expect(dialog).toHaveCSS('background-color', /rgba\(30, 37, 84, 0\.88\)/);
  const backdropFilter = await dialog.evaluate((el) => {
    const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
    return cs.backdropFilter || cs.webkitBackdropFilter || '';
  });
  expect(backdropFilter).toContain('blur');

  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();

  const select = page.getByRole('combobox', { name: 'Export format', exact: true });
  await select.click();
  const popup = page.locator('.prism-select-popup');
  await expect(popup).toBeVisible();
  await expect(popup).toHaveCSS('background-color', /^rgba\(/);
  await page.keyboard.press('Escape');
});

test('prism text keeps WCAG AA contrast over the opaque semantic surfaces', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  const wrapper = page.locator('#root > [data-prism-theme]');

  const ratio = (a: string, b: string) => {
    const parse = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((v) => {
        const s = v / 255;
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const hi = Math.max(parse(a), parse(b));
    const lo = Math.min(parse(a), parse(b));
    return (hi + 0.05) / (lo + 0.05);
  };

  const surfaces = ['surface-app', 'surface-1', 'surface-2', 'surface-3'];
  const inks = ['text-1', 'text-2', 'text-3', 'text-link', 'success', 'warning', 'danger', 'info'];
  for (const ink of inks) {
    for (const surface of surfaces) {
      const [fg, bg] = await wrapper.evaluate(
        (el, [fgName, bgName]) => {
          const toRgb = (name: string) => {
            const probe = document.createElement('span');
            probe.style.color = `var(${name})`;
            el.append(probe);
            const value = getComputedStyle(probe).color;
            probe.remove();
            return value;
          };
          return [toRgb(`--prism-${fgName}`), toRgb(`--prism-${bgName}`)];
        },
        [ink, surface] as const,
      );
      expect(ratio(fg!, bg!), `${ink} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('reduced transparency collapses prism glass to opaque surfaces', async ({ page }) => {
  // Chromium exposes prefers-reduced-transparency through CDP even though
  // Playwright's emulateMedia does not list it.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await page.goto('/react-catalog/');
  const root = page.locator('#root > [data-prism-theme]');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism');

  const secondary = page.locator('#button').getByRole('button', { name: 'Secondary', exact: true });
  await expect(secondary).toHaveCSS('background-color', 'rgb(21, 27, 61)');

  const demo = page.locator('.demo').first();
  await expect.poll(() => demo.evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
  await expect.poll(() => page.locator('.catalog').evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color', 'rgb(21, 27, 61)');
  await expect.poll(() => dialog.evaluate((el) => {
    const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
    return cs.backdropFilter || cs.webkitBackdropFilter || '';
  })).toBe('none');
});

test('prism applies to the framework-agnostic custom elements via the themed root', async ({ page }) => {
  await page.goto('/vanilla-html/');
  await page.locator('[data-theme="prism"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-prism-theme', 'prism');

  const primary = page.locator('.card prism-button[variant="primary"] button');
  await expect(primary).toHaveCSS('background-color', PRISM_ACCENT);
  await expect(primary).toHaveCSS('color', PRISM_PRIMARY_INK);

  // The shadow root inherits the token through the document theme attribute.
  const controlBg = await primary.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(controlBg).toBe(PRISM_ACCENT);
});

test('the active theme button is visibly pressed inside the vanilla shadow root', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const prismHost = page.locator('prism-button[data-theme="prism"]');
  await prismHost.click();
  await expect(prismHost).toHaveAttribute('data-active', '');
  // Move off the button: the shadow root's hover fill would otherwise win.
  await page.mouse.move(8, 8);

  // Document styles cannot reach the shadow button directly; the example
  // styles the exposed ::part(button). The soft accent fill proves it applied.
  const activeButton = prismHost.locator('button');
  await expect(activeButton).toHaveCSS('background-color', 'rgb(38, 45, 97)');
  await expect(activeButton).toHaveCSS('border-top-color', 'rgb(139, 140, 245)');

  // Inactive theme buttons keep the normal translucent control fill.
  const darkButton = page.locator('prism-button[data-theme="dark"] button');
  await expect(darkButton).toHaveCSS('background-color', 'rgba(28, 34, 74, 0.66)');
});

test('reduced transparency scrim follows the prism theme in React and the vanilla dialog', async ({ page }) => {
  // Chromium exposes prefers-reduced-transparency through CDP even though
  // Playwright's emulateMedia does not list it.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });

  // React Base UI backdrop.
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '棱镜', exact: true }).click();
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.locator('.prism-dialog-backdrop')).toHaveCSS(
    'background-color',
    'rgba(5, 8, 22, 0.92)',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();

  // Vanilla custom-element dialog: its native ::backdrop lives in shadow DOM.
  await page.goto('/vanilla-html/');
  await page.locator('[data-theme="prism"]').click();
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await expect(page.locator('prism-dialog dialog')).toBeVisible();
  const backdrop = await page
    .locator('prism-dialog dialog')
    .evaluate((el) => getComputedStyle(el, '::backdrop').backgroundColor);
  expect(backdrop).toBe('rgba(5, 8, 22, 0.92)');
});

test('reduced transparency scrim keeps the original value for Light and Dark', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await page.goto('/react-catalog/');

  for (const [label, expected] of [
    ['Light', 'rgba(15, 20, 28, 0.92)'],
    ['Dark', 'rgba(15, 20, 28, 0.92)'],
  ] as const) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await page.getByRole('button', { name: 'Open dialog' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.locator('.prism-dialog-backdrop')).toHaveCSS('background-color', expected);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).not.toBeVisible();
  }
});
