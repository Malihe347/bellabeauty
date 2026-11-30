import { SERVICES, HOME_ORDER } from './data.js';
import { icon, showError } from './ui.js';

/** Services tabs + carousel. Only the selected service's images are ever in the DOM. */
export function initServices() {
  const list = document.querySelector('[data-service-list]');
  const stage = document.querySelector('[data-service-stage]');
  if (!list || !stage) return;

  const mainImg = stage.querySelector('[data-main-img]');
  const thumbs = stage.querySelector('[data-thumbs]');
  const dots = stage.querySelector('[data-dots]');
  const prev = stage.querySelector('[data-prev]');
  const next = stage.querySelector('[data-next]');
  const bookLink = document.querySelector('[data-book-service]');
  const title = document.querySelector('[data-service-title]');

  let active = HOME_ORDER[0];
  let index = 0;

  list.innerHTML = HOME_ORDER.map((id, n) => {
    const s = SERVICES[id];
    return `<button type="button" role="tab" class="service-item" id="tab-${id}" data-id="${id}"
        aria-selected="false" aria-controls="service-panel" tabindex="-1">
      <img src="${s.images[0].src}" alt="" width="68" height="66" loading="lazy" decoding="async">
      <span>${s.label}</span>${icon('chev-r')}</button>`;
  }).join('');

  const imgs = () => SERVICES[active].images;

  function render() {
    const set = imgs();
    const cur = set[index];
    mainImg.classList.add('is-swapping');
    const swap = () => { mainImg.src = cur.src; mainImg.alt = cur.alt; };
    setTimeout(() => { swap(); mainImg.classList.remove('is-swapping'); }, 140);

    thumbs.innerHTML = set.map((im, n) => `
      <button type="button" class="thumb" data-index="${n}" aria-label="Show photo ${n + 1} of ${set.length}" aria-current="${n === index}">
        <img src="${im.src}" alt="" loading="lazy" decoding="async"></button>`).join('');
    dots.innerHTML = set.map((_, n) => `<span class="dot${n === index ? ' is-on' : ''}"></span>`).join('');
    const single = set.length < 2;
    prev.hidden = next.hidden = dots.hidden = single;
  }

  function select(id, { focus = false } = {}) {
    active = id; index = 0;
    list.querySelectorAll('.service-item').forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    stage.setAttribute('aria-labelledby', `tab-${id}`);
    if (title) title.textContent = SERVICES[id].label;
    if (bookLink) bookLink.href = `/book?service=${encodeURIComponent(id)}`;
    render();
  }

  const go = (n) => { const len = imgs().length; index = (n + len) % len; render(); };

  list.addEventListener('click', (e) => { const b = e.target.closest('.service-item'); if (b) select(b.dataset.id); });
  list.addEventListener('keydown', (e) => {
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const at = HOME_ORDER.indexOf(active);
    select(HOME_ORDER[(at + keys[e.key] + HOME_ORDER.length) % HOME_ORDER.length], { focus: true });
  });
  prev.addEventListener('click', () => go(index - 1));
  next.addEventListener('click', () => go(index + 1));
  thumbs.addEventListener('click', (e) => { const t = e.target.closest('.thumb'); if (t) go(Number(t.dataset.index)); });
  stage.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') go(index - 1);
    if (e.key === 'ArrowRight') go(index + 1);
  });

  // swipe
  let x0 = null;
  mainImg.parentElement.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
  mainImg.parentElement.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
  });
  mainImg.addEventListener('error', () => showError(`The ${SERVICES[active].label} photo could not be loaded.`));

  select(active);
}
