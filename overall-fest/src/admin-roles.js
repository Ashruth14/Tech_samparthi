// Role-Based Access Control (RBAC) for TECH SAMPRATHI 2K27 Admin Console
// 1 Head Admin (sees all 8 events + global fraud + revenue)
// 8 Event Coordinators (strictly isolated to their own assigned event)
//
// NOTE: Replace the placeholder coordinator emails below with your 8 real
// Firebase Auth emails whenever you share them. Passwords are NEVER stored here.

export const HEAD_ADMIN_EMAILS = [
  'strawberry106@gmail.com',
  'admin@nnrg.edu.in',
];

export const COORDINATOR_EMAIL_MAP = {
  'paper@nnrg.edu.in': 'paper-presentation',
  'prochamps@nnrg.edu.in': 'pro-champs',
  'appexpo@nnrg.edu.in': 'app-expo',
  'mindfreak@nnrg.edu.in': 'mind-freak',
  'esports@nnrg.edu.in': 'esports',
  'technova@nnrg.edu.in': 'technova',
  'techtrio@nnrg.edu.in': 'tech-trio',
  'cluetron@nnrg.edu.in': 'cluetron',
};

export const EVENT_SLUG_LABELS = {
  'paper-presentation': 'Paper Presentation',
  'pro-champs': 'Pro Champs',
  'app-expo': 'App Expo',
  'mind-freak': 'Mind Freak',
  esports: 'Esports',
  technova: 'Technova',
  'tech-trio': 'Tech Trio',
  cluetron: 'Cluetron',
};

export function resolveAdminRole(email = '') {
  const clean = String(email || '').trim().toLowerCase();
  if (!clean) {
    return { role: 'head', email: '', eventSlug: null, eventName: 'All Events', label: 'Head Administrator' };
  }
  if (HEAD_ADMIN_EMAILS.includes(clean)) {
    return { role: 'head', email: clean, eventSlug: null, eventName: 'All Events', label: 'Head Administrator' };
  }
  const eventSlug = COORDINATOR_EMAIL_MAP[clean];
  if (eventSlug) {
    return {
      role: 'coordinator',
      email: clean,
      eventSlug,
      eventName: EVENT_SLUG_LABELS[eventSlug] || eventSlug,
      label: `Coordinator · ${EVENT_SLUG_LABELS[eventSlug] || eventSlug}`,
    };
  }
  // Any other authenticated Firebase admin defaults to Head Administrator
  // until restricted explicitly in COORDINATOR_EMAIL_MAP.
  return { role: 'head', email: clean, eventSlug: null, eventName: 'All Events', label: 'Head Administrator' };
}

export function rowMatchesEvent(row, eventSlug) {
  if (!eventSlug) return true;
  if (row.event_slug && row.event_slug === eventSlug) return true;
  const label = (EVENT_SLUG_LABELS[eventSlug] || '').toLowerCase();
  return label && String(row.event_name || '').trim().toLowerCase() === label;
}
