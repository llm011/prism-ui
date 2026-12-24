/**
 * Styles for custom elements.
 *
 * Component markup lives in shadow roots, where a document stylesheet cannot
 * reach. Each element therefore adopts the component stylesheet itself.
 *
 * Design tokens are a separate concern and are deliberately *not* injected
 * here. Custom properties inherit, so tokens defined once on the document
 * (by loading `tokens.css` or `styles.css`) reach every shadow root. Defining
 * them inside a shadow root would not work: `:root` matches nothing there.
 *
 * The stylesheet text is embedded in this module at build time, so a host
 * loads one file and needs no fetch. Every element shares one CSSStyleSheet
 * instance.
 */

/** Replaced by scripts/build-styles.mjs with the contents of prism.css. */
declare const __PRISM_COMPONENT_CSS__: string | undefined;

let sharedSheet: CSSStyleSheet | null = null;

/** The component stylesheet, created once and shared by every element. */
export function componentSheet(): CSSStyleSheet | null {
  if (sharedSheet) return sharedSheet;
  const css = typeof __PRISM_COMPONENT_CSS__ === 'string' ? __PRISM_COMPONENT_CSS__ : '';
  if (!css || typeof CSSStyleSheet === 'undefined' || !('replaceSync' in CSSStyleSheet.prototype)) {
    return null;
  }
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  sharedSheet = sheet;
  return sheet;
}

/**
 * Applies the component stylesheet to a shadow root. Falls back to a `<style>`
 * element when constructable stylesheets are unavailable.
 */
export function applyComponentStyles(root: ShadowRoot): void {
  const sheet = componentSheet();
  if (sheet) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    return;
  }
  const style = document.createElement('style');
  style.textContent = typeof __PRISM_COMPONENT_CSS__ === 'string' ? __PRISM_COMPONENT_CSS__ : '';
  root.append(style);
}
