import { SERVICES, BOOKING_ORDER } from './data.js';
import { BOOKING } from './config.js';
import { icon, installGlobalErrorHandlers, showError } from './ui.js';
import { initChrome } from './chrome.js';

installGlobalErrorHandlers();
initChrome();

const form = document.querySelector('[data-booking-form]');
const serviceBox = document.querySelector('[data-services]');
const dateEl = form.elements.date;
const timeEl = form.elements.time;
const submit = form.querySelector('[data-submit]');
const summary = document.querySelector('[data-confirmation]');
const formWrap = document.querySelector('[data-form-wrap]');

let service = '';

/* ---------- helpers ---------- */
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmtTime = (min) => {
  const h = Math.floor(min / 60), m = min % 60;
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`;
};
const parseDate = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

function setError(name, text) {
  const out = form.querySelector(`[data-error="${name}"]`);
  const field = form.querySelector(`[data-field="${name}"]`);
  if (out) out.textContent = text || '';
  field?.classList.toggle('has-error', Boolean(text));
  field?.querySelector('input,select')?.setAttribute('aria-invalid', String(Boolean(text)));
}

/* ---------- services ---------- */
serviceBox.innerHTML = BOOKING_ORDER.map((id) => `
  <button type="button" role="radio" aria-checked="false" class="service-item" data-id="${id}">
    <img src="${SERVICES[id].images[0].src}" alt="" width="68" height="66" loading="lazy" decoding="async">
    <span>${SERVICES[id].label}</span>${icon('chev-r')}</button>`).join('');

function chooseService(id, focus) {
  service = id;
  serviceBox.querySelectorAll('.service-item').forEach((b) => {
    const on = b.dataset.id === id;
    b.setAttribute('aria-checked', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  });
  setError('service', '');
}
serviceBox.addEventListener('click', (e) => { const b = e.target.closest('.service-item'); if (b) chooseService(b.dataset.id); });
serviceBox.addEventListener('keydown', (e) => {
  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const at = Math.max(0, BOOKING_ORDER.indexOf(service));
  chooseService(BOOKING_ORDER[(at + step + BOOKING_ORDER.length) % BOOKING_ORDER.length], true);
});
const fromUrl = new URLSearchParams(location.search).get('service');
if (fromUrl && SERVICES[fromUrl]) chooseService(fromUrl);
else serviceBox.querySelector('.service-item').tabIndex = 0;

/* ---------- date & time ---------- */
const today = new Date();
dateEl.min = ymd(today);
dateEl.max = ymd(new Date(today.getFullYear(), today.getMonth(), today.getDate() + BOOKING.maxDaysAhead));

function buildTimes() {
  const keep = timeEl.value;
  const isToday = dateEl.value === ymd(new Date());
  const now = new Date();
  const earliest = isToday ? now.getHours() * 60 + now.getMinutes() + BOOKING.leadMinutes : 0;
  const opts = ['<option value="">Select Time</option>'];
  let available = 0;
  for (let t = toMin(BOOKING.open); t + BOOKING.slotMinutes <= toMin(BOOKING.close); t += BOOKING.slotMinutes) {
    const off = t < earliest;
    if (!off) available++;
    opts.push(`<option value="${pad(Math.floor(t / 60))}:${pad(t % 60)}"${off ? ' disabled' : ''}>${fmtTime(t)}</option>`);
  }
  timeEl.innerHTML = opts.join('');
  if (keep && !timeEl.querySelector(`option[value="${keep}"]:disabled`)) timeEl.value = keep;
  return available;
}
buildTimes();

dateEl.addEventListener('change', () => {
  setError('date', '');
  const d = dateEl.value && parseDate(dateEl.value);
  if (d && BOOKING.closedWeekdays.includes(d.getDay())) {
    setError('date', 'We are closed on this day. Please choose another date.');
  }
  if (buildTimes() === 0 && dateEl.value) setError('date', 'No more time slots today. Please choose another date.');
});
timeEl.addEventListener('change', () => setError('time', ''));
form.elements.name.addEventListener('input', () => setError('name', ''));
form.elements.phone.addEventListener('input', () => setError('phone', ''));

/* ---------- validation ---------- */
function validate() {
  const errors = {};
  if (!service) errors.service = 'Please choose a service.';
  if (!dateEl.value) errors.date = 'Please select a date.';
  else {
    const d = parseDate(dateEl.value);
    if (d < new Date(today.getFullYear(), today.getMonth(), today.getDate())) errors.date = 'Please choose a date that is not in the past.';
    else if (dateEl.max && dateEl.value > dateEl.max) errors.date = `Bookings open up to ${BOOKING.maxDaysAhead} days ahead.`;
    else if (BOOKING.closedWeekdays.includes(d.getDay())) errors.date = 'We are closed on this day. Please choose another date.';
  }
  if (!timeEl.value) errors.time = 'Please select a time.';
  const name = form.elements.name.value.trim();
  if (name.length < 2 || name.length > 60) errors.name = 'Please enter your full name (2–60 characters).';
  const phone = form.elements.phone.value.trim();
  if (!/^\+?[\d\s().-]{7,20}$/.test(phone) || phone.replace(/\D/g, '').length < 7) errors.phone = 'Please enter a valid phone number.';
  return errors;
}

/* ---------- submit ---------- */
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  ['service', 'date', 'time', 'name', 'phone'].forEach((k) => setError(k, ''));
  const errors = validate();
  const keys = Object.keys(errors);
  keys.forEach((k) => setError(k, errors[k]));
  if (keys.length) {
    const first = form.querySelector(`[data-field="${keys[0]}"]`);
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    (first?.querySelector('input,select,button'))?.focus({ preventScroll: true });
    return;
  }

  const payload = {
    service, date: dateEl.value, time: timeEl.value,
    name: form.elements.name.value.trim(), phone: form.elements.phone.value.trim(),
    website: form.elements.website.value, // honeypot
  };
  submit.disabled = true; submit.classList.add('is-loading');
  const status = document.querySelector('[data-form-status]');
  status.textContent = 'Confirming your booking…'; status.dataset.state = '';

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const res = await fetch('/api/book', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: ctrl.signal,
    });
    clearTimeout(timer);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (data.fields) Object.entries(data.fields).forEach(([k, v]) => setError(k, v));
      throw new Error(data.error || 'We could not complete your booking. Please try again.');
    }
    showConfirmation({ ...payload, ref: data.reference });
  } catch (err) {
    const text = err.name === 'AbortError' ? 'The request timed out. Please try again.'
      : err instanceof TypeError ? 'Network error – please check your connection and try again.' : err.message;
    status.textContent = text; status.dataset.state = 'error';
    showError(text);
  } finally {
    submit.disabled = false; submit.classList.remove('is-loading');
  }
});

function showConfirmation(b) {
  const long = new Intl.DateTimeFormat(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(parseDate(b.date));
  summary.querySelector('[data-c-ref]').textContent = b.ref;
  summary.querySelector('[data-c-service]').textContent = SERVICES[b.service].label;
  summary.querySelector('[data-c-when]').textContent = `${long} · ${fmtTime(toMin(b.time))}`;
  summary.querySelector('[data-c-name]').textContent = b.name;
  summary.querySelector('[data-c-phone]').textContent = b.phone;
  formWrap.hidden = true; summary.hidden = false;
  summary.scrollIntoView({ behavior: 'smooth', block: 'center' });
  summary.focus();
}

document.querySelector('[data-new-booking]').addEventListener('click', () => {
  form.reset(); service = '';
  serviceBox.querySelectorAll('.service-item').forEach((b, i) => { b.setAttribute('aria-checked', 'false'); b.tabIndex = i === 0 ? 0 : -1; });
  buildTimes();
  summary.hidden = true; formWrap.hidden = false;
  document.querySelector('[data-form-status]').textContent = '';
  formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
});
