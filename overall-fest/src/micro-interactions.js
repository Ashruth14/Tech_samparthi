// Curated Micro-Interactions Suite for TECH SAMPRATHI 2K27 (Overall Fest)
// Features that genuinely sync with the Neo-Brutalist 60/40 design system:
// 1. Toggle Squash      -> Theme & Sound toggles
// 2. Tap Pill Glide     -> ACT 2 filter tabs (All / Technical / Non-Technical)
// 3. Search Expand      -> ACT 2 live event search bar
// 4. Velocity Tilt      -> Scroll-velocity skew/lean on cards & reel items
// 5. Origin Aware Menu  -> Hamburger drawer expands from button origin
// 6. Button to Progress -> Registration submit button morphs into progress bar
// 7. Hold to Confirm    -> Admin delete button prevents accidental deletion
// (Skipped: Skeleton Handoff — event cards are instant local data, no async fetch)

export function initToggleSquash() {
  const btns = document.querySelectorAll('[data-theme-toggle], #navSoundBtn, .sound-mini-btn');
  const cleanups = [];
  btns.forEach((btn) => {
    const onClick = () => {
      btn.classList.remove('is-squashing');
      // force reflow to replay crisp squash animation
      void btn.offsetWidth;
      btn.classList.add('is-squashing');
      window.setTimeout(() => btn.classList.remove('is-squashing'), 420);
    };
    btn.addEventListener('click', onClick);
    cleanups.push(() => btn.removeEventListener('click', onClick));
  });
  return () => cleanups.forEach((fn) => fn());
}

export function initTapPillGlide(containerSelector = '.filter-pills') {
  const container = document.querySelector(containerSelector);
  if (!container) return () => {};

  let glider = container.querySelector('.pill-glider');
  if (!glider) {
    glider = document.createElement('span');
    glider.className = 'pill-glider';
    glider.setAttribute('aria-hidden', 'true');
    container.prepend(glider);
  }
  container.classList.add('has-pill-glider');

  const moveTo = (btn) => {
    if (!btn) return;
    const cRect = container.getBoundingClientRect();
    const bRect = btn.getBoundingClientRect();
    const x = bRect.left - cRect.left + container.scrollLeft;
    glider.style.width = `${bRect.width}px`;
    glider.style.height = `${bRect.height}px`;
    glider.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;

    const filter = btn.dataset.filter || 'all';
    glider.dataset.filter = filter;
  };

  const syncActive = () => {
    const active = container.querySelector('.filter-pill.is-active') || container.querySelector('.filter-pill');
    moveTo(active);
  };

  const onClick = (e) => {
    const btn = e.target.closest('.filter-pill');
    if (btn) window.requestAnimationFrame(() => moveTo(btn));
  };

  container.addEventListener('click', onClick);
  window.addEventListener('resize', syncActive);
  window.requestAnimationFrame(syncActive);
  window.setTimeout(syncActive, 180);

  return () => {
    container.removeEventListener('click', onClick);
    window.removeEventListener('resize', syncActive);
  };
}

export function initSearchExpand({ onSearch } = {}) {
  const wrap = document.getElementById('eventSearchWrap');
  const toggleBtn = document.getElementById('eventSearchToggle');
  const input = document.getElementById('eventSearchInput');
  const clearBtn = document.getElementById('eventSearchClear');
  if (!wrap || !toggleBtn || !input) return () => {};

  const open = () => {
    wrap.classList.add('is-open');
    toggleBtn.setAttribute('aria-expanded', 'true');
    window.setTimeout(() => input.focus(), 140);
  };

  const close = () => {
    if (input.value.trim()) {
      input.value = '';
      if (onSearch) onSearch('');
    }
    wrap.classList.remove('is-open');
    toggleBtn.setAttribute('aria-expanded', 'false');
  };

  const onToggle = () => {
    if (wrap.classList.contains('is-open')) close();
    else open();
  };

  const onInput = () => {
    if (onSearch) onSearch(input.value.trim().toLowerCase());
    if (clearBtn) clearBtn.classList.toggle('hidden', !input.value);
  };

  const onClear = () => {
    input.value = '';
    if (clearBtn) clearBtn.classList.add('hidden');
    if (onSearch) onSearch('');
    input.focus();
  };

  const onKey = (e) => {
    if (e.key === 'Escape' && wrap.classList.contains('is-open')) close();
  };

  toggleBtn.addEventListener('click', onToggle);
  input.addEventListener('input', onInput);
  clearBtn?.addEventListener('click', onClear);
  input.addEventListener('keydown', onKey);

  return () => {
    toggleBtn.removeEventListener('click', onToggle);
    input.removeEventListener('input', onInput);
    clearBtn?.removeEventListener('click', onClear);
    input.removeEventListener('keydown', onKey);
  };
}

export function initVelocityTilt() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;
  if (reducedMotion || isMobile) return () => {};

  let lastY = window.scrollY;
  let currentSkew = 0;
  let targetSkew = 0;
  let rafId = null;

  // Keep Arena cards & metric blocks rock-steady (no jitter/skew conflict with hover).
  // Apply subtle velocity lean ONLY to the horizontal showcase strip.
  const getTargets = () => document.querySelectorAll('.bento-reel__item');

  const tick = () => {
    const nowY = window.scrollY;
    const delta = nowY - lastY;
    lastY = nowY;

    // Gentle velocity clamp (±1.4deg max)
    targetSkew = Math.max(-1.4, Math.min(1.4, delta * 0.04));
    currentSkew += (targetSkew - currentSkew) * 0.16;

    if (Math.abs(currentSkew) > 0.03) {
      getTargets().forEach((el) => {
        if (!el.matches(':hover')) {
          el.style.transform = `skewY(${currentSkew.toFixed(2)}deg)`;
        }
      });
    } else if (Math.abs(targetSkew) < 0.02) {
      getTargets().forEach((el) => {
        if (el.style.transform.includes('skewY')) {
          el.style.transform = '';
        }
      });
    }

    rafId = window.requestAnimationFrame(tick);
  };

  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    getTargets().forEach((el) => {
      if (el.style.transform.includes('skewY')) el.style.transform = '';
    });
  };
}

export function setButtonProgressState(btn, state = 'idle', label = '') {
  if (!btn) return;
  btn.classList.remove('btn-progress--loading', 'btn-progress--done');
  if (state === 'loading') {
    btn.dataset.origText = btn.dataset.origText || btn.textContent;
    btn.classList.add('btn-progress', 'btn-progress--loading');
    btn.disabled = true;
    btn.innerHTML = `<span class="btn-progress__fill"></span><span class="btn-progress__label">${label || 'Submitting…'}</span>`;
  } else if (state === 'done') {
    btn.classList.add('btn-progress', 'btn-progress--done');
    btn.innerHTML = `<span class="btn-progress__label">${label || 'Saved ✓'}</span>`;
  } else {
    btn.disabled = false;
    btn.textContent = label || btn.dataset.origText || btn.textContent;
  }
}

export function attachHoldToConfirm(btn, { duration = 900, onConfirm } = {}) {
  if (!btn || btn.dataset.holdBound === '1') return;
  btn.dataset.holdBound = '1';
  btn.classList.add('hold-confirm-btn');

  const fill = document.createElement('span');
  fill.className = 'hold-confirm-btn__fill';
  fill.setAttribute('aria-hidden', 'true');
  btn.prepend(fill);

  const origLabel = btn.textContent.trim();
  const labelSpan = document.createElement('span');
  labelSpan.className = 'hold-confirm-btn__label';
  labelSpan.textContent = origLabel;
  Array.from(btn.childNodes).forEach((node) => {
    if (node !== fill) node.remove();
  });
  btn.appendChild(labelSpan);

  let timer = null;
  let held = false;

  const start = (e) => {
    e.preventDefault();
    if (held) return;
    held = true;
    btn.classList.add('is-holding');
    labelSpan.textContent = 'Hold…';
    fill.style.transition = `transform ${duration}ms linear`;
    window.requestAnimationFrame(() => {
      fill.style.transform = 'scaleX(1)';
    });
    timer = window.setTimeout(() => {
      held = false;
      btn.classList.remove('is-holding');
      labelSpan.textContent = 'Deleted ✓';
      if (onConfirm) onConfirm();
    }, duration);
  };

  const cancel = () => {
    if (!held) return;
    held = false;
    clearTimeout(timer);
    btn.classList.remove('is-holding');
    fill.style.transition = 'transform 180ms ease-out';
    fill.style.transform = 'scaleX(0)';
    labelSpan.textContent = origLabel;
  };

  btn.addEventListener('pointerdown', start);
  window.addEventListener('pointerup', cancel);
  btn.addEventListener('pointerleave', cancel);
  btn.addEventListener('pointercancel', cancel);
}

// Scroll-linked rotating starburst emblem(s)
export function initScrollStarburst() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stars = Array.from(document.querySelectorAll('[data-scroll-star]'));
  if (!stars.length || reducedMotion) return () => {};

  let rafPending = false;
  const update = () => {
    rafPending = false;
    const deg = window.scrollY * 0.18;
    stars.forEach((el, idx) => {
      const dir = idx % 2 === 0 ? 1 : -1;
      el.style.transform = `rotate(${(deg * dir).toFixed(1)}deg)`;
    });
  };
  const onScroll = () => {
    if (!rafPending) {
      rafPending = true;
      window.requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  update();
  return () => window.removeEventListener('scroll', onScroll);
}

// Staggered snap-in animation when ACT 2 filters or searches update
export function animateCardStagger(gridEl) {
  if (!gridEl) return;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;
  gridEl.querySelectorAll('.event-card').forEach((card, i) => {
    card.classList.remove('is-stagger-in');
    card.style.animationDelay = `${Math.min(i * 45, 320)}ms`;
    void card.offsetWidth;
    card.classList.add('is-stagger-in');
  });
}

// Neo-Brutalist Toast Helper
export function showNbToast(message = 'Copied ✓') {
  let toast = document.getElementById('nbToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'nbToast';
    toast.className = 'nb-toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  clearTimeout(toast._hideTimer);
  toast._hideTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
  }, 1900);
}

// One-click Copy Phone Number micro-toast on student coordinator badges
export function initCopyPhoneToast() {
  const onClick = (e) => {
    const copyBtn = e.target.closest('[data-copy-phone]');
    if (!copyBtn) return;
    e.preventDefault();
    e.stopPropagation();
    const phone = copyBtn.getAttribute('data-copy-phone') || '';
    const finish = () => {
      const orig = copyBtn.textContent;
      copyBtn.textContent = 'Copied ✓';
      copyBtn.classList.add('is-copied');
      showNbToast(`Copied ${phone} ✓`);
      window.setTimeout(() => {
        copyBtn.textContent = orig;
        copyBtn.classList.remove('is-copied');
      }, 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(phone).then(finish).catch(() => {
        const ta = document.createElement('textarea');
        ta.value = phone;
        document.body.appendChild(ta);
        ta.select();
        try { document.execCommand('copy'); } catch {}
        ta.remove();
        finish();
      });
    } else {
      const ta = document.createElement('textarea');
      ta.value = phone;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch {}
      ta.remove();
      finish();
    }
  };
  document.addEventListener('click', onClick);
  return () => document.removeEventListener('click', onClick);
}

// Opens a clean, printable Neo-Brutalist Event Rulebook window (Save as PDF)
export function openPrintableRulebook(events, eventKeys, coordinators, mail) {
  const win = window.open('', '_blank', 'width=900,height=720');
  if (!win) {
    showNbToast('Allow pop-ups to download PDF rulebook');
    return;
  }
  const sectionsHtml = eventKeys
    .map((slug) => {
      const ev = events[slug];
      const coords = coordinators[slug] || [];
      const rules = (ev.sections || [])
        .flatMap((s) => [
          ...(s.cards || []).flatMap((c) => c.list || []),
          ...(s.rounds || []).flatMap((r) => [`[${r.tag}] ${r.title}`, ...(r.list || [])]),
        ])
        .slice(0, 12);
      return `
        <section style="page-break-inside:avoid;border:2px solid #0d0d0d;padding:16px 20px;margin-bottom:18px;border-radius:4px;">
          <div style="display:flex;justify-content:space-between;align-items:baseline;border-bottom:2px solid #0d0d0d;padding-bottom:8px;margin-bottom:10px;">
            <h2 style="margin:0;font-size:20px;">${ev.num}. ${ev.name}</h2>
            <span style="font-size:12px;font-weight:700;text-transform:uppercase;">${ev.category} · ${ev.feeShort} ${ev.feeSub}</span>
          </div>
          <p style="margin:0 0 8px;font-size:13px;"><strong>Format:</strong> ${ev.badge} &nbsp;|&nbsp; <strong>Date:</strong> ${ev.dateSummary} &nbsp;|&nbsp; <strong>Venue:</strong> ${ev.venue}</p>
          <p style="margin:0 0 10px;font-size:13px;">${ev.tagline}</p>
          ${rules.length ? `<ul style="margin:0 0 10px;padding-left:18px;font-size:12px;line-height:1.5;">${rules.map((r) => `<li>${r}</li>`).join('')}</ul>` : ''}
          <div style="font-size:12px;border-top:1px dashed #666;padding-top:8px;">
            <strong>Student Coordinators:</strong> ${coords.map(([n, p, y]) => `${n} (${y}) — ${p}`).join(' · ')}
          </div>
        </section>
      `;
    })
    .join('');

  win.document.write(`<!doctype html><html><head><title>TECH SAMPRATHI 2K27 — Rulebook</title>
    <style>body{font-family:system-ui,-apple-system,sans-serif;color:#0d0d0d;margin:28px;max-width:860px}
    @media print{.no-print{display:none!important}body{margin:12px}}</style></head><body>
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0d0d0d;padding-bottom:14px;margin-bottom:20px;">
      <div>
        <h1 style="margin:0;font-size:26px;">TECH SAMPRATHI 2K27 — Event Rulebook</h1>
        <p style="margin:4px 0 0;font-size:13px;">Department of CSE, NNRG School of Engineering · 29 &amp; 30 January 2027 · ${mail}</p>
      </div>
      <button class="no-print" onclick="window.print()" style="padding:10px 18px;font-weight:700;border:2px solid #0d0d0d;background:#ffe600;cursor:pointer;">Print / Save PDF</button>
    </div>
    ${sectionsHtml}
  </body></html>`);
  win.document.close();
}
