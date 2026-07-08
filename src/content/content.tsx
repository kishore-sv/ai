import { createRoot, type Root } from 'react-dom/client';
import { App } from '@/App';
import globalCss from '@/styles/global.css?inline';
import { EXTENSION_ROOT_ID, setupGlobalKeyboardIsolation } from '@/utils/keyboardIsolation';

const ROOT_ID = EXTENSION_ROOT_ID;

setupGlobalKeyboardIsolation();

const HOST_STYLES: Partial<CSSStyleDeclaration> = {
  position: 'fixed',
  top: '0',
  left: '0',
  width: '0',
  height: '0',
  zIndex: '2147483647',
  pointerEvents: 'none',
  overflow: 'visible',
  border: 'none',
  margin: '0',
  padding: '0',
};

let reactRoot: Root | null = null;
let observer: MutationObserver | null = null;

function getMountTarget(): HTMLElement {
  return document.fullscreenElement
    ? (document.fullscreenElement as HTMLElement)
    : document.body;
}

function applyHostStyles(host: HTMLElement): void {
  Object.assign(host.style, HOST_STYLES);
}

function injectStyles(shadow: ShadowRoot): void {
  const existing = shadow.querySelector('style[data-ai-styles]');
  if (existing) return;
  const style = document.createElement('style');
  style.setAttribute('data-ai-styles', 'true');
  style.textContent = globalCss;
  shadow.appendChild(style);
}

function mountApp(): void {
  const target = getMountTarget();
  if (!target) return;

  let host = document.getElementById(ROOT_ID);

  if (host && host.parentElement !== target) {
    target.appendChild(host);
  }

  if (!host) {
    host = document.createElement('div');
    host.id = ROOT_ID;
    host.setAttribute('data-ai-assistant', 'true');
    target.appendChild(host);
  }

  applyHostStyles(host);

  if (!host.shadowRoot) {
    const shadow = host.attachShadow({ mode: 'open', delegatesFocus: true });
    injectStyles(shadow);

    const appContainer = document.createElement('div');
    appContainer.className = 'ai-assistant-root';
    shadow.appendChild(appContainer);

    reactRoot = createRoot(appContainer);
    reactRoot.render(<App />);
  }
}

function handleFullscreenChange(): void {
  const host = document.getElementById(ROOT_ID);
  const target = getMountTarget();

  if (!host) {
    mountApp();
    return;
  }

  if (host.parentElement !== target) {
    target.appendChild(host);
    applyHostStyles(host);
  }
}

function ensureHostPresent(): void {
  const host = document.getElementById(ROOT_ID);
  const target = getMountTarget();

  if (!host || !document.contains(host) || host.parentElement !== target) {
    mountApp();
    return;
  }

  applyHostStyles(host);
}

function startObserver(): void {
  if (observer) return;

  observer = new MutationObserver(() => {
    ensureHostPresent();
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
}

function init(): void {
  const run = () => {
    mountApp();
    startObserver();
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', run, { once: true });
  } else {
    run();
  }

  document.addEventListener('fullscreenchange', handleFullscreenChange);
  document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
}

init();
