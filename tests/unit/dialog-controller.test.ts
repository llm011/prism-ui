import { afterEach, describe, expect, it } from 'vitest';
import { DIALOG_CHANGE_EVENT, DialogController } from '../../src/core/dialog.js';

function mount() {
  const dialog = document.createElement('dialog');
  dialog.innerHTML = '<div class="panel"><button class="inside">Inside</button></div>';
  const opener = document.createElement('button');
  opener.textContent = 'Open';
  document.body.append(opener, dialog);
  return { dialog, opener };
}

describe('DialogController', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('opens with showModal and emits an open change event', () => {
    const { dialog, opener } = mount();
    const controller = new DialogController();
    controller.bind(dialog);
    const changes: boolean[] = [];
    dialog.addEventListener(DIALOG_CHANGE_EVENT, (e) => changes.push((e as CustomEvent).detail.open));

    opener.focus();
    controller.open(opener);

    expect(dialog.open).toBe(true);
    expect(changes).toEqual([true]);
  });

  it('returns focus to the opener on close', () => {
    const { dialog, opener } = mount();
    const controller = new DialogController();
    controller.bind(dialog);
    opener.focus();
    controller.open(opener);
    controller.close('close-button');

    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });

  it('closes on Escape and reports the source', () => {
    const { dialog, opener } = mount();
    const closed: string[] = [];
    const controller = new DialogController({ onClose: (s) => closed.push(s) });
    controller.bind(dialog);
    controller.open(opener);

    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);

    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(false);
    expect(closed).toEqual(['escape']);
  });

  it('closes when a press starts and ends on the backdrop', () => {
    const { dialog, opener } = mount();
    const closed: string[] = [];
    const controller = new DialogController({ onClose: (s) => closed.push(s) });
    controller.bind(dialog);
    controller.open(opener);

    const press = () => new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 });
    const release = () => new PointerEvent('pointerup', { bubbles: true, clientX: 10, clientY: 10 });
    dialog.dispatchEvent(press());
    dialog.dispatchEvent(release());

    expect(closed).toEqual(['backdrop']);
  });

  it('does not close when the press ends inside the panel', () => {
    const { dialog, opener } = mount();
    const closed: string[] = [];
    const controller = new DialogController({ onClose: (s) => closed.push(s) });
    controller.bind(dialog);
    controller.open(opener);

    const inside = dialog.querySelector('.panel')!;
    dialog.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 10, clientY: 10 }));
    inside.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, clientX: 10, clientY: 10 }));

    expect(closed).toEqual([]);
    expect(dialog.open).toBe(true);
  });

  it('unbind removes every listener', () => {
    const { dialog, opener } = mount();
    const controller = new DialogController();
    const unbind = controller.bind(dialog);
    controller.open(opener);
    unbind();

    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));

    // The native cancel still closes the dialog, but the controller no longer
    // intercepts it, so the event is not prevented.
    expect(dialog.open).toBe(true);
  });
});
