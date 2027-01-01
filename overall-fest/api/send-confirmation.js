// Vercel Serverless Function — Automated Registration Confirmation Email
// Uses Resend (3,000 free emails/month). Set RESEND_API_KEY in Vercel → Settings → Environment Variables.

const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.RESEND_API_KEY || '';
  if (!apiKey) {
    // Graceful no-op until the user configures RESEND_API_KEY in Vercel
    return res.status(200).json({ sent: false, reason: 'RESEND_API_KEY not configured' });
  }

  const body = req.body || {};
  const to = String(body.to || '').trim();
  const eventName = String(body.eventName || 'TECH SAMPRATHI 2K27 Event').trim();
  const registrationId = String(body.registrationId || 'TS27-REG').trim();
  const name = String(body.name || 'Participant').trim();
  const teamName = String(body.teamName || '').trim();
  const paymentStatus = String(body.paymentStatus || 'Cash').trim();
  const eventDates = String(body.eventDates || '29 & 30 January 2027').trim();
  const venue = String(body.venue || 'NNRG Integrated Campus, Hyderabad').trim();

  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return res.status(400).json({ error: 'Valid recipient email is required.' });
  }

  const from = process.env.RESEND_FROM || 'TECH SAMPRATHI 2K27 <onboarding@resend.dev>';
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:3px solid #0d0d0d;background:#fffdf5;color:#0d0d0d;">
      <div style="background:#06070a;color:#f5f1e8;padding:24px 28px;border-bottom:3px solid #f0cf72;">
        <div style="font-family:monospace;font-size:11px;letter-spacing:0.18em;color:#38e4d3;text-transform:uppercase;">NNRG CSE · Official Registration Confirmation</div>
        <h1 style="margin:8px 0 0;font-size:26px;color:#f0cf72;">TECH SAMPRATHI 2K27</h1>
      </div>
      <div style="padding:26px 28px;line-height:1.6;">
        <p style="margin:0 0 12px;">Hi <strong>${esc(name)}</strong>,</p>
        <p style="margin:0 0 18px;">You have been successfully registered for <strong>${esc(eventName)}</strong> on <strong>${esc(eventDates)}</strong>.</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;font-size:14px;">
          <tr><td style="padding:8px 10px;border:2px solid #0d0d0d;background:#ffe600;font-weight:bold;">Registration ID</td><td style="padding:8px 10px;border:2px solid #0d0d0d;font-family:monospace;font-weight:bold;">${esc(registrationId)}</td></tr>
          <tr><td style="padding:8px 10px;border:2px solid #0d0d0d;font-weight:bold;">Event</td><td style="padding:8px 10px;border:2px solid #0d0d0d;">${esc(eventName)}</td></tr>
          ${teamName ? `<tr><td style="padding:8px 10px;border:2px solid #0d0d0d;font-weight:bold;">Team</td><td style="padding:8px 10px;border:2px solid #0d0d0d;">${esc(teamName)}</td></tr>` : ''}
          <tr><td style="padding:8px 10px;border:2px solid #0d0d0d;font-weight:bold;">Dates</td><td style="padding:8px 10px;border:2px solid #0d0d0d;">${esc(eventDates)}</td></tr>
          <tr><td style="padding:8px 10px;border:2px solid #0d0d0d;font-weight:bold;">Payment Mode</td><td style="padding:8px 10px;border:2px solid #0d0d0d;">${esc(paymentStatus)}</td></tr>
          <tr><td style="padding:8px 10px;border:2px solid #0d0d0d;font-weight:bold;">Venue</td><td style="padding:8px 10px;border:2px solid #0d0d0d;">${esc(venue)}</td></tr>
        </table>
        <p style="margin:0;font-size:13px;color:#444;">Keep your Registration ID and downloaded Digital Event Pass QR ready at the entry desk.</p>
      </div>
    </div>
  `;

  try {
    const resp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `Registration Confirmed — ${eventName} (${registrationId})`,
        html,
      }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      return res.status(resp.status).json({ sent: false, error: data });
    }
    return res.status(200).json({ sent: true, id: data.id || null });
  } catch (err) {
    return res.status(500).json({ sent: false, error: err?.message || 'Email send failed' });
  }
}
