export const SERVICES = ['makeup', 'hairstyling', 'chignon', 'nails', 'eyelash', 'haircut'];

export const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, max);

export function guard(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.' });
    return false;
  }
  return true;
}

/** Sends a notification through Resend when RESEND_API_KEY + NOTIFY_EMAIL are set; otherwise logs. */
export async function notify(subject, text) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.NOTIFY_EMAIL;
  if (!key || !to) { console.log(`[notify] ${subject}\n${text}`); return; }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.MAIL_FROM || 'Bella Beauty Salon <onboarding@resend.dev>',
      to: [to], subject, text,
    }),
  });
  if (!r.ok) throw new Error(`Email provider responded ${r.status}`);
}
