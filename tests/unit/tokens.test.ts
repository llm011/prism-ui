import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { semanticTokenNames, themes } from '../../src/tokens/source.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('tokens', () => {
  it('defines every semantic token in every theme', () => {
    for (const name of Object.keys(themes)) {
      for (const token of semanticTokenNames) {
        expect(themes[name as keyof typeof themes][token], `${name}.${token}`).toBeTruthy();
      }
    }
  });

  it('has no duplicate semantic token names', () => {
    expect(new Set(semanticTokenNames).size).toBe(semanticTokenNames.length);
  });

  it('every token value is a colour string', () => {
    const colour = /^(#[0-9a-f]{3,8}|rgba?\(.+\))$/i;
    for (const theme of Object.values(themes)) {
      for (const value of Object.values(theme)) {
        expect(value).toMatch(colour);
      }
    }
  });

  it('compiles to CSS with the prism prefix on every custom property', () => {
    const css = readFileSync(resolve(root, 'dist/tokens.css'), 'utf8');
    const props = [...css.matchAll(/^\s*(--[\w-]+)\s*:/gm)].map((m) => m[1]);
    expect(props.length).toBeGreaterThan(semanticTokenNames.length);
    for (const prop of props) {
      if (!prop) continue;
      expect(prop.startsWith('--prism-')).toBe(true);
    }
  });

  it('ships a dark block (charcoal-gold) with the legacy selector alias and a system fallback', () => {
    const css = readFileSync(resolve(root, 'dist/tokens.css'), 'utf8');
    expect(css).toContain('[data-prism-theme="dark"]');
    // Legacy charcoal-gold hosts keep resolving to the same dark tokens.
    expect(css).toMatch(/\[data-prism-theme="dark"\],\s*\[data-prism-theme="charcoal-gold"\]/);
    expect(css).toContain('@media (prefers-color-scheme: dark)');
    expect(css).toContain(':root:not([data-prism-theme])');
  });
});

/**
 * Parses a stylesheet the way a browser does. A malformed rule (for example a
 * `//` comment, which CSS does not support) makes the browser drop the whole
 * rule, so checking for substrings is not enough.
 */
function parseRules(css: string): CSSRule[] {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return [...sheet.cssRules];
}

describe('compiled stylesheets', () => {
  const read = (file: string) => readFileSync(resolve(root, 'dist', file), 'utf8');

  it('parses every top-level block in the source', () => {
    const css = read('tokens.css');
    // A top-level block opens at a line that ends with "{" and is not indented.
    // Comments are stripped first so a `//` line (invalid in CSS) cannot hide.
    const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const openings = (withoutComments.match(/^[^\s][^{]*\{\s*$/gm) ?? []).length;
    const parsed = parseRules(css);
    // Every opening brace must belong to exactly one parsed top-level rule.
    expect(parsed.length).toBe(openings);
    expect(withoutComments).not.toMatch(/^\s*\/\//m);
  });

  it('defines every semantic token for the light theme', () => {
    // Two rules apply to :root. The first holds fonts, radii and motion; the
    // light theme is the one that also declares colours.
    const lightRule = parseRules(read('tokens.css')).find(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        rule.selectorText.split(',').map((s) => s.trim()).includes(':root') &&
        rule.style.getPropertyValue('--prism-surface-app') !== '',
    );
    expect(lightRule).toBeDefined();
    for (const name of semanticTokenNames) {
      expect(lightRule!.style.getPropertyValue(`--prism-${name}`), name).not.toBe('');
    }
  });

  it('defines every semantic token for the dark theme', () => {
    const darkRule = parseRules(read('tokens.css')).find(
      (rule): rule is CSSStyleRule =>
        rule instanceof CSSStyleRule &&
        rule.selectorText.split(',').map((s) => s.trim()).includes('[data-prism-theme="dark"]'),
    );
    expect(darkRule).toBeDefined();
    for (const name of semanticTokenNames) {
      expect(darkRule!.style.getPropertyValue(`--prism-${name}`), name).not.toBe('');
    }
  });

  it('resolves a component colour to a concrete value', () => {
    // The real test of the token pipeline: a component rule that uses
    // var(--prism-…) must end up with an actual colour once tokens apply.
    const host = document.createElement('div');
    const button = document.createElement('button');
    button.className = 'prism-button';
    host.append(button);
    document.head.append(Object.assign(document.createElement('style'), { textContent: read('tokens.css') }));
    document.head.append(Object.assign(document.createElement('style'), { textContent: read('styles.css') }));
    document.body.append(host);
    try {
      const border = getComputedStyle(button).borderTopColor;
      expect(border).not.toBe('');
      // An unresolved var() computes to the initial value, which for colour is
      // transparent black.
      expect(border).not.toBe('rgba(0, 0, 0, 0)');
      expect(border).not.toBe('transparent');
    } finally {
      host.remove();
      document.querySelectorAll('head style').forEach((s) => s.remove());
    }
  });
});
