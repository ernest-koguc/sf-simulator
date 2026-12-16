export type Keybinding = Readonly<Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'altKey' | 'shiftKey' | 'metaKey'>>;

const reservedKeys = new Set([
  'alt', 'altgraph', 'control', 'meta', 'shift', 'os', 'hyper', 'super',
  'capslock', 'numlock', 'scrolllock', 'escape', 'tab', 'dead', 'process', 'unidentified',
]);

const keyLabels = new Map([
  [' ', 'Space'],
  ['arrowdown', '↓'],
  ['arrowleft', '←'],
  ['arrowright', '→'],
  ['arrowup', '↑'],
  ['pagedown', 'Page Down'],
  ['pageup', 'Page Up'],
]);

export function normalizeKeybinding(value: Keybinding | null | undefined): Keybinding | null {
  if (!value || typeof value.key !== 'string' || !value.key
    || typeof value.ctrlKey !== 'boolean' || typeof value.altKey !== 'boolean'
    || typeof value.shiftKey !== 'boolean' || typeof value.metaKey !== 'boolean') {
    return null;
  }

  const { ctrlKey, altKey, shiftKey, metaKey } = value;
  const key = value.key.toLowerCase();
  return reservedKeys.has(key) ? null : { key, ctrlKey, altKey, shiftKey, metaKey };
}

export function keybindingFromEvent(event: KeyboardEvent): Keybinding | null {
  return event.isComposing || event.getModifierState('AltGraph') ? null : normalizeKeybinding(event);
}

export function matchesKeybinding(event: KeyboardEvent, binding: Keybinding): boolean {
  const pressed = keybindingFromEvent(event);
  return pressed !== null && pressed.key === binding.key
    && pressed.ctrlKey === binding.ctrlKey && pressed.altKey === binding.altKey
    && pressed.shiftKey === binding.shiftKey && pressed.metaKey === binding.metaKey;
}

export function keybindingLabels(binding: Keybinding): string[] {
  const { key, ctrlKey, altKey, shiftKey, metaKey } = binding;
  const keyLabel = keyLabels.get(key) ?? key[0].toUpperCase() + key.slice(1);
  return [ctrlKey && 'Ctrl', altKey && 'Alt', shiftKey && 'Shift', metaKey && 'Meta', keyLabel]
    .filter(label => label !== false);
}
