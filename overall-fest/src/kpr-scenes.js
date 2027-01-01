// ==========================================================================
// TECH SAMPRATHI 2K27 — SOLARIS CINEMA MOTION & FLOATING POSTER ENGINE
//  • Floating cursor-tracking Arena preview card in Index mode (lerped inertia)
//  • Subtle scrubbed Hero poster depth glide on scroll
//  • Arena hover shifts the WebGL molten glass lighting mood live
//  • Matrix live hover dossier readout + self-drawing Timeline spine
//  • Clean silent audioBridge hook (no audio added)
// ==========================================================================
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { audioBridge } from './audio-bridge.js';

gsap.registerPlugin(ScrollTrigger);

const ARENA_MOODS = [
  { primary: '#ff3e1d', secondary: '#e5c27a' },
  { primary: '#e07a3f', secondary: '#8ab4d0' },
  { primary: '#3fa89f', secondary: '#e5c27a' },
  { primary: '#e63950', secondary: '#f0b868' },
  { primary: '#3d8ee0', secondary: '#ff4e2a' },
  { primary: '#2fa89c', secondary: '#e8c474' },
  { primary: '#ff6b2b', secondary: '#55b8b0' },
  { primary: '#c9a14a', secondary: '#ff3e1d' },
];

export function initCinematicScenes({ onAccentMood, events, getEventIcon } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const triggers = [];
  const cleanups = [];

  document.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-visible'));

  // Chapter state hook for future audio integration
  ['events', 'matrix', 'schedule', 'contact', 'faq'].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    triggers.push(
      ScrollTrigger.create({
        trigger: el,
        start: 'top 55%',
        end: 'bottom 45%',
        onEnter: () => audioBridge.setScene(id),
        onEnterBack: () => audioBridge.setScene(id),
      })
    );
  });

  // Hero monumental title gentle scrubbed depth drift on scroll
  const heroTitle = document.querySelector('.sc-poster');
  const heroSec = document.querySelector('.sc-hero');
  if (heroTitle && heroSec && !reducedMotion) {
    const tw = gsap.to(heroTitle, {
      yPercent: -14,
      opacity: 0.25,
      ease: 'none',
      scrollTrigger: {
        trigger: heroSec,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.65,
      },
    });
    if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
  }

  // Floating cursor-following preview poster (Desktop Index Mode only)
  document.getElementById('scFloatPreview')?.remove();
  let preview = null;
  let px = 0;
  let py = 0;
  let tx = 0;
  let ty = 0;
  let pRaf = null;
  let previewActive = false;

  if (!reducedMotion && isFine && events) {
    preview = document.createElement('div');
    preview.id = 'scFloatPreview';
    preview.className = 'sc-float-preview';
    preview.setAttribute('aria-hidden', 'true');
    preview.innerHTML = `
      <div class="sc-float-preview__top">
        <span data-fp-num>ARENA 01</span>
        <span data-fp-cat>TECH</span>
      </div>
      <div class="sc-float-preview__icon" data-fp-icon></div>
      <h4 class="sc-float-preview__title" data-fp-title>Event</h4>
      <p class="sc-float-preview__desc" data-fp-desc></p>
      <div class="sc-float-preview__meta">
        <span data-fp-fee>₹400</span>
        <span data-fp-badge>Team</span>
      </div>
    `;
    document.body.appendChild(preview);

    const fpNum = preview.querySelector('[data-fp-num]');
    const fpCat = preview.querySelector('[data-fp-cat]');
    const fpIcon = preview.querySelector('[data-fp-icon]');
    const fpTitle = preview.querySelector('[data-fp-title]');
    const fpDesc = preview.querySelector('[data-fp-desc]');
    const fpFee = preview.querySelector('[data-fp-fee]');
    const fpBadge = preview.querySelector('[data-fp-badge]');

    const tickPreview = () => {
      if (previewActive) {
        const vx = tx - px;
        px += vx * 0.14;
        py += (ty - py) * 0.14;
        const rot = Math.max(-7, Math.min(7, vx * 0.18));
        preview.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -58%) rotate(${rot.toFixed(2)}deg) scale(1)`;
      }
      pRaf = requestAnimationFrame(tickPreview);
    };
    pRaf = requestAnimationFrame(tickPreview);

    const onGridMove = (e) => {
      tx = e.clientX + 18;
      ty = e.clientY - 12;
      if (!previewActive) {
        px = tx;
        py = ty;
      }
    };

    const grid = document.getElementById('eventsGrid');
    const onCardOver = (e) => {
      const card = e.target.closest('.event-card');
      if (!card) return;
      const slug = (card.dataset.eventHref || '').replace(/^#/, '');
      const ev = events[slug];
      if (!ev) return;

      const idx = Array.from(grid.querySelectorAll('.event-card')).indexOf(card);
      if (idx >= 0 && onAccentMood) onAccentMood(ARENA_MOODS[idx % ARENA_MOODS.length]);

      // Only show floating poster in Index Mode
      if (!grid.classList.contains('is-index-mode')) {
        previewActive = false;
        preview.classList.remove('is-visible');
        return;
      }

      if (fpNum) fpNum.textContent = `ARENA ${ev.num}`;
      if (fpCat) fpCat.textContent = ev.category === 'non-technical' ? 'NON-TECH' : 'TECHNICAL';
      if (fpIcon && getEventIcon) fpIcon.innerHTML = getEventIcon(slug);
      if (fpTitle) fpTitle.textContent = ev.name;
      if (fpDesc) fpDesc.textContent = ev.tagline;
      if (fpFee) fpFee.textContent = `${ev.feeShort} ${ev.feeSub}`;
      if (fpBadge) fpBadge.textContent = ev.badge;

      previewActive = true;
      preview.classList.add('is-visible');
    };

    const onGridLeave = () => {
      previewActive = false;
      preview.classList.remove('is-visible');
      if (onAccentMood) onAccentMood({ primary: '#ff3e1d', secondary: '#e5c27a' });
    };

    if (grid) {
      grid.addEventListener('pointermove', onGridMove);
      grid.addEventListener('pointerover', onCardOver);
      grid.addEventListener('pointerleave', onGridLeave);
      cleanups.push(() => {
        grid.removeEventListener('pointermove', onGridMove);
        grid.removeEventListener('pointerover', onCardOver);
        grid.removeEventListener('pointerleave', onGridLeave);
      });
    }
    cleanups.push(() => {
      if (pRaf) cancelAnimationFrame(pRaf);
      preview?.remove();
    });
  }

  // Matrix Live Hover Dossier Readout
  const matrixReadout = document.getElementById('spMatrixReadout');
  const matrixBody = document.querySelector('.matrix-table tbody');
  if (matrixReadout && matrixBody) {
    const onRowOver = (e) => {
      const tr = e.target.closest('tr');
      if (!tr) return;
      const cells = tr.querySelectorAll('td');
      if (cells.length < 5) return;
      matrixReadout.innerHTML = `<span>ACTIVE TRACK</span> <strong>${cells[0].textContent.trim()} // ${cells[1].textContent.trim()}</strong> <span>· ${cells[2].textContent.trim()} · ${cells[3].textContent.trim()}</span>`;
    };
    matrixBody.addEventListener('pointerover', onRowOver);
    cleanups.push(() => matrixBody.removeEventListener('pointerover', onRowOver));
  }

  // Self-Drawing Timeline Spine Scrubbed by Scroll
  const spineFill = document.getElementById('spTimelineSpineFill');
  const spineWrap = document.querySelector('.sp-timeline-spine-wrap');
  if (spineFill && spineWrap && !reducedMotion) {
    const tw = gsap.fromTo(
      spineFill,
      { scaleY: 0 },
      {
        scaleY: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: spineWrap,
          start: 'top 76%',
          end: 'bottom 68%',
          scrub: 0.4,
        },
      }
    );
    if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
  }

  ScrollTrigger.refresh();

  return () => {
    triggers.forEach((t) => t?.kill?.());
    cleanups.forEach((fn) => fn());
  };
}
