// Local API + localStorage persistence + Admin session manager (with optional Supabase auth support)

const LS_KEY = 'ts2k27_registrations_v1';
const ADMIN_TOKEN_KEY = 'ts2k27_admin_token';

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

export async function saveLocalRegistration(payload) {
  // Always try local Vite middleware first (persists to disk across browsers/tabs)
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
  const prefix = payload.event_slug === 'paper-presentation' ? 'TS27-PP' : 'TS27-EV';
  const saved = {
    id: crypto.randomUUID(),
    registration_id: payload.registration_id || `${prefix}-${String(rows.length + 1).padStart(4, '0')}`,
    created_at: new Date().toISOString(),
    verified_at: null,
    ...payload,
  };
  rows.unshift(saved);
  writeLocalStore(rows);
  return saved;
}

export async function adminSignIn(email, password, supabase = null) {
  // 1) Try local Vite admin endpoint first
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) {
      const data = await res.json();
      setAdminToken(data.token);
      return { mode: 'local', email: data.email };
    }
    if (res.status === 401 && !supabase) {
      const err = await res.json();
      throw new Error(err.error || 'Invalid administrator credentials.');
    }
  } catch (err) {
    if (!supabase && err.message && !err.message.includes('fetch')) throw err;
  }

  // 2) Try Supabase Auth (for paper-presentation or production)
  if (supabase) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return { mode: 'supabase', email: data.user?.email || email };
  }

  throw new Error('Administrator sign-in failed.');
}

export async function adminSignOut(supabase = null) {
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

  // 1) Supabase rows (if signed in)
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

  // 2) Local Vite API rows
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

  // 3) Browser localStorage fallback
  for (const r of readLocalStore()) {
    if (!seenIds.has(r.registration_id)) {
      combined.push({ ...r, _source: 'local' });
      if (r.registration_id) seenIds.add(r.registration_id);
    }
  }

  combined.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  return combined;
}

export async function updateRegistrationStatus(row, newStatus, supabase = null) {
  if (row._source === 'supabase' && supabase) {
    const { error } = await supabase
      .from('paper_registrations')
      .update({
        payment_status: newStatus,
        verified_at: newStatus === 'Verified' ? new Date().toISOString() : null,
      })
      .eq('id', row.id);
    if (error) throw error;
    return;
  }

  const token = getAdminToken();
  if (row._source === 'api' && token) {
    const res = await fetch(`/api/registrations/${encodeURIComponent(row.id)}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-token': token,
      },
      body: JSON.stringify({ payment_status: newStatus }),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update status');
    }
  }

  const localRows = readLocalStore();
  const idx = localRows.findIndex((r) => String(r.id) === String(row.id) || r.registration_id === row.registration_id);
  if (idx !== -1) {
    localRows[idx].payment_status = newStatus;
    localRows[idx].verified_at = newStatus === 'Verified' ? new Date().toISOString() : null;
    writeLocalStore(localRows);
  }
}

export async function removeRegistration(row, supabase = null) {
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
