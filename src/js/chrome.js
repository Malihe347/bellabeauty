import { showError } from './ui.js';

/** Header behaviour, mobile menu, 3D tilt, newsletter – shared by all pages. */
export function initChrome({ heroSelector } = {}) {
  const header = document.querySelector('.site-header');
  const toggle = document.querySelector('[data-menu-toggle]');
  const nav = document.querySelector('#site-nav');
  const hero = heroSelector && document.querySelector(heroSelector);

  const setMenu = (open) => {
    nav?.classList.toggle('is-open', open);
    toggle?.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  };
  toggle?.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav?.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  // Solid header once the hero film is finished.
  if (header && hero) {
    const update = () => header.classList.toggle('is-solid', hero.getBoundingClientRect().bottom < 90);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  // Highlight the current section in the nav.
  const links = [...document.querySelectorAll('#site-nav a[href*="#"], #site-nav a[data-home]')];
  const sections = links
    .map((a) => (a.hash ? document.querySelector(a.hash) : null))
    .filter(Boolean);
  if ('IntersectionObserver' in window && sections.length) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        links.forEach((a) => a.classList.toggle('is-active', a.hash === `#${en.target.id}`));
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    sections.forEach((s) => io.observe(s));
  }

  // Reveal-on-scroll
  const reveal = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    reveal.forEach((el) => io.observe(el));
  } else reveal.forEach((el) => el.classList.add('is-visible'));

  initTilt();
  initNewsletter();
}

function initTilt() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!fine || calm) return;
  document.querySelectorAll('[data-tilt]').forEach((el) => {
    const max = Number(el.dataset.tilt) || 4;
    let frame = 0;
    el.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = `perspective(1100px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
      });
    });
    el.addEventListener('pointerleave', () => { cancelAnimationFrame(frame); el.style.transform = ''; });
  });
}

function initNewsletter() {
  const form = document.querySelector('[data-newsletter]');
  if (!form) return;
  const input = form.querySelector('input[type="email"]');
  const msg = form.querySelector('[data-newsletter-msg]');
  const btn = form.querySelector('button');
  const say = (text, bad) => { msg.textContent = text; msg.dataset.state = bad ? 'error' : 'ok'; };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { say('Please enter a valid email address.', true); input.focus(); return; }
    btn.disabled = true;
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 12000);
      const res = await fetch('/api/newsletter', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, website: form.website?.value || '' }), signal: ctrl.signal,
      });
      clearTimeout(t);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Subscription failed.');
      say('Thank you! You are subscribed.', false);
      form.reset();
    } catch (err) {
      const text = err.name === 'AbortError' ? 'The request timed out. Please try again.'
        : err instanceof TypeError ? 'Network error. Please check your connection and try again.' : err.message;
      say(text, true); showError(text);
    } finally { btn.disabled = false; }
  });
}
