import { attachHoldToConfirm, showNbToast } from './micro-interactions.js';
import { EVENTS, EVENT_KEYS } from './events.js';
import { resolveAdminRole, rowMatchesEvent, EVENT_SLUG_LABELS } from './admin-roles.js';
import {
  parseBankCsv,
  checkRowAgainstBank,
  detectVisuallySimilarProofs,
  openSpotRegistrationModal,
} from './fraud-and-spot.js';
import {
  adminSignIn,
  adminSignOut,
  hasAdminSession,
  getCurrentAdminEmail,
  fetchAllRegistrations,
  subscribeRegistrations,
  updateRegistrationStatus,
  updateRegistrationFields,
  removeRegistration,
  fetchAnnouncement,
  saveAnnouncement,
} from './portal-api.js';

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

// Feature 6: QR Ticket Scanner Modal (Camera BarcodeDetector + Manual Reg ID Check-In)
function showQrScannerModal(rows, onCheckIn) {
  document.getElementById('admQrModal')?.remove();
  let stream = null;
  let rafId = null;
  let stopped = false;

  const backdrop = document.createElement('div');
  backdrop.id = 'admQrModal';
  backdrop.className = 'nb-modal-backdrop is-open';
  backdrop.innerHTML = `
    <div class="nb-modal" role="dialog" aria-modal="true" aria-label="QR Ticket Scanner">
      <div class="nb-modal__head" style="background:#38e4d3;color:#0d0d0d;">
        <div>
          <span class="event-card__track" style="background:#ffe600;">VENUE CHECK-IN</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:22px;font-weight:700;">Scan Digital Pass QR</h3>
        </div>
        <button type="button" class="nb-modal__close" id="qrCloseBtn" aria-label="Close scanner">✕</button>
      </div>
      <div class="nb-modal__body">
        <video id="admQrVideo" class="adm-qr-video" playsinline muted></video>
        <p id="admQrStatus" style="margin:0;font-size:13px;font-family:var(--font-mono);">Starting camera…</p>
        <form id="admQrManualForm" style="display:flex;gap:8px;flex-wrap:wrap;">
          <input id="admQrManualInput" type="text" placeholder="Or type Reg ID (e.g. TS27-EV-1234)" style="flex:1;min-width:190px;" />
          <button type="submit" class="btn btn--primary btn--sm">Check In ID ✓</button>
        </form>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const statusEl = backdrop.querySelector('#admQrStatus');
  const video = backdrop.querySelector('#admQrVideo');

  const stopAll = () => {
    stopped = true;
    if (rafId) cancelAnimationFrame(rafId);
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
  };
  const close = () => {
    stopAll();
    backdrop.classList.remove('is-open');
    window.setTimeout(() => backdrop.remove(), 200);
  };

  const handleCode = async (raw) => {
    const clean = String(raw || '').trim();
    const regId = clean.includes('|') ? clean.split('|').pop().trim() : clean;
    const match = rows.find((r) => String(r.registration_id || '').toUpperCase() === regId.toUpperCase());
    if (!match) {
      if (statusEl) statusEl.textContent = `Not found in your visible list: ${regId}`;
      return;
    }
    if (statusEl) statusEl.textContent = `Checking in ${match.registration_id} (${match.team_name || match.leader_name})…`;
    await onCheckIn(match);
    close();
  };

  backdrop.querySelector('#qrCloseBtn')?.addEventListener('click', close);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#admQrManualForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const val = backdrop.querySelector('#admQrManualInput')?.value || '';
    if (val.trim()) await handleCode(val);
  });

  (async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      if (statusEl) statusEl.textContent = 'Camera unavailable — use manual Reg ID entry below.';
      return;
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (stopped) { stopAll(); return; }
      video.srcObject = stream;
      await video.play();
      if (!('BarcodeDetector' in window)) {
        if (statusEl) statusEl.textContent = 'Auto QR scan not supported in this browser — enter Reg ID manually below.';
        return;
      }
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      if (statusEl) statusEl.textContent = 'Point camera at student Digital Pass QR code…';
      const scanLoop = async () => {
        if (stopped) return;
        try {
          const codes = await detector.detect(video);
          if (codes.length && codes[0].rawValue) {
            await handleCode(codes[0].rawValue);
            return;
          }
        } catch {
          // keep scanning
        }
        rafId = requestAnimationFrame(scanLoop);
      };
      rafId = requestAnimationFrame(scanLoop);
    } catch {
      if (statusEl) statusEl.textContent = 'Camera permission denied — enter Reg ID manually below.';
    }
  })();
}

// Feature 7: Printable A4 Event Roster / Attendance Sheet
function openPrintableRoster(title, filteredRows) {
  const win = window.open('', '_blank', 'width=980,height=720');
  if (!win) {
    alert('Please allow pop-ups to print the attendance sheet.');
    return;
  }
  const rowsHtml = filteredRows
    .map((r, i) => {
      const members = [r.leader_name, r.member2_name, r.member3_name, r.member4_name].filter(Boolean).join(', ');
      return `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${esc(r.registration_id)}</strong></td>
          <td>${esc(r.team_name || r.leader_name)}<br><small>${esc(r.college || '')}</small></td>
          <td>${esc(members || '—')}</td>
          <td>${esc(r.leader_mobile || '—')}</td>
          <td>${esc(normalizeStatus(r.payment_status))}</td>
          <td style="min-width:120px;">&nbsp;</td>
        </tr>`;
    })
    .join('');

  win.document.write(`<!doctype html>
  <html><head><meta charset="utf-8"><title>${esc(title)} — Attendance Roster</title>
  <style>
    body{font-family:Arial,sans-serif;padding:24px;color:#111;}
    h1{margin:0 0 4px;font-size:20px;}
    p{margin:0 0 14px;font-size:12px;color:#444;}
    table{width:100%;border-collapse:collapse;font-size:11.5px;}
    th,td{border:1px solid #111;padding:7px 8px;text-align:left;vertical-align:top;}
    th{background:#f2f2f2;text-transform:uppercase;font-size:10px;}
    @media print{.no-print{display:none;} body{padding:10px;}}
  </style></head><body>
    <button class="no-print" onclick="window.print()" style="margin-bottom:12px;padding:8px 14px;font-weight:bold;">Print A4 Sheet</button>
    <h1>TECH SAMPRATHI 2K27 — ${esc(title)}</h1>
    <p>NNRG Integrated Campus · Department of CSE · 29 &amp; 30 Jan 2027 · Total Entries: ${filteredRows.length} · Printed: ${new Date().toLocaleString('en-IN')}</p>
    <table>
      <thead><tr><th>#</th><th>Reg ID</th><th>Team / College</th><th>Members</th><th>Phone</th><th>Mode</th><th>Signature</th></tr></thead>
      <tbody>${rowsHtml || '<tr><td colspan="7">No entries to print.</td></tr>'}</tbody>
    </table>
  </body></html>`);
  win.document.close();
}

const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

const normalizeStatus = (s) => {
  if (s === 'Not Paid Yet' || s === 'Cash') return 'Cash';
  if (s === 'Pending Verification' || s === 'Verified' || s === 'UPI') return 'UPI';
  return s || 'Cash';
};

function getFeeForRow(row) {
  const slug = row.event_slug || EVENT_KEYS.find((k) => EVENTS[k].name.toLowerCase() === String(row.event_name || '').toLowerCase());
  const ev = slug ? EVENTS[slug] : null;
  if (!ev) return 0;
  if (row.amount) return Number(row.amount) || ev.amount;
  return Number(ev.amount) || 0;
}

export function renderAdminShell({ mastheadHTML, footerHTML, subtitle }) {
  return `
    ${mastheadHTML}
    <nav class="navbar" aria-label="Admin Navigation">
      <div class="container navbar__inner">
        <a class="brand-mark" href="#">
          <span>TECH SAMPRATHI</span>
          <span class="brand-mark__pill">2K27 // ADMIN</span>
        </a>
        <div class="nav-actions">
          <button type="button" class="sound-mini-btn theme-toggle-btn" data-theme-toggle aria-pressed="true">☀ LIGHT</button>
          <a class="btn btn--outline btn--sm" href="#">← Website</a>
        </div>
      </div>
    </nav>

    <main class="admin-page">
      <div class="container" id="adminRoot">
        <div class="admin-login-card">
          <div class="card__tag">Admin Member Only</div>
          <h1 class="section-title" style="font-size: 32px;">Checking session…</h1>
          <p class="section-lead" style="font-size: 14px;">${subtitle}</p>
        </div>
      </div>
    </main>

    ${footerHTML}

    <div id="proofLightbox" class="modal hidden" role="dialog" aria-modal="true" aria-label="Payment Screenshot Preview">
      <div class="modal__box" style="width: min(700px, 100%);">
        <div class="modal__head">
          <div>
            <div class="card__tag" style="margin-bottom: 4px;">Submitted Screenshot</div>
            <h2 class="card__title" id="proofModalTitle" style="margin: 0;">Payment Proof</h2>
          </div>
          <button type="button" class="btn btn--outline btn--sm" id="closeProofLightbox">Close</button>
        </div>
        <div id="proofModalBody" style="text-align: center;"></div>
      </div>
    </div>
  `;
}

// Fast deterministic fingerprint for duplicate payment screenshot detection
function fingerprintDataUrl(str) {
  if (!str) return '';
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${str.length}-${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

// Detects suspicious / fake UPI UTR formats (NPCI standard UTR is 12 digits)
function getUtrIssue(utr) {
  const clean = String(utr || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!clean) return 'Missing UTR';
  if (!/^\d{12}$/.test(clean)) return `Invalid Format (${clean.length} chars, expected 12 digits)`;
  if (/^(\d)\1{11}$/.test(clean)) return 'Repeated Digits (Fake UTR)';
  if (/^(\d{2,4})\1+$/.test(clean)) return 'Repeating Pattern (Fake UTR)';
  if ('01234567890123456789'.includes(clean) || '98765432109876543210'.includes(clean)) {
    return 'Sequential Digits (Fake UTR)';
  }
  return '';
}

function makeReceiptSvgDataUrl({ title, amount, utr, payee, color = '#0d7482' }) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="320" viewBox="0 0 520 320">
    <rect width="520" height="320" fill="#fffdf5" stroke="#0d0d0d" stroke-width="6"/>
    <rect x="0" y="0" width="520" height="68" fill="${color}"/>
    <text x="26" y="42" font-family="Arial,sans-serif" font-size="22" font-weight="700" fill="#ffffff">UPI PAYMENT RECEIPT [TEST]</text>
    <text x="26" y="114" font-family="Arial,sans-serif" font-size="16" fill="#555">Event</text>
    <text x="150" y="114" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="#0d0d0d">${title}</text>
    <text x="26" y="156" font-family="Arial,sans-serif" font-size="16" fill="#555">Amount Paid</text>
    <text x="150" y="156" font-family="Arial,sans-serif" font-size="26" font-weight="700" fill="#0d4b2d">₹${amount}.00</text>
    <text x="26" y="198" font-family="Arial,sans-serif" font-size="16" fill="#555">Paid To</text>
    <text x="150" y="198" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#0d0d0d">${payee}</text>
    <text x="26" y="242" font-family="Arial,sans-serif" font-size="16" fill="#555">UPI UTR Ref</text>
    <text x="150" y="242" font-family="monospace" font-size="20" font-weight="700" fill="#0d0d0d">${utr}</text>
    <text x="26" y="290" font-family="monospace" font-size="12" fill="#888">SIMULATED TEST SCREENSHOT — DO NOT ACCEPT AS REAL PAYMENT</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildDummyTestRows() {
  const sharedProof = makeReceiptSvgDataUrl({
    title: 'Shared Fake Receipt',
    amount: 400,
    utr: '436512890123',
    payee: 'Rakam Sai Dhanush Kumar',
    color: '#ff6b4a',
  });
  const now = Date.now();
  return [
    {
      id: 'dummy-1',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-PP-0101',
      event_slug: 'paper-presentation',
      event_name: 'Paper Presentation',
      team_name: 'Neural Pioneers',
      leader_name: 'Aarav Rao',
      leader_mobile: '9848000101',
      college: 'NNRG Integrated Campus',
      utr: '436578412903',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: true,
      proof_data_url: makeReceiptSvgDataUrl({ title: 'Paper Presentation', amount: 400, utr: '436578412903', payee: 'Rakam Sai Dhanush Kumar', color: '#0d7482' }),
      created_at: new Date(now - 60000 * 60).toISOString(),
    },
    {
      id: 'dummy-2',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-CT-0102',
      event_slug: 'cluetron',
      event_name: 'Cluetron',
      team_name: 'Cipher Guild',
      leader_name: 'Sana Fatima',
      leader_mobile: '9848000102',
      college: 'NNRG Integrated Campus',
      utr: '',
      payment_status: 'Cash',
      payment_method: 'Cash',
      checked_in: false,
      proof_data_url: '',
      created_at: new Date(now - 60000 * 50).toISOString(),
    },
    {
      id: 'dummy-3',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-AX-0103',
      event_slug: 'app-expo',
      event_name: 'App Expo',
      team_name: 'Team Alpha',
      leader_name: 'Kiran Verma',
      leader_mobile: '9848000103',
      college: 'CVR College',
      utr: '436512890123',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: sharedProof,
      created_at: new Date(now - 60000 * 40).toISOString(),
    },
    {
      id: 'dummy-4',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-AX-0104',
      event_slug: 'app-expo',
      event_name: 'App Expo',
      team_name: 'Team Shadow',
      leader_name: 'Rohan Mehta',
      leader_mobile: '9848000104',
      college: 'CVR College',
      utr: '436599887766',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: sharedProof,
      created_at: new Date(now - 60000 * 35).toISOString(),
    },
    {
      id: 'dummy-5',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-PC-0105',
      event_slug: 'pro-champs',
      event_name: 'Pro Champs',
      team_name: 'Code Warriors',
      leader_name: 'Vikram Nair',
      leader_mobile: '9848000105',
      college: 'CBIT Hyderabad',
      utr: '436500112233',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: makeReceiptSvgDataUrl({ title: 'Pro Champs', amount: 150, utr: '436500112233', payee: 'Rakam Sai Dhanush Kumar', color: '#4c3e9e' }),
      created_at: new Date(now - 60000 * 30).toISOString(),
    },
    {
      id: 'dummy-6',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-MF-0106',
      event_slug: 'mind-freak',
      event_name: 'Mind Freak',
      team_name: 'Byte Ninjas',
      leader_name: 'Divya Shree',
      leader_mobile: '9848000106',
      college: 'CBIT Hyderabad',
      utr: '436500112233',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: makeReceiptSvgDataUrl({ title: 'Mind Freak', amount: 200, utr: '436500112233', payee: 'Rakam Sai Dhanush Kumar', color: '#b51f2a' }),
      created_at: new Date(now - 60000 * 20).toISOString(),
    },
    {
      id: 'dummy-7',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-ES-0107',
      event_slug: 'esports',
      event_name: 'Esports',
      team_name: 'Phantom Squad',
      leader_name: 'Arjun Reddy',
      leader_mobile: '9848000107',
      college: 'JNTU Hyderabad',
      utr: '123456789012',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: makeReceiptSvgDataUrl({ title: 'Esports', amount: 400, utr: '123456789012', payee: 'Rakam Sai Dhanush Kumar', color: '#9a6700' }),
      created_at: new Date(now - 60000 * 12).toISOString(),
    },
    {
      id: 'dummy-8',
      _isDummy: true,
      _source: 'dummy',
      registration_id: 'TEST-TN-0108',
      event_slug: 'technova',
      event_name: 'Technova',
      team_name: 'Ghost Entry',
      leader_name: 'Fake Test User',
      leader_mobile: '9848000108',
      college: 'Unknown College',
      utr: '999999999999',
      payment_status: 'UPI',
      payment_method: 'UPI',
      checked_in: false,
      proof_data_url: '',
      created_at: new Date(now - 60000 * 5).toISOString(),
    },
  ];
}

function detectDuplicates(rows) {
  const proofMap = new Map();
  const utrMap = new Map();
  const rowReasons = new Map();
  const addReason = (id, label, level = 'high') => {
    const key = String(id);
    if (!rowReasons.has(key)) rowReasons.set(key, []);
    rowReasons.get(key).push({ label, level });
  };

  for (const r of rows) {
    if (r.proof_hash || r.proof_data_url) {
      const key = r.proof_hash || fingerprintDataUrl(r.proof_data_url);
      if (!proofMap.has(key)) proofMap.set(key, []);
      proofMap.get(key).push(r);
    }
    const cleanUtr = String(r.utr || '').trim().toUpperCase().replace(/\s+/g, '');
    if (cleanUtr && cleanUtr.length >= 4) {
      if (!utrMap.has(cleanUtr)) utrMap.set(cleanUtr, []);
      utrMap.get(cleanUtr).push(r);
    }
    const status = normalizeStatus(r.payment_status);
    if (status === 'UPI') {
      const utrIssue = getUtrIssue(r.utr);
      if (utrIssue) addReason(r.id, `Fake/Invalid UTR: ${utrIssue}`, 'high');
      if (!r.proof_url && !r.proof_data_url && !r.proof_path) {
        addReason(r.id, 'UPI Claimed — No Screenshot Proof', 'medium');
      }
    }
  }

  const flaggedProofIds = new Set();
  const flaggedUtrIds = new Set();
  const groups = [];

  for (const [, list] of proofMap.entries()) {
    if (list.length > 1) {
      list.forEach((r) => {
        flaggedProofIds.add(String(r.id));
        addReason(r.id, 'Same Screenshot Reused', 'high');
      });
      groups.push({ type: 'Same Screenshot Reused', kind: 'screenshot', rows: list });
    }
  }
  for (const [utr, list] of utrMap.entries()) {
    if (list.length > 1) {
      list.forEach((r) => {
        flaggedUtrIds.add(String(r.id));
        addReason(r.id, `Duplicate UTR (${utr})`, 'high');
      });
      groups.push({ type: `Same UTR Reused (${utr})`, kind: 'utr', rows: list });
    }
  }

  const suspiciousRows = rows.filter(
    (r) => rowReasons.has(String(r.id)) && !flaggedProofIds.has(String(r.id)) && !flaggedUtrIds.has(String(r.id))
  );
  if (suspiciousRows.length) {
    groups.push({ type: 'Suspicious / Fake UTR or Missing Proof', kind: 'utr', rows: suspiciousRows });
  }

  const allFlaggedIds = new Set([...rowReasons.keys()]);
  return { flaggedProofIds, flaggedUtrIds, allFlaggedIds, rowReasons, groups };
}

// Feature 1: Side-by-Side Duplicate Screenshot Comparison Modal
function showSideBySideModal(group) {
  document.getElementById('compareModal')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'compareModal';
  backdrop.className = 'nb-modal-backdrop is-open';
  backdrop.innerHTML = `
    <div class="nb-modal" style="width: min(920px, 100%);" role="dialog" aria-modal="true" aria-label="Side-by-Side Payment Comparison">
      <div class="nb-modal__head" style="background: #ff6b4a; color: #0d0d0d;">
        <div>
          <span class="event-card__track" style="background:#ffe600;">SIDE-BY-SIDE COMPARISON</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:22px;font-weight:700;">${esc(group.type)}</h3>
        </div>
        <button type="button" class="nb-modal__close" id="cmpCloseBtn" aria-label="Close comparison">✕</button>
      </div>
      <div class="nb-modal__body">
        <div class="adm-compare-grid">
          ${group.rows
            .map((r) => {
              const imgSrc = r.proof_url || r.proof_data_url || '';
              return `
                <article class="adm-compare-card">
                  <div class="adm-compare-card__head">
                    <strong>${esc(r.registration_id)}</strong> — ${esc(r.team_name || r.leader_name)}<br />
                    <small>${esc(r.event_name || '')} · UTR: <code>${esc(r.utr || '—')}</code></small>
                  </div>
                  ${
                    imgSrc
                      ? `<img class="adm-compare-card__img" src="${imgSrc}" alt="Payment Proof for ${esc(r.registration_id)}" />`
                      : `<div style="padding:48px 16px;text-align:center;color:#666;font-size:13px;">No screenshot uploaded</div>`
                  }
                </article>`;
            })
            .join('')}
        </div>
      </div>
      <div class="nb-modal__foot">
        <button type="button" class="btn btn--primary" id="cmpDoneBtn">Close Comparison</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => {
    backdrop.classList.remove('is-open');
    window.setTimeout(() => backdrop.remove(), 220);
  };
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#cmpCloseBtn')?.addEventListener('click', close);
  backdrop.querySelector('#cmpDoneBtn')?.addEventListener('click', close);
}

// Feature 3: One-Click Reject Fake + Reason Modal
function showRejectModal(row, onSubmit) {
  document.getElementById('rejectModal')?.remove();
  const presets = ['Fake UTR', 'Duplicate Screenshot', 'Wrong Amount', 'No Proof Attached'];
  let selectedReason = presets[0];

  const backdrop = document.createElement('div');
  backdrop.id = 'rejectModal';
  backdrop.className = 'nb-modal-backdrop is-open';
  backdrop.innerHTML = `
    <div class="nb-modal" role="dialog" aria-modal="true" aria-label="Reject Registration">
      <div class="nb-modal__head" style="background: #ff6b4a; color: #0d0d0d;">
        <div>
          <span class="event-card__track" style="background:#ffffff;">REJECT ENTRY</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:22px;font-weight:700;">${esc(row.registration_id)} · ${esc(row.team_name || row.leader_name)}</h3>
        </div>
        <button type="button" class="nb-modal__close" id="rejCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="nb-modal__body">
        <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;text-transform:uppercase;">Select reason</div>
        <div class="adm-reason-chips">
          ${presets.map((p, i) => `<button type="button" class="adm-reason-chip${i === 0 ? ' is-selected' : ''}" data-reason="${esc(p)}">${esc(p)}</button>`).join('')}
        </div>
        <div class="field" style="margin-top:8px;">
          <label class="field__label" for="rejCustomNote">Additional Note (Optional)</label>
          <input id="rejCustomNote" placeholder="e.g. Verified bank statement — UTR not received" maxlength="160" />
        </div>
      </div>
      <div class="nb-modal__foot">
        <button type="button" class="btn btn--outline" id="rejCancelBtn">Cancel</button>
        <button type="button" class="btn btn--primary" id="rejConfirmBtn" style="background:#ff6b4a!important;">Confirm Reject ✕</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  backdrop.querySelectorAll('.adm-reason-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      backdrop.querySelectorAll('.adm-reason-chip').forEach((c) => c.classList.remove('is-selected'));
      chip.classList.add('is-selected');
      selectedReason = chip.dataset.reason || presets[0];
    });
  });

  const close = () => {
    backdrop.classList.remove('is-open');
    window.setTimeout(() => backdrop.remove(), 220);
  };
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#rejCloseBtn')?.addEventListener('click', close);
  backdrop.querySelector('#rejCancelBtn')?.addEventListener('click', close);
  backdrop.querySelector('#rejConfirmBtn')?.addEventListener('click', () => {
    const custom = backdrop.querySelector('#rejCustomNote')?.value.trim() || '';
    const fullReason = custom ? `${selectedReason} — ${custom}` : selectedReason;
    close();
    if (onSubmit) onSubmit(fullReason);
  });
}

function showDuplicatePopup(groups, onInspect) {
  document.getElementById('dupAlertModal')?.remove();
  const backdrop = document.createElement('div');
  backdrop.id = 'dupAlertModal';
  backdrop.className = 'nb-modal-backdrop is-open';
  backdrop.innerHTML = `
    <div class="nb-modal" role="alertdialog" aria-modal="true" aria-label="Duplicate Payment Alert">
      <div class="nb-modal__head" style="background: #ff6b4a; color: #0d0d0d;">
        <div>
          <span class="event-card__track" style="background:#ffe600;">⚠ FRAUD / DUPLICATE ALERT</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:24px;font-weight:700;">Suspicious Payment Activity!</h3>
        </div>
        <button type="button" class="nb-modal__close" id="dupModalClose" aria-label="Close alert">✕</button>
      </div>
      <div class="nb-modal__body">
        <p style="margin:0;font-size:14.5px;line-height:1.55;">
          Detected <strong>${groups.length} flagged group${groups.length > 1 ? 's' : ''}</strong> involving reused screenshots, duplicate UTRs, or suspicious/fake transaction IDs:
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:280px;overflow-y:auto;">
          ${groups
            .map(
              (g, idx) => `
              <div class="dup-group-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                  <div class="dup-group-card__tag" style="margin:0;">${esc(g.type)} · ${g.rows.length} entries</div>
                  ${g.kind === 'screenshot' ? `<button type="button" class="btn btn--outline btn--sm" data-compare-idx="${idx}" style="padding:4px 10px;font-size:10px;">Compare Side-by-Side</button>` : ''}
                </div>
                ${g.rows
                  .map(
                    (r) => `
                    <div class="dup-group-card__row">
                      <strong>${esc(r.registration_id)}</strong>
                      <span>${esc(r.team_name || r.leader_name)} · ${esc(r.event_name || 'Event')}</span>
                    </div>`
                  )
                  .join('')}
              </div>`
            )
            .join('')}
        </div>
      </div>
      <div class="nb-modal__foot">
        <button type="button" class="btn btn--outline" id="dupModalDismiss">Dismiss</button>
        <button type="button" class="btn btn--primary" id="dupModalInspect">Show Only Flagged ↗</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => {
    backdrop.classList.remove('is-open');
    window.setTimeout(() => backdrop.remove(), 220);
  };
  backdrop.querySelectorAll('[data-compare-idx]').forEach((b) => {
    b.addEventListener('click', () => {
      const grp = groups[Number(b.dataset.compareIdx)];
      if (grp) showSideBySideModal(grp);
    });
  });
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#dupModalClose')?.addEventListener('click', close);
  backdrop.querySelector('#dupModalDismiss')?.addEventListener('click', close);
  backdrop.querySelector('#dupModalInspect')?.addEventListener('click', () => {
    close();
    if (onInspect) onInspect();
  });
}

export async function mountAdminPage({ supabase = null, showEventFilter = true }) {
  const root = document.getElementById('adminRoot');
  if (!root) return;

  const lightbox = document.getElementById('proofLightbox');
  const lightboxBody = document.getElementById('proofModalBody');
  const lightboxTitle = document.getElementById('proofModalTitle');
  document.getElementById('closeProofLightbox')?.addEventListener('click', () => lightbox?.classList.add('hidden'));
  lightbox?.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.classList.add('hidden'); });

  let unsubLive = () => {};
  let dummyLoaded = false;
  let dummyState = [];
  let popupShownOnce = false;
  let activeEventPill = '';
  let onlyDuplicates = false;
  let cachedAnnounce = { enabled: false, text: '' };
  let bankMap = null;
  let visualSimIds = new Map();

  const cleanupLive = () => {
    unsubLive();
    unsubLive = () => {};
  };

  const showLogin = (errorMsg = '') => {
    cleanupLive();
    root.innerHTML = `
      <div class="admin-login-card">
        <div class="card__tag">Restricted Access · Head &amp; Event Coordinators</div>
        <h1 class="section-title" style="font-size: clamp(26px, 3.5vw, 36px);">Operations Login</h1>
        <p class="field__hint" style="margin: 10px 0 22px;">
          Sign in with your <strong>Head Admin</strong> email to view all 8 events, or your
          <strong>Event Coordinator</strong> email to access only your assigned event.
        </p>

        ${errorMsg ? `<div class="notice" style="margin-bottom: 18px; border-left-color: #b51f2a;">${esc(errorMsg)}</div>` : ''}

        <form id="adminLoginForm" class="form-grid">
          <div class="field field--full">
            <label class="field__label" for="admEmail">Email Address *</label>
            <input id="admEmail" type="email" name="email" required autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="email" placeholder="Enter admin or coordinator email" />
          </div>
          <div class="field field--full">
            <label class="field__label" for="admPass">Password *</label>
            <div style="display:flex;gap:8px;align-items:stretch;">
              <input id="admPass" type="password" name="password" required autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="Enter password" style="flex:1;" />
              <button type="button" class="btn btn--outline btn--sm" id="admPassToggle" aria-label="Show password" style="white-space:nowrap;">Show</button>
            </div>
          </div>
          <div class="field field--full">
            <button type="submit" id="admLoginSubmitBtn" class="btn btn--primary btn--lg" style="width: 100%;">Sign In to Console ↗</button>
          </div>
        </form>
      </div>
    `;

    const passInput = document.getElementById('admPass');
    const passToggle = document.getElementById('admPassToggle');
    passToggle?.addEventListener('click', () => {
      if (!passInput) return;
      const show = passInput.type === 'password';
      passInput.type = show ? 'text' : 'password';
      passToggle.textContent = show ? 'Hide' : 'Show';
      passToggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    });

    document.getElementById('adminLoginForm')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.currentTarget);
      const email = String(fd.get('email') || '').trim().toLowerCase();
      const password = String(fd.get('password') || '').trim();
      const submitBtn = document.getElementById('admLoginSubmitBtn');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in…';
      }
      try {
        await adminSignIn(email, password, supabase);
      } catch (err) {
        const code = err?.code || '';
        const friendly =
          code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found'
            ? 'Wrong email or password. Use strawberry106@gmail.com and check for capitals/spaces.'
            : code === 'auth/too-many-requests'
              ? 'Too many failed attempts. Wait a minute and try again.'
              : code === 'auth/network-request-failed'
                ? 'Network error reaching Firebase. Check internet connection and retry.'
                : err?.message || 'Invalid login credentials.';
        showLogin(friendly);
        return;
      }
      popupShownOnce = false;
      try {
        await showDashboard();
      } catch (err) {
        showLogin(`Signed in, but could not load Firestore data: ${err?.message || 'Unknown error'}`);
      }
    });
  };

  const renderDashboardFromRows = (allLiveRows) => {
    const role = resolveAdminRole(getCurrentAdminEmail());
    const isHead = role.role === 'head';

    // Combine optional dummy rows (in-memory only) with real rows
    const combined = dummyLoaded ? [...dummyState, ...allLiveRows] : allLiveRows;

    // STRICT ROLE ISOLATION: Coordinators see ONLY their assigned event!
    const rows = isHead ? combined : combined.filter((r) => rowMatchesEvent(r, role.eventSlug));

    const totalCount = rows.length;
    const upiRows = rows.filter((r) => normalizeStatus(r.payment_status) === 'UPI');
    const cashRows = rows.filter((r) => normalizeStatus(r.payment_status) === 'Cash');
    const checkedInCount = rows.filter((r) => r.checked_in).length;

    const totalExpectedRev = rows.filter((r) => normalizeStatus(r.payment_status) !== 'Rejected').reduce((s, r) => s + getFeeForRow(r), 0);
    const upiRev = upiRows.reduce((s, r) => s + getFeeForRow(r), 0);
    const cashRev = cashRows.reduce((s, r) => s + getFeeForRow(r), 0);

    const dupInfo = detectDuplicates(rows);
    const eventCounts = EVENT_KEYS.map((slug) => ({
      slug,
      name: EVENT_SLUG_LABELS[slug],
      count: rows.filter((r) => rowMatchesEvent(r, slug)).length,
    }));

    const eventNames = [...new Set(rows.map((r) => r.event_name || 'Paper Presentation'))];

    root.innerHTML = `
      <div class="adm-role-banner${isHead ? '' : ' adm-role-banner--coordinator'}">
        <span>
          <span class="adm-live-dot"></span>
          ${isHead ? 'HEAD ADMINISTRATOR · ALL 08 EVENTS' : `EVENT COORDINATOR · ${esc(role.eventName.toUpperCase())} ONLY`}
          ${role.email ? ` &nbsp;(${esc(role.email)})` : ''}
        </span>
        <span>LIVE SYNC ACTIVE</span>
      </div>

      <div class="admin-dash-head">
        <div>
          <div class="card__tag">${isHead ? 'Overall Command Center' : `${esc(role.eventName)} Desk`}</div>
          <h1 class="section-title" style="font-size: clamp(28px, 4vw, 44px);">
            ${isHead ? 'All Registrations &amp; Fraud Radar' : `${esc(role.eventName)} Registrations`}
          </h1>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <button type="button" class="btn btn--primary btn--sm" id="adminSpotBtn">+ Spot Reg</button>
          <label class="btn btn--outline btn--sm" style="cursor:pointer;margin:0;">
            ${bankMap ? `Bank CSV (${bankMap.size})` : 'Verify Bank CSV'}
            <input type="file" id="adminBankCsvInput" accept=".csv,text/csv" style="display:none;" />
          </label>
          <button type="button" class="btn btn--outline btn--sm" id="adminScanVisualBtn">Check Edited Imgs</button>
          <button type="button" class="btn btn--cyan btn--sm" id="adminQrScanBtn">Scan QR</button>
          <button type="button" class="btn btn--outline btn--sm" id="adminPrintRosterBtn">Print Roster</button>
          <button type="button" class="btn btn--outline btn--sm" id="adminDummyBtn">${dummyLoaded ? 'Clear Test Data' : 'Load Test Data (8)'}</button>
          <button type="button" class="btn btn--outline btn--sm" id="adminRefreshBtn">Refresh</button>
          <button type="button" class="btn btn--outline btn--sm" id="adminCsvBtn">Download CSV</button>
          <button type="button" class="btn btn--primary btn--sm" id="adminLogoutBtn">Log Out</button>
        </div>
      </div>

      ${
        isHead
          ? `<div class="adm-announce-control" aria-label="Live Announcement Banner Control">
              <label class="adm-announce-toggle">
                <input type="checkbox" id="admAnnounceToggle" ${cachedAnnounce.enabled ? 'checked' : ''} />
                <span>Live Banner</span>
              </label>
              <input type="text" id="admAnnounceText" value="${esc(cachedAnnounce.text || '')}" placeholder="e.g. Reporting starts at 9:00 AM at NNRG Main Block!" maxlength="180" />
              <button type="button" class="btn btn--primary btn--sm" id="admAnnounceSaveBtn">Publish Live</button>
            </div>`
          : ''
      }

      ${
        dupInfo.groups.length
          ? `<div class="dup-banner" role="alert">
              <div>
                <strong>⚠ ${dupInfo.allFlaggedIds.size} Flagged Registration${dupInfo.allFlaggedIds.size > 1 ? 's' : ''} (${dupInfo.groups.length} Issue Group${dupInfo.groups.length > 1 ? 's' : ''})</strong>
                <p style="margin:2px 0 0;font-size:13px;">Duplicate screenshots, reused UTRs, or fake/invalid UTR formats detected.</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn--outline btn--sm" id="dupFilterToggleBtn">${onlyDuplicates ? 'Show All Entries' : 'Show Only Flagged'}</button>
                <button type="button" class="btn btn--primary btn--sm" id="dupOpenModalBtn">View &amp; Compare</button>
              </div>
            </div>`
          : ''
      }

      <div class="admin-kpis">
        <div class="card">
          <div class="card__tag">${isHead ? 'Total Registered' : 'Event Entries'}</div>
          <div class="card__big">${totalCount}</div>
          <p class="field__hint" style="margin:0;">${isHead ? 'Across all 8 arenas' : `Only for ${esc(role.eventName)}`}</p>
        </div>
        <div class="card">
          <div class="card__tag">UPI Payments</div>
          <div class="card__big" style="color: #0d4b2d;">${upiRows.length}</div>
          <p class="field__hint" style="margin:0;">Checked In: <strong>${checkedInCount}</strong> / ${totalCount}</p>
        </div>
        <div class="card">
          <div class="card__tag">Cash (On Desk)</div>
          <div class="card__big" style="color: #9a6700;">${cashRows.length}</div>
          <p class="field__hint" style="margin:0;">Collect at registration desk</p>
        </div>
        <div class="card">
          <div class="card__tag">Flagged / Fake</div>
          <div class="card__big" style="color: ${dupInfo.allFlaggedIds.size ? '#b51f2a' : '#0d4b2d'};">${dupInfo.allFlaggedIds.size}</div>
          <p class="field__hint" style="margin:0;">Duplicate img, UTR or invalid</p>
        </div>
      </div>

      <!-- Feature 2: Real-Time Revenue Breakdown -->
      <div class="adm-revenue-grid">
        <div class="adm-rev-card">
          <small>Total Expected Revenue</small>
          <strong>₹${totalExpectedRev.toLocaleString('en-IN')}</strong>
        </div>
        <div class="adm-rev-card adm-rev-card--upi">
          <small>UPI Collected</small>
          <strong>₹${upiRev.toLocaleString('en-IN')}</strong>
        </div>
        <div class="adm-rev-card adm-rev-card--cash">
          <small>Cash to Collect (Desk)</small>
          <strong>₹${cashRev.toLocaleString('en-IN')}</strong>
        </div>
      </div>

      <!-- Feature 5: Clickable Event-Wise Count Breakdown Bar (Head Admin Only) -->
      ${
        isHead
          ? `<div class="adm-event-strip" role="tablist" aria-label="Filter by Event">
              <button type="button" class="adm-event-pill${!activeEventPill ? ' is-active' : ''}" data-event-pill="">
                <span>All Events</span><span class="adm-event-pill__count">${totalCount}</span>
              </button>
              ${eventCounts
                .map(
                  (ec) => `
                  <button type="button" class="adm-event-pill${activeEventPill === ec.slug ? ' is-active' : ''}" data-event-pill="${esc(ec.slug)}">
                    <span>${esc(ec.name)}</span><span class="adm-event-pill__count">${ec.count}</span>
                  </button>`
                )
                .join('')}
            </div>`
          : ''
      }

      <div class="admin-toolbar">
        <input id="adminSearch" placeholder="Search Reg ID, team, leader, college, UTR…" style="flex: 1; min-width: 220px;" />
        ${
          isHead && showEventFilter
            ? `<select id="adminEventFilter">
                <option value="">All Events (${totalCount})</option>
                ${eventNames.map((n) => `<option value="${esc(n)}">${esc(n)}</option>`).join('')}
              </select>`
            : ''
        }
        <select id="adminStatusFilter">
          <option value="">All Payment Methods</option>
          <option value="UPI">UPI</option>
          <option value="Cash">Cash</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <div id="adminDetailPanel" class="card hidden" style="margin-bottom: 18px;"></div>

      <div class="table-wrap" style="background: var(--bg-surface);">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Reg ID</th>
              ${isHead ? '<th>Event</th>' : ''}
              <th>Team / Entry</th>
              <th>Leader</th>
              <th>UTR</th>
              <th>Proof</th>
              <th>Status</th>
              <th>Check-In</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="adminTableBody"></tbody>
        </table>
      </div>
    `;

    const bindHoldButtons = () => {
      root.querySelectorAll('[data-delete-id]').forEach((delBtn) => {
        attachHoldToConfirm(delBtn, {
          duration: 900,
          onConfirm: async () => {
            const row = rows.find((r) => String(r.id) === delBtn.dataset.deleteId);
            if (!row) return;
            if (row._isDummy) {
              dummyState = dummyState.filter((d) => String(d.id) !== String(row.id));
              showNbToast('Removed test entry');
              renderDashboardFromRows(allLiveRows);
              return;
            }
            try {
              await removeRegistration(row, supabase);
              showNbToast('Registration deleted');
              if (!unsubLive) await showDashboard();
            } catch (err) {
              alert(err?.message || 'Could not delete registration.');
            }
          },
        });
      });
    };

    const renderRows = () => {
      const q = (document.getElementById('adminSearch')?.value || '').toLowerCase();
      const evFilter = document.getElementById('adminEventFilter')?.value || '';
      const stFilter = document.getElementById('adminStatusFilter')?.value || '';

      const filtered = rows.filter((r) => {
        const evName = r.event_name || 'Paper Presentation';
        if (onlyDuplicates && !dupInfo.allFlaggedIds.has(String(r.id))) return false;
        if (activeEventPill && !rowMatchesEvent(r, activeEventPill)) return false;
        if (evFilter && evName !== evFilter) return false;
        if (stFilter && normalizeStatus(r.payment_status) !== stFilter) return false;
        if (q && !JSON.stringify(r).toLowerCase().includes(q)) return false;
        return true;
      });

      const tbody = document.getElementById('adminTableBody');
      const colSpan = isHead ? 9 : 8;
      if (!filtered.length) {
        tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align: center; padding: 28px; color: var(--ink-muted);">No matching registrations yet.</td></tr>`;
        return;
      }

      const utrUsageCount = new Map();
      rows.forEach((r) => {
        const u = String(r.utr || '').trim().replace(/\s+/g, '');
        if (u) utrUsageCount.set(u, (utrUsageCount.get(u) || 0) + 1);
      });

      tbody.innerHTML = filtered
        .map((r) => {
          const displayStatus = normalizeStatus(r.payment_status);
          const pillCls =
            displayStatus === 'UPI'
              ? 'status-pill status-pill--verified'
              : displayStatus === 'Rejected'
                ? 'status-pill status-pill--rejected'
                : 'status-pill status-pill--unpaid';
          const hasProof = Boolean(r.proof_url || r.proof_data_url || r.proof_path);
          const reasons = dupInfo.rowReasons.get(String(r.id)) || [];
          const bankCheck = checkRowAgainstBank(r, bankMap, getFeeForRow(r), utrUsageCount);
          const visualSim = visualSimIds.get(String(r.id)) || '';
          const bankCls =
            bankCheck?.kind === 'verified'
              ? 'status-pill status-pill--verified'
              : bankCheck?.kind === 'short'
                ? 'status-pill status-pill--unpaid'
                : 'status-pill status-pill--rejected';
          const dupRowCls = reasons.length || (bankCheck && bankCheck.kind !== 'verified') || visualSim ? ' class="is-duplicate-row"' : '';
          const dupBadges = reasons
            .map((item) => {
              const cls = item.label.includes('UTR')
                ? 'dup-badge dup-badge--utr'
                : item.label.includes('Screenshot')
                  ? 'dup-badge'
                  : 'dup-badge dup-badge--warn';
              return `<span class="${cls}">${esc(item.label)}</span>`;
            })
            .join('');
          const dummyTag = r._isDummy ? '<span class="dup-badge" style="background:#b99aff;">TEST</span>' : '';
          const spotTag = r.registration_source === 'spot' ? '<span class="dup-badge dup-badge--warn">SPOT</span>' : '';
          const simTag = visualSim ? `<span class="dup-badge">${esc(visualSim)}</span>` : '';

          return `
            <tr${dupRowCls}>
              <td data-label="Reg ID">
                <strong>${esc(r.registration_id)}</strong>
                <span class="adm-timestamp">In: ${esc(formatStamp(r.created_at))}</span>
                ${r.updated_at && r.updated_at !== r.created_at ? `<span class="adm-timestamp">Upd: ${esc(formatStamp(r.updated_at))}</span>` : ''}
                ${dummyTag || spotTag || simTag || dupBadges ? `<div class="dup-badge-wrap">${dummyTag}${spotTag}${simTag}${dupBadges}</div>` : ''}
              </td>
              ${isHead ? `<td data-label="Event">${esc(r.event_name || 'Paper Presentation')}</td>` : ''}
              <td data-label="Team / College">${esc(r.team_name || r.leader_name)}<br><small style="color:var(--ink-muted)">${esc(r.college)}</small></td>
              <td data-label="Leader">${esc(r.leader_name)}<br><small style="color:var(--ink-muted)">${esc(r.leader_mobile)}</small></td>
              <td data-label="UTR"><code>${esc(r.utr || '—')}</code></td>
              <td data-label="Proof">
                ${
                  hasProof
                    ? `<button type="button" class="btn btn--outline btn--sm" data-proof-id="${esc(r.id)}">View</button>`
                    : `<span style="color: var(--ink-muted); font-size: 12px;">—</span>`
                }
              </td>
              <td data-label="Payment">
                <span class="${pillCls}">${esc(displayStatus)}</span>
                ${bankCheck ? `<span class="${bankCls}" style="display:inline-block;margin-top:4px;font-size:9px;">${esc(bankCheck.label)}</span>` : ''}
                ${r.rejection_reason ? `<span class="adm-reject-note">${esc(r.rejection_reason)}</span>` : ''}
              </td>
              <td data-label="Check-In">
                <button type="button" class="adm-checkin-btn${r.checked_in ? ' is-checked' : ''}" data-checkin-id="${esc(r.id)}">
                  ${r.checked_in ? '✓ In' : 'Check In'}
                </button>
              </td>
              <td data-label="Actions">
                <div class="adm-actions-wrap">
                  <button type="button" class="btn btn--outline btn--sm" data-details-id="${esc(r.id)}">Details</button>
                  <button type="button" class="btn btn--primary btn--sm" data-status="UPI" data-row-id="${esc(r.id)}">UPI</button>
                  <button type="button" class="btn btn--outline btn--sm" data-status="Cash" data-row-id="${esc(r.id)}">Cash</button>
                  <button type="button" class="btn btn--outline btn--sm" data-reject-id="${esc(r.id)}">Reject</button>
                  <button type="button" class="btn btn--outline btn--sm" data-delete-id="${esc(r.id)}">Delete</button>
                </div>
              </td>
            </tr>
          `;
        })
        .join('');

      window.requestAnimationFrame(bindHoldButtons);
    };

    renderRows();

    document.getElementById('adminSearch')?.addEventListener('input', renderRows);
    document.getElementById('adminEventFilter')?.addEventListener('change', () => {
      activeEventPill = '';
      renderRows();
    });
    document.getElementById('adminStatusFilter')?.addEventListener('change', renderRows);

    root.querySelectorAll('[data-event-pill]').forEach((pill) => {
      pill.addEventListener('click', () => {
        activeEventPill = pill.dataset.eventPill || '';
        root.querySelectorAll('[data-event-pill]').forEach((p) => p.classList.remove('is-active'));
        pill.classList.add('is-active');
        const sel = document.getElementById('adminEventFilter');
        if (sel) sel.value = '';
        renderRows();
      });
    });

    document.getElementById('adminSpotBtn')?.addEventListener('click', () => {
      openSpotRegistrationModal({
        events: EVENTS,
        eventKeys: EVENT_KEYS,
        autoCheckIn: true,
        defaultSlug: role.eventSlug || '',
        onSaved: () => {
          showNbToast('Spot entry saved & checked in ✓');
          if (!unsubLive) showDashboard();
        },
      });
    });

    document.getElementById('adminBankCsvInput')?.addEventListener('change', (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        bankMap = parseBankCsv(String(reader.result || ''));
        showNbToast(`Matched locally against ${bankMap.size} bank UTRs (never uploaded)`);
        renderDashboardFromRows(allLiveRows);
      };
      reader.readAsText(file);
    });

    document.getElementById('adminScanVisualBtn')?.addEventListener('click', async () => {
      showNbToast('Scanning screenshots for visual edits…');
      const pairs = await detectVisuallySimilarProofs(rows);
      visualSimIds = new Map();
      pairs.forEach((p) => {
        visualSimIds.set(p.a.id, `Edited/Similar (${p.similarity}% vs ${p.b.regId})`);
        visualSimIds.set(p.b.id, `Edited/Similar (${p.similarity}% vs ${p.a.regId})`);
      });
      showNbToast(pairs.length ? `Found ${pairs.length} visually similar screenshot pair(s)!` : 'No visually edited duplicates found ✓');
      renderRows();
    });

    document.getElementById('adminQrScanBtn')?.addEventListener('click', () => {
      showQrScannerModal(rows, async (match) => {
        if (match._isDummy) {
          match.checked_in = true;
          showNbToast(`${match.registration_id} checked in ✓`);
          renderDashboardFromRows(allLiveRows);
          return;
        }
        try {
          await updateRegistrationFields(match, { checked_in: true, checked_in_at: new Date().toISOString() }, supabase);
          showNbToast(`${match.registration_id} checked in ✓`);
        } catch (err) {
          alert(err?.message || 'Could not check in.');
        }
      });
    });

    document.getElementById('adminPrintRosterBtn')?.addEventListener('click', () => {
      const evFilter = document.getElementById('adminEventFilter')?.value || '';
      const activeList = rows.filter((r) => {
        const evName = r.event_name || 'Paper Presentation';
        if (activeEventPill && !rowMatchesEvent(r, activeEventPill)) return false;
        if (evFilter && evName !== evFilter) return false;
        return true;
      });
      const label = activeEventPill
        ? EVENT_SLUG_LABELS[activeEventPill] || activeEventPill
        : evFilter || (isHead ? 'All Events Roster' : `${role.eventName} Roster`);
      openPrintableRoster(label, activeList);
    });

    document.getElementById('admAnnounceSaveBtn')?.addEventListener('click', async () => {
      const enabled = Boolean(document.getElementById('admAnnounceToggle')?.checked);
      const text = String(document.getElementById('admAnnounceText')?.value || '').trim();
      try {
        cachedAnnounce = await saveAnnouncement({ enabled, text, updated_by: getCurrentAdminEmail() });
        showNbToast(enabled && text ? 'Announcement published live!' : 'Announcement banner hidden');
      } catch (err) {
        alert(err?.message || 'Could not publish announcement. Ensure Firestore /settings rule is enabled.');
      }
    });

    document.getElementById('adminDummyBtn')?.addEventListener('click', () => {
      dummyLoaded = !dummyLoaded;
      if (dummyLoaded) dummyState = buildDummyTestRows();
      popupShownOnce = false;
      renderDashboardFromRows(allLiveRows);
    });

    document.getElementById('adminRefreshBtn')?.addEventListener('click', showDashboard);
    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      cleanupLive();
      await adminSignOut(supabase);
      showLogin();
    });

    document.getElementById('dupFilterToggleBtn')?.addEventListener('click', () => {
      onlyDuplicates = !onlyDuplicates;
      const btn = document.getElementById('dupFilterToggleBtn');
      if (btn) btn.textContent = onlyDuplicates ? 'Show All Entries' : 'Show Only Flagged';
      renderRows();
    });

    document.getElementById('dupOpenModalBtn')?.addEventListener('click', () => {
      showDuplicatePopup(dupInfo.groups, () => {
        onlyDuplicates = true;
        renderRows();
      });
    });

    if (dupInfo.groups.length && !popupShownOnce) {
      popupShownOnce = true;
      showDuplicatePopup(dupInfo.groups, () => {
        onlyDuplicates = true;
        const btn = document.getElementById('dupFilterToggleBtn');
        if (btn) btn.textContent = 'Show All Entries';
        renderRows();
      });
    }

    document.getElementById('adminCsvBtn')?.addEventListener('click', () => {
      const headers = ['registration_id', 'event_name', 'team_name', 'leader_name', 'leader_mobile', 'college', 'utr', 'payment_status', 'rejection_reason', 'checked_in', 'created_at'];
      const csv = [
        headers.join(','),
        ...rows.map((r) => headers.map((h) => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(',')),
      ].join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = `tech-samprathi-2k27-${isHead ? 'all-events' : role.eventSlug}.csv`;
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('adminTableBody')?.addEventListener('click', async (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;

      if (btn.dataset.detailsId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.detailsId);
        if (!row) return;
        const reasons = dupInfo.rowReasons.get(String(row.id)) || [];
        const panel = document.getElementById('adminDetailPanel');
        panel.classList.remove('hidden');
        panel.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
            <div>
              <div class="card__tag">${esc(row.event_name || 'Event')}</div>
              <h3 class="card__title" style="margin:4px 0 0;">${esc(row.registration_id)} — ${esc(row.team_name || row.leader_name)}</h3>
            </div>
            <button type="button" class="btn btn--outline btn--sm" id="closeDetailBtn">Close</button>
          </div>
          ${reasons.length ? `<div class="notice" style="margin-bottom:12px;background:#fff3ef;border-color:#ff6b4a;"><strong>⚠ Flagged Issues:</strong> ${reasons.map((x) => esc(x.label)).join(' · ')}</div>` : ''}
          ${row.rejection_reason ? `<div class="notice" style="margin-bottom:12px;"><strong>Rejection Reason:</strong> ${esc(row.rejection_reason)}</div>` : ''}
          <div class="two-col" style="font-size:14px;">
            <div>
              <p><strong>Leader:</strong> ${esc(row.leader_name)} (${esc(row.leader_roll || '—')})</p>
              <p><strong>Dept / Year:</strong> ${esc(row.leader_department || '—')} · ${esc(row.leader_year || '—')}</p>
              <p><strong>Mobile:</strong> ${esc(row.leader_mobile)}</p>
              <p><strong>Email:</strong> ${esc(row.leader_email || '—')}</p>
            </div>
            <div>
              <p><strong>College:</strong> ${esc(row.college)}</p>
              <p><strong>UTR:</strong> <code>${esc(row.utr || '—')}</code></p>
              <p><strong>Payment Mode:</strong> ${esc(normalizeStatus(row.payment_status))}</p>
              <p><strong>Checked In:</strong> ${row.checked_in ? 'Yes ✓' : 'No'}</p>
              <p><strong>Submitted:</strong> ${esc(formatStamp(row.created_at))}</p>
              <p><strong>Last Updated:</strong> ${esc(formatStamp(row.updated_at || row.created_at))}</p>
              ${row.checked_in_at ? `<p><strong>Checked In At:</strong> ${esc(formatStamp(row.checked_in_at))}</p>` : ''}
            </div>
          </div>
        `;
        panel.querySelector('#closeDetailBtn')?.addEventListener('click', () => panel.classList.add('hidden'));
      }

      if (btn.dataset.proofId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.proofId);
        if (!row) return;
        lightboxTitle.textContent = `${row.registration_id} — ${row.team_name || row.leader_name}`;
        if (row.proof_url) {
          lightboxBody.innerHTML = row.proof_url.toLowerCase().includes('.pdf')
            ? `<iframe src="${row.proof_url}" style="width:100%;height:70vh;border:0;"></iframe>`
            : `<img class="proof-lightbox-img" src="${row.proof_url}" alt="Payment Proof" /><p class="field__hint" style="margin-top:10px;"><a href="${row.proof_url}" target="_blank" rel="noreferrer" style="text-decoration:underline;">Open original ↗</a></p>`;
          lightbox.classList.remove('hidden');
        } else if (row.proof_data_url) {
          lightboxBody.innerHTML = row.proof_data_url.startsWith('data:application/pdf')
            ? `<iframe src="${row.proof_data_url}" style="width:100%;height:70vh;border:0;"></iframe>`
            : `<img class="proof-lightbox-img" src="${row.proof_data_url}" alt="Payment Proof" />`;
          lightbox.classList.remove('hidden');
        } else if (row.proof_path && supabase) {
          const { data, error } = await supabase.storage.from('payment-proofs').createSignedUrl(row.proof_path, 120);
          if (error) alert(error.message);
          else {
            lightboxBody.innerHTML = `<img class="proof-lightbox-img" src="${data.signedUrl}" alt="Payment Proof" />`;
            lightbox.classList.remove('hidden');
          }
        }
      }

      if (btn.dataset.checkinId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.checkinId);
        if (!row) return;
        const nextVal = !row.checked_in;
        if (row._isDummy) {
          row.checked_in = nextVal;
          showNbToast(nextVal ? `${row.registration_id} checked in ✓` : `Check-in undone`);
          renderDashboardFromRows(allLiveRows);
          return;
        }
        try {
          await updateRegistrationFields(row, { checked_in: nextVal, checked_in_at: nextVal ? new Date().toISOString() : null }, supabase);
          showNbToast(nextVal ? `${row.registration_id} checked in ✓` : `Check-in undone`);
        } catch (err) {
          alert(err?.message || 'Could not update check-in.');
        }
      }

      if (btn.dataset.rejectId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.rejectId);
        if (!row) return;
        showRejectModal(row, async (reason) => {
          if (row._isDummy) {
            row.payment_status = 'Rejected';
            row.rejection_reason = reason;
            showNbToast(`Marked ${row.registration_id} Rejected`);
            renderDashboardFromRows(allLiveRows);
            return;
          }
          try {
            await updateRegistrationFields(row, { payment_status: 'Rejected', rejection_reason: reason }, supabase);
            showNbToast(`Rejected ${row.registration_id}`);
          } catch (err) {
            alert(err?.message || 'Could not reject entry.');
          }
        });
      }

      if (btn.dataset.status) {
        const row = rows.find((r) => String(r.id) === btn.dataset.rowId);
        if (!row) return;
        if (row._isDummy) {
          row.payment_status = btn.dataset.status;
          row.rejection_reason = '';
          showNbToast(`Updated ${row.registration_id} → ${btn.dataset.status}`);
          renderDashboardFromRows(allLiveRows);
          return;
        }
        try {
          await updateRegistrationStatus(row, btn.dataset.status, supabase);
          showNbToast(`Updated → ${btn.dataset.status}`);
        } catch (err) {
          alert(err?.message || 'Could not update status.');
        }
      }
    });
  };

  const showDashboard = async () => {
    cleanupLive();
    root.innerHTML = '<div class="card"><p>Loading operations console…</p></div>';
    const initialRows = await fetchAllRegistrations(supabase);
    try {
      cachedAnnounce = (await fetchAnnouncement()) || { enabled: false, text: '' };
    } catch {
      cachedAnnounce = { enabled: false, text: '' };
    }
    renderDashboardFromRows(initialRows);

    // Feature 4: Real-Time Auto-Sync via Firestore onSnapshot
    let prevCount = initialRows.length;
    unsubLive = subscribeRegistrations((liveList) => {
      if (liveList.length > prevCount) {
        const newest = liveList[0];
        if (newest) showNbToast(`New Registration: ${newest.registration_id}`);
      }
      prevCount = liveList.length;
      renderDashboardFromRows(liveList);
    });
  };

  if (await hasAdminSession(supabase)) {
    await showDashboard();
  } else {
    showLogin();
  }
}
