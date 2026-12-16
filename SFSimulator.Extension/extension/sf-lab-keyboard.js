const consumedKeys = new Set();

function relayKeydown(target, event, type) {
  return !target.dispatchEvent(new KeyboardEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: type !== 'keydown',
    key: event.key,
    code: event.code,
    keyCode: event.keyCode,
    repeat: event.repeat,
    isComposing: event.isComposing,
    modifierAltGraph: event.getModifierState('AltGraph'),
    altKey: event.altKey,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    shiftKey: event.shiftKey,
  }));
}

function keepSfLabFieldEvent(event) {
  const field = event.composedPath()[0];
  const inSfLab = event.target?.localName === 'sf-lab' && field instanceof Element
    && field.getRootNode() === event.target.shadowRoot;
  const keyboard = event instanceof KeyboardEvent;
  const key = keyboard ? event.code || event.key : '';
  if (keyboard && consumedKeys.has(key)) {
    if (event.type === 'keyup') {
      consumedKeys.delete(key);
    }
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }

  if (inSfLab && field.matches('input, select, textarea')) {
    event.stopImmediatePropagation();
    return;
  }

  const recording = inSfLab && field.hasAttribute('data-keybinding-recording');
  const keybindingNavigation = keyboard && inSfLab && field.hasAttribute('data-keybinding-control')
    && (event.key === 'Tab' || ((event.key === 'Enter' || event.key === ' ')
      && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey));
  if (recording && keyboard) {
    event.stopImmediatePropagation();
    if (event.type === 'keydown' && relayKeydown(field, event, 'sf-lab-keydown')) {
      event.preventDefault();
      consumedKeys.add(key);
    }
    return;
  }

  if (keyboard && inSfLab && (keybindingNavigation || field.matches('button[data-slot="select-trigger"]'))) {
    event.stopImmediatePropagation();
    if (!keybindingNavigation && event.type === 'keydown' && relayKeydown(field, event, 'keydown')) {
      event.preventDefault();
    }
    return;
  }

  if (keyboard && event.type === 'keydown' && !event.defaultPrevented
    && document.querySelector('sf-lab[data-window-shortcut]')
    && relayKeydown(field, event, 'sf-lab-keydown')) {
    consumedKeys.add(key);
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

for (const type of ['keydown', 'keypress', 'keyup', 'copy', 'cut', 'paste']) {
  window.addEventListener(type, keepSfLabFieldEvent, true);
}
window.addEventListener('blur', () => consumedKeys.clear());
