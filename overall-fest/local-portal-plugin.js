import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

function loadEnvLocal(root) {
  const envPath = path.join(root, '.env.local');
  const out = {};
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) out[m[1]] = m[2];
    }
  }
  return out;
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 15 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

export function localPortalPlugin() {
  const tokens = new Set();

  return {
    name: 'tech-samprathi-local-portal',
    configureServer(server) {
      const root = server.config.root;
      const dataDir = path.join(root, '.local-data');
      const dataFile = path.join(dataDir, 'registrations.json');

      const readRows = () => {
        if (!fs.existsSync(dataFile)) return [];
        try {
          return JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        } catch {
          return [];
        }
      };

      const writeRows = (rows) => {
        fs.mkdirSync(dataDir, { recursive: true });
        fs.writeFileSync(dataFile, JSON.stringify(rows, null, 2));
      };

      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0];
        if (!url.startsWith('/api/')) return next();

        const send = (status, data) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(data));
        };

        try {
          if (url === '/api/admin/login' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const env = loadEnvLocal(root);
            const validEmail = (env.ADMIN_EMAIL || 'admin@nnrg.edu.in').toLowerCase();
            const validPass = env.ADMIN_PASSWORD || 'nnrg-admin-2k27';

            if (
              String(body.email || '').trim().toLowerCase() === validEmail &&
              String(body.password || '') === validPass
            ) {
              const token = crypto.randomUUID();
              tokens.add(token);
              return send(200, { token, email: validEmail });
            }
            return send(401, { error: 'Invalid administrator email or password.' });
          }

          if (url === '/api/admin/logout' && req.method === 'POST') {
            const token = req.headers['x-admin-token'];
            if (token) tokens.delete(String(token));
            return send(200, { ok: true });
          }

          if (url === '/api/registrations' && req.method === 'POST') {
            const body = await readJsonBody(req);
            const rows = readRows();
            const prefix = body.event_slug === 'paper-presentation' ? 'TS27-PP' : 'TS27-EV';
            const seq = String(rows.length + 1).padStart(4, '0');
            const record = {
              id: crypto.randomUUID(),
              registration_id: body.registration_id || `${prefix}-${seq}`,
              created_at: new Date().toISOString(),
              verified_at: null,
              ...body,
            };
            rows.unshift(record);
            writeRows(rows);
            return send(201, record);
          }

          // Admin-only routes below
          const token = String(req.headers['x-admin-token'] || '');
          if (!tokens.has(token)) {
            return send(401, { error: 'Administrator login required.' });
          }

          if (url === '/api/registrations' && req.method === 'GET') {
            return send(200, { rows: readRows() });
          }

          const itemMatch = url.match(/^\/api\/registrations\/([^/]+)$/);
          if (itemMatch && req.method === 'PATCH') {
            const id = decodeURIComponent(itemMatch[1]);
            const body = await readJsonBody(req);
            const rows = readRows();
            const idx = rows.findIndex((r) => String(r.id) === id);
            if (idx === -1) return send(404, { error: 'Registration not found.' });
            rows[idx] = {
              ...rows[idx],
              payment_status: body.payment_status,
              verified_at: body.payment_status === 'Verified' ? new Date().toISOString() : null,
            };
            writeRows(rows);
            return send(200, rows[idx]);
          }

          if (itemMatch && req.method === 'DELETE') {
            const id = decodeURIComponent(itemMatch[1]);
            const rows = readRows().filter((r) => String(r.id) !== id);
            writeRows(rows);
            return send(200, { ok: true });
          }

          return send(404, { error: 'Not found' });
        } catch (err) {
          return send(500, { error: err?.message || 'Internal error' });
        }
      });
    },
  };
}
