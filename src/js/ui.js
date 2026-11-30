/** User-facing error reporting + tiny DOM helpers shared by every page. */
let host;
const recent = new Map();

function getHost() {
  if (host) return host;
  host = document.createElement('div');
  host.className = 'toasts';
  host.setAttribute('role', 'alert');
  host.setAttribute('aria-live', 'assertive');
  document.body.append(host);
  return host;
}

export function showError(message, { duration = 9000 } = {}) {
  const now = Date.now();
  if (now - (recent.get(message) || 0) < 4000) return; // de-duplicate bursts
  recent.set(message, now);

  const el = document.createElement('div');
  el.className = 'toast';
  const text = document.createElement('span');
  text.textContent = message;
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'toast__close';
  close.setAttribute('aria-label', 'Dismiss message');
  close.innerHTML = '<svg class="icon"><use href="/assets/icons.svg#close"/></svg>';
  const remove = () => el.remove();
  close.addEventListener('click', remove);
  el.append(text, close);
  getHost().append(el);
  if (duration) setTimeout(remove, duration);
}

export function installGlobalErrorHandlers() {
  window.addEventListener('error', (e) => {
    if (e.target && e.target.tagName === 'IMG') {
      showError('An image could not be loaded. Please check your connection and refresh the page.');
    } else if (e.message) {
      console.error(e.error || e.message);
      showError('Something went wrong on this page. Please refresh and try again.');
    }
  }, true);
  window.addEventListener('unhandledrejection', (e) => {
    console.error(e.reason);
    showError('Something went wrong. Please try again.');
  });
}

export const icon = (name) =>
  `<svg class="icon" aria-hidden="true" focusable="false"><use href="/assets/icons.svg#${name}"/></svg>`;

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
