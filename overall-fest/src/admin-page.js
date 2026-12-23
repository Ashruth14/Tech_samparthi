import { attachHoldToConfirm } from './micro-interactions.js';
import {
  adminSignIn,
  adminSignOut,
  hasAdminSession,
  fetchAllRegistrations,
  updateRegistrationStatus,
  removeRegistration,
} from './portal-api.js';

const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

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
          <a class="btn btn--outline btn--sm" href="#">← Back to Website</a>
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
      <div class="modal__box" style="width: min(680px, 100%);">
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

function detectDuplicates(rows) {
  const proofMap = new Map();
  const utrMap = new Map();

  for (const r of rows) {
    if (r.proof_hash || r.proof_data_url) {
      const key = r.proof_hash || fingerprintDataUrl(r.proof_data_url);
      if (!proofMap.has(key)) proofMap.set(key, []);
      proofMap.get(key).push(r);
    }
    const cleanUtr = String(r.utr || '').trim().toUpperCase().replace(/\s+/g, '');
    if (cleanUtr && cleanUtr.length >= 6) {
      if (!utrMap.has(cleanUtr)) utrMap.set(cleanUtr, []);
      utrMap.get(cleanUtr).push(r);
    }
  }

  const flaggedProofIds = new Set();
  const flaggedUtrIds = new Set();
  const groups = [];

  for (const [, list] of proofMap.entries()) {
    if (list.length > 1) {
      list.forEach((r) => flaggedProofIds.add(String(r.id)));
      groups.push({ type: 'Same Screenshot', rows: list });
    }
  }
  for (const [utr, list] of utrMap.entries()) {
    if (list.length > 1) {
      list.forEach((r) => flaggedUtrIds.add(String(r.id)));
      groups.push({ type: `Same UTR (${utr})`, rows: list });
    }
  }

  const allFlaggedIds = new Set([...flaggedProofIds, ...flaggedUtrIds]);
  return { flaggedProofIds, flaggedUtrIds, allFlaggedIds, groups };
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
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:24px;font-weight:700;">Duplicate Payment Proof Detected!</h3>
        </div>
        <button type="button" class="nb-modal__close" id="dupModalClose" aria-label="Close alert">✕</button>
      </div>
      <div class="nb-modal__body">
        <p style="margin:0;font-size:14.5px;line-height:1.55;">
          The system found <strong>${groups.length} duplicate match${groups.length > 1 ? 'es' : ''}</strong> where the
          same UPI payment screenshot or transaction ID (UTR) was submitted more than once:
        </p>
        <div style="display:flex;flex-direction:column;gap:10px;max-height:280px;overflow-y:auto;">
          ${groups
            .map(
              (g) => `
              <div class="dup-group-card">
                <div class="dup-group-card__tag">${esc(g.type)} · ${g.rows.length} entries</div>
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
        <button type="button" class="btn btn--primary" id="dupModalInspect">Show Only Duplicates ↗</button>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => {
    backdrop.classList.remove('is-open');
    window.setTimeout(() => backdrop.remove(), 220);
  };
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
  backdrop.querySelector('#dupModalClose')?.addEventListener('click', close);
  backdrop.querySelector('#dupModalDismiss')?.addEventListener('click', close);
  backdrop.querySelector('#dupModalInspect')?.addEventListener('click', () => {
    close();
    if (onInspect) onInspect();
  });
}

export async function mountAdminPage({ supabase = null, showEventFilter = true, onBack }) {
  const root = document.getElementById('adminRoot');
  if (!root) return;

  const lightbox = document.getElementById('proofLightbox');
  const lightboxBody = document.getElementById('proofModalBody');
  const lightboxTitle = document.getElementById('proofModalTitle');
  document.getElementById('closeProofLightbox')?.addEventListener('click', () => {
    lightbox?.classList.add('hidden');
  });
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) lightbox.classList.add('hidden');
  });

  const showLogin = (errorMsg = '') => {
    root.innerHTML = `
      <div class="admin-login-card">
        <div class="card__tag">Restricted Access · Admin Only</div>
        <h1 class="section-title" style="font-size: clamp(26px, 3.5vw, 36px);">Administrator Login</h1>
        <p class="field__hint" style="margin: 10px 0 22px;">
          Students do not need to log in to register. This page is strictly for authorized event
          administrators to review registered participants, paid screenshots, and unpaid registrations.
        </p>

        ${errorMsg ? `<div class="notice" style="margin-bottom: 18px; border-left-color: #b51f2a;">${esc(errorMsg)}</div>` : ''}

        <form id="adminLoginForm" class="form-grid">
          <div class="field field--full">
            <label class="field__label" for="admEmail">Admin Email *</label>
            <input id="admEmail" type="email" name="email" required autocomplete="username" placeholder="Enter admin email" />
          </div>
          <div class="field field--full">
            <label class="field__label" for="admPass">Password *</label>
            <input id="admPass" type="password" name="password" required autocomplete="current-password" placeholder="Enter admin password" />
          </div>
          <div class="field field--full">
            <button type="submit" class="btn btn--primary btn--lg" style="width: 100%;">Sign In to Admin Console ↗</button>
          </div>
        </form>
      </div>
    `;

    document.getElementById('adminLoginForm')?.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const fd = new FormData(ev.currentTarget);
      const email = String(fd.get('email') || '').trim();
      const password = String(fd.get('password') || '');
      try {
        await adminSignIn(email, password, supabase);
        await showDashboard();
      } catch (err) {
        showLogin(err?.message || 'Invalid login credentials.');
      }
    });
  };

  const showDashboard = async () => {
    root.innerHTML = '<div class="card"><p>Loading participant &amp; payment records…</p></div>';
    const rows = await fetchAllRegistrations(supabase);

    const normalizeStatus = (s) => {
      if (s === 'Not Paid Yet' || s === 'Cash') return 'Cash';
      if (s === 'Pending Verification' || s === 'Verified' || s === 'UPI') return 'UPI';
      return s || 'Cash';
    };

    const totalCount = rows.length;
    const upiCount = rows.filter((r) => normalizeStatus(r.payment_status) === 'UPI').length;
    const cashCount = rows.filter((r) => normalizeStatus(r.payment_status) === 'Cash').length;

    const eventNames = [...new Set(rows.map((r) => r.event_name || 'Paper Presentation'))];
    const dupInfo = detectDuplicates(rows);
    let onlyDuplicates = false;

    root.innerHTML = `
      <div class="admin-dash-head">
        <div>
          <div class="card__tag">Admin Operations Console</div>
          <h1 class="section-title" style="font-size: clamp(28px, 4vw, 44px);">Registrations &amp; Payments</h1>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 10px;">
          <button type="button" class="btn btn--outline btn--sm" id="adminRefreshBtn">Refresh</button>
          <button type="button" class="btn btn--outline btn--sm" id="adminCsvBtn">Download CSV</button>
          <button type="button" class="btn btn--primary btn--sm" id="adminLogoutBtn">Log Out</button>
        </div>
      </div>

      ${
        dupInfo.groups.length
          ? `<div class="dup-banner" role="alert">
              <div>
                <strong>⚠ ${dupInfo.allFlaggedIds.size} Duplicate-Flagged Registration${dupInfo.allFlaggedIds.size > 1 ? 's' : ''} Found</strong>
                <p style="margin:2px 0 0;font-size:13px;">${dupInfo.groups.length} matching screenshot/UTR group${dupInfo.groups.length > 1 ? 's' : ''} detected. Review before marking Paid.</p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="btn btn--outline btn--sm" id="dupFilterToggleBtn">Show Only Duplicates</button>
                <button type="button" class="btn btn--primary btn--sm" id="dupOpenModalBtn">View Alert Pop-Up</button>
              </div>
            </div>`
          : ''
      }

      <div class="admin-kpis">
        <div class="card">
          <div class="card__tag">Total Registered</div>
          <div class="card__big">${totalCount}</div>
          <p class="field__hint" style="margin:0;">All registered teams &amp; solo entrants</p>
        </div>
        <div class="card">
          <div class="card__tag">UPI Payments</div>
          <div class="card__big" style="color: #0d4b2d;">${upiCount}</div>
          <p class="field__hint" style="margin:0;">Registered with UPI screenshot</p>
        </div>
        <div class="card">
          <div class="card__tag">Cash</div>
          <div class="card__big" style="color: #9a6700;">${cashCount}</div>
          <p class="field__hint" style="margin:0;">Cash payment at registration desk</p>
        </div>
        <div class="card">
          <div class="card__tag">Duplicates</div>
          <div class="card__big" style="color: ${dupInfo.allFlaggedIds.size ? '#b51f2a' : '#0d4b2d'};">${dupInfo.allFlaggedIds.size}</div>
          <p class="field__hint" style="margin:0;">Flagged screenshot or UTR matches</p>
        </div>
      </div>

      <div class="admin-toolbar">
        <input id="adminSearch" placeholder="Search Reg ID, team, leader, college, UTR…" style="flex: 1; min-width: 220px;" />
        ${
          showEventFilter
            ? `
          <select id="adminEventFilter">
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
              <th>Event</th>
              <th>Team / Entry</th>
              <th>Leader</th>
              <th>College</th>
              <th>UTR</th>
              <th>Screenshot</th>
              <th>Payment Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="adminTableBody"></tbody>
        </table>
      </div>
    `;

    const renderRows = () => {
      const q = (document.getElementById('adminSearch')?.value || '').toLowerCase();
      const evFilter = document.getElementById('adminEventFilter')?.value || '';
      const stFilter = document.getElementById('adminStatusFilter')?.value || '';

      const filtered = rows.filter((r) => {
        const evName = r.event_name || 'Paper Presentation';
        if (onlyDuplicates && !dupInfo.allFlaggedIds.has(String(r.id))) return false;
        if (evFilter && evName !== evFilter) return false;
        if (stFilter && normalizeStatus(r.payment_status) !== stFilter) return false;
        if (q && !JSON.stringify(r).toLowerCase().includes(q)) return false;
        return true;
      });

      const tbody = document.getElementById('adminTableBody');
      if (!filtered.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="9" style="text-align: center; padding: 28px; color: var(--ink-muted);">
              No matching registrations yet.
            </td>
          </tr>
        `;
        return;
      }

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
          const isDupProof = dupInfo.flaggedProofIds.has(String(r.id));
          const isDupUtr = dupInfo.flaggedUtrIds.has(String(r.id));
          const dupRowCls = isDupProof || isDupUtr ? ' class="is-duplicate-row"' : '';
          const dupBadges = `${isDupProof ? '<span class="dup-badge">DUP SCREENSHOT</span>' : ''}${isDupUtr ? '<span class="dup-badge dup-badge--utr">DUP UTR</span>' : ''}`;

          return `
            <tr${dupRowCls}>
              <td><strong>${esc(r.registration_id)}</strong>${dupBadges ? `<div class="dup-badge-wrap">${dupBadges}</div>` : ''}</td>
              <td>${esc(r.event_name || 'Paper Presentation')}</td>
              <td>${esc(r.team_name || r.leader_name)}</td>
              <td>${esc(r.leader_name)}<br><small style="color:var(--ink-muted)">${esc(r.leader_mobile)}</small></td>
              <td>${esc(r.college)}</td>
              <td><code>${esc(r.utr || '—')}</code></td>
              <td>
                ${
                  hasProof
                    ? `<button type="button" class="btn btn--outline btn--sm" data-proof-id="${esc(r.id)}">View Proof</button>`
                    : `<span style="color: var(--ink-muted); font-size: 12px;">No proof</span>`
                }
              </td>
              <td><span class="${pillCls}">${esc(displayStatus)}</span></td>
              <td>
                <button type="button" class="btn btn--outline btn--sm" data-details-id="${esc(r.id)}">Details</button>
                <button type="button" class="btn btn--primary btn--sm" data-status="UPI" data-row-id="${esc(r.id)}">Mark UPI</button>
                <button type="button" class="btn btn--outline btn--sm" data-status="Cash" data-row-id="${esc(r.id)}">Cash</button>
                <button type="button" class="btn btn--outline btn--sm" data-delete-id="${esc(r.id)}">Delete</button>
              </td>
            </tr>
          `;
        })
        .join('');
    };

    renderRows();
    document.getElementById('adminSearch')?.addEventListener('input', renderRows);
    document.getElementById('adminEventFilter')?.addEventListener('change', renderRows);
    document.getElementById('adminStatusFilter')?.addEventListener('change', renderRows);

    document.getElementById('adminRefreshBtn')?.addEventListener('click', showDashboard);

    document.getElementById('adminLogoutBtn')?.addEventListener('click', async () => {
      await adminSignOut(supabase);
      showLogin();
    });

    document.getElementById('adminCsvBtn')?.addEventListener('click', () => {
      const cols = [
        'registration_id',
        'event_name',
        'entry_type',
        'team_name',
        'college',
        'leader_name',
        'leader_roll',
        'leader_department',
        'leader_year',
        'leader_mobile',
        'leader_email',
        'member2_name',
        'member2_roll',
        'member2_college',
        'member3_name',
        'member4_name',
        'utr',
        'payment_status',
        'created_at',
        'verified_at',
      ];
      const csv = [
        cols.join(','),
        ...rows.map((r) => cols.map((c) => `"${String(r[c] ?? '').replaceAll('"', '""')}"`).join(',')),
      ].join('\n');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
      a.download = 'tech-samprathi-2k27-registrations.csv';
      a.click();
      URL.revokeObjectURL(a.href);
    });

    document.getElementById('adminTableBody')?.addEventListener('click', async (ev) => {
      const btn = ev.target.closest('button');
      if (!btn) return;

      if (btn.dataset.detailsId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.detailsId);
        const panel = document.getElementById('adminDetailPanel');
        if (row && panel) {
          panel.classList.remove('hidden');
          const members = [2, 3, 4]
            .map((m) => {
              const name = row[`member${m}_name`];
              if (!name) return '';
              return `<p class="field__hint" style="margin:4px 0;"><strong>Member ${m}:</strong> ${esc(name)} · ${esc(row[`member${m}_roll`] || '')} · ${esc(row[`member${m}_college`] || '')} · ${esc(row[`member${m}_mobile`] || '')}</p>`;
            })
            .join('');
          panel.innerHTML = `
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <strong>${esc(row.registration_id)} · ${esc(row.event_name || 'Paper Presentation')} · ${esc(row.team_name || row.leader_name)}</strong>
              <button type="button" class="btn btn--outline btn--sm" id="hideDetailBtn">Hide</button>
            </div>
            <p class="field__hint" style="margin:4px 0;"><strong>Entry Type:</strong> ${esc(row.entry_type || 'Standard')} · <strong>College:</strong> ${esc(row.college)}</p>
            <p class="field__hint" style="margin:4px 0;"><strong>Leader:</strong> ${esc(row.leader_name)} · ${esc(row.leader_roll)} · ${esc(row.leader_department)} · ${esc(row.leader_year)} · ${esc(row.leader_mobile)} · ${esc(row.leader_email)}</p>
            ${members}
            <p class="field__hint" style="margin:4px 0;"><strong>UTR:</strong> ${esc(row.utr || 'Not provided yet')} · <strong>Status:</strong> ${esc(row.payment_status)} · <strong>Submitted:</strong> ${esc(new Date(row.created_at).toLocaleString())}</p>
          `;
          document.getElementById('hideDetailBtn')?.addEventListener('click', () => panel.classList.add('hidden'));
        }
      }

      if (btn.dataset.proofId) {
        const row = rows.find((r) => String(r.id) === btn.dataset.proofId);
        if (!row) return;
        lightboxTitle.textContent = `${row.registration_id} · ${row.team_name || row.leader_name}`;
        if (row.proof_url) {
          if (row.proof_url.toLowerCase().includes('.pdf')) {
            lightboxBody.innerHTML = `<iframe src="${row.proof_url}" style="width:100%;height:70vh;border:0;"></iframe>`;
          } else {
            lightboxBody.innerHTML = `<img class="proof-lightbox-img" src="${row.proof_url}" alt="Payment Proof Screenshot" /><p class="field__hint" style="margin-top:10px;"><a href="${row.proof_url}" target="_blank" rel="noreferrer" style="text-decoration:underline;">Open original file ↗</a></p>`;
          }
          lightbox.classList.remove('hidden');
        } else if (row.proof_data_url) {
          if (row.proof_data_url.startsWith('data:application/pdf')) {
            lightboxBody.innerHTML = `<iframe src="${row.proof_data_url}" style="width:100%;height:70vh;border:0;"></iframe>`;
          } else {
            lightboxBody.innerHTML = `<img class="proof-lightbox-img" src="${row.proof_data_url}" alt="Payment Proof Screenshot" />`;
          }
          lightbox.classList.remove('hidden');
        } else if (row.proof_path && supabase) {
          const { data, error } = await supabase.storage.from('payment-proofs').createSignedUrl(row.proof_path, 120);
          if (error) {
            alert(error.message);
          } else {
            lightboxBody.innerHTML = `<img class="proof-lightbox-img" src="${data.signedUrl}" alt="Payment Proof Screenshot" /><p class="field__hint" style="margin-top:10px;"><a href="${data.signedUrl}" target="_blank" rel="noreferrer" style="text-decoration:underline;">Open original file ↗</a></p>`;
            lightbox.classList.remove('hidden');
          }
        }
      }

      if (btn.dataset.status) {
        const row = rows.find((r) => String(r.id) === btn.dataset.rowId);
        if (!row) return;
        try {
          await updateRegistrationStatus(row, btn.dataset.status, supabase);
          await showDashboard();
        } catch (err) {
          alert(err?.message || 'Could not update status.');
        }
      }

      if (btn.dataset.deleteId) {
        return; // handled by hold-to-confirm below
      }
    });

      const bindHoldButtons = () => {
        root.querySelectorAll('[data-delete-id]').forEach((delBtn) => {
          attachHoldToConfirm(delBtn, {
            duration: 900,
            onConfirm: async () => {
              const row = rows.find((r) => String(r.id) === delBtn.dataset.deleteId);
              if (!row) return;
              try {
                await removeRegistration(row, supabase);
                await showDashboard();
              } catch (err) {
                alert(err?.message || 'Could not delete registration.');
              }
            },
          });
        });
      };

      const prevRenderRows = renderRows;
      // bind hold buttons after initial render
      window.requestAnimationFrame(bindHoldButtons);

      const dupFilterBtn = document.getElementById('dupFilterToggleBtn');
      const dupOpenBtn = document.getElementById('dupOpenModalBtn');
      const toggleDupFilter = (forceOn = null) => {
        onlyDuplicates = forceOn !== null ? forceOn : !onlyDuplicates;
        if (dupFilterBtn) {
          dupFilterBtn.textContent = onlyDuplicates ? 'Show All Registrations' : 'Show Only Duplicates';
        }
        renderRows();
        bindHoldButtons();
      };
      dupFilterBtn?.addEventListener('click', () => toggleDupFilter());
      dupOpenBtn?.addEventListener('click', () => showDuplicatePopup(dupInfo.groups, () => toggleDupFilter(true)));

      if (dupInfo.groups.length) {
        showDuplicatePopup(dupInfo.groups, () => toggleDupFilter(true));
      }
  };

  if (await hasAdminSession(supabase)) {
    await showDashboard();
  } else {
    showLogin();
  }

  if (onBack) onBack();
}
