// Hybrid API: Firebase (Firestore + Auth + Storage) when VITE_FIREBASE_* env vars are set,
// with seamless automatic fallback to local Vite middleware + localStorage for dev previews.

import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  setDoc,
  onSnapshot,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  where,
  limit,
} from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
} from 'firebase/auth';
import {
  ref,
  uploadString,
  getDownloadURL,
  deleteObject,
} from 'firebase/storage';
import { isFirebaseConfigured, db, auth, storage } from './firebase.js';

const LS_KEY = 'ts2k27_registrations_v1';
const ADMIN_TOKEN_KEY = 'ts2k27_admin_token';
const ADMIN_EMAIL_KEY = 'ts2k27_admin_email';
const ANNOUNCEMENT_LS_KEY = 'ts2k27_announcement_v1';

export function getCurrentAdminEmail() {
  if (isFirebaseConfigured && auth?.currentUser?.email) {
    return auth.currentUser.email;
  }
  try {
    return sessionStorage.getItem(ADMIN_EMAIL_KEY) || '';
  } catch {
    return '';
  }
}

function readLocalStore() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeLocalStore(rows) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(rows));
  } catch {
    // ignore storage quota errors
  }
}

export function getAdminToken() {
  return sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setAdminToken(token) {
  if (token) sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
  else sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

function makeRegistrationId(payload) {
  const prefix = payload.event_slug === 'paper-presentation' ? 'TS27-PP' : 'TS27-EV';
  const rand = Math.floor(1000 + Math.random() * 9000);
  const tail = String(Date.now()).slice(-3);
  return payload.registration_id || `${prefix}-${rand}${tail}`;
}

async function computeProofHash(str) {
  if (!str) return '';
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${str.length}-${(h2 >>> 0).toString(16)}${(h1 >>> 0).toString(16)}`;
}

// Wait briefly for Firebase Auth to restore persisted session on reload
// Includes a 2.5s safety timeout so restricted mobile/in-app browsers never hang on "Checking session…"
function waitForFirebaseUser() {
  return new Promise((resolve) => {
    if (!auth) return resolve(null);
    if (auth.currentUser) return resolve(auth.currentUser);
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(auth.currentUser || null);
      }
    }, 2500);
    const unsub = onAuthStateChanged(
      auth,
      (user) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          unsub();
          resolve(user);
        }
      },
      () => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(null);
        }
      }
    );
  });
}

export async function saveLocalRegistration(payload) {
  // 1) Firebase Firestore (+ Storage for payment proof) when configured
  if (isFirebaseConfigured && db) {
    const regId = makeRegistrationId(payload);
    let proof_path = '';
    let proof_url = '';
    let proof_data_url = payload.proof_data_url || '';
    const proof_hash = proof_data_url ? await computeProofHash(proof_data_url) : '';

    // Upload screenshot to Firebase Storage when available
    if (proof_data_url && storage) {
      try {
        const ext = proof_data_url.startsWith('data:application/pdf') ? 'pdf' : 'png';
        proof_path = `payment-proofs/${regId}.${ext}`;
        const storageRef = ref(storage, proof_path);
        await uploadString(storageRef, proof_data_url, 'data_url');
        proof_url = await getDownloadURL(storageRef);
        // Keep proof_hash for duplicate detection, drop huge base64 from Firestore doc
        proof_data_url = '';
      } catch (err) {
        console.warn('Firebase Storage upload skipped; falling back to inline data URL.', err);
        // Firestore doc limit safety (~1MB max); keep data URL only if compact
        if (proof_data_url.length > 750000) proof_data_url = '';
      }
    }

    const docData = {
      ...payload,
      registration_id: regId,
      proof_path,
      proof_url,
      proof_data_url,
      proof_hash,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      verified_at: null,
    };

    const refDoc = await addDoc(collection(db, 'registrations'), docData);

    // Best-effort public-safe lookup index for student "Check My Registration"
    try {
      await setDoc(doc(db, 'status_lookup', regId), {
        registration_id: regId,
        event_slug: docData.event_slug || '',
        event_name: docData.event_name || '',
        team_name: docData.team_name || '',
        leader_name: docData.leader_name || '',
        leader_mobile: String(docData.leader_mobile || '').replace(/\D+/g, ''),
        payment_status: docData.payment_status || 'Cash',
        rejection_reason: '',
        checked_in: false,
        created_at: docData.created_at,
        updated_at: docData.updated_at,
      });
    } catch {
      // Rules may not yet permit status_lookup writes; registration itself succeeded.
    }

    // Mirror lightweight copy in localStorage so the student's own browser can always look it up
    const localRows = readLocalStore();
    localRows.unshift({
      id: refDoc.id,
      registration_id: regId,
      event_slug: docData.event_slug,
      event_name: docData.event_name,
      team_name: docData.team_name,
      leader_name: docData.leader_name,
      leader_mobile: docData.leader_mobile,
      college: docData.college,
      payment_status: docData.payment_status,
      checked_in: false,
      created_at: docData.created_at,
      updated_at: docData.updated_at,
      _source: 'firebase',
    });
    writeLocalStore(localRows.slice(0, 200));

    return { id: refDoc.id, ...docData, _source: 'firebase' };
  }

  // 2) Local Vite middleware fallback (dev mode)
  try {
    const res = await fetch('/api/registrations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const saved = await res.json();
      const rows = readLocalStore();
      rows.unshift(saved);
      writeLocalStore(rows.slice(0, 200));
      return saved;
    }
  } catch {
    // static deployment fallback
  }

  const rows = readLocalStore();
  const saved = {
    id: crypto.randomUUID(),
    registration_id: makeRegistrationId(payload),
    created_at: new Date().toISOString(),
    verified_at: null,
    ...payload,
  };
  rows.unshift(saved);
  writeLocalStore(rows);
  return saved;
}

export async function adminSignIn(email, password, supabase = null) {
  // 1) Firebase Authentication when configured
  if (isFirebaseConfigured && auth) {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const em = cred.user?.email || email;
    try { sessionStorage.setItem(ADMIN_EMAIL_KEY, em); } catch { /* ignore private mode */ }
    return { mode: 'firebase', email: em };
  }

  // 2) Local Vite admin endpoint fallback
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const data = await res.json();
      setAdminToken(data.token);
      sessionStorage.setItem(ADMIN_EMAIL_KEY, data.email || email);
      return { mode: 'local', email: data.email || email };
    }
    if (res.status === 401 && !supabase) {
      const err = await res.json();
      throw new Error(err.error || 'Invalid administrator credentials.');
    }
  } catch (err) {
    if (!supabase && err.message && !err.message.includes('fetch')) throw err;
  }

  // 3) Optional Supabase Auth fallback
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { mode: 'supabase', email: data.user?.email || email };
  }

  throw new Error('Administrator sign-in failed.');
}

export async function adminSignOut(supabase = null) {
  sessionStorage.removeItem(ADMIN_EMAIL_KEY);
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
  const token = getAdminToken();
  if (token) {
    try {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { 'x-admin-token': token },
      });
    } catch {
      // ignore
    }
    setAdminToken('');
  }
  if (supabase) {
    await supabase.auth.signOut();
  }
}

export async function hasAdminSession(supabase = null) {
  if (isFirebaseConfigured && auth) {
    const user = await waitForFirebaseUser();
    if (user) return true;
  }
  if (getAdminToken()) return true;
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data?.session) return true;
  }
  return false;
}

export async function fetchAllRegistrations(supabase = null) {
  const combined = [];
  const seenIds = new Set();

  // 1) Firebase Firestore rows (when configured & signed in)
  // Fetch full collection and sort client-side so docs missing created_at are never dropped.
  if (isFirebaseConfigured && db && auth) {
    const user = await waitForFirebaseUser();
    if (user) {
      const snap = await getDocs(collection(db, 'registrations'));
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        combined.push({ id: docSnap.id, ...data, _source: 'firebase' });
        if (data.registration_id) seenIds.add(data.registration_id);
      });
      combined.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      return combined;
    }
  }

  // 2) Supabase rows (if signed in)
  if (supabase) {
    const { data: sess } = await supabase.auth.getSession();
    if (sess?.session) {
      const { data, error } = await supabase
        .from('paper_registrations')
        .select('*')
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        for (const r of data) {
          combined.push({ ...r, event_name: 'Paper Presentation', _source: 'supabase' });
          if (r.registration_id) seenIds.add(r.registration_id);
        }
      }
    }
  }

  // 3) Local Vite API rows
  const token = getAdminToken();
  if (token) {
    try {
      const res = await fetch('/api/registrations', {
        headers: { 'x-admin-token': token },
      });
      if (res.ok) {
        const data = await res.json();
        for (const r of data.rows || []) {
          if (!seenIds.has(r.registration_id)) {
            combined.push({ ...r, _source: 'api' });
            if (r.registration_id) seenIds.add(r.registration_id);
          }
        }
      } else if (res.status === 401) {
        setAdminToken('');
      }
    } catch {
      // static mode fallback
    }
  }

  // 4) Browser localStorage fallback
  for (const r of readLocalStore()) {
    if (!seenIds.has(r.registration_id)) {
      combined.push({ ...r, _source: 'local' });
      if (r.registration_id) seenIds.add(r.registration_id);
    }
  }

  combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return combined;
}

export function subscribeRegistrations(onUpdate) {
  if (!isFirebaseConfigured || !db || !auth?.currentUser) return () => {};
  return onSnapshot(
    collection(db, 'registrations'),
    (snap) => {
      const list = [];
      snap.forEach((docSnap) => {
        list.push({ id: docSnap.id, ...docSnap.data(), _source: 'firebase' });
      });
      list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      onUpdate(list);
    },
    (err) => {
      console.warn('Firestore live listener error:', err);
    }
  );
}

export async function updateRegistrationFields(row, patch, supabase = null) {
  const stamped = { ...patch, updated_at: new Date().toISOString() };
  if (row._source === 'firebase' && db) {
    await updateDoc(doc(db, 'registrations', String(row.id)), stamped);
    if (row.registration_id) {
      try {
        const lookupPatch = {};
        if ('payment_status' in stamped) lookupPatch.payment_status = stamped.payment_status;
        if ('rejection_reason' in stamped) lookupPatch.rejection_reason = stamped.rejection_reason;
        if ('checked_in' in stamped) lookupPatch.checked_in = stamped.checked_in;
        lookupPatch.updated_at = stamped.updated_at;
        await setDoc(doc(db, 'status_lookup', String(row.registration_id)), lookupPatch, { merge: true });
      } catch {
        // ignore if status_lookup rules aren't configured yet
      }
    }
    return;
  }
  if (row._source === 'supabase' && supabase) {
    const { error } = await supabase.from('paper_registrations').update(stamped).eq('id', row.id);
    if (error) throw error;
    return;
  }
  const token = getAdminToken();
  if (row._source === 'api' && token && patch.payment_status) {
    await fetch(`/api/registrations/${encodeURIComponent(row.id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'x-admin-token': token },
      body: JSON.stringify(stamped),
    });
  }
  const localRows = readLocalStore();
  const idx = localRows.findIndex((r) => String(r.id) === String(row.id) || r.registration_id === row.registration_id);
  if (idx !== -1) {
    localRows[idx] = { ...localRows[idx], ...stamped };
    writeLocalStore(localRows);
  }
}

export async function updateRegistrationStatus(row, newStatus, supabase = null) {
  return updateRegistrationFields(
    row,
    {
      payment_status: newStatus,
      payment_method: newStatus === 'Cash' ? 'Cash' : newStatus === 'UPI' ? 'UPI' : row.payment_method || newStatus,
      verified_at: newStatus === 'UPI' ? new Date().toISOString() : null,
    },
    supabase
  );
}

export async function removeRegistration(row, supabase = null) {
  if (row._source === 'firebase' && db) {
    await deleteDoc(doc(db, 'registrations', String(row.id)));
    if (row.proof_path && storage) {
      try {
        await deleteObject(ref(storage, row.proof_path));
      } catch {
        // ignore missing storage object
      }
    }
    return;
  }

  if (row._source === 'supabase' && supabase) {
    const { error } = await supabase.from('paper_registrations').delete().eq('id', row.id);
    if (error) throw error;
    return;
  }

  const token = getAdminToken();
  if (row._source === 'api' && token) {
    await fetch(`/api/registrations/${encodeURIComponent(row.id)}`, {
      method: 'DELETE',
      headers: { 'x-admin-token': token },
    });
  }

  const localRows = readLocalStore().filter(
    (r) => String(r.id) !== String(row.id) && r.registration_id !== row.registration_id
  );
  writeLocalStore(localRows);
}

// ---------- Feature 2: Student Registration Lookup ----------
export async function lookupRegistration(rawQuery) {
  const q = String(rawQuery || '').trim();
  if (!q) return { matches: [], source: 'empty' };
  const qUpper = q.toUpperCase();
  const qDigits = q.replace(/\D+/g, '');

  const matches = [];
  const seen = new Set();

  if (isFirebaseConfigured && db) {
    try {
      // Exact Reg ID lookup
      const snap = await getDoc(doc(db, 'status_lookup', qUpper));
      if (snap.exists()) {
        const d = snap.data();
        matches.push({ id: snap.id, ...d, _source: 'firebase' });
        seen.add(String(d.registration_id || snap.id));
      }
      // Mobile number lookup (if user entered >= 10 digits)
      if (!matches.length && qDigits.length >= 10) {
        const mq = query(
          collection(db, 'status_lookup'),
          where('leader_mobile', '==', qDigits),
          limit(5)
        );
        const mSnap = await getDocs(mq);
        mSnap.forEach((docSnap) => {
          const d = docSnap.data();
          const key = String(d.registration_id || docSnap.id);
          if (!seen.has(key)) {
            matches.push({ id: docSnap.id, ...d, _source: 'firebase' });
            seen.add(key);
          }
        });
      }
      if (matches.length) return { matches, source: 'firebase' };
    } catch {
      // status_lookup rules may not be published yet; gracefully fall back to localStorage
    }
  }

  for (const r of readLocalStore()) {
    const rid = String(r.registration_id || '').toUpperCase();
    const mob = String(r.leader_mobile || '').replace(/\D+/g, '');
    if (rid === qUpper || (qDigits.length >= 6 && mob.endsWith(qDigits))) {
      if (!seen.has(rid || r.id)) {
        matches.push({ ...r, _source: 'local' });
        seen.add(rid || r.id);
      }
    }
  }

  return { matches, source: 'local' };
}

// ---------- Feature 9: Live Announcement Banner ----------
function readLocalAnnouncement() {
  try {
    return JSON.parse(localStorage.getItem(ANNOUNCEMENT_LS_KEY) || '{"enabled":false,"text":""}');
  } catch {
    return { enabled: false, text: '' };
  }
}

export async function fetchAnnouncement() {
  if (isFirebaseConfigured && db) {
    try {
      const snap = await getDoc(doc(db, 'settings', 'announcement'));
      if (snap.exists()) return snap.data();
    } catch {
      // fallback silently if rules not yet published
    }
  }
  return readLocalAnnouncement();
}

export function subscribeAnnouncement(onChange) {
  if (isFirebaseConfigured && db) {
    try {
      return onSnapshot(
        doc(db, 'settings', 'announcement'),
        (snap) => {
          if (snap.exists()) onChange(snap.data());
          else onChange(readLocalAnnouncement());
        },
        () => {
          onChange(readLocalAnnouncement());
        }
      );
    } catch {
      onChange(readLocalAnnouncement());
      return () => {};
    }
  }
  onChange(readLocalAnnouncement());
  return () => {};
}

export async function saveAnnouncement({ enabled, text, updated_by = '' }) {
  const payload = {
    enabled: Boolean(enabled),
    text: String(text || '').trim(),
    updated_at: new Date().toISOString(),
    updated_by: String(updated_by || ''),
  };
  localStorage.setItem(ANNOUNCEMENT_LS_KEY, JSON.stringify(payload));
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, 'settings', 'announcement'), payload, { merge: true });
    return { ...payload, _source: 'firebase' };
  }
  return { ...payload, _source: 'local' };
}
