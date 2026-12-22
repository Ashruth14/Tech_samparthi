// Context-aware custom interactive cursor + magnetic CTA engine
// Automatically disables on coarse/touch pointers and respects reduced motion.

export function initCustomCursor() {
  const isFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFinePointer || reducedMotion) return () => {};

  let cursor = document.getElementById('customCursor');
  if (!cursor) {
    cursor = document.createElement('div');
    cursor.id = 'customCursor';
    cursor.className = 'custom-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    cursor.innerHTML = '<span class="custom-cursor__ring"></span><span class="custom-cursor__dot"></span><span class="custom-cursor__label"></span>';
    document.body.appendChild(cursor);
  }

  const ring = cursor.querySelector('.custom-cursor__ring');
  const dot = cursor.querySelector('.custom-cursor__dot');
  const label = cursor.querySelector('.custom-cursor__label');

  let mx = window.innerWidth / 2;
  let my = window.innerHeight / 2;
  let rx = mx;
  let ry = my;
  let rafId = null;
  let active = false;

  const setMode = (mode, text = '') => {
    cursor.dataset.mode = mode;
    if (label) label.textContent = text;
  };

  const onMove = (e) => {
    mx = e.clientX;
    my = e.clientY;
    if (!active) {
      active = true;
      cursor.classList.add('is-active');
    }
    if (dot) {
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    }

    const target = e.target;
    const isDarkTheme = document.documentElement.dataset.theme === 'dark';
    const isColoredCard = Boolean(
      target?.closest('.event-card, .metric-cell, .faculty-event-card__head, .masthead, .story-interlude, .nb-callout, .btn--primary, .btn--cyan')
    );
    const isAlwaysDark = Boolean(target?.closest('.footer, .story-ribbon, .ttr-loader, .matrix-table thead'));
    const useDarkCursor = isAlwaysDark || (isDarkTheme && !isColoredCard);
    cursor.dataset.tone = useDarkCursor ? 'dark' : 'light';

    if (target?.closest('[data-cursor]')) {
      const el = target.closest('[data-cursor]');
      setMode('label', el.getAttribute('data-cursor') || 'VIEW');
    } else if (target?.closest('.event-card, .bento-card--interactive')) {
      setMode('label', 'OPEN');
    } else if (target?.closest('a, button, .filter-pill, .chapter-rail__dot, .nav-link')) {
      setMode('hover', '');
    } else if (target?.closest('input, textarea, select')) {
      setMode('text', '');
    } else {
      setMode('default', '');
    }
  };

  const onLeave = () => {
    cursor.classList.remove('is-active');
    active = false;
  };

  const onDown = () => cursor.classList.add('is-down');
  const onUp = () => cursor.classList.remove('is-down');

  const tick = () => {
    rx += (mx - rx) * 0.13;
    ry += (my - ry) * 0.13;
    if (ring) {
      ring.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
    }
    if (label) {
      label.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
    }
    rafId = window.requestAnimationFrame(tick);
  };

  // Magnetic pull on marked buttons/CTAs
  const magneticCleanups = [];
  document.querySelectorAll('[data-magnetic], .btn--cyan, .btn--primary').forEach((el) => {
    const strength = parseFloat(el.dataset.magnetic || '0.22');
    const move = (e) => {
      const rect = el.getBoundingClientRect();
      const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
      const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
      el.style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0)`;
    };
    const reset = () => {
      el.style.transform = '';
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', reset);
    magneticCleanups.push(() => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', reset);
      el.style.transform = '';
    });
  });

  document.body.classList.add('has-custom-cursor');
  window.addEventListener('pointermove', onMove, { passive: true });
  document.addEventListener('pointerleave', onLeave);
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  rafId = window.requestAnimationFrame(tick);

  return () => {
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    document.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    magneticCleanups.forEach((fn) => fn());
    document.body.classList.remove('has-custom-cursor');
  };
}
