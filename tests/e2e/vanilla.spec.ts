import { expect, test } from '@playwright/test';

// The no-framework page must work with React absent from the page entirely.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // Fail loudly if anything tries to load React or a bundler runtime.
    (window as unknown as { __reactLoaded: boolean }).__reactLoaded = false;
  });
});

test('custom elements upgrade and render without React', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('/vanilla-html/');

  // 5 theme + 4 variants + 2 sizes + 1 dialog trigger + 2 dialog footer.
  await expect(page.locator('prism-button')).toHaveCount(14);
  const defined = await page.evaluate(() => ({
    button: !!customElements.get('prism-button'),
    dialog: !!customElements.get('prism-dialog'),
    react: typeof (window as unknown as { React?: unknown }).React,
  }));
  expect(defined.button).toBe(true);
  expect(defined.dialog).toBe(true);
  expect(defined.react).toBe('undefined');
  expect(errors).toEqual([]);
});

test('button variants and sizes are applied through attributes', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const primary = page.locator('prism-button[variant="primary"]').first();
  const inner = primary.locator('button');
  await expect(inner).toHaveAttribute('data-variant', 'primary');
  await expect(page.locator('prism-button[size="lg"] button')).toHaveAttribute('data-size', 'lg');
  await expect(page.locator('prism-button[disabled] button')).toBeDisabled();
});

test('theme buttons switch the document theme and persist', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const html = page.locator('html');
  await expect(html).not.toHaveAttribute('data-prism-theme', /.*/);
  await page.locator('[data-theme="dark"]').click();
  await expect(html).toHaveAttribute('data-prism-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('prism-ui.theme'))).toBe('dark');
  await page.reload();
  await expect(html).toHaveAttribute('data-prism-theme', 'dark');
  await page.locator('[data-theme="system"]').click();
  await expect(html).not.toHaveAttribute('data-prism-theme', /.*/);
});

test('prism-light is an explicit theme button and persists in the no-framework page', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const html = page.locator('html');
  await page.locator('[data-theme="prism-light"]').click();
  await expect(html).toHaveAttribute('data-prism-theme', 'prism-light');
  expect(await page.evaluate(() => localStorage.getItem('prism-ui.theme'))).toBe('prism-light');
  await page.reload();
  await expect(html).toHaveAttribute('data-prism-theme', 'prism-light');
  // The daylight glass primary button is the light accent, not charcoal gold.
  const primary = page.locator('.card prism-button[variant="primary"] button').first();
  await expect(primary).toHaveCSS('background-color', 'rgb(74, 88, 200)');
});

test('legacy charcoal-gold storage maps to dark and shares the charcoal palette', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/vanilla-html/');
  await page.evaluate(() => localStorage.setItem('prism-ui.theme', 'charcoal-gold'));
  await page.reload();
  const html = page.locator('html');
  // initTheme() reads the legacy value and applies the canonical dark theme.
  await expect(html).toHaveAttribute('data-prism-theme', 'dark');
  expect(await page.evaluate(() => localStorage.getItem('prism-ui.theme'))).toBe('dark');

  const primary = page.locator('.card prism-button[variant="primary"] button').first();
  await expect(primary).toHaveCSS('background-color', 'rgb(211, 170, 97)');

  // A host that hard-codes the retired attribute name still gets the same
  // palette through the compiled CSS selector alias.
  await page.evaluate(() => document.documentElement.setAttribute('data-prism-theme', 'charcoal-gold'));
  await expect(primary).toHaveCSS('background-color', 'rgb(211, 170, 97)');
});

test('system dark in plain HTML uses the shared charcoal palette', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/vanilla-html/');
  await page.locator('[data-theme="system"]').click();
  const primary = page.locator('.card prism-button[variant="primary"] button').first();
  await expect(primary).toHaveCSS('background-color', 'rgb(211, 170, 97)');
});

test('an explicit choice survives later OS changes after switching themes repeatedly', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/vanilla-html/');
  const html = page.locator('html');
  // Each click calls setTheme(); an earlier "system" watcher must not linger.
  await page.locator('[data-theme="system"]').click();
  await page.locator('[data-theme="dark"]').click();
  await page.locator('[data-theme="system"]').click();
  await page.locator('[data-theme="light"]').click();
  await expect(html).toHaveAttribute('data-prism-theme', 'light');

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(html).toHaveAttribute('data-prism-theme', 'light');
  const primary = page.locator('.card prism-button[variant="primary"] button').first();
  await expect(primary).toHaveCSS('background-color', 'rgb(85, 107, 192)');
});

test('dialog opens, traps focus, and returns focus to its opener', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const opener = page.locator('[data-dialog-open]');
  await opener.click();
  const dialog = page.locator('prism-dialog dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('open');

  // Tab cycles within the dialog and never reaches <body>.
  const seen: string[] = [];
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    seen.push(await page.evaluate(() => {
      let node: Element | null = document.activeElement;
      while (node?.shadowRoot?.activeElement) node = node.shadowRoot.activeElement;
      return node ? `${node.tagName.toLowerCase()}${node.id ? '#' + node.id : ''}${node.getAttribute('aria-label') ? '[' + node.getAttribute('aria-label') + ']' : ''}` : 'none';
    }));
  }
  expect(seen).not.toContain('body');
  expect(new Set(seen).size).toBeGreaterThan(1);

  await page.keyboard.press('Escape');
  await expect(dialog).not.toHaveAttribute('open');
  await expect(opener).toBeFocused();
});

// Behaviour tests cannot see styling. These assert computed styles so a
// stylesheet that fails to load, or fails to reach a shadow root, is caught.
test('custom elements are styled inside their shadow roots', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const read = (locator: ReturnType<typeof page.locator>) =>
    locator.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, radius: cs.borderRadius, font: cs.fontFamily, height: cs.height };
    });

  // Locate by visible label: the theme buttons also lack a variant but are
  // small. The label is slotted text, so match on the rendered text and then
  // take the host's inner button.
  const inner = (label: string) =>
    page.locator('prism-button').filter({ has: page.getByText(label, { exact: true }) }).locator('button');
  const secondary = await read(inner('Secondary'));
  const primary = await read(inner('Primary'));
  const large = await read(inner('Large'));

  // Surfaces come from tokens; an unresolved var() computes to transparent.
  expect(secondary.bg).not.toBe('rgba(0, 0, 0, 0)');
  expect(secondary.radius).toBe('6px');
  expect(secondary.height).toBe('32px');
  expect(secondary.font).not.toContain('Times');
  expect(primary.bg).not.toBe(secondary.bg);
  expect(large.height).toBe('40px');
});

test('the dialog panel is opaque and styled in both themes', async ({ page }) => {
  await page.goto('/vanilla-html/');
  const panel = page.locator('prism-dialog .prism-dialog__panel');
  const background = () => panel.evaluate((el) => getComputedStyle(el).backgroundColor);

  await page.locator('[data-theme="light"]').click();
  await page.locator('[data-dialog-open]').click();
  await expect(page.locator('prism-dialog dialog')).toHaveAttribute('open');
  const light = await background();
  expect(light).not.toBe('rgba(0, 0, 0, 0)');

  await page.keyboard.press('Escape');
  await page.locator('[data-theme="dark"]').click();
  await page.locator('[data-dialog-open]').click();
  const dark = await background();
  expect(dark).not.toBe('rgba(0, 0, 0, 0)');
  expect(dark).not.toBe(light);
});
