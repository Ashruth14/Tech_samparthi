// Bespoke bold monoline SVG emblems for each of the 8 TECH SAMPRATHI 2K27 arenas

export const EVENT_ICONS = {
  'paper-presentation': `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M14 2H6v20h12V6l-4-4z"/><path d="M14 2v4h4"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/></svg>`,
  'pro-champs': `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><polyline points="7 8 3 12 7 16"/><polyline points="17 8 21 12 17 16"/><line x1="14" y1="5" x2="10" y2="19"/></svg>`,
  'app-expo': `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><rect x="6" y="2" width="12" height="20" rx="2"/><line x1="10" y1="18" x2="14" y2="18"/><line x1="9" y1="7" x2="15" y2="7"/><line x1="9" y1="11" x2="13" y2="11"/></svg>`,
  'mind-freak': `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>`,
  esports: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><rect x="2" y="7" width="20" height="11" rx="3"/><line x1="7" y1="10" x2="7" y2="15"/><line x1="4.5" y1="12.5" x2="9.5" y2="12.5"/><circle cx="16.5" cy="11.5" r="0.8" fill="currentColor"/><circle cx="18.5" cy="13.5" r="0.8" fill="currentColor"/></svg>`,
  technova: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M12 2l2.6 6.8L22 12l-7.4 3.2L12 22l-2.6-6.8L2 12l7.4-3.2L12 2z"/></svg>`,
  'tech-trio': `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><circle cx="12" cy="5" r="2.5"/><circle cx="5.5" cy="17.5" r="2.5"/><circle cx="18.5" cy="17.5" r="2.5"/><line x1="10.8" y1="7.2" x2="6.8" y2="15.2"/><line x1="13.2" y1="7.2" x2="17.2" y2="15.2"/><line x1="8" y1="17.5" x2="16" y2="17.5"/></svg>`,
  cluetron: `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="21" y1="21" x2="16.2" y2="16.2"/><circle cx="11" cy="11" r="2" fill="currentColor"/></svg>`,
};

export function getEventIcon(slug) {
  return EVENT_ICONS[slug] || EVENT_ICONS.technova;
}
