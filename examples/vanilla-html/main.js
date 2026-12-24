// No-framework consumer of Prism UI.
//
// This file is plain JavaScript loaded as a module. It imports the built
// custom-element entry directly, so the page needs no bundler and no React.

// Importing does not register anything; each `define*` call does.
import { defineAll, getTheme, initTheme, setTheme } from './prism/elements/index.js';

defineAll();
// Re-apply the choice made on an earlier page view before first paint.
initTheme();

// --- Theme ------------------------------------------------------------------
// The buttons carry a `data-theme` attribute. "system" clears the explicit
// choice so the OS preference takes over again.
const themeButtons = [...document.querySelectorAll('[data-theme]')];

function markActiveTheme(preference) {
  for (const button of themeButtons) {
    button.toggleAttribute('data-active', button.dataset.theme === preference);
  }
}

markActiveTheme(getTheme());

for (const button of themeButtons) {
  button.addEventListener('click', () => {
    const preference = button.dataset.theme;
    setTheme(preference);
    markActiveTheme(preference);
  });
}

// --- Dialog -----------------------------------------------------------------
const dialog = document.querySelector('prism-dialog');

for (const opener of document.querySelectorAll('[data-dialog-open]')) {
  opener.addEventListener('click', () => dialog.show(opener));
}

for (const closer of document.querySelectorAll('[data-dialog-close]')) {
  closer.addEventListener('click', () => dialog.hide('programmatic'));
}

// The dialog reports why it closed. A host can use this to tell "cancelled"
// from "dismissed" without inspecting which button was clicked.
dialog.addEventListener('prism-dialog-close', (event) => {
  console.log('dialog closed by:', event.detail.source);
});
