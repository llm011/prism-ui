import { expect, test } from '@playwright/test';

// The opt-in "prism" (棱镜) night-glass theme. Unlike light/dark it layers
// translucent surfaces over an aurora backdrop, so the tests pin three things:
// the palette resolves and persists, glass layers are actually translucent
// while text keeps AA contrast over the composited surfaces, and the
// accessibility fallbacks collapse the glass when transparency is reduced.

const PRISM_ACCENT = 'rgb(139, 140, 245)';
const PRISM_PRIMARY_INK = 'rgb(18, 20, 47)';

/** WCAG contrast between two opaque `rgb()`/`rgba()` colour strings. */
function ratioOf(a: string, b: string): number {
  const lum = (rgb: string) => {
    const [r, g, bl] = rgb.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number).map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const hi = Math.max(lum(a), lum(b));
  const lo = Math.min(lum(a), lum(b));
  return (hi + 0.05) / (lo + 0.05);
}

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

// ---------------------------------------------------------------------------
// prism-light — the daylight glass twin. Same construction as prism (opaque
// semantic surfaces as the contrast guarantee, translucent glass layered on
// top, aurora behind, spectral edge), but on a bright indigo-tinted paper.
// ---------------------------------------------------------------------------

const PRISM_LIGHT_ACCENT = 'rgb(74, 88, 200)';
const PRISM_LIGHT_PRIMARY_INK = 'rgb(255, 255, 255)';

test('prism-light is an explicit preference, persists, and is never chosen by System', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/react-catalog/');
  const root = page.locator('#root > [data-prism-theme]');
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');

  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism-light');
  await expect(page.getByRole('button', { name: '日光棱镜', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => localStorage.getItem('prism-ui.theme'))).toBe('prism-light');

  await page.reload();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism-light');

  // System must not resolve to prism-light even when the OS is dark.
  await page.getByRole('button', { name: 'System', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'dark');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
});

test('prism-light uses translucent white glass with readable ink', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();

  const primary = page.locator('#button').getByRole('button', { name: 'Primary', exact: true });
  await expect(primary).toHaveCSS('background-color', PRISM_LIGHT_ACCENT);
  await expect(primary).toHaveCSS('color', PRISM_LIGHT_PRIMARY_INK);

  // Secondary controls use the translucent white control fill, not the opaque
  // light surface token.
  const secondary = page.locator('#button').getByRole('button', { name: 'Secondary', exact: true });
  const bg = await secondary.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(bg).toMatch(/^rgba\(255, 255, 255, 0\.\d+\)$/);

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // The dialog panel is the strong glass layer: a translucent white sheet,
  // not the opaque surface-1 token and not the night indigo.
  const dialogBg = await dialog.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(dialogBg).toMatch(/^rgba\(255, 255, 255, 0\.88\)$/);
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
  const popupBg = await popup.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(popupBg).toMatch(/^rgba\(255, 255, 255, 0\.88\)$/);
  await page.keyboard.press('Escape');

  // A daylight palette keeps native controls and scrollbars light.
  const colorScheme = await page
    .locator('#root > [data-prism-theme]')
    .evaluate((el) => getComputedStyle(el).colorScheme);
  expect(colorScheme).toBe('light');
});

test('prism-light text keeps WCAG AA contrast over the opaque semantic surfaces', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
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

test('prism-light text keeps AA over the worst glass composite (white sheet over the aurora peak)', async ({ page }) => {
  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
  const wrapper = page.locator('#root > [data-prism-theme]');

  // The worst case for text inside a glass sheet: the sheet (a translucent
  // white fill) is itself laid over the brightest aurora stop, which in turn
  // sits on `surface-app`. The peak is read from `--prism-app-aurora` (the
  // stop with the largest alpha) so the assertion tracks the token instead of
  // a hard-coded value that would silently go stale if the aurora is retuned.
  const peak = await wrapper.evaluate((el) => {
    const aurora = getComputedStyle(el).getPropertyValue('--prism-app-aurora').trim();
    const stops = [...aurora.matchAll(/rgba?\(([^)]*)\)/g)].map((m) =>
      m[1]!.split(',').map((part) => Number(part.trim())),
    );
    const best = stops.reduce((a, b) => ((b[3] ?? 0) > (a[3] ?? 0) ? b : a), [0, 0, 0, 0]);
    return `rgba(${best[0]}, ${best[1]}, ${best[2]}, ${best[3] ?? 1})`;
  });
  const glassFills = ['glass-surface', 'glass-surface-strong', 'control-surface'];
  const inks = ['text-1', 'text-2', 'text-3', 'text-link'];

  for (const fill of glassFills) {
    const composite = await wrapper.evaluate(
      (el, [fillName, peakColor]) => {
        const parse = (value: string) => {
          const v = value.trim();
          if (v.startsWith('#')) {
            const n = parseInt(v.slice(1, 7), 16);
            return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
          }
          const m = v.match(/[\d.]+/g)?.map(Number) ?? [0, 0, 0];
          return { r: m[0]!, g: m[1]!, b: m[2]!, a: m[3] ?? 1 };
        };
        const over = (fg: { r: number; g: number; b: number; a: number }, bg: { r: number; g: number; b: number }) => ({
          r: fg.r * fg.a + bg.r * (1 - fg.a),
          g: fg.g * fg.a + bg.g * (1 - fg.a),
          b: fg.b * fg.a + bg.b * (1 - fg.a),
          a: 1,
        });
        const cs = getComputedStyle(el);
        const app = parse(cs.getPropertyValue('--prism-surface-app').trim());
        const peakOverApp = over(parse(peakColor), app);
        const glass = parse(cs.getPropertyValue(`--prism-${fillName}`).trim());
        return over(glass, peakOverApp);
      },
      [fill, peak] as const,
    );

    for (const ink of inks) {
      // Read the ink's computed rgb from a probe element in the theme scope.
      const fg = await wrapper.evaluate(
        (el, inkName) => {
          const probe = document.createElement('span');
          probe.style.color = `var(--prism-${inkName})`;
          el.append(probe);
          const colour = getComputedStyle(probe).color;
          probe.remove();
          return colour;
        },
        ink,
      );

      const ratio = ratioOf(fg, `rgb(${composite.r}, ${composite.g}, ${composite.b})`);
      expect(ratio, `${ink} on ${fill} over aurora`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('reduced transparency collapses prism-light glass to opaque surfaces', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await page.goto('/react-catalog/');
  const root = page.locator('#root > [data-prism-theme]');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
  await expect(root).toHaveAttribute('data-prism-theme', 'prism-light');

  const secondary = page.locator('#button').getByRole('button', { name: 'Secondary', exact: true });
  await expect(secondary).toHaveCSS('background-color', 'rgb(255, 255, 255)');

  const demo = page.locator('.demo').first();
  await expect.poll(() => demo.evaluate((el) => getComputedStyle(el, '::before').display)).toBe('none');
  await expect.poll(() => page.locator('.catalog').evaluate((el) => getComputedStyle(el).backgroundImage)).toBe('none');

  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect.poll(() => dialog.evaluate((el) => {
    const cs = getComputedStyle(el) as CSSStyleDeclaration & { webkitBackdropFilter?: string };
    return cs.backdropFilter || cs.webkitBackdropFilter || '';
  })).toBe('none');
});

test('prism-light reduced transparency scrim is the light veil, never the night one', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });

  await page.goto('/react-catalog/');
  await page.getByRole('button', { name: '日光棱镜', exact: true }).click();
  await page.getByRole('button', { name: 'Open dialog' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  // A light indigo veil (the theme's own --prism-scrim-strong), not the
  // near-opaque night scrim.
  const backdrop = await page.locator('.prism-dialog-backdrop').evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(backdrop).toBe('rgba(232, 237, 248, 0.92)');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('prism-light applies to the framework-agnostic custom elements via the themed root', async ({ page }) => {
  await page.goto('/vanilla-html/');
  await page.locator('[data-theme="prism-light"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-prism-theme', 'prism-light');

  const primary = page.locator('.card prism-button[variant="primary"] button');
  await expect(primary).toHaveCSS('background-color', PRISM_LIGHT_ACCENT);
  await expect(primary).toHaveCSS('color', PRISM_LIGHT_PRIMARY_INK);

  // The shadow root inherits the token through the document theme attribute.
  const controlBg = await primary.evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(controlBg).toBe(PRISM_LIGHT_ACCENT);
});
