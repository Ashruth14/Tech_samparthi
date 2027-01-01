import './styles/design-system.css';
import './styles/editorial-upgrade.css';
import './styles/luxury-polish.css';
import './styles/mobile-experience.css';
import './styles/neo-brutalism.css';
import './styles/micro-interactions.css';
import './styles/visual-craft.css';
import './styles/admin-ops.css';
import './styles/extra-features.css';
import './styles/arena-polish.css';
import './styles/cinema-hero.css';
import {
  getWhatsAppShareUrl,
  renderDigitalPassCanvas,
  downloadPassPng,
  openLookupModal,
  renderTimelineSection,
  bindTimelineTabs,
  renderFaqSection,
  bindFaqAccordion,
  mountAnnouncementBanner,
} from './pass-and-features.js';
import {
  EVENTS,
  EVENT_KEYS,
  MAIL,
  UPI_ID,
  PAYEE_NAME,
  EVENT_STUDENT_COORDINATORS,
} from './events.js';
import { initScrollSystem, initActiveNav, smoothScrollTo, triggerRouteCurtain, playHeroEntrance } from './scroll.js';
import { mountLoadingGate, toggleSound, playChime, isSoundEnabled } from './preloader.js';
import { initScreenshotPasteWidget } from './screenshot-paste.js';
import { saveLocalRegistration } from './portal-api.js';
import { renderAdminShell, mountAdminPage } from './admin-page.js';
import { initCustomCursor } from './cursor.js';
import { mountMobileTabBar } from './mobile-nav.js';
import {
  initToggleSquash,
  initTapPillGlide,
  initSearchExpand,
  initVelocityTilt,
  setButtonProgressState,
  initScrollStarburst,
  animateCardStagger,
  initCopyPhoneToast,
  openPrintableRulebook,
} from './micro-interactions.js';
import { getEventIcon } from './event-icons.js';

const THEME_KEY = 'ts2k27_theme';
function getCurrentTheme() {
  return localStorage.getItem(THEME_KEY) || 'light';
}
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_KEY, theme);
  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.textContent = theme === 'dark' ? '☀ LIGHT' : '☾ DARK';
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
  });
}
applyTheme(getCurrentTheme());

const app = document.getElementById('app');
let countdownTimer = null;
let cleanupScroll = () => {};
let cleanupNav = () => {};
let cleanupPaste = () => {};
let cleanupCursor = () => {};
let cleanupMobileTab = () => {};
let cleanupMicro = () => {};
let activeCategory = 'all';
let activeSearchQuery = '';

const BASE = import.meta.env.BASE_URL;
const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

function mastheadHTML() {
  return `
    <header class="masthead">
      <div class="container masthead__grid">
        <div class="masthead__identity">
          <img class="masthead__logo" src="${BASE}assets/nnrg-logo.jpg" alt="NNRG Logo" />
          <div class="masthead__text">
            <p class="masthead__college">NALLA NARASIMHA REDDY</p>
            <p class="masthead__sub">Education Society’s Group of Institutions – Integrated Campus · (UGC Autonomous Institution)</p>
            <p class="masthead__dept">School of Engineering · Department of Computer Science &amp; Engineering</p>
          </div>
        </div>
        <img class="masthead__badge" src="${BASE}assets/naac-nba-logo.png" alt="NAAC A+ and NBA Accredited" />
      </div>
    </header>
  `;
}

function footerHTML() {
  return `
    <footer class="footer">
      <div class="container">
        <div class="footer__grid">
          <div>
            <div class="footer__logos">
              <img src="${BASE}assets/nnrg-badge.png" alt="NNRG Integrated Campus Logo" />
              <img src="${BASE}assets/naac-nba-logo.png" alt="NAAC A+ and NBA Accredited" />
            </div>
            <p class="footer__title">TECH SAMPRATHI 2K27</p>
            <p class="footer__copy">
              Nalla Narasimha Reddy Education Society’s Group of Institutions – Integrated Campus<br />
              (UGC Autonomous Institution) · School of Engineering · Department of Computer Science &amp; Engineering
            </p>
          </div>
          <div class="footer__right">
            <div>
              <div class="eyebrow-tag" style="justify-content: flex-end;">Official Desk</div>
              <p class="footer__copy">
                <a href="mailto:${MAIL}">${MAIL}</a><br />
                29 &amp; 30 January 2027 · NNRG College
              </p>
            </div>
            <div class="footer__actions">
              <button type="button" class="admin-trigger" id="replayIntroBtn">Replay Welcome</button>
              <a class="admin-trigger" href="#admin">Admin Login</a>
              <a class="admin-trigger" href="#">All 08 Events ↑</a>
            </div>
          </div>
        </div>
        <div class="footer__bottom">
          <span>© TECH SAMPRATHI 2K27 · NNRG CSE</span>
          <span>2-DAY NATIONAL LEVEL STUDENTS TECHNICAL SYMPOSIUM</span>
        </div>
      </div>
    </footer>
  `;
}

function renderEventCards(category, query = '') {
  const q = String(query || '').trim().toLowerCase();
  const keys = EVENT_KEYS.filter((slug) => {
    const ev = EVENTS[slug];
    if (category !== 'all' && ev.category !== category) return false;
    if (q) {
      const hay = `${ev.name} ${ev.tagline} ${ev.badge} ${ev.category} ${ev.roundsSummary}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (!keys.length) {
    return `<div class="card" style="grid-column: 1 / -1; text-align: center; padding: 36px 20px;">
      <div class="card__tag">No Match</div>
      <h3 class="card__title" style="margin-top: 10px;">No events match “${esc(query)}”.</h3>
      <p class="metric-cell__desc">Try searching for “Paper”, “Quiz”, “Coding”, “Esports”, or “Cluetron”.</p>
    </div>`;
  }

  const palette = ['yellow', 'cyan', 'coral', 'violet'];
  return keys
    .map((slug, idx) => {
      const ev = EVENTS[slug];
      let variantClass = '';
      if (category !== 'all') {
        if (keys.length === 1) variantClass = ' event-card--full';
        else if (keys.length === 2 || keys.length === 4) variantClass = ' event-card--wide';
        else if (keys.length === 3) variantClass = ' event-card--tall';
      }
      const nbColor = ev.category === 'non-technical' ? (idx % 2 === 0 ? 'coral' : 'violet') : palette[idx % palette.length];
      const trackLabel = ev.category === 'non-technical' ? 'Non-Tech' : 'Tech';
      return `
        <article class="event-card${variantClass}" data-nb-color="${nbColor}" data-track="${ev.category}" data-event-href="#${slug}" role="link" tabindex="0" data-cursor="OPEN" aria-label="Open ${ev.name} details">
          <span class="event-card__ghost-num" aria-hidden="true">${ev.num}</span>
          <div class="event-card__top">
            <div class="event-card__icon-row">
              <span class="event-card__icon">${getEventIcon(slug)}</span>
              <span class="event-card__num">ARENA ${ev.num}</span>
            </div>
            <span class="event-card__track">${trackLabel}</span>
          </div>
          <div class="event-card__body">
            <h3 class="event-card__title">${ev.name}</h3>
            <p class="event-card__desc">${ev.tagline}</p>
          </div>
          <div class="event-card__meta">
            <span>${ev.badge}</span>
            <span class="event-card__meta-dot">•</span>
            <span>${ev.roundsSummary}</span>
          </div>
          <div class="event-card__foot">
            <div class="event-card__fee-row">
              <span class="event-card__fee">${ev.feeShort}</span>
              <small class="event-card__fee-sub">${ev.feeSub}</small>
            </div>
            <div class="event-card__actions">
              <a class="event-card__wa-btn" href="${getWhatsAppShareUrl(slug, ev)}" target="_blank" rel="noopener noreferrer" data-wa-share="${slug}" aria-label="Share ${ev.name} on WhatsApp">Share</a>
              <button type="button" class="event-card__quick-btn" data-quick-view="${slug}">Quick</button>
              <a class="event-card__arrow" href="#${slug}" aria-label="Open ${ev.name}">↗</a>
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderHome() {
  const homeChapters = [
    ['overview', '01'],
    ['events', '02'],
    ['matrix', '03'],
    ['contact', '04'],
  ];

  return `
    ${mastheadHTML()}
    <nav class="navbar" aria-label="Fest Navigation">
      <div class="container navbar__inner">
        <a class="brand-mark" href="#">
          <span class="scroll-starburst" data-scroll-star aria-hidden="true">✦</span>
          <span>TECH SAMPRATHI</span>
          <span class="brand-mark__pill">2K27 // FEST</span>
        </a>

        <div class="nav-links">
          <a class="nav-link" data-nav-target="overview" href="#overview" onclick="scrollSec(event,'overview')"><span class="nav-link__idx">01</span>Overview</a>
          <a class="nav-link" data-nav-target="events" href="#events" onclick="scrollSec(event,'events')"><span class="nav-link__idx">02</span>Arenas</a>
          <a class="nav-link" data-nav-target="matrix" href="#matrix" onclick="scrollSec(event,'matrix')"><span class="nav-link__idx">03</span>Matrix</a>
          <a class="nav-link" data-nav-target="contact" href="#contact" onclick="scrollSec(event,'contact')"><span class="nav-link__idx">04</span>Desk</a>
        </div>

        <div class="nav-actions">
          <button type="button" class="sound-mini-btn theme-toggle-btn" data-theme-toggle aria-pressed="${getCurrentTheme() === 'dark'}">
            ${getCurrentTheme() === 'dark' ? '☀ LIGHT' : '☾ DARK'}
          </button>
          <button type="button" class="sound-mini-btn" id="navSoundBtn" data-sound-label>
            ${isSoundEnabled() ? 'SOUND: ON' : 'SOUND: OFF'}
          </button>
          <button type="button" class="btn btn--outline btn--sm" data-open-lookup>Check Status</button>
          <a class="btn btn--outline btn--sm" href="#admin">Admin</a>
          <button type="button" class="btn btn--primary btn--sm" onclick="scrollSec(null,'events')">Events ↓</button>
          <button type="button" class="menu-toggle" id="menuToggle" aria-expanded="false" aria-label="Toggle navigation menu">☰</button>
        </div>
      </div>

      <div class="mobile-drawer" id="mobileDrawer">
        <button type="button" class="nav-link" onclick="scrollSec(null,'overview')"><span>Overview</span><span class="nav-link__idx">01</span></button>
        <button type="button" class="nav-link" onclick="scrollSec(null,'events')"><span>All 8 Events</span><span class="nav-link__idx">02</span></button>
        <button type="button" class="nav-link" onclick="scrollSec(null,'matrix')"><span>Schedule Matrix</span><span class="nav-link__idx">03</span></button>
        <button type="button" class="nav-link" onclick="scrollSec(null,'contact')"><span>Coordinators</span><span class="nav-link__idx">04</span></button>
        <button type="button" class="nav-link" data-open-lookup><span>Check Registration</span><span class="nav-link__idx">ID</span></button>
        <button type="button" class="nav-link" data-theme-toggle><span>Switch Theme</span><span class="nav-link__idx">${getCurrentTheme() === 'dark' ? '☀' : '☾'}</span></button>
        <a class="nav-link" href="#admin"><span>Admin Login</span><span class="nav-link__idx">ADM</span></a>
      </div>
    </nav>

    <aside class="chapter-rail" aria-label="Chapter Progress">
      ${homeChapters
        .map(
          ([id, num]) =>
            `<button type="button" class="chapter-rail__dot" data-rail-target="${id}" onclick="scrollSec(null,'${id}')" title="Act ${num}">${num}</button>`
        )
        .join('')}
    </aside>

    <main>
      <!-- PROLOGUE HERO — CINEMATIC OBSIDIAN OPENING SEQUENCE -->
      <section class="hero-band hero-band--cinema">
        <div class="cine-grid" aria-hidden="true"></div>
        <div class="cine-orbit" aria-hidden="true"></div>
        <div class="cine-watermark" aria-hidden="true">27</div>

        <div class="container">
          <div class="hero-top-meta">
            <div class="eyebrow-tag">
              <span class="eyebrow-tag__dot"></span>
              <span>Department of Computer Science &amp; Engineering · NNRG</span>
            </div>
            <div class="meta-crumbs">
              <span>2-Day National Level Technical Symposium</span>
              <span>· 29 &amp; 30 Jan 2027</span>
            </div>
          </div>

          <div class="cine-hero-grid">
            <div data-parallax="-0.05" data-parallax-scope="hero">
              <div class="hero-chapter-stamp hero-anim">PROLOGUE · ACT 00 // 29–30 JAN 2027</div>
              <h1 class="cine-title hero-anim">
                <span class="cine-title__row">
                  <span class="cine-title__condensed">TECH</span>
                  <span class="cine-title__serif">Samprathi</span>
                </span>
                <span class="cine-title__row">
                  <span class="cine-title__year">2K27</span>
                  <span class="cine-title__outline">SYMPOSIUM</span>
                </span>
              </h1>
              <p class="hero-subtitle hero-anim">
                Two days. Eight arenas. One bold convergence of researchers, C programmers, app innovators,
                quiz specialists, blind coders, clue hunters, and competitive gamers.
              </p>
              <div class="hero-cta-row hero-anim">
                <button type="button" class="btn cine-btn-primary btn--lg" data-magnetic="0.22" onclick="scrollSec(null,'events')">Explore 8 Arenas ↓</button>
                <button type="button" class="btn cine-btn-ghost btn--lg" data-magnetic="0.16" data-open-lookup>Check Status</button>
                <button type="button" class="btn cine-btn-ghost btn--lg" data-magnetic="0.16" onclick="scrollSec(null,'schedule')">Schedule</button>
              </div>
              <div class="hero-chips hero-anim">
                <span class="spec-chip">06 Technical Arenas</span>
                <span class="spec-chip">02 Non-Technical Arenas</span>
                <span class="spec-chip">Cross-College Teams</span>
              </div>
              <div class="hero-scroll-cue hero-anim">
                <span class="hero-scroll-cue__line"></span>
                <span>Scroll to begin chapter 01</span>
              </div>
            </div>

            <aside class="cine-dossier hero-anim" aria-label="Symposium Overview Dossier">
              <div class="cine-dossier__head">
                <span>Official Brief</span>
                <span>NNRG · HYD</span>
              </div>
              <div class="cine-dossier__rows">
                <div class="cine-dossier__row">
                  <span class="cine-dossier__label">Event Window</span>
                  <span class="cine-dossier__val cine-dossier__val--gold">29 &amp; 30 Jan 2027</span>
                </div>
                <div class="cine-dossier__row">
                  <span class="cine-dossier__label">Arenas</span>
                  <span class="cine-dossier__val cine-dossier__val--cyan">08 Flagship Tracks</span>
                </div>
                <div class="cine-dossier__row">
                  <span class="cine-dossier__label">Entry Fee</span>
                  <span class="cine-dossier__val">₹100 – ₹400</span>
                </div>
                <div class="cine-dossier__row">
                  <span class="cine-dossier__label">Payment Modes</span>
                  <span class="cine-dossier__val">UPI &amp; Desk Cash</span>
                </div>
                <div class="cine-dossier__row">
                  <span class="cine-dossier__label">Certification</span>
                  <span class="cine-dossier__val">Every Participant</span>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <div class="story-ribbon" aria-label="All 8 arenas marquee">
          <div class="story-ribbon__marquee">
            <div class="story-ribbon__group">
              <span>01 PAPER PRESENTATION</span><span>✦</span>
              <span>02 PRO CHAMPS</span><span>✦</span>
              <span>03 APP EXPO</span><span>✦</span>
              <span>04 MIND FREAK</span><span>✦</span>
              <span>05 ESPORTS</span><span>✦</span>
              <span>06 TECHNOVA</span><span>✦</span>
              <span>07 TECH TRIO</span><span>✦</span>
              <span>08 CLUETRON</span><span>✦</span>
            </div>
            <div class="story-ribbon__group" aria-hidden="true">
              <span>01 PAPER PRESENTATION</span><span>✦</span>
              <span>02 PRO CHAMPS</span><span>✦</span>
              <span>03 APP EXPO</span><span>✦</span>
              <span>04 MIND FREAK</span><span>✦</span>
              <span>05 ESPORTS</span><span>✦</span>
              <span>06 TECHNOVA</span><span>✦</span>
              <span>07 TECH TRIO</span><span>✦</span>
              <span>08 CLUETRON</span><span>✦</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 01 OVERVIEW -->
      <section class="section section--surface" id="overview">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">01</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 01</span>
              <span class="section-index__tag">The Manifesto</span>
            </div>
            <div>
              <h2 class="section-title">Department of CSE <em>flagship</em> technical fest.</h2>
              <p class="section-lead">
                Hosted at Nalla Narasimha Reddy Education Society’s Group of Institutions – Integrated Campus
                (UGC Autonomous Institution), TECH SAMPRATHI 2K27 brings together undergraduate innovators
                across eight curated disciplines.
              </p>
            </div>
          </div>

          <div class="metrics-grid" data-reveal>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Total Tracks</span>
              <div class="metric-cell__value"><span data-count-to="8" data-count-pad="2">08</span> Events</div>
              <div class="metric-cell__title">Curated CSE &amp; Tech Tracks</div>
              <p class="metric-cell__desc">Paper Presentation, Pro Champs, App Expo, Mind Freak, Esports, Technova, Tech Trio, and Cluetron.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Symposium Window</span>
              <div class="metric-cell__value">29–30 Jan</div>
              <div class="metric-cell__title">January 2027</div>
              <p class="metric-cell__desc">On-campus tracks at NNRG College plus an 80-slot online Esports tournament.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Entry Fees</span>
              <div class="metric-cell__value">₹100–₹<span data-count-to="400">400</span></div>
              <div class="metric-cell__title">Per Individual or Team</div>
              <p class="metric-cell__desc">Participation certificates awarded to every participant across all events.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- CINEMATIC CHAPTER INTERLUDE (Horizontal bar removed cleanly) -->
      <section class="story-interlude story-interlude--clean" aria-label="Symposium Narrative Statement">
        <div class="container">
          <span class="story-interlude__kicker">CHAPTER TRANSITION // CHOOSE YOUR ARENA</span>
          <p class="story-interlude__headline">
            RESEARCH · <span>DEBUG</span> · PITCH · <span>QUIZ</span> · COMPETE
          </p>
        </div>
      </section>

      <!-- ACT 02 EVENTS DIRECTORY -->
      <section class="section" id="events">
        <div class="chapter-watermark" data-parallax="0.18" aria-hidden="true">02</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 02</span>
              <span class="section-index__tag">The Eight Arenas</span>
            </div>
            <div>
              <h2 class="section-title">Pick your event.</h2>
              <p class="section-lead">
                Open any event to inspect its complete round-by-round rules, guidelines, schedule, UPI
                payment QR scanner, and registration form.
              </p>
            </div>
          </div>

          <div class="filter-bar" data-reveal>
            <div class="filter-pills" role="tablist" aria-label="Filter events by category">
              <button type="button" class="filter-pill is-active" data-filter="all">All (08)</button>
              <button type="button" class="filter-pill" data-filter="technical">Technical (06)</button>
              <button type="button" class="filter-pill" data-filter="non-technical">Non-Technical (02)</button>
            </div>

            <div class="search-expand" id="eventSearchWrap">
              <button type="button" class="search-expand__btn" id="eventSearchToggle" aria-expanded="false" aria-controls="eventSearchInput">
                <span aria-hidden="true">⌕</span>
                <span>Search</span>
              </button>
              <input
                type="search"
                id="eventSearchInput"
                class="search-expand__input"
                placeholder="Find an event…"
                aria-label="Search events"
              />
              <button type="button" class="search-expand__clear hidden" id="eventSearchClear" aria-label="Clear search">✕</button>
            </div>
          </div>

          <div class="events-grid" id="eventsGrid" data-reveal>
            ${renderEventCards(activeCategory, activeSearchQuery)}
          </div>
        </div>
      </section>

      <!-- ACT 03 COMPARISON MATRIX (DARK CONTRAST BAND) -->
      <section class="section section--dark" id="matrix">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">03</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 03</span>
              <span class="section-index__tag">Tactical Dossier</span>
            </div>
            <div>
              <h2 class="section-title">All eight events at a glance.</h2>
              <p class="section-lead">
                Compare team sizes, fees, formats, and recognition across every event before registering.
              </p>
            </div>
          </div>

          <div class="matrix-wrap" data-reveal>
            <table class="matrix-table">
              <thead>
                <tr>
                  <th>No.</th>
                  <th>Event</th>
                  <th>Format</th>
                  <th>Fee</th>
                  <th>Structure</th>
                  <th>Recognition</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                ${EVENT_KEYS.map((slug) => {
                  const ev = EVENTS[slug];
                  return `
                    <tr>
                      <td data-label="No."><code>${ev.num}</code></td>
                      <td data-label="Event"><strong>${ev.name}</strong></td>
                      <td data-label="Format">${ev.badge}</td>
                      <td data-label="Fee"><strong style="color: var(--accent-cyan);">${ev.feeShort}</strong> <small style="opacity:.75">${ev.feeSub}</small></td>
                      <td data-label="Structure">${ev.roundsSummary}</td>
                      <td data-label="Recognition">${ev.recognitionSummary}</td>
                      <td data-label="Details"><a class="btn btn--cyan btn--sm" href="#${slug}">Open ↗</a></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- INTERACTIVE DAY 1 / DAY 2 TIMELINE -->
      ${renderTimelineSection()}

      <!-- ACT 04 STUDENT COORDINATORS BY EVENT -->
      <section class="section section--surface" id="contact">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">04</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 04</span>
              <span class="section-index__tag">Command Desk</span>
            </div>
            <div>
              <h2 class="section-title">Student coordinators by <em>event</em>.</h2>
              <p class="section-lead">
                Reach out to our Department of CSE student coordinators for TECH SAMPRATHI 2K27
                registrations, event details, and on-campus assistance.
              </p>
            </div>
          </div>

          <div class="faculty-event-grid" data-reveal>
            ${EVENT_KEYS.map((slug, idx) => {
              const ev = EVENTS[slug];
              const coords = EVENT_STUDENT_COORDINATORS[slug] || [];
              const nbColors = ['yellow', 'cyan', 'coral', 'violet'];
              return `
                <article class="faculty-event-card" data-nb-color="${nbColors[idx % nbColors.length]}">
                  <div class="faculty-event-card__head">
                    <h3 class="faculty-event-card__name">${ev.name}</h3>
                    <span class="faculty-event-card__num">EVENT ${ev.num}</span>
                  </div>
                  <div>
                    ${coords
                      .map(
                        ([n, p, year]) => `
                        <div class="coord-row">
                          <div>
                            <strong class="coord-row__name">${n}</strong>
                            <span class="coord-row__role">${year}</span>
                          </div>
                          <div class="coord-row__contact">
                            <a class="coord-row__phone" href="tel:${p}">${p}</a>
                            <button type="button" class="coord-row__copy" data-copy-phone="${p}" aria-label="Copy ${n}'s phone number">Copy</button>
                          </div>
                        </div>`
                      )
                      .join('')}
                  </div>
                </article>
              `;
            }).join('')}
          </div>

          <div class="card nb-callout" data-reveal style="margin-top: 24px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px;">
            <div>
              <div class="card__tag">Direct Email &amp; Rulebook</div>
              <h3 class="card__title">Official submissions &amp; registration mail</h3>
              <p class="metric-cell__desc" style="margin-bottom: 0;">
                Email: <a href="mailto:${MAIL}" style="font-weight: 700; text-decoration: underline;">${MAIL}</a>
                &nbsp;·&nbsp; UPI Destination: <strong>${PAYEE_NAME}</strong> (<code>${UPI_ID}</code>)
              </p>
            </div>
            <button type="button" class="btn btn--primary" id="downloadRulebookBtn">Download Rulebook PDF ↗</button>
          </div>
        </div>
      </section>
      <!-- FAQ ACCORDION -->
      ${renderFaqSection()}
    </main>

    ${footerHTML()}
  `;
}

function renderSectionBlock(sec, idx) {
  const actNum = `0${idx + 2}`;
  const darkCls = sec.dark ? ' section--dark' : idx % 2 === 0 ? '' : ' section--surface';

  let body = '';
  if (sec.metrics) {
    body += `
      <div class="metrics-grid" data-reveal>
        ${sec.metrics
          .map(
            (m) => `
          <div class="metric-cell">
            <span class="metric-cell__kicker">${m.k}</span>
            <div class="metric-cell__value">${m.v}</div>
            <div class="metric-cell__title">${m.t}</div>
            <p class="metric-cell__desc">${m.d}</p>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  if (sec.rounds) {
    body += `
      <div class="round-grid" data-reveal>
        ${sec.rounds
          .map(
            (r) => `
          <div class="round-card">
            <div class="card__tag">${r.tag}</div>
            <h3 class="card__title">${r.title}</h3>
            <ul class="rule-list">
              ${r.list.map((item) => `<li>${item}</li>`).join('')}
            </ul>
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  if (sec.cards) {
    body += `
      <div class="two-col" data-reveal>
        ${sec.cards
          .map(
            (c) => `
          <div class="card">
            <div class="card__tag">${c.tag}</div>
            <h3 class="card__title">${c.title}</h3>
            ${
              c.ordered
                ? `<ol class="step-list">${c.list.map((item) => `<li><span>${item}</span></li>`).join('')}</ol>`
                : `<ul class="rule-list">${c.list.map((item) => `<li>${item}</li>`).join('')}</ul>`
            }
          </div>`
          )
          .join('')}
      </div>
    `;
  }

  if (sec.notice) {
    body += `<div class="notice" data-reveal>${sec.notice}</div>`;
  }

  return `
    <section class="section${darkCls}" id="${sec.id}">
      <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">${actNum}</div>
      <div class="container">
        <div class="section-header" data-reveal>
          <div class="section-index">
            <span class="section-index__num">ACT ${actNum}</span>
            <span class="section-index__tag">${sec.tag}</span>
          </div>
          <div>
            <h2 class="section-title">${sec.title}</h2>
          </div>
        </div>
        ${body}
      </div>
    </section>
  `;
}

function renderEventDetail(slug) {
  const ev = EVENTS[slug];
  const isTeam = ev.maxTeam > 1;
  const payIdx = ev.sections.length + 2;
  const regIdx = ev.sections.length + 3;

  const navItems = [
    { id: 'about', label: 'About', num: '01' },
    ...ev.sections.map((s, i) => ({ id: s.id, label: s.nav, num: `0${i + 2}` })),
    { id: 'payment', label: 'Pay', num: `0${payIdx}` },
    { id: 'register', label: 'Register', num: `0${regIdx}` },
  ];

  const memberBlocks = Array.from({ length: ev.maxTeam - 1 }, (_, j) => {
    const num = j + 2;
    const isReq = num <= ev.reqMembers;
    return `
      <div class="member-block field--full form-grid" data-member-idx="${num}" style="padding: 0; gap: 18px 20px;">
        <h3 class="form-divider">Member ${num} Details</h3>
        <div class="field">
          <label class="field__label">Member ${num} Full Name <span class="req-star">${isReq ? '*' : ''}</span></label>
          <input name="member${num}_name" data-req-field="1" ${isReq ? 'required' : ''} maxlength="100" />
        </div>
        <div class="field">
          <label class="field__label">Member ${num} Roll Number <span class="req-star">${isReq ? '*' : ''}</span></label>
          <input name="member${num}_roll" data-req-field="1" ${isReq ? 'required' : ''} maxlength="40" />
        </div>
        <div class="field">
          <label class="field__label">Member ${num} College Name <span class="req-star">${isReq ? '*' : ''}</span></label>
          <input name="member${num}_college" data-req-field="1" ${isReq ? 'required' : ''} maxlength="140" />
        </div>
        <div class="field">
          <label class="field__label">Member ${num} Mobile Number</label>
          <input name="member${num}_mobile" type="tel" maxlength="15" />
        </div>
      </div>
    `;
  }).join('');

  return `
    ${mastheadHTML()}
    <nav class="navbar" aria-label="Event Navigation">
      <div class="container navbar__inner">
        <a class="brand-mark" href="#">
          <span>TECH SAMPRATHI</span>
          <span class="brand-mark__pill">2K27 // ${ev.num}</span>
        </a>

        <div class="nav-links">
          <a class="nav-link" href="#">← All Events</a>
          ${navItems
            .map(
              (n) =>
                `<button type="button" class="nav-link" data-nav-target="${n.id}" onclick="scrollSec(null,'${n.id}')"><span class="nav-link__idx">${n.num}</span>${n.label}</button>`
            )
            .join('')}
        </div>

        <div class="nav-actions">
          <button type="button" class="sound-mini-btn theme-toggle-btn" data-theme-toggle aria-pressed="${getCurrentTheme() === 'dark'}">
            ${getCurrentTheme() === 'dark' ? '☀ LIGHT' : '☾ DARK'}
          </button>
          <button type="button" class="sound-mini-btn" id="navSoundBtn" data-sound-label>
            ${isSoundEnabled() ? 'SOUND: ON' : 'SOUND: OFF'}
          </button>
          <button type="button" class="btn btn--outline btn--sm" data-open-lookup>Check Status</button>
          <a class="btn btn--outline btn--sm" href="#admin">Admin</a>
          <button type="button" class="btn btn--primary btn--sm" onclick="scrollSec(null,'register')">
            ${isTeam ? 'Register Team' : 'Register'} ↗
          </button>
          <button type="button" class="menu-toggle" id="menuToggle" aria-expanded="false" aria-label="Toggle navigation menu">☰</button>
        </div>
      </div>

      <div class="mobile-drawer" id="mobileDrawer">
        <a class="nav-link" href="#"><span>← Back to All Events</span><span class="nav-link__idx">ALL</span></a>
        ${navItems
          .map(
            (n) =>
              `<button type="button" class="nav-link" onclick="scrollSec(null,'${n.id}')"><span>${n.label}</span><span class="nav-link__idx">${n.num}</span></button>`
          )
          .join('')}
        <a class="nav-link" href="#admin"><span>Admin Login</span><span class="nav-link__idx">ADM</span></a>
      </div>
    </nav>

    <aside class="chapter-rail" aria-label="Chapter Progress">
      ${navItems
        .map(
          (n) =>
            `<button type="button" class="chapter-rail__dot" data-rail-target="${n.id}" onclick="scrollSec(null,'${n.id}')" title="${n.label}">${n.num}</button>`
        )
        .join('')}
    </aside>

    <main>
      <!-- EVENT PROLOGUE HERO -->
      <section class="hero-band">
        <div class="container">
          <div class="hero-top-meta">
            <div class="eyebrow-tag">
              <span class="eyebrow-tag__dot"></span>
              <span>TECH SAMPRATHI 2K27 · TRACK ${ev.num} OF 08</span>
            </div>
            <div class="meta-crumbs">
              <a href="#" style="color: var(--accent-cyan); text-decoration: underline;">← All 8 Events</a>
              <span>${ev.badge}</span>
            </div>
          </div>

          <div class="hero-split">
            <div data-parallax="-0.08" data-parallax-scope="hero">
              <div class="hero-chapter-stamp">ARENA ${ev.num} // ${ev.badge}</div>
              <h1 class="hero-title">${ev.name}</h1>
              <p class="hero-subtitle">${ev.heroIntro}</p>
              <div class="hero-cta-row">
                <button type="button" class="btn btn--cyan btn--lg" onclick="scrollSec(null,'register')">
                  ${isTeam ? 'Register Your Team' : 'Register Now'} ↗
                </button>
                <button type="button" class="btn btn--ghost-dark btn--lg" onclick="scrollSec(null,'about')">
                  Event Details ↓
                </button>
                <a class="btn btn--ghost-dark btn--lg" href="${getWhatsAppShareUrl(slug, ev)}" target="_blank" rel="noopener noreferrer" style="background:#25d366;color:#0d0d0d;border-color:#0d0d0d;">
                  Share on WhatsApp
                </a>
              </div>
              <div class="hero-chips">
                ${ev.chips.map((ch) => `<span class="spec-chip">${ch}</span>`).join('')}
              </div>
            </div>

            <aside class="hero-panel" data-parallax="0.11" data-parallax-scope="hero" aria-label="Event Spec Sheet">
              <div class="hero-panel__head">
                <span>Event Spec Sheet</span>
                <span>TRACK // ${ev.num}</span>
              </div>
              <div class="hero-panel__rows">
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Format</span>
                  <span class="hero-panel__val">${ev.badge}</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Registration Fee</span>
                  <span class="hero-panel__val">${ev.feeShort} (${ev.feeSub})</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Date</span>
                  <span class="hero-panel__val">${ev.dateSummary}</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Venue / Mode</span>
                  <span class="hero-panel__val">${ev.venue}</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Structure</span>
                  <span class="hero-panel__val">${ev.roundsSummary}</span>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <div class="story-ribbon">
          <div class="story-ribbon__track" data-scroll-track="-1" data-scroll-amp="90" style="justify-content: center;">
            <span>ARENA ${ev.num} — ${ev.name.toUpperCase()}</span>
            <span>◆</span>
            <span>${ev.badge.toUpperCase()}</span>
            <span>◆</span>
            <span>FEE: ${ev.feeShort} ${ev.feeSub.toUpperCase()}</span>
            <span>◆</span>
            <span>${ev.roundsSummary.toUpperCase()}</span>
            <span>◆</span>
            <span>ARENA ${ev.num} — ${ev.name.toUpperCase()}</span>
            <span>◆</span>
            <span>${ev.badge.toUpperCase()}</span>
          </div>
        </div>
      </section>

      <!-- ACT 01 ABOUT -->
      <section class="section section--surface" id="about">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">01</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 01</span>
              <span class="section-index__tag">The Arena</span>
            </div>
            <div>
              <h2 class="section-title">${ev.aboutTitle}</h2>
              <p class="section-lead">${ev.aboutLead}</p>
            </div>
          </div>

          <div class="metrics-grid" data-reveal>
            ${ev.metrics
              .map(
                (m) => `
              <div class="metric-cell">
                <span class="metric-cell__kicker">${m.k}</span>
                <div class="metric-cell__value">${m.v}</div>
                <div class="metric-cell__title">${m.t}</div>
                <p class="metric-cell__desc">${m.d}</p>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </section>

      <!-- DYNAMIC EVENT ACTS -->
      ${ev.sections.map((s, i) => renderSectionBlock(s, i)).join('')}

      <!-- PAYMENT (EXACT UNMODIFIED QR SCANNER FROM TECHSAM.VERCEL.APP) -->
      <section class="section section--surface" id="payment">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">0${payIdx}</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 0${payIdx}</span>
              <span class="section-index__tag">Payment</span>
            </div>
            <div>
              <h2 class="section-title">Pay by UPI.</h2>
              <p class="section-lead">
                Pay the registration fee first using the official scanner below, then paste (Ctrl+V) or
                upload your payment screenshot in the registration form.
              </p>
            </div>
          </div>

          <div class="payment-grid">
            <div class="card qr-frame" data-reveal>
              <div class="card__tag">Scan to Pay</div>
              <h3 class="card__title">Official UPI QR Scanner</h3>
              <div class="qr-box">
                <img src="${BASE}assets/upi-qr.svg" alt="Official UPI Payment QR Scanner for Rakam Sai Dhanush Kumar" />
              </div>
              <strong>${PAYEE_NAME}</strong>
              <div class="upi-pill">UPI ID: ${UPI_ID}</div>
              <div class="pay-actions">
                <button type="button" class="btn btn--primary btn--sm" id="copyUpiBtn">Copy UPI ID</button>
                <a
                  id="upiDeepLink"
                  class="btn btn--outline btn--sm"
                  href="upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${ev.amount}&cu=INR&tn=${encodeURIComponent('TECH SAMPRATHI 2K27 ' + ev.name)}"
                >Pay ₹${ev.amount} now</a>
              </div>
              <p class="field__hint" style="margin-top: 14px;">
                “Pay now” opens your UPI app on mobile.${ev.entryOptions ? ' Choose your entry type below or adjust the amount in your UPI app.' : ''}
              </p>
            </div>

            <div class="card" data-reveal>
              <div class="card__tag">Instructions</div>
              <h3 class="card__title">How to pay &amp; register</h3>
              <ol class="step-list">
                <li><span>Scan the QR scanner with any UPI app, or pay directly to <strong>${UPI_ID}</strong>.</span></li>
                <li><span>Pay the official fee for ${ev.name}: <strong>${ev.feeShort} ${ev.feeSub}</strong>.</span></li>
                <li><span>Note down the UPI transaction ID / UTR reference number.</span></li>
                <li><span>Paste (Ctrl+V) or upload your payment screenshot directly in the form below—no login required.</span></li>
              </ol>
              <div class="notice">
                Choose your payment method below: <strong>UPI</strong> (attach UTR &amp; payment screenshot) or
                <strong>Cash</strong> (pay at the registration desk on <strong>29 &amp; 30 Jan 2027</strong>).
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- REGISTRATION FORM (NO LOGIN REQUIRED + SCREENSHOT PASTE) -->
      <section class="section" id="register">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">0${regIdx}</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 0${regIdx}</span>
              <span class="section-index__tag">${isTeam ? 'Team Entry' : 'Participant Entry'} · No Login Required</span>
            </div>
            <div>
              <h2 class="section-title">${ev.name} registration.</h2>
              <p class="section-lead">
                Students can register directly without signing in. Registration fee: <strong>${ev.feeShort} ${ev.feeSub}</strong>.
              </p>
            </div>
          </div>

          <form id="eventRegForm" class="form-panel" data-reveal>
            <div class="form-grid">
              ${
                ev.entryOptions
                  ? `
                <div class="field field--full">
                  <label class="field__label" for="entrySelect">Entry Type *</label>
                  <select id="entrySelect" name="entry_type" required>
                    <option value="">Select entry option</option>
                    ${ev.entryOptions.map((o) => `<option value="${o.label}" data-amount="${o.amount}" data-min="${o.minMembers}">${o.label}</option>`).join('')}
                  </select>
                </div>`
                  : ''
              }

              <div class="field field--full">
                <label class="field__label" for="college">College Name *</label>
                <input id="college" name="college" required maxlength="140" placeholder="Enter your college name" />
              </div>

              ${
                isTeam
                  ? `
                <div class="field" id="teamNameWrap">
                  <label class="field__label" for="teamName">Team Name <span class="team-req">*</span></label>
                  <input id="teamName" name="team_name" ${ev.reqMembers > 1 ? 'required' : ''} maxlength="80" />
                </div>`
                  : ''
              }

              <div class="field">
                <label class="field__label" for="leaderName">${isTeam ? 'Team Leader Full Name' : 'Full Name'} *</label>
                <input id="leaderName" name="leader_name" required maxlength="100" />
              </div>

              <div class="field">
                <label class="field__label" for="leaderRoll">${isTeam ? 'Leader Roll Number' : 'Roll Number'} *</label>
                <input id="leaderRoll" name="leader_roll" required maxlength="40" />
              </div>

              <div class="field">
                <label class="field__label" for="leaderDept">${isTeam ? 'Leader Department' : 'Department'} *</label>
                <input id="leaderDept" name="leader_department" required maxlength="80" placeholder="e.g. CSE / AI&ML" />
              </div>

              <div class="field">
                <label class="field__label" for="leaderYear">${isTeam ? 'Leader Year of Study' : 'Year of Study'} *</label>
                <select id="leaderYear" name="leader_year" required>
                  <option value="">Select year</option>
                  <option>1st year</option>
                  <option>2nd year</option>
                  <option>3rd year</option>
                  <option>4th year</option>
                </select>
              </div>

              <div class="field">
                <label class="field__label" for="leaderPhone">${isTeam ? 'Leader Mobile Number' : 'Mobile Number'} *</label>
                <input id="leaderPhone" name="leader_mobile" type="tel" required maxlength="15" />
              </div>

              <div class="field field--full">
                <label class="field__label" for="leaderEmail">${isTeam ? 'Leader Email Address' : 'Email Address'} *</label>
                <input id="leaderEmail" name="leader_email" type="email" required maxlength="160" />
              </div>

              ${memberBlocks}

              <h3 class="form-divider">Payment &amp; Screenshot</h3>

              <div class="pay-mode-switch">
                <label class="pay-mode-card is-selected" id="modePaidLabel">
                  <input type="radio" name="pay_mode" value="paid" checked />
                  <div>
                    <strong>Register with UPI</strong>
                    <span class="field__hint" style="display:block">Paste or upload your payment screenshot &amp; UTR.</span>
                  </div>
                </label>
                <label class="pay-mode-card" id="modeUnpaidLabel">
                  <input type="radio" name="pay_mode" value="cash" />
                  <div>
                    <strong>Register with Cash (On Desk)</strong>
                    <span class="field__hint" style="display:block">Pay ${ev.feeShort} cash at the desk on 29 &amp; 30 Jan 2027.</span>
                  </div>
                </label>
              </div>

              <div id="paidFieldsWrap" class="field--full form-grid" style="padding: 0;">
                <div class="field field--full">
                  <label class="field__label" for="utr">UPI Transaction ID / UTR *</label>
                  <input id="utr" name="utr" required maxlength="100" />
                </div>

                <div class="field field--full">
                  <label class="field__label" for="proof">Payment Screenshot (Paste Ctrl+V, Drop, or Choose File) *</label>
                  <div class="paste-zone" id="pasteZone" tabindex="0">
                    <div>
                      <strong>Paste payment screenshot here (Ctrl+V)</strong> or drag &amp; drop an image
                    </div>
                    <div class="paste-zone__actions">
                      <button type="button" class="btn btn--outline btn--sm" id="pasteClipBtn">Paste Screenshot</button>
                      <label class="btn btn--primary btn--sm" style="margin:0;">
                        Choose File
                        <input
                          id="proof"
                          name="proof"
                          type="file"
                          accept="image/png,image/jpeg,image/webp,application/pdf"
                          style="display:none;"
                        />
                      </label>
                    </div>
                    <span class="field__hint">PNG, JPG, WEBP, or PDF; maximum 5 MB.</span>

                    <div class="paste-preview hidden" id="pastePreview">
                      <img src="" alt="Pasted payment screenshot preview" />
                      <div style="display:flex;align-items:center;gap:10px;">
                        <span class="field__hint" data-proof-meta></span>
                        <button type="button" class="btn btn--outline btn--sm" id="clearProofBtn">Remove</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <label class="check-label">
                <input type="checkbox" required />
                <span>
                  I confirm that the registration details submitted above are accurate and understand that
                  UPI entries are verified by the organizers and Cash entries are payable at the desk on 29 &amp; 30 Jan 2027.
                </span>
              </label>

              <div class="field field--full">
                <button class="btn btn--primary btn--lg" type="submit" id="eventSubmitBtn" style="width: 100%;">
                  Submit ${isTeam ? 'Team ' : ''}Registration ↗
                </button>
                <div id="eventFormFeedback" class="form-status" role="status"></div>
              </div>
            </div>
          </form>

          <div id="eventSuccessCard" class="form-panel hidden" style="margin-top: 22px;"></div>
        </div>
      </section>

      <section class="section section--surface" id="coordinators">
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">DESK</span>
              <span class="section-index__tag">Student Leads</span>
            </div>
            <div>
              <h2 class="section-title">${ev.name} student coordinators.</h2>
              <p class="section-lead">Reach out to the assigned Department of CSE student coordinators for ${ev.name}.</p>
            </div>
          </div>
          <div class="card" data-reveal style="max-width: 680px;">
            <div class="card__tag">${ev.name} · Student Coordinators</div>
            ${(EVENT_STUDENT_COORDINATORS[slug] || [])
              .map(
                ([n, p, year]) => `
                <div class="coord-row">
                  <div>
                    <strong class="coord-row__name">${n}</strong>
                    <span class="coord-row__role">${year}</span>
                  </div>
                  <a class="coord-row__phone" href="tel:${p}">${p}</a>
                </div>`
              )
              .join('')}
          </div>
        </div>
      </section>
      <!-- FAQ ACCORDION -->
      ${renderFaqSection()}
    </main>

    ${footerHTML()}
  `;
}

function startCountdown() {
  clearInterval(countdownTimer);
  const el = document.getElementById('festCountdown');
  if (!el) return;

  const update = () => {
    const target = new Date('2027-01-29T00:00:00+05:30').getTime();
    const diff = target - Date.now();
    if (diff <= 0) {
      el.innerHTML = '<div class="countdown-box__label">THE FEST IS ON · 29 &amp; 30 JANUARY 2027</div>';
      clearInterval(countdownTimer);
      return;
    }
    const vals = [
      [Math.floor(diff / 86400000), 'DAYS'],
      [Math.floor(diff / 3600000) % 24, 'HOURS'],
      [Math.floor(diff / 60000) % 60, 'MINS'],
      [Math.floor(diff / 1000) % 60, 'SECS'],
    ];
    el.innerHTML = `
      <div class="countdown-box__label">Fest Begins In · 29 Jan 2027</div>
      <div class="countdown-grid">
        ${vals
          .map(
            ([n, label]) => `
          <div class="countdown-cell">
            <b>${String(n).padStart(2, '0')}</b>
            <span>${label}</span>
          </div>`
          )
          .join('')}
      </div>
    `;
  };
  update();
  countdownTimer = setInterval(update, 1000);
}

window.scrollSec = (ev, id) => {
  if (ev) ev.preventDefault();
  playChime('click');
  const drawer = document.getElementById('mobileDrawer');
  const toggle = document.getElementById('menuToggle');
  drawer?.classList.remove('is-open');
  toggle?.setAttribute('aria-expanded', 'false');
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
};

function bindCommonUI(slug) {
  document.getElementById('navSoundBtn')?.addEventListener('click', () => {
    toggleSound();
    playChime('click');
  });

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = getCurrentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      playChime('click');
    });
  });

  document.getElementById('downloadRulebookBtn')?.addEventListener('click', () => {
    playChime('click');
    openPrintableRulebook(EVENTS, EVENT_KEYS, EVENT_STUDENT_COORDINATORS, MAIL);
  });

  document.querySelectorAll('[data-open-lookup]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playChime('click');
      drawer?.classList.remove('is-open');
      openLookupModal();
    });
  });

  if (!slug) {
    bindTimelineTabs();
    bindFaqAccordion();
  }

  document.getElementById('replayIntroBtn')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    mountLoadingGate();
  });

  const toggle = document.getElementById('menuToggle');
  const drawer = document.getElementById('mobileDrawer');
  toggle?.addEventListener('click', () => {
    const open = drawer.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });

  if (!slug) {
    document.querySelectorAll('.filter-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        playChime('click');
        activeCategory = pill.dataset.filter || 'all';
        document.querySelectorAll('.filter-pill').forEach((p) => p.classList.toggle('is-active', p === pill));
        const grid = document.getElementById('eventsGrid');
        if (grid) {
          grid.innerHTML = renderEventCards(activeCategory, activeSearchQuery);
          animateCardStagger(grid);
        }
      });
    });

    // Quick-Preview, WhatsApp Share & Card Navigation handlers (delegated on eventsGrid)
    const eventsGridEl = document.getElementById('eventsGrid');
    eventsGridEl?.addEventListener('click', (e) => {
      if (e.target.closest('[data-wa-share]')) {
        e.stopPropagation();
        return;
      }
      const qBtn = e.target.closest('[data-quick-view]');
      if (qBtn) {
        e.preventDefault();
        e.stopPropagation();
        const evSlug = qBtn.dataset.quickView;
        const ev = EVENTS[evSlug];
        if (!ev) return;
        openQuickViewModal(evSlug, ev);
        return;
      }
      if (e.target.closest('a[href]')) return;
      const card = e.target.closest('.event-card[data-event-href]');
      if (card?.dataset.eventHref) {
        window.location.hash = card.dataset.eventHref;
      }
    });
    eventsGridEl?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      if (e.target.closest('a, button')) return;
      const card = e.target.closest('.event-card[data-event-href]');
      if (card?.dataset.eventHref) {
        e.preventDefault();
        window.location.hash = card.dataset.eventHref;
      }
    });
  } else {
    const ev = EVENTS[slug];
    document.getElementById('copyUpiBtn')?.addEventListener('click', (e) => {
      playChime('click');
      const btn = e.currentTarget;
      const orig = btn.textContent;
      const done = () => {
        btn.textContent = 'Copied ✓';
        setTimeout(() => {
          btn.textContent = orig;
        }, 1600);
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(UPI_ID).then(done).catch(() => copyFallback(UPI_ID, done));
      } else {
        copyFallback(UPI_ID, done);
      }
    });

    const entrySelect = document.getElementById('entrySelect');
    const upiDeepLink = document.getElementById('upiDeepLink');
    entrySelect?.addEventListener('change', () => {
      const opt = entrySelect.selectedOptions[0];
      if (!opt || !opt.dataset.amount) return;
      const amount = Number(opt.dataset.amount);
      const minMembers = Number(opt.dataset.min);
      if (upiDeepLink) {
        upiDeepLink.textContent = `Pay ₹${amount} now`;
        upiDeepLink.href = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${amount}&cu=INR&tn=${encodeURIComponent('TECH SAMPRATHI 2K27 ' + ev.name)}`;
      }
      const teamName = document.getElementById('teamName');
      const teamReq = document.querySelector('.team-req');
      if (teamName) {
        teamName.required = minMembers > 1;
        if (teamReq) teamReq.textContent = minMembers > 1 ? '*' : '';
      }
      document.querySelectorAll('.member-block').forEach((blk) => {
        const idx = Number(blk.dataset.memberIdx);
        const shouldHide = idx > minMembers;
        blk.classList.toggle('hidden', shouldHide);
        blk.querySelectorAll('input[data-req-field="1"]').forEach((inp) => {
          inp.required = !shouldHide;
        });
        blk.querySelectorAll('.req-star').forEach((star) => {
          star.textContent = shouldHide ? '' : '*';
        });
      });
    });

    const form = document.getElementById('eventRegForm');
    const fb = document.getElementById('eventFormFeedback');
    const submitBtn = document.getElementById('eventSubmitBtn');
    const successCard = document.getElementById('eventSuccessCard');
    const paidFieldsWrap = document.getElementById('paidFieldsWrap');
    const utrInput = document.getElementById('utr');
    const modePaidLabel = document.getElementById('modePaidLabel');
    const modeUnpaidLabel = document.getElementById('modeUnpaidLabel');

    const pasteCtrl = initScreenshotPasteWidget({
      zoneEl: document.getElementById('pasteZone'),
      fileInputEl: document.getElementById('proof'),
      pasteBtnEl: document.getElementById('pasteClipBtn'),
      previewEl: document.getElementById('pastePreview'),
      clearBtnEl: document.getElementById('clearProofBtn'),
      statusEl: fb,
    });
    cleanupPaste = () => pasteCtrl.destroy();

    let isPaidMode = true;
    form?.querySelectorAll('input[name="pay_mode"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        isPaidMode = radio.value === 'paid';
        modePaidLabel?.classList.toggle('is-selected', isPaidMode);
        modeUnpaidLabel?.classList.toggle('is-selected', !isPaidMode);
        paidFieldsWrap?.classList.toggle('hidden', !isPaidMode);
        if (utrInput) utrInput.required = isPaidMode;
      });
    });

    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      fb.classList.remove('form-status--err');

      if (isPaidMode && !pasteCtrl.getFile()) {
        fb.classList.add('form-status--err');
        fb.textContent = 'Please paste (Ctrl+V) or upload your payment screenshot, or choose Register Now · Pay Later.';
        return;
      }

      const fd = new FormData(form);
      const record = {
        event_slug: slug,
        event_name: ev.name,
        entry_type: String(fd.get('entry_type') || ev.badge),
        college: String(fd.get('college') || '').trim(),
        team_name: String(fd.get('team_name') || '').trim(),
        leader_name: String(fd.get('leader_name') || '').trim(),
        leader_roll: String(fd.get('leader_roll') || '').trim(),
        leader_department: String(fd.get('leader_department') || '').trim(),
        leader_year: String(fd.get('leader_year') || ''),
        leader_mobile: String(fd.get('leader_mobile') || '').trim(),
        leader_email: String(fd.get('leader_email') || '').trim(),
        member2_name: String(fd.get('member2_name') || '').trim(),
        member2_roll: String(fd.get('member2_roll') || '').trim(),
        member2_college: String(fd.get('member2_college') || '').trim(),
        member2_mobile: String(fd.get('member2_mobile') || '').trim(),
        member3_name: String(fd.get('member3_name') || '').trim(),
        member3_roll: String(fd.get('member3_roll') || '').trim(),
        member3_college: String(fd.get('member3_college') || '').trim(),
        member3_mobile: String(fd.get('member3_mobile') || '').trim(),
        member4_name: String(fd.get('member4_name') || '').trim(),
        member4_roll: String(fd.get('member4_roll') || '').trim(),
        member4_college: String(fd.get('member4_college') || '').trim(),
        member4_mobile: String(fd.get('member4_mobile') || '').trim(),
        utr: isPaidMode ? String(fd.get('utr') || '').trim() : '',
        proof_data_url: isPaidMode ? pasteCtrl.getDataUrl() : '',
        payment_method: isPaidMode ? 'UPI' : 'Cash',
        payment_status: isPaidMode ? 'UPI' : 'Cash',
      };

      setButtonProgressState(submitBtn, 'loading', 'Submitting…');

      try {
        const saved = await saveLocalRegistration(record);
        setButtonProgressState(submitBtn, 'done', 'Saved ✓');
        playChime('start');

        // Fire-and-forget automated confirmation email via Vercel Serverless Function
        if (record.leader_email) {
          fetch('/api/send-confirmation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              to: record.leader_email,
              name: record.leader_name,
              teamName: record.team_name,
              eventName: ev.name,
              registrationId: saved.registration_id,
              paymentStatus: saved.payment_status,
              eventDates: '29 & 30 January 2027',
              venue: ev.venue || 'NNRG Integrated Campus, Hyderabad',
            }),
          }).catch(() => {});
        }

        let mailBody = `Registration ID: ${saved.registration_id}\nEvent: ${ev.name}\nPayment Status: ${saved.payment_status}\n`;
        form.querySelectorAll('input[name], select[name]').forEach((field) => {
          if (field.closest('.hidden') || field.type === 'file' || field.name === 'pay_mode') return;
          const val = field.value.trim();
          if (val) mailBody += `${field.name}: ${val}\n`;
        });
        const mailtoUrl = `mailto:${MAIL}?subject=${encodeURIComponent('TECH SAMPRATHI 2K27 – ' + ev.name + ' registration (' + saved.registration_id + ')')}&body=${encodeURIComponent(mailBody)}`;

        form.classList.add('hidden');
        successCard.classList.remove('hidden');
        successCard.innerHTML = `
          <div class="card__tag">${isPaidMode ? 'UPI Registration Saved' : 'Cash Registration Saved'}</div>
          <h3 class="section-title" style="font-size: 30px;">${ev.name} Registration Recorded!</h3>
          <div class="card__big">${esc(saved.registration_id)}</div>
          <p><strong>Name / Team:</strong> ${esc(record.team_name || record.leader_name)}</p>
          <p><strong>Payment Mode:</strong> ${esc(saved.payment_status)}</p>
          <div class="notice">
            ${
              isPaidMode
                ? 'Your registration and UPI payment screenshot have been recorded. Save your Registration ID.'
                : `Your registration is confirmed for <strong>Cash</strong> payment. Please pay ${ev.feeShort} at the registration desk on <strong>29 &amp; 30 Jan 2027</strong> and show your Registration ID.`
            }
          </div>
          <div class="ts-pass-wrap">
            <canvas id="tsDigitalPassCanvas" class="ts-pass-canvas" aria-label="Digital Event Pass with QR code"></canvas>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <button type="button" class="btn btn--cyan" id="downloadPassPngBtn">Download Pass PNG ⬇</button>
              <a class="btn btn--primary" href="${mailtoUrl}">Also Send via Email App ↗</a>
              <button type="button" class="btn btn--outline" onclick="window.print()">Print Confirmation</button>
            </div>
          </div>
        `;
        const passCanvas = document.getElementById('tsDigitalPassCanvas');
        renderDigitalPassCanvas(passCanvas, saved, ev);
        document.getElementById('downloadPassPngBtn')?.addEventListener('click', () => {
          downloadPassPng(passCanvas, saved.registration_id);
        });
        successCard.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        fb.classList.add('form-status--err');
        fb.textContent = err?.message || 'Submission failed. Please retry.';
        setButtonProgressState(submitBtn, 'idle', `Submit ${isTeam ? 'Team ' : ''}Registration ↗`);
      }
    });
  }
}

function copyFallback(text, cb) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(cb).catch(() => legacyCopy(text, cb));
  } else {
    legacyCopy(text, cb);
  }
}

function legacyCopy(text, cb) {
  const ta = document.createElement('textarea');
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  ta.remove();
  cb();
}

function openQuickViewModal(slug, ev) {
  document.getElementById('nbQuickModal')?.remove();
  const coords = (EVENT_STUDENT_COORDINATORS[slug] || []).slice(0, 2);
  const trackLabel = ev.category === 'non-technical' ? 'Non-Technical' : 'Technical';
  const backdrop = document.createElement('div');
  backdrop.id = 'nbQuickModal';
  backdrop.className = 'nb-modal-backdrop';
  backdrop.innerHTML = `
    <div class="nb-modal" role="dialog" aria-modal="true" aria-label="${esc(ev.name)} Quick Preview">
      <div class="nb-modal__head" data-track="${ev.category}">
        <div>
          <span class="event-card__track">${trackLabel} · ARENA ${ev.num}</span>
          <h3 style="margin:6px 0 0;font-family:var(--font-display);font-size:26px;font-weight:700;letter-spacing:-0.03em;">${esc(ev.name)}</h3>
        </div>
        <button type="button" class="nb-modal__close" id="nbModalClose" aria-label="Close preview">✕</button>
      </div>
      <div class="nb-modal__body">
        <p style="margin:0;font-size:15px;line-height:1.6;">${esc(ev.heroIntro || ev.tagline)}</p>
        <div class="nb-modal__meta">
          <div class="nb-modal__stat"><small>Entry Fee</small><strong>${esc(ev.feeShort)} ${esc(ev.feeSub)}</strong></div>
          <div class="nb-modal__stat"><small>Format</small><strong>${esc(ev.badge)}</strong></div>
          <div class="nb-modal__stat"><small>Structure</small><strong>${esc(ev.roundsSummary)}</strong></div>
        </div>
        ${
          coords.length
            ? `<div class="nb-modal__coords">
                <div style="font-family:var(--font-mono);font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;margin-bottom:8px;">Student Coordinators</div>
                ${coords
                  .map(
                    ([n, p, year]) => `
                    <div class="coord-row" style="padding:8px 0;">
                      <div><strong>${esc(n)}</strong> <small style="opacity:.7">(${esc(year)})</small></div>
                      <a class="coord-row__phone" href="tel:${esc(p)}">${esc(p)}</a>
                    </div>`
                  )
                  .join('')}
              </div>`
            : ''
        }
      </div>
      <div class="nb-modal__foot">
        <a class="event-card__wa-btn" href="${getWhatsAppShareUrl(slug, ev)}" target="_blank" rel="noopener noreferrer" style="padding:10px 14px;font-size:11px;">WhatsApp Share</a>
        <a class="btn btn--outline" href="#${slug}" id="nbModalFullLink">Full Details &amp; Rules ↗</a>
        <a class="btn btn--primary" href="#${slug}" id="nbModalRegLink">Register Now ↗</a>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);
  const close = () => {
    backdrop.classList.remove('is-open');
    window.removeEventListener('keydown', onKey);
    window.setTimeout(() => backdrop.remove(), 250);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
  };
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) close();
  });
  backdrop.querySelector('#nbModalClose')?.addEventListener('click', close);
  backdrop.querySelector('#nbModalFullLink')?.addEventListener('click', close);
  backdrop.querySelector('#nbModalRegLink')?.addEventListener('click', close);
  window.addEventListener('keydown', onKey);
  window.requestAnimationFrame(() => backdrop.classList.add('is-open'));
}

function route(isInitial = false) {
  cleanupScroll();
  cleanupNav();
  cleanupPaste();
  cleanupCursor();
  cleanupMobileTab();
  cleanupMicro();
  clearInterval(countdownTimer);

  const hash = location.hash.slice(1);
  const deferHero = isInitial && document.body.classList.contains('is-locked');

  if (hash === 'admin') {
    app.innerHTML = renderAdminShell({
      mastheadHTML: mastheadHTML(),
      footerHTML: footerHTML(),
      subtitle: 'All 8 Events Administrator Dashboard',
    });
    document.title = 'Admin Login | TECH SAMPRATHI 2K27';
    window.scrollTo(0, 0);
    mountAdminPage({ showEventFilter: true });
    cleanupScroll = initScrollSystem({ deferHero });
    cleanupCursor = initCustomCursor();
    cleanupMobileTab = mountMobileTabBar({ mode: 'admin', onNavigate: smoothScrollTo });
    return;
  }

  if (EVENTS[hash]) {
    app.innerHTML = renderEventDetail(hash);
    document.title = `${EVENTS[hash].name} | TECH SAMPRATHI 2K27`;
    bindCommonUI(hash);
    window.scrollTo(0, 0);
    cleanupScroll = initScrollSystem({ deferHero });
    cleanupCursor = initCustomCursor();
    cleanupMobileTab = mountMobileTabBar({ mode: 'event', onNavigate: smoothScrollTo });
    const cEvSquash = initToggleSquash();
    const cEvCopy = initCopyPhoneToast();
    cleanupMicro = () => {
      cEvSquash();
      cEvCopy();
    };
    const ids = ['about', ...EVENTS[hash].sections.map((s) => s.id), 'payment', 'register'];
    cleanupNav = initActiveNav(ids);
  } else {
    app.innerHTML = renderHome();
    document.title = 'TECH SAMPRATHI 2K27 | NNRG CSE';
    bindCommonUI(null);
    if (hash && document.getElementById(hash)) {
      setTimeout(() => smoothScrollTo(hash), 60);
    } else {
      window.scrollTo(0, 0);
    }
    cleanupScroll = initScrollSystem({ deferHero });
    cleanupCursor = initCustomCursor();
    cleanupMobileTab = mountMobileTabBar({ mode: 'home', onNavigate: smoothScrollTo });
    const cSquash = initToggleSquash();
    const cGlider = initTapPillGlide('.filter-pills');
    const cSearch = initSearchExpand({
      onSearch: (q) => {
        activeSearchQuery = q;
        const grid = document.getElementById('eventsGrid');
        if (grid) {
          grid.innerHTML = renderEventCards(activeCategory, activeSearchQuery);
          animateCardStagger(grid);
        }
      },
    });
    const cVel = initVelocityTilt();
    const cStar = initScrollStarburst();
    const cCopy = initCopyPhoneToast();
    cleanupMicro = () => {
      cSquash();
      cGlider();
      cSearch();
      cVel();
      cStar();
      cCopy();
    };
    cleanupNav = initActiveNav(['overview', 'events', 'matrix', 'contact']);
  }
}

window.scrollSec = (e, id) => {
  if (e) e.preventDefault();
  smoothScrollTo(id);
  document.getElementById('mobileDrawer')?.classList.remove('is-open');
};

mountLoadingGate({
  edition: 'SYMPOSIUM EDITION // 08 ARENAS',
  onEnter: () => {
    window.requestAnimationFrame(() => {
      playHeroEntrance();
    });
    const hash = location.hash.slice(1);
    if (hash && hash !== 'admin' && !EVENTS[hash]) {
      smoothScrollTo(hash);
    }
  },
});

window.addEventListener('hashchange', () => {
  const hash = location.hash.slice(1);
  const label = EVENTS[hash]?.name || (hash === 'admin' ? 'Admin Console' : 'TECH SAMPRATHI 2K27');
  triggerRouteCurtain(label, () => route(false));
});
mountAnnouncementBanner();
route(true);
