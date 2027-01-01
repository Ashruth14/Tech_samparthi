// ==========================================================================
// TECH SAMPRATHI 2K27 — ANTI-FAKE PAYMENT TOOLS + FAST SPOT REGISTRATION
//  1. 100% Local In-Browser Bank Statement CSV Auto-Match (ZERO server upload)
//  2. Perceptual Image Similarity (aHash) — catches edited/Photoshopped receipts
//  3. Walk-In Spot Registration Modal (Public + Admin Desk with auto check-in)
// ==========================================================================
import { saveLocalRegistration } from './portal-api.js';
import { renderDigitalPassCanvas, downloadPassPng } from './pass-and-features.js';

const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

// ---------- 1. PRIVATE IN-BROWSER BANK STATEMENT CSV PARSER ----------
// Supports SBI, HDFC, ICICI, Axis, Kotak, PhonePe Business & GPay Business CSV exports.
export function parseBankCsv(text) {
  const map = new Map();
  const lines = String(text || '').split(/\r?\n/);

  for (const rawLine of lines) {
    if (!rawLine || rawLine.length < 12) continue;
    // Extract all candidate 12-digit UTR/RRN numbers in the row
    const utrs = rawLine.match(/\b\d{12}\b/g);
    if (!utrs || !utrs.length) continue;

    // Extract rupee/decimal amounts (pick largest reasonable credit candidate on the line)
    const cells = rawLine
      .split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/)
      .map((c) => c.replace(/^"|"$/g, '').trim());

    let amount = 0;
    const nums = [];
    for (const c of cells) {
      // Skip obvious 12-digit UTR or long account numbers
      const clean = c.replace(/[₹,\s]/g, '');
      if (/^\d{1,6}(\.\d{1,2})?$/.test(clean)) {
        const val = parseFloat(clean);
        if (val > 0 && val <= 50000) nums.push(val);
      }
    }
    if (nums.length) {
      // If there's a transaction line like [debit, credit, balance], pick a value matching common fees if present
      const exactFee = nums.find((n) => [100, 150, 200, 250, 300, 400].includes(Math.round(n)));
      amount = exactFee !== undefined ? exactFee : nums[0];
    }

    for (const u of utrs) {
      if (!map.has(u) || amount > (map.get(u)?.amount || 0)) {
        map.set(u, { amount, raw: rawLine.slice(0, 140) });
      }
    }
  }
  return map;
}

export function checkRowAgainstBank(row, bankMap, expectedFee, utrUsageCount) {
  const status = row.payment_status === 'Verified' || row.payment_status === 'Pending Verification' ? 'UPI' : row.payment_status;
  if (status !== 'UPI' || !bankMap) return null;
  const utr = String(row.utr || '').trim().replace(/\s+/g, '');
  if (!utr || !/^\d{12}$/.test(utr)) {
    return { kind: 'missing', label: 'Invalid / Not in Bank' };
  }
  const hit = bankMap.get(utr);
  if (!hit) {
    return { kind: 'missing', label: 'NOT IN BANK (Fake/Edited)' };
  }
  if ((utrUsageCount.get(utr) || 0) > 1) {
    return { kind: 'reused', label: 'Reused Real UTR' };
  }
  if (hit.amount > 0 && expectedFee > 0 && hit.amount + 0.5 < expectedFee) {
    return { kind: 'short', label: `Amount Short (₹${hit.amount})` };
  }
  return { kind: 'verified', label: `Bank Verified ✓${hit.amount ? ` (₹${hit.amount})` : ''}` };
}

// ---------- 2. PERCEPTUAL IMAGE SIMILARITY (8x8 aHash) ----------
// Catches Photoshopped receipts where the student edited the last 4 digits of a real screenshot!
export function computeImageAHash(src) {
  return new Promise((resolve) => {
    if (!src) return resolve('');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = 8;
        c.height = 8;
        const ctx = c.getContext('2d');
        if (!ctx) return resolve('');
        ctx.drawImage(img, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        const grays = [];
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          const g = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          grays.push(g);
          sum += g;
        }
        const avg = sum / grays.length;
        resolve(grays.map((g) => (g >= avg ? '1' : '0')).join(''));
      } catch {
        resolve('');
      }
    };
    img.onerror = () => resolve('');
    img.src = src;
  });
}

export function hammingDistance(a, b) {
  if (!a || !b || a.length !== b.length) return 999;
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++;
  return d;
}

export async function detectVisuallySimilarProofs(rows) {
  const candidates = rows.filter((r) => r.proof_data_url && !String(r.proof_data_url).startsWith('data:application/pdf'));
  const hashed = await Promise.all(
    candidates.map(async (r) => ({ id: String(r.id), regId: r.registration_id, hash: await computeImageAHash(r.proof_data_url) }))
  );
  const similarPairs = [];
  const valid = hashed.filter((h) => h.hash);
  for (let i = 0; i < valid.length; i++) {
    for (let j = i + 1; j < valid.length; j++) {
      const dist = hammingDistance(valid[i].hash, valid[j].hash);
      // 8 or fewer differing bits out of 64 = >= 87.5% visually identical receipt!
      if (dist <= 8) {
        similarPairs.push({
          a: valid[i],
          b: valid[j],
          similarity: Math.round(((64 - dist) / 64) * 100),
        });
      }
    }
  }
  return similarPairs;
}

// ---------- 3. FAST WALK-IN SPOT REGISTRATION MODAL ----------
export function openSpotRegistrationModal({ events, eventKeys, autoCheckIn = false, defaultSlug = '', onSaved } = {}) {
  document.getElementById('tsSpotModal')?.remove();

  const backdrop = document.createElement('div');
  backdrop.id = 'tsSpotModal';
  backdrop.className = 'nb-modal-backdrop is-open';

  const optionsHtml = eventKeys
    .map((slug) => {
      const ev = events[slug];
      const sel = slug === defaultSlug ? ' selected' : '';
      return `<option value="${esc(slug)}"${sel}>${esc(ev.name)} — ${esc(ev.feeShort)} (${esc(ev.badge)})</option>`;
    })
    .join('');

  backdrop.innerHTML = `
    <div class="nb-modal" role="dialog" aria-modal="true" aria-label="Spot Registration">
      <div class="nb-modal__head">
        <div>
          <span class="event-card__track">${autoCheckIn ? 'DESK WALK-IN · AUTO CHECK-IN' : 'INSTANT ON-SPOT ENTRY'}</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:24px;font-weight:700;">Spot Registration</h3>
        </div>
        <button type="button" class="nb-modal__close" id="spotCloseBtn" aria-label="Close">✕</button>
      </div>
      <div class="nb-modal__body" id="spotModalBody">
        <form id="spotRegForm" class="form-grid" style="gap:14px;">
          <div class="field field--full">
            <label class="field__label" for="spotEvent">Select Event *</label>
            <select id="spotEvent" name="event_slug" required>${optionsHtml}</select>
          </div>
          <div class="field">
            <label class="field__label" for="spotName">Participant / Leader Name *</label>
            <input id="spotName" name="leader_name" required maxlength="100" placeholder="Full name" />
          </div>
          <div class="field">
            <label class="field__label" for="spotPhone">Mobile Number *</label>
            <input id="spotPhone" name="leader_mobile" type="tel" required maxlength="15" placeholder="10-digit mobile" />
          </div>
          <div class="field">
            <label class="field__label" for="spotTeam">Team Name (if team)</label>
            <input id="spotTeam" name="team_name" maxlength="80" placeholder="Optional for solo" />
          </div>
          <div class="field">
            <label class="field__label" for="spotCollege">College Name *</label>
            <input id="spotCollege" name="college" required maxlength="140" placeholder="College name" />
          </div>
          <div class="field">
            <label class="field__label" for="spotPay">Payment Mode *</label>
            <select id="spotPay" name="payment_status" required>
              <option value="Cash">Cash (Desk Collection)</option>
              <option value="UPI">UPI (Verified on Spot)</option>
            </select>
          </div>
          <div class="field" id="spotUtrWrap" style="display:none;">
            <label class="field__label" for="spotUtr">UPI UTR (12 digits)</label>
            <input id="spotUtr" name="utr" maxlength="32" placeholder="12-digit UTR" />
          </div>
          <div class="field field--full">
            <button type="submit" id="spotSubmitBtn" class="btn btn--primary btn--lg" style="width:100%;">
              ${autoCheckIn ? 'Register &amp; Check In Now ↗' : 'Confirm Spot Registration ↗'}
            </button>
            <div id="spotFeedback" class="form-status" role="status"></div>
          </div>
        </form>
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
  backdrop.querySelector('#spotCloseBtn')?.addEventListener('click', close);

  const paySelect = backdrop.querySelector('#spotPay');
  const utrWrap = backdrop.querySelector('#spotUtrWrap');
  paySelect?.addEventListener('change', () => {
    if (utrWrap) utrWrap.style.display = paySelect.value === 'UPI' ? 'block' : 'none';
  });

  backdrop.querySelector('#spotRegForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const slug = String(fd.get('event_slug') || eventKeys[0]);
    const ev = events[slug];
    const payMode = String(fd.get('payment_status') || 'Cash');
    const btn = backdrop.querySelector('#spotSubmitBtn');
    const fb = backdrop.querySelector('#spotFeedback');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }

    const record = {
      event_slug: slug,
      event_name: ev?.name || slug,
      entry_type: `${ev?.badge || 'Spot'} · Spot`,
      college: String(fd.get('college') || '').trim(),
      team_name: String(fd.get('team_name') || '').trim(),
      leader_name: String(fd.get('leader_name') || '').trim(),
      leader_mobile: String(fd.get('leader_mobile') || '').trim(),
      utr: payMode === 'UPI' ? String(fd.get('utr') || '').trim() : '',
      payment_method: payMode,
      payment_status: payMode,
      registration_source: 'spot',
      checked_in: Boolean(autoCheckIn),
      checked_in_at: autoCheckIn ? new Date().toISOString() : null,
      amount: ev?.amount || 0,
    };

    try {
      const saved = await saveLocalRegistration(record);
      if (onSaved) onSaved(saved);
      const body = backdrop.querySelector('#spotModalBody');
      if (body) {
        body.innerHTML = `
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div class="card__tag">SPOT ENTRY CONFIRMED${autoCheckIn ? ' · CHECKED IN ✓' : ''}</div>
            <h4 style="margin:0;font-family:var(--font-display);font-size:22px;">${esc(saved.registration_id)} — ${esc(ev?.name || '')}</h4>
            <p style="margin:0;font-size:13.5px;">Mode: <strong>${esc(payMode)}</strong> · Show this pass at the event arena.</p>
            <canvas id="spotPassCanvas" class="ts-pass-canvas" aria-label="Spot Digital Event Pass"></canvas>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn--cyan" id="spotDownloadPass">Download Pass PNG ⬇</button>
              <button type="button" class="btn btn--outline" id="spotDoneBtn">Done</button>
            </div>
          </div>`;
        const canvas = body.querySelector('#spotPassCanvas');
        renderDigitalPassCanvas(canvas, saved, ev);
        body.querySelector('#spotDownloadPass')?.addEventListener('click', () => downloadPassPng(canvas, saved.registration_id));
        body.querySelector('#spotDoneBtn')?.addEventListener('click', close);
      }
    } catch (err) {
      if (fb) {
        fb.classList.add('form-status--err');
        fb.textContent = err?.message || 'Could not save spot registration.';
      }
      if (btn) { btn.disabled = false; btn.textContent = 'Retry Spot Registration'; }
    }
  });
}
