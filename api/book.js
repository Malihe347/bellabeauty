import { SERVICES, clean, guard, notify } from './_util.js';
import { randomBytes } from 'node:crypto';

const OPEN = 9 * 60, CLOSE = 19 * 60, SLOT = 30; // keep in sync with js/config.js

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  if (b.website) return res.status(200).json({ reference: 'BB-OK' }); // honeypot: pretend success to bots

  const service = clean(b.service, 20), date = clean(b.date, 10), time = clean(b.time, 5);
  const name = clean(b.name, 60), phone = clean(b.phone, 20);
  const fields = {};

  if (!SERVICES.includes(service)) fields.service = 'Please choose a valid service.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) fields.date = 'Please select a valid date.';
  else if (Date.parse(`${date}T00:00:00Z`) < Date.now() - 36 * 3600e3) fields.date = 'Please choose a date that is not in the past.';
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  const mins = m ? Number(m[1]) * 60 + Number(m[2]) : -1;
  if (mins < OPEN || mins + SLOT > CLOSE || (mins - OPEN) % SLOT) fields.time = 'Please select a valid time.';
  if (name.length < 2) fields.name = 'Please enter your full name.';
  if (!/^\+?[\d\s().-]{7,20}$/.test(phone)) fields.phone = 'Please enter a valid phone number.';

  if (Object.keys(fields).length) return res.status(400).json({ error: 'Please check the highlighted fields.', fields });

  const reference = `BB-${randomBytes(3).toString('hex').toUpperCase()}`;
  try {
    await notify(`New booking ${reference} – ${service}`,
      `Reference: ${reference}\nService: ${service}\nDate: ${date}\nTime: ${time}\nName: ${name}\nPhone: ${phone}`);
  } catch (err) {
    console.error('booking notify failed', err);
    return res.status(502).json({ error: 'We could not record your booking right now. Please try again or call us.' });
  }
  return res.status(200).json({ reference });
}
