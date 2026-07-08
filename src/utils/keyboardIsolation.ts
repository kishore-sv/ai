export const EXTENSION_ROOT_ID = 'ai-assistant-root';

export function isExtensionKeyboardEvent(event: Event): boolean {
  const host = document.getElementById(EXTENSION_ROOT_ID);
  if (!host) return false;
  return event.composedPath().includes(host);
}

export function stopKeyboardEvent(event: Event): void {
  event.stopPropagation();
}

/** Block peer listeners on the same node without stopping propagation to the input. */
export function blockPeerKeyboardListeners(event: Event): void {
  event.stopImmediatePropagation();
}

export function setupGlobalKeyboardIsolation(): void {
  const isolateCapture = (event: Event) => {
    if (isExtensionKeyboardEvent(event)) {
      blockPeerKeyboardListeners(event);
    }
  };

  const isolateBubble = (event: Event) => {
    if (isExtensionKeyboardEvent(event)) {
      stopKeyboardEvent(event);
    }
  };

  for (const type of ['keydown', 'keyup', 'keypress'] as const) {
    window.addEventListener(type, isolateCapture, true);
    document.addEventListener(type, isolateCapture, true);
    document.addEventListener(type, isolateBubble, false);
  }
}
