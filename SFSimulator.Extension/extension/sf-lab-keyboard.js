function keepHeightInputEvent(event) {
  if (event.target?.localName === 'sf-lab' && event.composedPath()[0]?.id === 'sf-lab-height') {
    event.stopImmediatePropagation();
  }
}

// Register before Unity WebGL so its window listeners cannot cancel native typing or clipboard actions in the height input.
for (const type of ['keydown', 'keypress', 'keyup', 'copy', 'cut', 'paste']) {
  window.addEventListener(type, keepHeightInputEvent, true);
}
