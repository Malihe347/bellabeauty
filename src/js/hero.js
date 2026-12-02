import { clamp } from './ui.js';

const MANIFEST_URL = '/assets/hero/frames.json';   // written by `npm run frames`
const CONCURRENCY = 6;
const EASE = 0.12;                     // inertia: lower = silkier, higher = snappier
const framePath = (i) => `/assets/hero/frames/frame-${String(i + 1).padStart(4, '0')}.webp`;

/**
 * Scroll-scrubbed hero. The video is never "played": its frames are drawn to a canvas
 * and the playhead is driven only by scroll position (eased + cross-faded between frames).
 *
 * The first frame is preloaded in HTML and painted immediately (it is also the
 * `.hero__stage` CSS background, so the hero is visible before JavaScript runs).
 * Remaining frames stream in the background at low priority so they never delay the
 * initial render or compete with critical resources.
 */
export async function initHero() {
  const hero = document.querySelector('[data-hero]');
  const canvas = document.querySelector('[data-hero-canvas]');
  if (!hero || !canvas) return;

  let FRAME_COUNT;
  try {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    FRAME_COUNT = (await res.json()).count;
    if (!Number.isInteger(FRAME_COUNT) || FRAME_COUNT < 2) throw new Error('invalid frame count');
  } catch (err) {
    console.error(err);
    return; // first frame still displays via the CSS background
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  const frames = new Array(FRAME_COUNT);
  let current = 0, target = 0, drawnKey = '', raf = 0;
  let cw = 0, ch = 0;

  /* ---------- loading ---------- */
  const loadFrame = (i, priority = 'high') => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.fetchPriority = priority;
    img.onload = () => { frames[i] = img; resolve(); };
    img.onerror = () => resolve(); // a missing frame falls back to its nearest neighbour
    img.src = framePath(i);
  });

  /* ---------- rendering ---------- */
  const nearest = (i) => {
    for (let d = 0; d < FRAME_COUNT; d++) {
      if (frames[i - d]) return frames[i - d];
      if (frames[i + d]) return frames[i + d];
    }
    return null;
  };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.min(Math.round(canvas.clientWidth * dpr), 2560);
    const h = Math.round(w * (canvas.clientHeight / canvas.clientWidth)) || 1;
    if (w !== cw || h !== ch) { canvas.width = cw = w; canvas.height = ch = h; drawnKey = ''; }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  function drawCover(img) {
    const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover" – fills every screen
    const w = img.naturalWidth * s, h = img.naturalHeight * s;
    ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }

  function draw(pos) {
    const i0 = Math.floor(pos);
    const i1 = Math.min(i0 + 1, FRAME_COUNT - 1);
    const t = Math.round((pos - i0) * 16) / 16;          // quantised blend → fewer redundant paints
    const key = `${i0}:${t}:${cw}x${ch}`;
    if (key === drawnKey) return;
    const a = nearest(i0);
    if (!a) return;
    drawnKey = key;
    drawCover(a);
    const b = t > 0 && i1 !== i0 ? frames[i1] : null;
    if (b && b !== a) { ctx.globalAlpha = t; drawCover(b); ctx.globalAlpha = 1; }
  }

  function measure() {
    const range = hero.offsetHeight - window.innerHeight;
    const rect = hero.getBoundingClientRect();
    const p = range > 0 ? clamp(-rect.top / range, 0, 1) : 0;
    target = p * (FRAME_COUNT - 1);
    hero.style.setProperty('--p', p.toFixed(4));
  }

  function tick() {
    raf = 0;
    const diff = target - current;
    current = Math.abs(diff) < 0.004 ? target : current + diff * EASE;
    draw(current);
    if (current !== target) raf = requestAnimationFrame(tick);
  }

  function request(force = false) {
    if (force) drawnKey = '';
    measure();
    if (!raf) raf = requestAnimationFrame(tick);
  }

  /* ---------- start ---------- */
  // Paint the first frame as soon as it is ready (it is preloaded in HTML), then
  // stream the remaining frames in the background without blocking the page.
  await loadFrame(0, 'high');

  resize();
  measure();
  current = target;
  request(true);

  window.addEventListener('scroll', () => request(), { passive: true });
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); request(true); }, 120);
  });

  // Background load: remaining frames at low priority so they never compete with
  // critical rendering resources. Fire-and-forget – the hero keeps working with
  // nearest-frame fallback while frames stream in.
  const queue = Array.from({ length: FRAME_COUNT - 1 }, (_, k) => k + 1);
  const worker = async () => {
    while (queue.length) await loadFrame(queue.shift(), 'low');
  };
  Promise.all(Array.from({ length: CONCURRENCY }, worker));
}
