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

    const totalCount = rows.length;
    const paidDoneCount = rows.filter((r) => r.payment_status === 'Verified').length;
    const pendingCheckCount = rows.filter((r) => r.payment_status === 'Pending Verification').length;
    const notPaidCount = rows.filter((r) => r.payment_status === 'Not Paid Yet').length;

    const eventNames = [...new Set(rows.map((r) => r.event_name || 'Paper Presentation'))];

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

      <div class="admin-kpis">
        <div class="card">
          <div class="card__tag">Total Registered</div>
          <div class="card__big">${totalCount}</div>
          <p class="field__hint" style="margin:0;">All registered teams &amp; solo entrants</p>
        </div>
        <div class="card">
          <div class="card__tag">Payments Done</div>
          <div class="card__big" style="color: #0d4b2d;">${paidDoneCount}</div>
          <p class="field__hint" style="margin:0;">Verified paid registrations</p>
        </div>
        <div class="card">
          <div class="card__tag">Pending Check</div>
          <div class="card__big" style="color: #9a6700;">${pendingCheckCount}</div>
          <p class="field__hint" style="margin:0;">Screenshot uploaded, awaiting verify</p>
        </div>
        <div class="card">
          <div class="card__tag">Not Paid Yet</div>
          <div class="card__big" style="color: #b51f2a;">${notPaidCount}</div>
          <p class="field__hint" style="margin:0;">Registered teams without payment</p>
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
          <option value="">All Payment Statuses</option>
          <option value="Verified">Payments Done (Verified)</option>
          <option value="Pending Verification">Pending Verification (Screenshot Attached)</option>
          <option value="Not Paid Yet">Not Paid Yet</option>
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
        if (evFilter && evName !== evFilter) return false;
        if (stFilter && r.payment_status !== stFilter) return false;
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
          const pillCls =
            r.payment_status === 'Verified'
              ? 'status-pill status-pill--verified'
              : r.payment_status === 'Rejected'
                ? 'status-pill status-pill--rejected'
                : r.payment_status === 'Not Paid Yet'
                  ? 'status-pill status-pill--unpaid'
                  : 'status-pill';
          const hasProof = Boolean(r.proof_data_url || r.proof_path);

          return `
            <tr>
              <td><strong>${esc(r.registration_id)}</strong></td>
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
              <td><span class="${pillCls}">${esc(r.payment_status)}</span></td>
              <td>
                <button type="button" class="btn btn--outline btn--sm" data-details-id="${esc(r.id)}">Details</button>
                <button type="button" class="btn btn--primary btn--sm" data-status="Verified" data-row-id="${esc(r.id)}">Mark Paid</button>
                <button type="button" class="btn btn--outline btn--sm" data-status="Not Paid Yet" data-row-id="${esc(r.id)}">Unpaid</button>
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
        if (row.proof_data_url) {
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

    // Attach Hold-to-Confirm safety interaction on every admin delete button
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
    bindHoldButtons();
  };

  if (await hasAdminSession(supabase)) {
    await showDashboard();
  } else {
    showLogin();
  }

  if (onBack) onBack();
}
