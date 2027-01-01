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

// ---------- FEATURE 3: Interactive Event Schedule (Day 1 / Day 2 + Slot Filters + Bookmark Plan + Expandable Details) ----------
const PLAN_LS_KEY = 'ts2k27_saved_schedule_v1';
function readSavedPlan() {
  try {
    return new Set(JSON.parse(localStorage.getItem(PLAN_LS_KEY) || '[]'));
  } catch {
    return new Set();
  }
}
function writeSavedPlan(set) {
  try {
    localStorage.setItem(PLAN_LS_KEY, JSON.stringify([...set]));
  } catch {
    // ignore quota errors
  }
}

const SCHEDULE_DAYS = {
  day1: [
    {
      id: 'd1-checkin',
      time: '09:00 AM',
      end: '10:00 AM',
      slot: 'morning',
      title: 'Reporting & Digital Pass Check-In',
      venue: 'NNRG Main Block Foyer',
      tag: 'All Attendees',
      detail: 'Bring your college ID and downloaded Digital Event Pass QR code for instant desk verification and Cash payment collection.',
      links: [],
    },
    {
      id: 'd1-inaug',
      time: '10:00 AM',
      end: '11:00 AM',
      slot: 'morning',
      title: 'Inauguration Ceremony',
      venue: 'Main Seminar Hall',
      tag: 'Keynote',
      detail: 'Welcome address by Department of CSE leadership, lamp lighting, and symposium track briefing before arenas open.',
      links: [],
    },
    {
      id: 'd1-pp-pc',
      time: '11:15 AM',
      end: '01:00 PM',
      slot: 'morning',
      title: 'Paper Presentation & Pro Champs (R1)',
      venue: 'Seminar Hall · CSE Lab 01',
      tag: 'Technical',
      detail: 'IEEE research oral presentations (8 + 2 min Q&A) run alongside Round 1 C programming & debugging challenges.',
      links: [
        { label: 'Paper Presentation', href: '#paper-presentation' },
        { label: 'Pro Champs', href: '#pro-champs' },
      ],
    },
    {
      id: 'd1-app-trio',
      time: '01:30 PM',
      end: '03:00 PM',
      slot: 'midday',
      title: 'App Expo & Tech Trio',
      venue: 'Innovation Hub · CSE Lab 02',
      tag: 'Technical',
      detail: 'Live prototype demonstrations for the jury alongside rapid blind coding and team web sprint rounds.',
      links: [
        { label: 'App Expo', href: '#app-expo' },
        { label: 'Tech Trio', href: '#tech-trio' },
      ],
    },
    {
      id: 'd1-mf-es',
      time: '03:00 PM',
      end: '05:00 PM',
      slot: 'afternoon',
      title: 'Mind Freak Prelims & Esports Qualifiers',
      venue: 'Auditorium · Online Rooms',
      tag: 'Mixed',
      detail: 'Written & rapid-fire technical quiz qualifiers plus 80-slot BGMI/Esports squad elimination matches.',
      links: [
        { label: 'Mind Freak', href: '#mind-freak' },
        { label: 'Esports', href: '#esports' },
      ],
    },
  ],
  day2: [
    {
      id: 'd2-tn-ct',
      time: '09:30 AM',
      end: '11:15 AM',
      slot: 'morning',
      title: 'Technova & Cluetron Kickoff',
      venue: 'Block B Rooms · Full Campus',
      tag: 'Mixed',
      detail: 'Ideation problem statements unlock for Technova while Cluetron teams race across campus checkpoints solving logic clues.',
      links: [
        { label: 'Technova', href: '#technova' },
        { label: 'Cluetron', href: '#cluetron' },
      ],
    },
    {
      id: 'd2-finals1',
      time: '11:30 AM',
      end: '01:00 PM',
      slot: 'morning',
      title: 'Pro Champs & App Expo Finals',
      venue: 'CSE Jury Panel Rooms',
      tag: 'Finals',
      detail: 'Shortlisted finalists face live code debugging reviews and final product architecture judging.',
      links: [
        { label: 'Pro Champs', href: '#pro-champs' },
        { label: 'App Expo', href: '#app-expo' },
      ],
    },
    {
      id: 'd2-finals2',
      time: '01:30 PM',
      end: '03:00 PM',
      slot: 'midday',
      title: 'Mind Freak & Tech Trio Grand Finals',
      venue: 'Main Seminar Hall',
      tag: 'Finals',
      detail: 'High-stakes buzzer rounds and championship coding tiebreakers in front of the live audience.',
      links: [
        { label: 'Mind Freak', href: '#mind-freak' },
        { label: 'Tech Trio', href: '#tech-trio' },
      ],
    },
    {
      id: 'd2-es-final',
      time: '03:00 PM',
      end: '04:00 PM',
      slot: 'afternoon',
      title: 'Esports Grand Finale',
      venue: 'Live Broadcast · Online Lobby',
      tag: 'Championship',
      detail: 'Top qualified squads clash in the final lobby to decide the TECH SAMPRATHI 2K27 champions.',
      links: [{ label: 'Esports', href: '#esports' }],
    },
    {
      id: 'd2-valedictory',
      time: '04:00 PM',
      end: '05:00 PM',
      slot: 'afternoon',
      title: 'Valedictory & Prize Distribution',
      venue: 'Main Seminar Hall',
      tag: 'Closing',
      detail: 'Winner trophies, cash prizes, merit recognition, and participation certificates distributed across all 8 arenas.',
      links: [],
    },
  ],
};

export function renderTimelineSection() {
  const saved = readSavedPlan();
  return `
    <section class="section" id="schedule">
      <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">02</div>
      <div class="container">
        <div class="section-header">
          <div class="section-index">
            <span class="section-index__num">ACT 02</span>
            <span class="section-index__tag">29 &amp; 30 Jan 2027</span>
          </div>
          <div>
            <h2 class="section-title">Two-day event <em>schedule</em>.</h2>
            <p class="section-lead">Filter by day or time slot, click any session to inspect details, and bookmark sessions to build your personal symposium plan.</p>
          </div>
        </div>

        <div class="sc-sched-bar">
          <div class="ts-day-tabs" role="tablist" aria-label="Festival Schedule Days">
            <button type="button" class="ts-day-tab is-active" data-day-tab="day1" role="tab" aria-selected="true">Day 01 · 29 Jan</button>
            <button type="button" class="ts-day-tab" data-day-tab="day2" role="tab" aria-selected="false">Day 02 · 30 Jan</button>
            <button type="button" class="ts-day-tab" data-day-tab="saved" role="tab" aria-selected="false">My Plan (<span id="scPlanCount">${saved.size}</span>)</button>
          </div>

          <div class="sc-slot-pills" role="group" aria-label="Filter by time slot">
            <button type="button" class="sc-slot-pill is-active" data-slot-filter="all">All Slots</button>
            <button type="button" class="sc-slot-pill" data-slot-filter="morning">Morning</button>
            <button type="button" class="sc-slot-pill" data-slot-filter="midday">Midday</button>
            <button type="button" class="sc-slot-pill" data-slot-filter="afternoon">Afternoon</button>
          </div>
        </div>

        <div class="sc-sched-summary" id="scSchedSummary" aria-live="polite">
          DAY 01 · 05 SESSIONS · ${saved.size} BOOKMARKED
        </div>

        <div class="sp-timeline-spine-wrap">
          <div class="sp-timeline-spine" aria-hidden="true">
            <div class="sp-timeline-spine__fill" id="spTimelineSpineFill"></div>
          </div>
          <div class="sp-timeline-list" id="tsTimelineGrid">
            ${renderTimelineCards('day1', 'all', saved)}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderTimelineCards(dayKey, slotFilter = 'all', savedSet = readSavedPlan()) {
  let list = [];
  if (dayKey === 'saved') {
    list = [
      ...SCHEDULE_DAYS.day1.map((s) => ({ ...s, dayLabel: 'Day 01 · 29 Jan' })),
      ...SCHEDULE_DAYS.day2.map((s) => ({ ...s, dayLabel: 'Day 02 · 30 Jan' })),
    ].filter((s) => savedSet.has(s.id));
  } else {
    list = (SCHEDULE_DAYS[dayKey] || SCHEDULE_DAYS.day1).map((s) => ({ ...s, dayLabel: '' }));
  }

  if (slotFilter !== 'all') {
    list = list.filter((s) => s.slot === slotFilter);
  }

  if (!list.length) {
    return `
      <div class="sc-sched-empty">
        <strong>${dayKey === 'saved' ? 'Your personal plan is empty.' : 'No sessions in this time slot.'}</strong>
        <p>${dayKey === 'saved' ? 'Tap "+ Save" on any Day 01 or Day 02 session to bookmark it here.' : 'Switch back to All Slots to view the complete schedule.'}</p>
      </div>`;
  }

  return list
    .map((s, idx) => {
      const isSaved = savedSet.has(s.id);
      return `
        <article class="sp-tl-row sc-tl-item${idx === 0 ? ' is-expanded' : ''}" data-session-id="${esc(s.id)}">
          <span class="sp-tl-node" aria-hidden="true">${String(idx + 1).padStart(2, '0')}</span>
          <div class="sp-tl-card sc-tl-card">
            <div class="sc-tl-head" role="button" tabindex="0" aria-expanded="${idx === 0 ? 'true' : 'false'}">
              <div class="sc-tl-time-col">
                <span class="ts-tl-card__time">${esc(s.time)}</span>
                <small class="sc-tl-end">to ${esc(s.end)}</small>
              </div>
              <div class="sp-tl-card__copy">
                <div class="sc-tl-meta-top">
                  <span class="sc-tl-tag">${esc(s.tag)}</span>
                  ${s.dayLabel ? `<span class="sc-tl-day">${esc(s.dayLabel)}</span>` : ''}
                  <span class="sc-tl-venue">◎ ${esc(s.venue)}</span>
                </div>
                <h3 class="ts-tl-card__title">${esc(s.title)}</h3>
              </div>
              <div class="sc-tl-controls">
                <button type="button" class="sc-save-btn${isSaved ? ' is-saved' : ''}" data-save-session="${esc(s.id)}" aria-pressed="${isSaved}">
                  ${isSaved ? 'Saved ✓' : '+ Save'}
                </button>
                <span class="sc-tl-chev" aria-hidden="true">+</span>
              </div>
            </div>
            <div class="sc-tl-expand">
              <p class="sc-tl-detail">${esc(s.detail)}</p>
              ${
                s.links?.length
                  ? `<div class="sc-tl-links">
                      ${s.links.map((l) => `<a class="sc-tl-link" href="${esc(l.href)}">${esc(l.label)} ↗</a>`).join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>
        </article>`;
    })
    .join('');
}

export function bindTimelineTabs() {
  const grid = document.getElementById('tsTimelineGrid');
  const summary = document.getElementById('scSchedSummary');
  const countEl = document.getElementById('scPlanCount');
  let activeDay = 'day1';
  let activeSlot = 'all';

  const refresh = () => {
    const saved = readSavedPlan();
    if (countEl) countEl.textContent = String(saved.size);
    if (grid) grid.innerHTML = renderTimelineCards(activeDay, activeSlot, saved);
    if (summary) {
      const visibleCount = grid ? grid.querySelectorAll('.sc-tl-item').length : 0;
      const label = activeDay === 'saved' ? 'MY SAVED PLAN' : activeDay === 'day1' ? 'DAY 01 · 29 JAN' : 'DAY 02 · 30 JAN';
      summary.textContent = `${label} · ${String(visibleCount).padStart(2, '0')} SESSION${visibleCount === 1 ? '' : 'S'} · ${saved.size} BOOKMARKED`;
    }
  };

  document.querySelectorAll('[data-day-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeDay = btn.dataset.dayTab || 'day1';
      document.querySelectorAll('[data-day-tab]').forEach((b) => {
        const on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      refresh();
    });
  });

  document.querySelectorAll('[data-slot-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeSlot = btn.dataset.slotFilter || 'all';
      document.querySelectorAll('[data-slot-filter]').forEach((b) => b.classList.toggle('is-active', b === btn));
      refresh();
    });
  });

  grid?.addEventListener('click', (e) => {
    const saveBtn = e.target.closest('[data-save-session]');
    if (saveBtn) {
      e.stopPropagation();
      const id = saveBtn.dataset.saveSession;
      const saved = readSavedPlan();
      if (saved.has(id)) saved.delete(id);
      else saved.add(id);
      writeSavedPlan(saved);
      if (activeDay === 'saved') {
        refresh();
      } else {
        const isSaved = saved.has(id);
        saveBtn.classList.toggle('is-saved', isSaved);
        saveBtn.textContent = isSaved ? 'Saved ✓' : '+ Save';
        saveBtn.setAttribute('aria-pressed', String(isSaved));
        if (countEl) countEl.textContent = String(saved.size);
        if (summary) {
          const visibleCount = grid.querySelectorAll('.sc-tl-item').length;
          const label = activeDay === 'day1' ? 'DAY 01 · 29 JAN' : 'DAY 02 · 30 JAN';
          summary.textContent = `${label} · ${String(visibleCount).padStart(2, '0')} SESSION${visibleCount === 1 ? '' : 'S'} · ${saved.size} BOOKMARKED`;
        }
      }
      return;
    }
    if (e.target.closest('a[href]')) return;
    const head = e.target.closest('.sc-tl-head');
    if (head) {
      const item = head.closest('.sc-tl-item');
      if (!item) return;
      const open = item.classList.toggle('is-expanded');
      head.setAttribute('aria-expanded', String(open));
    }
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
