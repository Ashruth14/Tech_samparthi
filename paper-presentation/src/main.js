import './styles/design-system.css';
import './styles/editorial-upgrade.css';
import './styles/luxury-polish.css';
import { createClient } from '@supabase/supabase-js';
import { initScrollSystem, initActiveNav, smoothScrollTo, triggerRouteCurtain } from './scroll.js';
import { mountLoadingGate, toggleSound, playChime, isSoundEnabled } from './preloader.js';
import { initScreenshotPasteWidget } from './screenshot-paste.js';
import { saveLocalRegistration } from './portal-api.js';
import { renderAdminShell, mountAdminPage } from './admin-page.js';
import { mountHeroScene } from './hero-scene.js';
import { initCustomCursor } from './cursor.js';

const SUPABASE_URL = 'https://ibmemgflbhoelfrhuxsb.supabase.co';
const SUPABASE_KEY = 'sb_publishable_xr7iLS99VlIgSphFWtd-lQ__PV63ZUx';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const MAIL = 'nnrgcsepaperpresentation@gmail.com';
const UPI_ID = '6281345910@ptsbi';
const PAYEE_NAME = 'Rakam Sai Dhanush Kumar';

const FACULTY_COORDINATORS = [
  ['Mr. M Vijayakanth', '9502426985'],
  ['Mrs. V Mounica', '9989717662'],
];

const REQUIRED_SECTIONS = [
  'Index',
  'List of Figures',
  'List of Tables',
  'Abstract',
  'Introduction',
  'Point-wise description of the subject',
  'Conclusion',
  'Results',
  'References',
];

const PPT_SLIDE_PLAN = [
  'One slide explaining the background of the work',
  'One slide covering hypothesis and objectives',
  'One slide on methodology (reference to methods only, no procedural details)',
  '4–5 slides presenting results and discussing key findings',
  'One final slide with conclusions',
];

const CHAPTERS = [
  ['about', '01'],
  ['dates', '02'],
  ['guidelines', '03'],
  ['paper', '04'],
  ['presentation', '05'],
  ['awards', '06'],
  ['payment', '07'],
  ['register', '08'],
  ['coordinators', '09'],
];

const BASE = import.meta.env.BASE_URL;
const esc = (val) =>
  String(val ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[ch]);

const app = document.getElementById('app');
let cleanupScroll = () => {};
let cleanupNav = () => {};
let cleanupPaste = () => {};
let cleanupHero = () => {};
let cleanupCursor = () => {};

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
              <img src="${BASE}assets/nnrg-logo.jpg" alt="NNRG Logo" />
              <img src="${BASE}assets/naac-nba-logo.png" alt="NAAC A+ and NBA Accredited" />
            </div>
            <p class="footer__title">TECH SAMPRATHI 2K27 — PAPER PRESENTATION</p>
            <p class="footer__copy">
              Nalla Narasimha Reddy Education Society’s Group of Institutions – Integrated Campus<br />
              (UGC Autonomous Institution) · School of Engineering · Department of Computer Science &amp; Engineering
            </p>
          </div>
          <div class="footer__right">
            <div>
              <div class="eyebrow-tag" style="justify-content: flex-end;">Symposium Desk</div>
              <p class="footer__copy">
                <a href="mailto:${MAIL}">${MAIL}</a><br />
                29 January 2027 · NNRG College Seminar Hall
              </p>
            </div>
            <div class="footer__actions">
              <button type="button" class="admin-trigger" id="replayIntroBtn">Replay Welcome</button>
              <a class="admin-trigger" href="#admin">Admin Login</a>
            </div>
          </div>
        </div>
        <div class="footer__bottom">
          <span>© TECH SAMPRATHI 2K27 · NNRG CSE</span>
          <span>IEEE FORMAT · .DOCX SUBMISSION · .PPTX PRESENTATION</span>
        </div>
      </div>
    </footer>
  `;
}

function renderPaperSite() {
  return `
    ${mastheadHTML()}
    <nav class="navbar" aria-label="Primary Navigation">
      <div class="container navbar__inner">
        <a class="brand-mark" href="#top">
          <span>TECH SAMPRATHI</span>
          <span class="brand-mark__pill">2K27 // PAPER</span>
        </a>

        <div class="nav-links">
          <a class="nav-link" data-nav-target="about" href="#about"><span class="nav-link__idx">01</span>About</a>
          <a class="nav-link" data-nav-target="dates" href="#dates"><span class="nav-link__idx">02</span>Dates</a>
          <a class="nav-link" data-nav-target="guidelines" href="#guidelines"><span class="nav-link__idx">03</span>Guidelines</a>
          <a class="nav-link" data-nav-target="paper" href="#paper"><span class="nav-link__idx">04</span>Paper</a>
          <a class="nav-link" data-nav-target="presentation" href="#presentation"><span class="nav-link__idx">05</span>Slides</a>
          <a class="nav-link" data-nav-target="awards" href="#awards"><span class="nav-link__idx">06</span>Awards</a>
          <a class="nav-link" data-nav-target="payment" href="#payment"><span class="nav-link__idx">07</span>Pay</a>
          <a class="nav-link" data-nav-target="coordinators" href="#coordinators"><span class="nav-link__idx">09</span>Desk</a>
        </div>

        <div class="nav-actions">
          <button type="button" class="sound-mini-btn" id="navSoundBtn" data-sound-label>
            ${isSoundEnabled() ? 'SOUND: ON' : 'SOUND: OFF'}
          </button>
          <a class="btn btn--outline btn--sm" href="#admin">Admin</a>
          <a class="btn btn--primary btn--sm" href="#register">Register ↗</a>
          <button type="button" class="menu-toggle" id="menuToggle" aria-expanded="false" aria-label="Toggle navigation menu">
            ☰
          </button>
        </div>
      </div>

      <div class="mobile-drawer" id="mobileDrawer">
        <a class="nav-link" href="#about"><span>About Event</span><span class="nav-link__idx">01</span></a>
        <a class="nav-link" href="#dates"><span>Important Dates</span><span class="nav-link__idx">02</span></a>
        <a class="nav-link" href="#guidelines"><span>Event Guidelines</span><span class="nav-link__idx">03</span></a>
        <a class="nav-link" href="#paper"><span>Paper Format</span><span class="nav-link__idx">04</span></a>
        <a class="nav-link" href="#presentation"><span>Oral Presentation</span><span class="nav-link__idx">05</span></a>
        <a class="nav-link" href="#awards"><span>Awards</span><span class="nav-link__idx">06</span></a>
        <a class="nav-link" href="#payment"><span>Payment QR</span><span class="nav-link__idx">07</span></a>
        <a class="nav-link" href="#register"><span>Team Registration</span><span class="nav-link__idx">08</span></a>
        <a class="nav-link" href="#coordinators"><span>Coordinators</span><span class="nav-link__idx">09</span></a>
        <a class="nav-link" href="#admin"><span>Admin Login</span><span class="nav-link__idx">ADM</span></a>
      </div>
    </nav>

    <aside class="chapter-rail" aria-label="Chapter Progress">
      ${CHAPTERS.map(
        ([id, num]) =>
          `<a class="chapter-rail__dot" data-rail-target="${id}" href="#${id}" title="Chapter ${num}">${num}</a>`
      ).join('')}
    </aside>

    <main id="top">
      <!-- PROLOGUE HERO WITH WEBGL 3D PRISM & PARALLAX -->
      <section class="hero-band">
        <div class="hero-webgl" id="heroWebgl" aria-hidden="true"></div>
        <div class="container">
          <div class="hero-top-meta">
            <div class="eyebrow-tag">
              <span class="eyebrow-tag__dot"></span>
              <span>School of Engineering · Department of CSE</span>
            </div>
            <div class="meta-crumbs">
              <span>2-Day National Level Technical Symposium</span>
              <span>29 Jan 2027 · Seminar Hall</span>
            </div>
          </div>

          <div class="hero-split">
            <div data-parallax="-0.08" data-parallax-scope="hero">
              <div class="hero-chapter-stamp hero-anim">PROLOGUE // RESEARCH STAGE</div>
              <h1 class="hero-title hero-anim">
                TECH <span class="hero-title__serif">Samprathi</span><br />
                <span class="hero-title__accent">Paper</span> Presentation
              </h1>
              <p class="hero-subtitle hero-anim">
                Present your research, share your perspective, and place original ideas on Computer Science
                &amp; Engineering before an expert panel of judges.
              </p>
              <div class="hero-cta-row hero-anim">
                <a class="btn btn--cyan btn--lg" data-magnetic="0.25" href="#register">Register Your Team ↗</a>
                <a class="btn btn--ghost-dark btn--lg" data-magnetic="0.18" href="#guidelines">Read the Codex ↓</a>
              </div>
              <div class="hero-chips hero-anim">
                <span class="spec-chip">₹400 / team of 2</span>
                <span class="spec-chip">IEEE Format (.docx)</span>
                <span class="spec-chip">8 min + 2 min Q&amp;A</span>
                <span class="spec-chip">Participation Certificates</span>
              </div>
              <div class="hero-scroll-cue hero-anim">
                <span class="hero-scroll-cue__line"></span>
                <span>Scroll to read the monograph</span>
              </div>
            </div>

            <aside class="hero-panel" data-parallax="0.11" data-parallax-scope="hero" aria-label="Key Event Specifications">
              <div class="hero-panel__head">
                <span>Event Spec Sheet</span>
                <span>CSE // 2K27</span>
              </div>
              <div class="hero-panel__rows">
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Full Paper Deadline</span>
                  <span class="hero-panel__val">18 January 2027</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Payment Deadline</span>
                  <span class="hero-panel__val">22 January 2027</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Oral PPT Deadline</span>
                  <span class="hero-panel__val">29 January 2027</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Venue</span>
                  <span class="hero-panel__val">NNRG College Seminar Hall</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Team Size</span>
                  <span class="hero-panel__val">Max 2 Participants (Cross-College OK)</span>
                </div>
                <div class="hero-panel__row">
                  <span class="hero-panel__label">Registration Fee</span>
                  <span class="hero-panel__val">₹400/- per team</span>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <div class="story-ribbon">
          <div class="story-ribbon__track" data-scroll-track="-1" data-scroll-amp="90" style="justify-content: center;">
            <span>PROLOGUE — TECH SAMPRATHI 2K27</span>
            <span>◆</span>
            <span>PAPER PRESENTATION · NNRG CSE</span>
            <span>◆</span>
            <span>IEEE DOCUMENT FORMAT (.DOCX)</span>
            <span>◆</span>
            <span>8 MIN PRESENTATION + 2 MIN Q&amp;A</span>
            <span>◆</span>
            <span>SEMINAR HALL · 29 JAN 2027</span>
            <span>◆</span>
            <span>PROLOGUE — TECH SAMPRATHI 2K27</span>
            <span>◆</span>
            <span>PAPER PRESENTATION · NNRG CSE</span>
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
              <span class="section-index__tag">The Premise</span>
            </div>
            <div>
              <h2 class="section-title">Ideas that move <em>technology</em> forward.</h2>
              <p class="section-lead">
                Every breakthrough begins as a well-argued manuscript. Hosted by the Department of Computer
                Science &amp; Engineering, School of Engineering, NNRG, this stage invites teams of up to
                two researchers from any college to defend original CSE work.
              </p>
            </div>
          </div>

          <div class="metrics-grid" data-reveal>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Team Format</span>
              <div class="metric-cell__value">Max. <span data-count-to="2">2</span></div>
              <div class="metric-cell__title">Participants per paper</div>
              <p class="metric-cell__desc">Teams may consist of participants from different colleges.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Registration Fee</span>
              <div class="metric-cell__value">₹<span data-count-to="400">400</span>/-</div>
              <div class="metric-cell__title">For 2 participants</div>
              <p class="metric-cell__desc">Pay via UPI and paste or upload payment proof for verification.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Stage Time</span>
              <div class="metric-cell__value"><span data-count-to="8">8</span> + <span data-count-to="2">2</span></div>
              <div class="metric-cell__title">Minutes per selected team</div>
              <p class="metric-cell__desc">8 minutes for presentation followed by 2 minutes of Q&amp;A.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 02 DATES (DARK CONTRAST BAND) -->
      <section class="section section--dark" id="dates">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">02</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 02</span>
              <span class="section-index__tag">The Timeline</span>
            </div>
            <div>
              <h2 class="section-title">Three checkpoints to the Seminar Hall.</h2>
              <p class="section-lead">
                From soft-copy manuscript review to payment confirmation and oral presentation delivery,
                every milestone carries a firm cutoff date.
              </p>
            </div>
          </div>

          <div class="metrics-grid" data-reveal>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Checkpoint 01 · Full Paper</span>
              <div class="metric-cell__value">18 Jan 2027</div>
              <div class="metric-cell__title">Last date for submission of full paper</div>
              <p class="metric-cell__desc">Email soft copy (.docx) along with abstract to ${MAIL}.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Checkpoint 02 · Fee Payment</span>
              <div class="metric-cell__value">22 Jan 2027</div>
              <div class="metric-cell__title">Last date for registration payment</div>
              <p class="metric-cell__desc">Complete ₹400 UPI transfer and paste/upload proof below.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Checkpoint 03 · Oral Deck</span>
              <div class="metric-cell__value">29 Jan 2027</div>
              <div class="metric-cell__title">Last date for oral presentation file</div>
              <p class="metric-cell__desc">Deliver final presentation deck strictly in .pptx format.</p>
            </div>
          </div>

          <div class="notice" data-reveal>
            <strong>Event Day:</strong> 29 January 2027 &nbsp;·&nbsp; <strong>Venue:</strong> NNRG College Seminar Hall
          </div>
        </div>
      </section>

      <!-- CINEMATIC INTERLUDE -->
      <section class="story-interlude" aria-label="Symposium Rule Summary">
        <div class="container story-interlude__inner">
          <span class="story-interlude__kicker">NARRATIVE INTERLUDE // PRECISION STANDARDS</span>
          <p class="story-interlude__headline" data-scroll-track="1">
            250-WORD ABSTRACT · <span>15 PAGES MAX</span> · HARD COPY ON EVENT DAY
          </p>
        </div>
      </section>

      <!-- ACT 03 GUIDELINES (STICKY EDITORIAL STORYTELLING) -->
      <section class="section" id="guidelines">
        <div class="chapter-watermark" data-parallax="0.18" aria-hidden="true">03</div>
        <div class="container">
          <div class="editorial-split">
            <div class="editorial-sticky" data-reveal>
              <div class="section-index">
                <span class="section-index__num">ACT 03</span>
                <span class="section-index__tag">The Codex</span>
              </div>
              <h2 class="section-title" style="margin-top: 14px;">Event guidelines &amp; review rules.</h2>
              <p class="section-lead">
                For a rigorous, high-signal symposium, every presenter must adhere strictly to all 16
                institutional regulations across submission, selection, and live stage delivery.
              </p>
            </div>

            <div style="display: grid; gap: 22px;">
              <div class="card" data-reveal>
                <div class="card__tag">Submission &amp; Eligibility</div>
                <h3 class="card__title">Participation &amp; panel review</h3>
                <ul class="rule-list">
                  <li>A maximum of <strong>2 participants per paper</strong> is permitted.</li>
                  <li>Teams may consist of participants from <strong>different colleges</strong>.</li>
                  <li>The paper must be prepared in <strong>IEEE document format</strong>.</li>
                  <li>Papers can be submitted on <strong>any topic related to CSE</strong>.</li>
                  <li>Participants must submit a soft copy of the paper along with the abstract.</li>
                  <li>The front page of the paper must include the title at the top, followed by the names of participants/team members, contact numbers, email IDs, and college name.</li>
                  <li>The abstract submission email must include the abstract, references, email ID, and mobile number.</li>
                  <li>After submission of the soft copy, a panel of judges will review the material; shortlisted/selected papers will be notified via email.</li>
                </ul>
              </div>

              <div class="card" data-reveal>
                <div class="card__tag">On-Stage Conduct</div>
                <h3 class="card__title">Presentation day &amp; evaluation</h3>
                <ul class="rule-list">
                  <li>All participants must bring a <strong>hard copy</strong> of the paper on the day of the event.</li>
                  <li>Selected participants will be allotted <strong>8 minutes for presentation</strong> and <strong>2 minutes for Q&amp;A</strong>.</li>
                  <li>Videos (if any) are permitted, but must be included within the given time limit.</li>
                  <li>The time limit must be strictly followed; exceeding the limit may result in a deduction of marks.</li>
                  <li>Violation of any rule may result in <strong>rejection of the paper</strong>.</li>
                  <li>The decision of the judges is final, and no arguments or appeals will be entertained.</li>
                  <li>All participants will receive <strong>participation certificates</strong>.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 04 PAPER FORMAT -->
      <section class="section section--surface" id="paper">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">04</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 04</span>
              <span class="section-index__tag">Manuscript Blueprint</span>
            </div>
            <div>
              <h2 class="section-title">Paper structure &amp; IEEE format.</h2>
              <p class="section-lead">
                Every manuscript must stay within strict page limits, follow .docx soft-copy rules, and
                contain all 9 numbered sections preceded by an author cover page.
              </p>
            </div>
          </div>

          <div class="two-col">
            <div class="card" data-reveal>
              <div class="card__tag">Length &amp; File Rules</div>
              <div class="card__big">250 Words · 15 Pages</div>
              <h3 class="card__title">Abstract &amp; manuscript limits</h3>
              <p class="metric-cell__desc">
                The abstract must not exceed <strong>250 words</strong>, and the full paper must not exceed
                <strong>15 pages</strong> in IEEE document format.
              </p>
              <div class="card__big" style="margin-top: 22px;">.docx Only</div>
              <h3 class="card__title">Soft-copy requirement</h3>
              <p class="metric-cell__desc">
                Soft copies of the submitted paper must be in <strong>.docx format only</strong>. Preceded by a
                cover page containing paper title, names of authors, college names, contact numbers, and email IDs.
              </p>
            </div>

            <div class="card" data-reveal>
              <div class="card__tag">Mandatory Order</div>
              <h3 class="card__title">9 required paper sections</h3>
              <ol class="step-list">
                ${REQUIRED_SECTIONS.map((s) => `<li><span>${s}</span></li>`).join('')}
              </ol>
            </div>
          </div>

          <div class="card" data-reveal style="margin-top: 22px;">
            <div class="card__tag">Email Submission Channel</div>
            <h3 class="card__title">Submit abstract, full paper &amp; PPT via email</h3>
            <p class="metric-cell__desc">
              Send your abstract, full paper (.docx), and PPT (.pptx) to
              <a href="mailto:${MAIL}" style="color: var(--accent); font-weight: 700; text-decoration: underline;">${MAIL}</a>.
              The abstract submission email must include the abstract, references, email ID, and mobile number.
              Any difficulties will be addressed through the same email ID.
            </p>
          </div>
        </div>
      </section>

      <!-- ACT 05 ORAL PRESENTATION -->
      <section class="section" id="presentation">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">05</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 05</span>
              <span class="section-index__tag">Oral Presentation</span>
            </div>
            <div>
              <h2 class="section-title">Build a clear, visual presentation.</h2>
              <p class="section-lead">
                Final presentation material is accepted only in <strong>.pptx format</strong>. Slides are visual
                anchors for the audience—never walls of read-aloud prose.
              </p>
            </div>
          </div>

          <div class="two-col">
            <div class="card" data-reveal>
              <div class="card__tag">Typography &amp; Visuals</div>
              <h3 class="card__title">Slide design guidelines</h3>
              <ul class="rule-list">
                <li>Minimum font size of <strong>18</strong>; slide titles around <strong>40</strong>; first-level bullets at least <strong>28</strong>.</li>
                <li>Avoid excessive text on slides; use images or diagrams wherever possible. Maximum <strong>8–9 lines</strong> per slide.</li>
                <li>Highlight important keywords; avoid full sentences or paragraphs.</li>
                <li>Use bullet points to convey ideas clearly.</li>
                <li>Do not read directly from the slides during the presentation (slides are for the audience while the presenter explains).</li>
                <li>If a concept can be explained using a figure or image, prefer it over text.</li>
                <li>Graphs and charts must be clear and visible to participants seated in the last rows.</li>
                <li>The committee accepts final presentation material in <strong>.pptx format only</strong>.</li>
              </ul>
            </div>

            <div class="card" data-reveal>
              <div class="card__tag">Deck Blueprint</div>
              <h3 class="card__title">The PPT must include at least</h3>
              <ol class="step-list">
                ${PPT_SLIDE_PLAN.map((s) => `<li><span>${s}</span></li>`).join('')}
              </ol>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 06 AWARDS -->
      <section class="section section--subtle" id="awards">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">06</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 06</span>
              <span class="section-index__tag">Honours &amp; Recognition</span>
            </div>
            <div>
              <h2 class="section-title">Awards &amp; certificates.</h2>
              <p class="section-lead">
                1st, 2nd, and 3rd place awards are presented to the teams with the highest final scores,
                and all participants receive participation certificates.
              </p>
            </div>
          </div>

          <div class="metrics-grid" data-reveal>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Highest Score</span>
              <div class="metric-cell__value">1st Place</div>
              <div class="metric-cell__title">First place award</div>
              <p class="metric-cell__desc">Awarded to the team achieving the highest overall score.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Runner-Up</span>
              <div class="metric-cell__value">2nd Place</div>
              <div class="metric-cell__title">Second place award</div>
              <p class="metric-cell__desc">Awarded to the team achieving the second-highest score.</p>
            </div>
            <div class="metric-cell">
              <span class="metric-cell__kicker">Second Runner-Up</span>
              <div class="metric-cell__value">3rd Place</div>
              <div class="metric-cell__title">Third place award</div>
              <p class="metric-cell__desc">Awarded to the team achieving the third-highest score.</p>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 07 PAYMENT -->
      <section class="section section--surface" id="payment">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">07</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 07</span>
              <span class="section-index__tag">Secure Your Spot</span>
            </div>
            <div>
              <h2 class="section-title">Payment instructions.</h2>
              <p class="section-lead">
                Pay the ₹400 registration fee using the original Paytm QR scanner below, then paste
                (Ctrl+V) or upload your payment screenshot directly in the registration form.
              </p>
            </div>
          </div>

          <div class="payment-grid">
            <div class="card qr-frame" data-reveal>
              <div class="card__tag">Original Paytm Payment QR</div>
              <h3 class="card__title">Scan to pay ₹400</h3>
              <div class="qr-box">
                <img
                  src="${BASE}assets/paytm-original-qr.jpg"
                  alt="Original Paytm payment QR supplied by the organizer"
                />
              </div>
              <strong>${PAYEE_NAME}</strong>
              <div class="upi-pill">UPI ID: ${UPI_ID}</div>
              <div class="pay-actions">
                <button type="button" class="btn btn--primary btn--sm" id="copyUpiBtn">Copy UPI ID</button>
                <a
                  class="btn btn--outline btn--sm"
                  href="upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=400&cu=INR&tn=${encodeURIComponent('TECH SAMPRATHI 2K27 Paper Presentation')}"
                >Pay ₹400 via UPI App</a>
              </div>
              <p class="field__hint" style="margin-top: 14px;">
                Bank shown in supplied scanner details: SBI, account ending 8148.
              </p>
            </div>

            <div class="card" data-reveal>
              <div class="card__tag">Verification Protocol</div>
              <h3 class="card__title">How to complete payment</h3>
              <ol class="step-list">
                <li><span>Scan the original Paytm QR using any UPI app (Paytm, PhonePe, GPay, BHIM).</span></li>
                <li><span>Enter the official fee amount: <strong>₹400</strong> for your team (up to 2 participants).</span></li>
                <li><span>Complete the payment and copy/save the confirmation screenshot.</span></li>
                <li><span>Copy the 12-digit UPI transaction ID / UTR reference number.</span></li>
                <li><span>Paste (Ctrl+V) or upload your payment screenshot in the registration form below.</span></li>
                <li><span>Submit your registration—no student account login is needed.</span></li>
              </ol>
              <div class="notice">
                Payment status stays <strong>Pending Verification</strong> until an administrator verifies it,
                or <strong>Not Paid Yet</strong> if you choose Pay Later. Never share your UPI PIN or OTP.
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ACT 08 REGISTRATION FORM (NO LOGIN REQUIRED) -->
      <section class="section" id="register">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">08</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 08</span>
              <span class="section-index__tag">Team Entry · No Login Required</span>
            </div>
            <div>
              <h2 class="section-title">Paper Presentation registration.</h2>
              <p class="section-lead">
                Students can register directly without signing in. Pay ₹400 now and paste/upload your
                screenshot, or register first and complete payment before 22 January 2027.
              </p>
            </div>
          </div>

          <form id="regForm" class="form-panel" data-reveal>
            <div class="form-grid">
              <div class="field field--full">
                <label class="field__label" for="college">College Name *</label>
                <input id="college" name="college" required maxlength="140" placeholder="Enter your college name" />
              </div>

              <div class="field">
                <label class="field__label" for="team_name">Team Name *</label>
                <input id="team_name" name="team_name" required maxlength="80" placeholder="Enter team name" />
              </div>

              <div class="field">
                <label class="field__label" for="leader_name">Team Leader Full Name *</label>
                <input id="leader_name" name="leader_name" required maxlength="100" />
              </div>

              <div class="field">
                <label class="field__label" for="leader_roll">Leader Roll Number *</label>
                <input id="leader_roll" name="leader_roll" required maxlength="40" />
              </div>

              <div class="field">
                <label class="field__label" for="leader_department">Leader Department *</label>
                <input id="leader_department" name="leader_department" required maxlength="80" placeholder="e.g. CSE / AI&ML" />
              </div>

              <div class="field">
                <label class="field__label" for="leader_year">Leader Year of Study *</label>
                <select id="leader_year" name="leader_year" required>
                  <option value="">Select year</option>
                  <option>I Year</option>
                  <option>II Year</option>
                  <option>III Year</option>
                  <option>IV Year</option>
                </select>
              </div>

              <div class="field">
                <label class="field__label" for="leader_mobile">Leader Mobile Number *</label>
                <input
                  id="leader_mobile"
                  name="leader_mobile"
                  required
                  inputmode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxlength="10"
                  placeholder="10-digit mobile"
                />
              </div>

              <div class="field field--full">
                <label class="field__label" for="leader_email">Leader Email Address *</label>
                <input id="leader_email" name="leader_email" required type="email" maxlength="160" />
              </div>

              <h3 class="form-divider">Member 2 Details</h3>

              <div class="field">
                <label class="field__label" for="member2_name">Member 2 Full Name *</label>
                <input id="member2_name" name="member2_name" required maxlength="100" />
              </div>

              <div class="field">
                <label class="field__label" for="member2_roll">Member 2 Roll Number *</label>
                <input id="member2_roll" name="member2_roll" required maxlength="40" />
              </div>

              <div class="field field--full">
                <label class="field__label" for="member2_college">Member 2 College Name *</label>
                <input
                  id="member2_college"
                  name="member2_college"
                  required
                  maxlength="140"
                  placeholder="May be a different college"
                />
              </div>

              <div class="field">
                <label class="field__label" for="member2_department">Member 2 Department *</label>
                <input id="member2_department" name="member2_department" required maxlength="80" />
              </div>

              <div class="field">
                <label class="field__label" for="member2_year">Member 2 Year of Study *</label>
                <select id="member2_year" name="member2_year" required>
                  <option value="">Select year</option>
                  <option>I Year</option>
                  <option>II Year</option>
                  <option>III Year</option>
                  <option>IV Year</option>
                </select>
              </div>

              <div class="field">
                <label class="field__label" for="member2_mobile">Member 2 Mobile Number</label>
                <input
                  id="member2_mobile"
                  name="member2_mobile"
                  inputmode="numeric"
                  pattern="[6-9][0-9]{9}"
                  maxlength="10"
                  placeholder="Optional 10-digit number"
                />
              </div>

              <h3 class="form-divider">Payment &amp; Screenshot</h3>

              <div class="pay-mode-switch">
                <label class="pay-mode-card is-selected" id="modePaidLabel">
                  <input type="radio" name="pay_mode" value="paid" checked />
                  <div>
                    <strong>Paid Now · Attach / Paste Screenshot</strong>
                    <span class="field__hint" style="display:block">I have paid ₹400 and have my UTR + screenshot ready.</span>
                  </div>
                </label>
                <label class="pay-mode-card" id="modeUnpaidLabel">
                  <input type="radio" name="pay_mode" value="later" />
                  <div>
                    <strong>Register Now · Pay Later (Not Paid Yet)</strong>
                    <span class="field__hint" style="display:block">Save team entry now and pay ₹400 before 22 Jan 2027.</span>
                  </div>
                </label>
              </div>

              <div id="paidFieldsWrap" class="field--full form-grid" style="padding: 0;">
                <div class="field field--full">
                  <label class="field__label" for="utr">UPI Transaction ID / UTR *</label>
                  <input id="utr" name="utr" required maxlength="100" placeholder="Enter transaction ID / UTR" />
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
                <input type="checkbox" name="paid" required />
                <span id="declarationText">
                  I confirm that the team details submitted above are accurate and understand that payment
                  remains pending until verified by the organizers.
                </span>
              </label>

              <div class="field field--full">
                <button class="btn btn--primary btn--lg" type="submit" id="submitBtn" style="width: 100%;">
                  Submit Team Registration ↗
                </button>
                <div id="formMsg" class="form-status" role="status"></div>
              </div>
            </div>
          </form>

          <div id="successCard" class="form-panel hidden" style="margin-top: 22px;"></div>
        </div>
      </section>

      <!-- ACT 09 COORDINATORS -->
      <section class="section section--surface" id="coordinators">
        <div class="chapter-watermark" data-parallax="0.16" aria-hidden="true">09</div>
        <div class="container">
          <div class="section-header" data-reveal>
            <div class="section-index">
              <span class="section-index__num">ACT 09</span>
              <span class="section-index__tag">Command Desk</span>
            </div>
            <div>
              <h2 class="section-title">Faculty <em>coordinators</em>.</h2>
              <p class="section-lead">
                Reach out to the Department of Computer Science &amp; Engineering faculty coordinators for
                Paper Presentation queries or event-day assistance.
              </p>
            </div>
          </div>

          <div class="card" data-reveal style="max-width: 680px;">
            <div class="card__tag">Paper Presentation · Department of CSE</div>
            <h3 class="card__title">Faculty coordinators</h3>
            <div>
              ${FACULTY_COORDINATORS.map(
                ([name, phone]) => `
                <div class="coord-row">
                  <div>
                    <strong>${name}</strong>
                    <span class="coord-row__role">Assistant Professor · CSE</span>
                  </div>
                  <a class="coord-row__phone" href="tel:${phone}">${phone}</a>
                </div>`
              ).join('')}
            </div>
          </div>

          <div class="card" data-reveal style="margin-top: 22px;">
            <div class="card__tag">Official Desk</div>
            <h3 class="card__title">Paper submission &amp; enquiries</h3>
            <p class="metric-cell__desc">
              Email:
              <a href="mailto:${MAIL}" style="color: var(--accent); font-weight: 700; text-decoration: underline;">${MAIL}</a>
              &nbsp;·&nbsp; Event Date: <strong>29 January 2027</strong> &nbsp;·&nbsp; Venue: <strong>NNRG College Seminar Hall</strong>
            </p>
          </div>
        </div>
      </section>
    </main>

    ${footerHTML()}
  `;
}

function bindPaperUI() {
  document.getElementById('replayIntroBtn')?.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    mountLoadingGate();
  });

  document.getElementById('navSoundBtn')?.addEventListener('click', () => {
    toggleSound();
    playChime('click');
  });

  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  menuToggle?.addEventListener('click', () => {
    const open = mobileDrawer.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  mobileDrawer?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mobileDrawer.classList.remove('is-open');
      menuToggle?.setAttribute('aria-expanded', 'false');
    });
  });

  document.getElementById('copyUpiBtn')?.addEventListener('click', (e) => {
    playChime('click');
    const btn = e.currentTarget;
    const orig = btn.textContent;
    const finish = () => {
      btn.textContent = 'Copied ✓';
      setTimeout(() => {
        btn.textContent = orig;
      }, 1600);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(UPI_ID).then(finish).catch(() => fallbackCopy(UPI_ID, finish));
    } else {
      fallbackCopy(UPI_ID, finish);
    }
  });

  const regForm = document.getElementById('regForm');
  const formMsg = document.getElementById('formMsg');
  const submitBtn = document.getElementById('submitBtn');
  const successCard = document.getElementById('successCard');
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
    statusEl: formMsg,
  });
  cleanupPaste = () => pasteCtrl.destroy();

  let isPaidMode = true;
  regForm?.querySelectorAll('input[name="pay_mode"]').forEach((radio) => {
    radio.addEventListener('change', () => {
      isPaidMode = radio.value === 'paid';
      modePaidLabel?.classList.toggle('is-selected', isPaidMode);
      modeUnpaidLabel?.classList.toggle('is-selected', !isPaidMode);
      paidFieldsWrap?.classList.toggle('hidden', !isPaidMode);
      if (utrInput) utrInput.required = isPaidMode;
    });
  });

  regForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    formMsg.classList.remove('form-status--err');

    const fd = new FormData(regForm);
    const leaderMobile = String(fd.get('leader_mobile') || '').trim();
    if (!/^[6-9]\d{9}$/.test(leaderMobile)) {
      formMsg.classList.add('form-status--err');
      formMsg.textContent = 'Enter a valid 10-digit leader mobile number.';
      return;
    }

    const basePayload = {
      event_slug: 'paper-presentation',
      event_name: 'Paper Presentation',
      college: String(fd.get('college') || '').trim(),
      team_name: String(fd.get('team_name') || '').trim(),
      leader_name: String(fd.get('leader_name') || '').trim(),
      leader_roll: String(fd.get('leader_roll') || '').trim(),
      leader_department: String(fd.get('leader_department') || '').trim(),
      leader_year: String(fd.get('leader_year') || ''),
      leader_mobile: leaderMobile,
      leader_email: String(fd.get('leader_email') || '').trim(),
      member2_name: String(fd.get('member2_name') || '').trim(),
      member2_roll: String(fd.get('member2_roll') || '').trim(),
      member2_college: String(fd.get('member2_college') || '').trim(),
      member2_department: String(fd.get('member2_department') || '').trim(),
      member2_year: String(fd.get('member2_year') || ''),
      member2_mobile: String(fd.get('member2_mobile') || '').trim() || null,
    };

    if (!isPaidMode) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving…';
      try {
        const saved = await saveLocalRegistration({
          ...basePayload,
          utr: '',
          proof_path: null,
          proof_data_url: '',
          payment_status: 'Not Paid Yet',
        });
        playChime('start');
        regForm.classList.add('hidden');
        successCard.classList.remove('hidden');
        successCard.innerHTML = `
          <div class="card__tag">Registered · Payment Pending</div>
          <h3 class="section-title" style="font-size: 30px;">Team Registered Successfully!</h3>
          <div class="card__big">${esc(saved.registration_id)}</div>
          <p><strong>Team:</strong> ${esc(basePayload.team_name)}</p>
          <p><strong>Payment Status:</strong> Not Paid Yet</p>
          <div class="notice">
            Please complete ₹400 payment before 22 January 2027 and share your payment screenshot with the coordinators.
          </div>
          <button type="button" class="btn btn--primary" style="margin-top: 18px;" onclick="window.print()">
            Print Confirmation
          </button>
        `;
        successCard.scrollIntoView({ behavior: 'smooth' });
      } catch (err) {
        formMsg.classList.add('form-status--err');
        formMsg.textContent = err?.message || 'Could not save registration.';
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Team Registration ↗';
      }
      return;
    }

    const file = pasteCtrl.getFile();
    if (!file || file.size > 5 * 1024 * 1024) {
      formMsg.classList.add('form-status--err');
      formMsg.textContent = 'Please paste (Ctrl+V) or upload your payment screenshot (max 5 MB).';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting…';
    formMsg.textContent = 'Uploading payment proof securely…';

    try {
      const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const proofPath = `${crypto.randomUUID()}.${ext}`;

      const uploadRes = await supabase.storage
        .from('payment-proofs')
        .upload(proofPath, file, { upsert: false, contentType: file.type });

      if (uploadRes.error) throw uploadRes.error;

      const supaPayload = {
        college: basePayload.college,
        team_name: basePayload.team_name,
        leader_name: basePayload.leader_name,
        leader_roll: basePayload.leader_roll,
        leader_department: basePayload.leader_department,
        leader_year: basePayload.leader_year,
        leader_mobile: basePayload.leader_mobile,
        leader_email: basePayload.leader_email,
        member2_name: basePayload.member2_name,
        member2_roll: basePayload.member2_roll,
        member2_college: basePayload.member2_college,
        member2_department: basePayload.member2_department,
        member2_year: basePayload.member2_year,
        member2_mobile: basePayload.member2_mobile,
        utr: String(fd.get('utr') || '').trim(),
        proof_path: proofPath,
      };

      const { data, error } = await supabase.rpc('submit_paper_registration', {
        registration: supaPayload,
      });

      if (error) throw error;

      const regId = Array.isArray(data) ? data[0]?.registration_id : data?.registration_id;
      await saveLocalRegistration({
        ...basePayload,
        registration_id: regId || undefined,
        utr: supaPayload.utr,
        proof_path: proofPath,
        proof_data_url: pasteCtrl.getDataUrl(),
        payment_status: 'Pending Verification',
      });

      playChime('start');
      regForm.classList.add('hidden');
      successCard.classList.remove('hidden');
      successCard.innerHTML = `
        <div class="card__tag">Submission Received</div>
        <h3 class="section-title" style="font-size: 30px;">Registration Submitted Successfully!</h3>
        <div class="card__big">${esc(regId || 'Submitted')}</div>
        <p><strong>Team:</strong> ${esc(supaPayload.team_name)}</p>
        <p><strong>Payment Status:</strong> Pending Verification</p>
        <div class="notice">
          Save your registration ID. The organizers will verify your payment manually.
        </div>
        <button type="button" class="btn btn--primary" style="margin-top: 18px;" onclick="window.print()">
          Print Confirmation
        </button>
      `;
      successCard.scrollIntoView({ behavior: 'smooth' });
    } catch (err) {
      formMsg.classList.add('form-status--err');
      formMsg.textContent = err?.message || 'Submission failed. Please retry or contact the organizers.';
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Team Registration ↗';
    }
  });
}

function fallbackCopy(text, cb) {
  const input = document.createElement('input');
  input.value = text;
  document.body.appendChild(input);
  input.select();
  try {
    document.execCommand('copy');
  } catch {
    // ignore
  }
  input.remove();
  cb();
}

function route() {
  cleanupScroll();
  cleanupNav();
  cleanupPaste();
  cleanupHero();
  cleanupCursor();

  const hash = location.hash.slice(1);
  if (hash === 'admin') {
    app.innerHTML = renderAdminShell({
      mastheadHTML: mastheadHTML(),
      footerHTML: footerHTML(),
      subtitle: 'Paper Presentation Administrator Dashboard',
    });
    document.title = 'Admin Login | TECH SAMPRATHI 2K27 Paper Presentation';
    window.scrollTo(0, 0);
    mountAdminPage({ supabase, showEventFilter: false });
    cleanupScroll = initScrollSystem();
    cleanupCursor = initCustomCursor();
    return;
  }

  app.innerHTML = renderPaperSite();
  document.title = 'TECH SAMPRATHI 2K27 | Paper Presentation – NNRG CSE';
  bindPaperUI();
  cleanupHero = mountHeroScene(document.getElementById('heroWebgl'), { variant: 'paper' });
  cleanupScroll = initScrollSystem();
  cleanupCursor = initCustomCursor();
  cleanupNav = initActiveNav(CHAPTERS.map(([id]) => id));

  if (hash && document.getElementById(hash)) {
    setTimeout(() => smoothScrollTo(hash), 60);
  }
}

mountLoadingGate({
  edition: 'MONOGRAPH // PAPER PRESENTATION',
  onEnter: () => {
    const hash = location.hash.slice(1);
    if (hash && hash !== 'admin' && hash !== 'top') {
      smoothScrollTo(hash);
    }
  },
});

window.addEventListener('hashchange', () => {
  const hash = location.hash.slice(1);
  if (hash === 'admin' || location.hash === '#top') {
    triggerRouteCurtain(hash === 'admin' ? 'Admin Console' : 'Paper Presentation', route);
  } else {
    route();
  }
});
route();
