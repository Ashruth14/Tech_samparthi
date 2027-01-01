// Lenis smooth scrolling + GSAP ScrollTrigger choreography + counters + chapter rail
// Gracefully falls back when prefers-reduced-motion is active.

import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
// Prevent jumpy progress resets when mobile browser address bars show/hide
ScrollTrigger.config({ ignoreMobileResize: true });

let activeLenis = null;

export function getLenis() {
  return activeLenis;
}

export function smoothScrollTo(target) {
  const el = typeof target === 'string' ? document.getElementById(target) : target;
  if (!el) return;
  if (activeLenis) {
    activeLenis.scrollTo(el, { offset: -76, duration: 1.05 });
  } else {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export function triggerRouteCurtain(label = 'TECH SAMPRATHI 2K27', cb) {
  const curtain = document.getElementById('routeCurtain');
  const labelEl = document.getElementById('routeCurtainLabel');
  if (!curtain) {
    if (cb) cb();
    return;
  }
  if (labelEl) labelEl.textContent = label;
  curtain.classList.add('is-covering');
  window.setTimeout(() => {
    if (cb) cb();
    window.requestAnimationFrame(() => {
      curtain.classList.remove('is-covering');
      curtain.classList.add('is-revealing');
      window.setTimeout(() => curtain.classList.remove('is-revealing'), 520);
    });
  }, 300);
}

export function playHeroEntrance() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const heroLines = document.querySelectorAll('.hero-anim');
  if (!heroLines.length) return;
  if (reducedMotion) {
    gsap.set(heroLines, { y: 0, opacity: 1, clearProps: 'clipPath' });
    return;
  }
  gsap.killTweensOf(heroLines);
  gsap.fromTo(
    heroLines,
    { y: 46, opacity: 0, clipPath: 'inset(0 0 100% 0)' },
    {
      y: 0,
      opacity: 1,
      clipPath: 'inset(0 0 0% 0)',
      duration: 1.45,
      ease: 'power3.out',
      stagger: 0.14,
      delay: 0.25,
      clearProps: 'clipPath',
    }
  );
}

export function initScrollSystem({ deferHero = false } = {}) {
  const progressBar = document.getElementById('scrollProgressBar');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const parallaxNodes = Array.from(document.querySelectorAll('[data-parallax]'));
  const ribbonNodes = Array.from(document.querySelectorAll('[data-scroll-track]'));

  // Kill any previous Lenis / ScrollTrigger instances
  ScrollTrigger.getAll().forEach((st) => st.kill());
  if (activeLenis) {
    activeLenis.destroy();
    activeLenis = null;
  }

  let rafId = null;
  let lenisRaf = null;

  if (!reducedMotion && window.innerWidth >= 768) {
    activeLenis = new Lenis({
      duration: 2.05,
      wheelMultiplier: 0.78,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.1,
    });
    activeLenis.on('scroll', ScrollTrigger.update);
    lenisRaf = (time) => {
      activeLenis?.raf(time * 1000);
    };
    gsap.ticker.add(lenisRaf);
    gsap.ticker.lagSmoothing(0);
  }

  const applyScrollTransforms = () => {
    rafId = null;
    const scrollY = window.scrollY;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = docH > 0 ? Math.min(1, Math.max(0, scrollY / docH)) : 0;

    if (progressBar) {
      progressBar.style.transform = `scaleX(${ratio})`;
    }

    if (reducedMotion) return;

    const vh = window.innerHeight;
    for (const node of parallaxNodes) {
      const speed = parseFloat(node.dataset.parallax || '0');
      const scope = node.dataset.parallaxScope || 'viewport';
      if (scope === 'hero') {
        const offset = Math.min(scrollY, vh) * speed;
        node.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      } else {
        const parent = node.closest('section') || node;
        const rect = parent.getBoundingClientRect();
        const centerDist = rect.top + rect.height * 0.5 - vh * 0.5;
        const offset = centerDist * speed;
        node.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
      }
    }

    for (const track of ribbonNodes) {
      const dir = parseFloat(track.dataset.scrollTrack || '-1');
      const amp = parseFloat(track.dataset.scrollAmp || '80');
      const rect = track.getBoundingClientRect();
      const progress = (vh - rect.top) / (vh + rect.height);
      const clamped = Math.min(1, Math.max(0, progress));
      const shiftX = (clamped - 0.5) * amp * dir;
      track.style.transform = `translate3d(${shiftX.toFixed(2)}px, 0, 0)`;
    }
  };

  const onScroll = () => {
    if (rafId === null) {
      rafId = window.requestAnimationFrame(applyScrollTransforms);
    }
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  applyScrollTransforms();

  // GSAP Hero entrance choreography (deferred when loader gate is active)
  if (!deferHero) {
    playHeroEntrance();
  }

  // Animated counters on scroll — REVERSIBLE (replays cleanly when revisited)
  const counters = Array.from(document.querySelectorAll('[data-count-to]'));
  const counterTweens = new Map();
  const counterObs =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const el = entry.target;
              const target = parseFloat(el.dataset.countTo || '0');
              const prefix = el.dataset.countPrefix || '';
              const suffix = el.dataset.countSuffix || '';
              const pad = parseInt(el.dataset.countPad || '0', 10);
              const format = (val) => {
                const n = Math.round(val);
                return `${prefix}${pad ? String(n).padStart(pad, '0') : String(n)}${suffix}`;
              };
              if (entry.isIntersecting) {
                counterTweens.get(el)?.kill();
                if (reducedMotion) {
                  el.textContent = format(target);
                } else {
                  const obj = { val: 0 };
                  const tw = gsap.to(obj, {
                    val: target,
                    duration: 1.15,
                    ease: 'power2.out',
                    onUpdate: () => { el.textContent = format(obj.val); },
                  });
                  counterTweens.set(el, tw);
                }
              } else if (!reducedMotion) {
                counterTweens.get(el)?.kill();
                el.textContent = format(0);
              }
            });
          },
          { threshold: 0.25 }
        )
      : null;
  counters.forEach((el) => counterObs?.observe(el));

  // Reversible reveal observer — NEVER permanently unobserves!
  // Toggles .is-visible smoothly both entering (down/up) and exiting.
  const revealEls = Array.from(document.querySelectorAll('[data-reveal]'));
  document.documentElement.classList.add('js-anim');
  for (const el of revealEls) {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96 && rect.bottom > 0) {
      el.classList.add('is-visible');
    }
  }

  let observer = null;
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          entry.target.classList.toggle('is-visible', entry.isIntersecting);
        }
      },
      { threshold: 0.04, rootMargin: '60px 0px -12px 0px' }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  }

  // Debounced refresh on orientation change (portrait <-> landscape mobile)
  let orientTimer = null;
  const onOrientation = () => {
    clearTimeout(orientTimer);
    orientTimer = setTimeout(() => {
      applyScrollTransforms();
      ScrollTrigger.refresh();
    }, 220);
  };
  window.addEventListener('orientationchange', onOrientation, { passive: true });

  // Horizontal draggable track enhancement for bento/showcase strips
  const dragCleanups = [];
  document.querySelectorAll('[data-drag-scroll]').forEach((strip) => {
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;
    const onDown = (e) => {
      isDown = true;
      strip.classList.add('is-dragging');
      startX = e.pageX - strip.offsetLeft;
      scrollLeft = strip.scrollLeft;
    };
    const onUp = () => {
      isDown = false;
      strip.classList.remove('is-dragging');
    };
    const onMove = (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - strip.offsetLeft;
      strip.scrollLeft = scrollLeft - (x - startX) * 1.4;
    };
    strip.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    strip.addEventListener('mousemove', onMove);
    dragCleanups.push(() => {
      strip.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      strip.removeEventListener('mousemove', onMove);
    });
  });

  ScrollTrigger.refresh();

  return () => {
    if (observer) observer.disconnect();
    if (counterObs) counterObs.disconnect();
    counterTweens.forEach((tw) => tw?.kill?.());
    clearTimeout(orientTimer);
    if (rafId !== null) window.cancelAnimationFrame(rafId);
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    window.removeEventListener('orientationchange', onOrientation);
    dragCleanups.forEach((fn) => fn());
    ScrollTrigger.getAll().forEach((st) => st.kill());
    if (lenisRaf) gsap.ticker.remove(lenisRaf);
    if (activeLenis) {
      activeLenis.destroy();
      activeLenis = null;
    }
  };
}

export function initActiveNav(sectionIds) {
  const navLinks = Array.from(document.querySelectorAll('[data-nav-target]'));
  const railDots = Array.from(document.querySelectorAll('[data-rail-target]'));
  if ((!navLinks.length && !railDots.length) || !('IntersectionObserver' in window)) return () => {};

  const setActive = (id) => {
    navLinks.forEach((l) => l.classList.toggle('is-active', l.dataset.navTarget === id));
    railDots.forEach((d) => d.classList.toggle('is-active', d.dataset.railTarget === id));
    document.querySelectorAll('.mobile-tab[data-tab-target]').forEach((t) => {
      t.classList.toggle('is-active', t.dataset.tabTarget === id);
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          setActive(entry.target.id);
        }
      }
    },
    { rootMargin: '-25% 0px -65% 0px', threshold: 0 }
  );

  sectionIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });

  return () => observer.disconnect();
}
