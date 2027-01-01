// ==========================================================================
// TECH SAMPRATHI 2K27 — CONTINUOUS REVERSIBLE SCROLL CHOREOGRAPHY
// Every single animation is bound to live scroll progress via scrub (NO once: true!):
//   • Scrolls forward smoothly going DOWN
//   • Reverses naturally going UP
//   • Works identically every time a user revisits any section
//   • Mobile-calibrated travel distances (GPU transform + opacity only)
//   • Floating cursor preview poster on desktop Index mode + shader mood shift
// ==========================================================================
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { audioBridge } from './audio-bridge.js';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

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

// Reusable reversible scroll-linked entrance helper (zero once: true)
function scrubReveal(elements, triggers, { y = 38, scale = 0.975, opacityFrom = 0.08, start = 'top 98%', end = 'top 52%', scrub = 1.35 } = {}) {
  const list = gsap.utils.toArray(elements);
  list.forEach((el) => {
    if (!el) return;
    const tw = gsap.fromTo(
      el,
      { y, scale, opacity: opacityFrom },
      {
        y: 0,
        scale: 1,
        opacity: 1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start,
          end,
          scrub,
          invalidateOnRefresh: true,
        },
      }
    );
    if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
  });
}

// Re-binds continuous scrub triggers for dynamic lists (after filter/search/day switch)
export function refreshDynamicScrollTriggers(selector, triggersOut = null) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return [];
  const isMobile = window.innerWidth < 768;
  const created = [];
  gsap.utils.toArray(selector).forEach((el) => {
    ScrollTrigger.getAll().forEach((st) => {
      if (st.trigger === el) st.kill();
    });
    const tw = gsap.fromTo(
      el,
      { y: isMobile ? 16 : 24, opacity: 0.18 },
      {
        y: 0,
        opacity: 1,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 98%',
          end: 'top 58%',
          scrub: 1.25,
          invalidateOnRefresh: true,
        },
      }
    );
    if (tw.scrollTrigger) {
      created.push(tw.scrollTrigger);
      if (triggersOut) triggersOut.push(tw.scrollTrigger);
    }
  });
  ScrollTrigger.refresh();
  return created;
}

export function initCinematicScenes({ onAccentMood, events, getEventIcon } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;
  const isFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const triggers = [];
  const cleanups = [];

  // Chapter state hook for future audio integration
  ['events', 'schedule', 'faq'].forEach((id) => {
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

  if (!reducedMotion) {
    // 1. CONTINUOUS REVERSIBLE HERO CHOREOGRAPHY (works scrolling down AND up!)
    const heroSec = document.querySelector('.sc-hero');
    const heroMeta = document.querySelector('.sc-meta-bar');
    const heroPoster = document.querySelector('.sc-poster');
    const heroDock = document.querySelector('.sc-hero__dock');
    const heroTitle = document.querySelector('.sc-title');

    if (heroSec) {
      const heroTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroSec,
          start: 'top top',
          end: 'bottom top',
          scrub: isMobile ? 0.9 : 1.4,
          invalidateOnRefresh: true,
        },
      });

      if (heroMeta) heroTl.to(heroMeta, { y: isMobile ? -14 : -26, opacity: 0.15, ease: 'none' }, 0);
      if (heroPoster) heroTl.to(heroPoster, { yPercent: isMobile ? -8 : -16, scale: isMobile ? 0.96 : 0.93, opacity: 0.12, ease: 'none' }, 0);
      if (heroTitle) heroTl.to(heroTitle, { letterSpacing: isMobile ? '0.02em' : '0.055em', ease: 'none' }, 0);
      if (heroDock) heroTl.to(heroDock, { y: isMobile ? -10 : -18, opacity: 0.18, ease: 'none' }, 0);
      if (heroTl.scrollTrigger) triggers.push(heroTl.scrollTrigger);
    }

    // 2. CONTINUOUS REVERSIBLE SECTION HEADERS (weighted, silky glide)
    scrubReveal('.section-header', triggers, {
      y: isMobile ? 24 : 44,
      scale: 0.975,
      opacityFrom: 0.08,
      start: 'top 97%',
      end: 'top 52%',
      scrub: isMobile ? 0.9 : 1.35,
    });

    // 3. CONTINUOUS REVERSIBLE ARENA ITEMS (works both Index & Grid!)
    scrubReveal('.events-grid .event-card', triggers, {
      y: isMobile ? 22 : 36,
      scale: 0.98,
      opacityFrom: 0.12,
      start: 'top 98%',
      end: 'top 58%',
      scrub: isMobile ? 0.85 : 1.25,
    });

    // 4. SELF-DRAWING TIMELINE SPINE (continuously fills down & empties up!)
    const spineFill = document.getElementById('spTimelineSpineFill');
    const spineWrap = document.querySelector('.sp-timeline-spine-wrap');
    if (spineFill && spineWrap) {
      const tw = gsap.fromTo(
        spineFill,
        { scaleY: 0 },
        {
          scaleY: 1,
          ease: 'none',
          scrollTrigger: {
            trigger: spineWrap,
            start: 'top 80%',
            end: 'bottom 58%',
            scrub: isMobile ? 0.8 : 1.15,
            invalidateOnRefresh: true,
          },
        }
      );
      if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
    }

    // 5. CONTINUOUS REVERSIBLE SCHEDULE & FAQ ROWS
    scrubReveal('.sc-tl-item', triggers, {
      y: isMobile ? 20 : 32,
      scale: 0.985,
      opacityFrom: 0.14,
      start: 'top 98%',
      end: 'top 60%',
      scrub: isMobile ? 0.85 : 1.2,
    });

    scrubReveal('.ts-faq-item', triggers, {
      y: isMobile ? 18 : 28,
      scale: 0.985,
      opacityFrom: 0.14,
      start: 'top 98%',
      end: 'top 62%',
      scrub: isMobile ? 0.85 : 1.2,
    });

    // 6. EVENT DETAIL PAGES (continuous reversible cards & panels)
    scrubReveal('.metric-cell, .round-card, .hero-panel', triggers, {
      y: isMobile ? 20 : 32,
      scale: 0.975,
      opacityFrom: 0.14,
      start: 'top 97%',
      end: 'top 56%',
      scrub: isMobile ? 0.85 : 1.25,
    });

    // 7. CLOSING FINALE (dramatic continuous reversible arrival & retreat!)
    const finaleTitle = document.querySelector('.sp-finale__title');
    if (finaleTitle) {
      const tw = gsap.fromTo(
        finaleTitle,
        { y: isMobile ? 26 : 52, scale: 0.9, opacity: 0.12 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.sp-finale',
            start: 'top 96%',
            end: 'top 40%',
            scrub: isMobile ? 0.9 : 1.4,
            invalidateOnRefresh: true,
          },
        }
      );
      if (tw.scrollTrigger) triggers.push(tw.scrollTrigger);
    }

    // Re-bind dynamic schedule rows whenever Day / Slot tab switches
    const schedSection = document.getElementById('schedule');
    if (schedSection) {
      const onSchedClick = (e) => {
        if (e.target.closest('[data-day-tab], [data-slot-filter], .sc-tl-head')) {
          setTimeout(() => {
            refreshDynamicScrollTriggers('.sc-tl-item', triggers);
          }, 80);
        }
      };
      schedSection.addEventListener('click', onSchedClick);
      cleanups.push(() => schedSection.removeEventListener('click', onSchedClick));
    }

    // Re-bind Arena rows whenever filter or Index/Grid view changes
    const eventsSection = document.getElementById('events');
    if (eventsSection) {
      const onEventsClick = (e) => {
        if (e.target.closest('.filter-pill, [data-arena-view]')) {
          setTimeout(() => {
            refreshDynamicScrollTriggers('.events-grid .event-card', triggers);
          }, 80);
        }
      };
      eventsSection.addEventListener('click', onEventsClick);
      cleanups.push(() => eventsSection.removeEventListener('click', onEventsClick));
    }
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

  ScrollTrigger.refresh();

  return () => {
    triggers.forEach((t) => t?.kill?.());
    cleanups.forEach((fn) => fn());
  };
}
