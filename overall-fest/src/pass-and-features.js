// ==========================================================================
// TECH SAMPRATHI 2K27 — FEATURES 1, 2, 3, 4, 5 & 9 (Public Side)
// ==========================================================================
import { drawQrOnCanvas } from './qr-encode.js';
import { lookupRegistration, subscribeAnnouncement } from './portal-api.js';

const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

const formatStamp = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ---------- FEATURE 5: WhatsApp Share Link ----------
export function getWhatsAppShareUrl(slug, ev) {
  const origin = typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://tech-samparthi-5s6q.vercel.app/';
  const link = `${origin}#${slug}`;
  const msg = `🔥 Join me for *${ev.name}* at *TECH SAMPRATHI 2K27* (NNRG CSE)!\n📅 29 & 30 Jan 2027\n💸 Entry Fee: ${ev.feeShort} ${ev.feeSub}\n👉 Register here: ${link}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

// ---------- FEATURE 1: Digital Event Pass (Canvas + PNG Download) ----------
export function renderDigitalPassCanvas(canvas, saved, ev) {
  if (!canvas) return;
  const W = 900;
  const H = 480;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Base cream ticket background
  ctx.fillStyle = '#fffdf5';
  ctx.fillRect(0, 0, W, H);

  // Header band
  ctx.fillStyle = '#0d0d0d';
  ctx.fillRect(0, 0, W, 108);

  // Accent side stripe
  ctx.fillStyle = '#ffe600';
  ctx.fillRect(0, 108, 22, H - 108);

  // Right stub band
  ctx.fillStyle = '#38e4d3';
  ctx.fillRect(620, 108, W - 620, H - 108);

  // Dashed tear line
  ctx.save();
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(620, 108);
  ctx.lineTo(620, H);
  ctx.stroke();
  ctx.restore();

  // Outer brutalist border
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, W - 10, H - 10);

  // Header typography
  ctx.fillStyle = '#ffe600';
  ctx.font = 'bold 16px monospace';
  ctx.fillText('NNRG CSE · OFFICIAL ENTRY PASS', 42, 42);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('TECH SAMPRATHI 2K27', 42, 86);

  // Right badge in header
  ctx.fillStyle = '#ff6b4a';
  ctx.fillRect(650, 28, 210, 50);
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 3;
  ctx.strokeRect(650, 28, 210, 50);
  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('29–30 JAN 2027', 674, 59);

  // Event name
  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 13px monospace';
  ctx.fillText('EVENT ARENA', 48, 152);
  ctx.font = 'bold 34px sans-serif';
  const eventTitle = String(ev?.name || saved?.event_name || 'Symposium Event').toUpperCase();
  ctx.fillText(eventTitle.slice(0, 26), 48, 192);

  // Reg ID pill
  ctx.fillStyle = '#ffe600';
  ctx.fillRect(48, 214, 340, 54);
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 214, 340, 54);
  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 26px monospace';
  ctx.fillText(String(saved?.registration_id || 'TS27-PASS'), 66, 250);

  // Participant / Team
  ctx.font = 'bold 13px monospace';
  ctx.fillStyle = '#555555';
  ctx.fillText('TEAM / PARTICIPANT', 48, 308);
  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 24px sans-serif';
  const displayName = String(saved?.team_name || saved?.leader_name || 'Participant');
  ctx.fillText(displayName.slice(0, 30), 48, 338);

  // Payment mode + Fee
  const payMode = String(saved?.payment_status || saved?.payment_method || 'Cash').toUpperCase();
  const isUpi = payMode === 'UPI';
  ctx.fillStyle = isUpi ? '#0d9f5f' : '#ff6b4a';
  ctx.fillRect(48, 368, 210, 48);
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 3;
  ctx.strokeRect(48, 368, 210, 48);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.fillText(isUpi ? 'PAID: UPI' : 'PAY: CASH DESK', 68, 399);

  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 16px monospace';
  ctx.fillText(`FEE: ${ev?.feeShort || '₹100+'}`, 284, 398);

  ctx.fillStyle = '#333333';
  ctx.font = '13px monospace';
  ctx.fillText('Venue: NNRG Integrated Campus, Hyderabad', 48, 448);

  // QR Code on right stub
  const qrPayload = `TS27|${saved?.registration_id || 'PASS'}`;
  drawQrOnCanvas(ctx, qrPayload, 660, 148, 200, '#0d0d0d', '#ffffff');
  ctx.strokeStyle = '#0d0d0d';
  ctx.lineWidth = 4;
  ctx.strokeRect(660, 148, 200, 200);

  ctx.fillStyle = '#0d0d0d';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('SCAN AT ENTRY DESK', 682, 382);
  ctx.font = '12px monospace';
  ctx.fillText('Keep screenshot ready', 682, 408);
  ctx.fillText(formatStamp(saved?.created_at), 682, 434);
}

export function downloadPassPng(canvas, regId) {
  if (!canvas) return;
  const a = document.createElement('a');
  a.download = `TECH-SAMPRATHI-PASS-${regId || '2K27'}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}

// ---------- FEATURE 2: Registration Lookup Modal ----------
export function openLookupModal() {
  document.getElementById('tsLookupModal')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'tsLookupModal';
  backdrop.className = 'nb-modal-backdrop is-open';
  backdrop.innerHTML = `
    <div class="nb-modal" role="dialog" aria-modal="true" aria-label="Check My Registration Status">
      <div class="nb-modal__head" style="background: #38e4d3; color: #0d0d0d;">
        <div>
          <span class="event-card__track" style="background:#ffe600;">STUDENT SELF-SERVICE</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:24px;font-weight:700;">Check My Registration</h3>
        </div>
        <button type="button" class="nb-modal__close" id="tsLookupClose" aria-label="Close">✕</button>
      </div>
      <div class="nb-modal__body">
        <p style="margin:0;font-size:14px;">Enter your <strong>Registration ID</strong> (e.g. <code>TS27-EV-1234567</code>) or <strong>Mobile Number</strong> to check your status.</p>
        <form id="tsLookupForm" style="display:flex;gap:10px;flex-wrap:wrap;">
          <input id="tsLookupInput" type="text" placeholder="TS27-EV-... or 10-digit mobile" required style="flex:1;min-width:200px;" />
          <button type="submit" class="btn btn--primary">Check Status ↗</button>
        </form>
        <div id="tsLookupResult" style="display:flex;flex-direction:column;gap:12px;"></div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const close = () => {
    backdrop.classList.remove('is-open');
    window.removeEventListener('keydown', onKey);
    window.setTimeout(() => backdrop.remove(), 220);
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  window.addEventListener('keydown', onKey);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#tsLookupClose')?.addEventListener('click', close);

  backdrop.querySelector('#tsLookupForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const out = backdrop.querySelector('#tsLookupResult');
    const q = backdrop.querySelector('#tsLookupInput')?.value.trim() || '';
    if (!out || !q) return;
    out.innerHTML = '<p style="font-size:13px;opacity:.75;">Searching registrations…</p>';

    try {
      const { matches } = await lookupRegistration(q);
      if (!matches.length) {
        out.innerHTML = `<div class="notice">No registration found for <strong>${esc(q)}</strong>. Check your Reg ID spelling or try the mobile number used during registration.</div>`;
        return;
      }
      out.innerHTML = matches
        .map((m) => {
          const st = m.payment_status || 'Cash';
          const pillCls =
            st === 'UPI' ? 'status-pill status-pill--verified' : st === 'Rejected' ? 'status-pill status-pill--rejected' : 'status-pill status-pill--unpaid';
          return `
            <div class="ts-lookup-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                <strong style="font-family:var(--font-mono);font-size:16px;">${esc(m.registration_id)}</strong>
                <span class="${pillCls}">${esc(st)}</span>
              </div>
              <div class="ts-lookup-row"><span>Event</span><strong>${esc(m.event_name || '—')}</strong></div>
              <div class="ts-lookup-row"><span>Team / Leader</span><strong>${esc(m.team_name || m.leader_name || '—')}</strong></div>
              <div class="ts-lookup-row"><span>Check-In</span><strong>${m.checked_in ? 'Checked In ✓' : 'Not Yet'}</strong></div>
              <div class="ts-lookup-row"><span>Submitted</span><span>${esc(formatStamp(m.created_at))}</span></div>
              ${m.rejection_reason ? `<div class="notice" style="margin-top:6px;border-left-color:#b51f2a;"><strong>Reason:</strong> ${esc(m.rejection_reason)}</div>` : ''}
            </div>`;
        })
        .join('');
    } catch {
      out.innerHTML = '<div class="notice">Could not look up right now. Please retry shortly.</div>';
    }
  });
}

// ---------- FEATURE 3: Interactive Event Timeline (Day 1 vs Day 2) ----------
const SCHEDULE_DAYS = {
  day1: [
    { time: '09:00 AM', title: 'Reporting & Registration Desk', meta: 'Check in with Digital Pass QR · NNRG Main Block', color: 'yellow' },
    { time: '10:00 AM', title: 'Inauguration Ceremony', meta: 'Keynote & Lamp Lighting · Seminar Hall', color: 'cyan' },
    { time: '11:15 AM', title: 'Paper Presentation & Pro Champs (R1)', meta: 'Track Presentations & C Debugging Rounds', color: 'coral' },
    { time: '01:30 PM', title: 'App Expo & Tech Trio', meta: 'Live App Demos & Blind Coding / Web Sprint', color: 'violet' },
    { time: '03:00 PM', title: 'Mind Freak & Esports Qualifiers', meta: 'Quiz Prelims & Squad Room Matches', color: 'yellow' },
  ],
  day2: [
    { time: '09:30 AM', title: 'Technova & Cluetron Kickoff', meta: 'Ideation Arenas & Campus Treasure Clue Hunt', color: 'cyan' },
    { time: '11:30 AM', title: 'Pro Champs & App Expo Finals', meta: 'Final Evaluation by CSE Jury Panel', color: 'yellow' },
    { time: '01:30 PM', title: 'Mind Freak & Tech Trio Finals', meta: 'Buzzer Rounds & Championship Showdown', color: 'coral' },
    { time: '03:00 PM', title: 'Esports Grand Finale', meta: 'Top Qualified Squads Battle Live', color: 'violet' },
    { time: '04:00 PM', title: 'Valedictory & Prize Distribution', meta: 'Certificates, Trophies & Closing Ceremony', color: 'cyan' },
  ],
};

export function renderTimelineSection() {
  return `
    <section class="section" id="schedule">
      <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">04</div>
      <div class="container">
        <div class="section-header" data-reveal>
          <div class="section-index">
            <span class="section-index__num">TIMELINE</span>
            <span class="section-index__tag">29 &amp; 30 Jan 2027</span>
          </div>
          <div>
            <h2 class="section-title">Two-day event <em>schedule</em>.</h2>
            <p class="section-lead">Switch between Day 1 and Day 2 to plan your arena check-ins across NNRG Campus.</p>
          </div>
        </div>

        <div class="ts-day-tabs" role="tablist" aria-label="Festival Schedule Days">
          <button type="button" class="ts-day-tab is-active" data-day-tab="day1" role="tab" aria-selected="true">Day 01 · 29 Jan 2027</button>
          <button type="button" class="ts-day-tab" data-day-tab="day2" role="tab" aria-selected="false">Day 02 · 30 Jan 2027</button>
        </div>

        <div class="ts-timeline-grid" id="tsTimelineGrid" data-reveal>
          ${renderTimelineCards('day1')}
        </div>
      </div>
    </section>
  `;
}

function renderTimelineCards(dayKey) {
  return (SCHEDULE_DAYS[dayKey] || SCHEDULE_DAYS.day1)
    .map(
      (s) => `
      <article class="ts-tl-card" data-tl-color="${s.color}">
        <span class="ts-tl-card__time">${esc(s.time)}</span>
        <h3 class="ts-tl-card__title">${esc(s.title)}</h3>
        <p class="ts-tl-card__meta">${esc(s.meta)}</p>
      </article>`
    )
    .join('');
}

export function bindTimelineTabs() {
  const grid = document.getElementById('tsTimelineGrid');
  document.querySelectorAll('[data-day-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-day-tab]').forEach((b) => {
        b.classList.remove('is-active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      if (grid) grid.innerHTML = renderTimelineCards(btn.dataset.dayTab || 'day1');
    });
  });
}

// ---------- FEATURE 4: FAQ Accordion ----------
const FAQ_ITEMS = [
  {
    q: 'Can I register for multiple events?',
    a: 'Yes! Students can participate in multiple Technical and Non-Technical events across 29 & 30 January 2027. Just submit a separate registration for each arena you want to enter.',
  },
  {
    q: 'Are cross-college teams allowed?',
    a: 'Yes, students from any recognized engineering or degree college can form a team together. Carry your valid college ID card on the event day.',
  },
  {
    q: 'Can I pay in Cash instead of UPI?',
    a: 'Yes. Select "Register with Cash (On Desk)" in the form, save your Digital Event Pass, and pay the entry fee at the NNRG CSE registration desk on 29 & 30 Jan 2027.',
  },
  {
    q: 'Will every participant receive a certificate?',
    a: 'Yes, participation certificates are awarded to all registered and checked-in participants, along with merit certificates and prizes for winners.',
  },
  {
    q: 'What happens if someone uploads a duplicate or fake UTR?',
    a: 'Our Admin Console automatically flags reused payment screenshots, duplicate UTRs, and invalid transaction formats. Flagged entries are rejected and will not be eligible for check-in.',
  },
  {
    q: 'How do I check my registration status later?',
    a: 'Click "Check Status" in the top bar (or menu) and enter your Registration ID or Mobile Number to view your payment status and check-in confirmation anytime.',
  },
];

export function renderFaqSection() {
  return `
    <section class="section" id="faq">
      <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">FAQ</div>
      <div class="container">
        <div class="section-header" data-reveal>
          <div class="section-index">
            <span class="section-index__num">GUIDE</span>
            <span class="section-index__tag">Quick Answers</span>
          </div>
          <div>
            <h2 class="section-title">Frequently asked <em>questions</em>.</h2>
            <p class="section-lead">Everything you need to know before registering for TECH SAMPRATHI 2K27.</p>
          </div>
        </div>

        <div class="ts-faq-list" data-reveal>
          ${FAQ_ITEMS.map(
            (item, i) => `
            <div class="ts-faq-item${i === 0 ? ' is-open' : ''}">
              <button type="button" class="ts-faq-q" aria-expanded="${i === 0 ? 'true' : 'false'}">
                <span>${esc(item.q)}</span>
                <span class="ts-faq-icon" aria-hidden="true">+</span>
              </button>
              <div class="ts-faq-a">${esc(item.a)}</div>
            </div>`
          ).join('')}
        </div>
      </div>
    </section>
  `;
}

export function bindFaqAccordion() {
  document.querySelectorAll('.ts-faq-q').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.ts-faq-item');
      if (!item) return;
      const willOpen = !item.classList.contains('is-open');
      item.classList.toggle('is-open', willOpen);
      btn.setAttribute('aria-expanded', String(willOpen));
    });
  });
}

// ---------- FEATURE 9: Public Live Announcement Banner ----------
const ANNOUNCE_DISMISS_KEY = 'ts2k27_dismissed_announce';
let unsubBanner = () => {};

export function mountAnnouncementBanner() {
  unsubBanner();
  document.getElementById('tsAnnounceBar')?.remove();

  unsubBanner = subscribeAnnouncement((data) => {
    document.getElementById('tsAnnounceBar')?.remove();
    const text = String(data?.text || '').trim();
    if (!data?.enabled || !text) return;
    if (sessionStorage.getItem(ANNOUNCE_DISMISS_KEY) === text) return;

    const bar = document.createElement('div');
    bar.id = 'tsAnnounceBar';
    bar.className = 'ts-announce-bar';
    bar.setAttribute('role', 'status');
    bar.innerHTML = `
      <div class="ts-announce-bar__inner">
        <span class="ts-announce-bar__pill">LIVE</span>
        <span>${esc(text)}</span>
      </div>
      <button type="button" class="ts-announce-bar__close" aria-label="Dismiss announcement">✕</button>
    `;
    bar.querySelector('.ts-announce-bar__close')?.addEventListener('click', () => {
      sessionStorage.setItem(ANNOUNCE_DISMISS_KEY, text);
      bar.remove();
    });
    document.body.prepend(bar);
  });

  return () => {
    unsubBanner();
    unsubBanner = () => {};
  };
}
