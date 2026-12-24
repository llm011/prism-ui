import '@testing-library/jest-dom/vitest';

// jsdom does not implement the top-layer parts of <dialog>. The kit only relies
// on `open`, `showModal()`, `close()` and the `close` event, so a minimal stand-in
// is enough to exercise the controller's event contract. Real focus trapping and
// the top layer are verified in the browser by tests/e2e.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement, returnValue?: string) {
    if (!this.open) return;
    this.removeAttribute('open');
    if (returnValue !== undefined) this.returnValue = returnValue;
    this.dispatchEvent(new Event('close'));
  };
}
