import { SERVICES, GALLERY_ORDER } from './data.js';

/** Gallery grid + accessible lightbox (native <dialog>). */
export function initGallery() {
  const grid = document.querySelector('[data-gallery]');
  const dialog = document.querySelector('[data-lightbox]');
  if (!grid || !dialog) return;

  const items = GALLERY_ORDER.flatMap((id) =>
    SERVICES[id].images.map((im) => ({ ...im, label: SERVICES[id].label })));

  grid.innerHTML = items.map((it, n) => `
    <button type="button" class="gallery__item" data-n="${n}" aria-label="Open photo: ${it.label}">
      <img src="${it.src}" alt="${it.alt}" loading="lazy" decoding="async">
      <span>${it.label}</span></button>`).join('');

  const img = dialog.querySelector('img');
  const cap = dialog.querySelector('figcaption');
  let n = 0;
  const show = (i) => {
    n = (i + items.length) % items.length;
    img.src = items[n].src; img.alt = items[n].alt; cap.textContent = items[n].label;
  };
  grid.addEventListener('click', (e) => {
    const b = e.target.closest('.gallery__item');
    if (!b) return;
    show(Number(b.dataset.n));
    dialog.showModal();
  });
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.querySelector('[data-lb-prev]').addEventListener('click', () => show(n - 1));
  dialog.querySelector('[data-lb-next]').addEventListener('click', () => show(n + 1));
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') show(n - 1);
    if (e.key === 'ArrowRight') show(n + 1);
  });
}
