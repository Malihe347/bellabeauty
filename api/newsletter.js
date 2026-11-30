import { clean, guard, notify } from './_util.js';

export default async function handler(req, res) {
  if (!guard(req, res)) return;
  const b = typeof req.body === 'object' && req.body ? req.body : {};
  if (b.website) return res.status(200).json({ ok: true });
  const email = clean(b.email, 120).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  try {
    await notify('New newsletter subscriber', `Email: ${email}`);
  } catch (err) {
    console.error('newsletter notify failed', err);
    return res.status(502).json({ error: 'We could not subscribe you right now. Please try again later.' });
  }
  return res.status(200).json({ ok: true });
}
