import { clamp, showError } from './ui.js';

const MANIFEST_URL = '/assets/hero/frames.json';   // written by `npm run frames`
const CONCURRENCY = 6;
const LOAD_TIMEOUT = 12000;
const EASE = 0.12;                     // inertia: lower = silkier, higher = snappier
const framePath = (i) => `/assets/hero/frames/frame-${String(i + 1).padStart(4, '0')}.webp`;

/**
 * Scroll-scrubbed hero. The video is never "played": its frames are drawn to a canvas
 * and the playhead is driven only by scroll position (eased + cross-faded between frames).
 */
export async function initHero() {
  const hero = document.querySelector('[data-hero]');
  const canvas = document.querySelector('[data-hero-canvas]');
  const loader = document.querySelector('[data-loader]');
  const bar = document.querySelector('[data-loader-bar]');
  if (!hero || !canvas) return;

  let FRAME_COUNT;
  try {
    const res = await fetch(MANIFEST_URL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    FRAME_COUNT = (await res.json()).count;
    if (!Number.isInteger(FRAME_COUNT) || FRAME_COUNT < 2) throw new Error('invalid frame count');
  } catch (err) {
    console.error(err);
    document.querySelector('[data-loader]')?.remove();
    showError('The intro animation could not be loaded. Please refresh the page.');
    return;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  const frames = new Array(FRAME_COUNT);
  let loaded = 0, failed = 0, finished = false;
  let current = 0, target = 0, drawnKey = '', raf = 0;
  let cw = 0, ch = 0;

  /* ---------- loading ---------- */
  const loadFrame = (i, attempt = 0) => new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { frames[i] = img; loaded++; resolve(); };
    img.onerror = () => {
      if (attempt < 1) return resolve(loadFrame(i, attempt + 1));
      failed++; resolve();
    };
    img.src = framePath(i);
  });

  const updateProgress = () => {
    if (bar) bar.style.transform = `scaleX(${(loaded + failed) / FRAME_COUNT})`;
  };

  const finish = () => {
    if (finished) return;
    finished = true;
    loader?.classList.add('is-done');
    setTimeout(() => loader?.remove(), 900);
    if (failed) {
      showError(`${failed} frame(s) of the intro animation could not be loaded. Please refresh the page.`);
    }
    request(true);
  };

  async function preload() {
    await loadFrame(0);
    updateProgress();
    request(true);
    const queue = Array.from({ length: FRAME_COUNT - 1 }, (_, k) => k + 1);
    const worker = async () => {
      while (queue.length) { await loadFrame(queue.shift()); updateProgress(); }
    };
    const timer = setTimeout(finish, LOAD_TIMEOUT);
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    clearTimeout(timer);
    finish();
  }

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
    const key = `${i0}:${t}:${cw}x${ch}:${loaded}`;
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

  /* ---------- wiring ---------- */
  resize();
  measure();
  current = target;                                       // land exactly on the saved scroll position
  window.addEventListener('scroll', () => request(), { passive: true });
  let rt;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => { resize(); request(true); }, 120);
  });
  preload().catch((err) => { console.error(err); showError('The intro animation failed to load.'); });
}
