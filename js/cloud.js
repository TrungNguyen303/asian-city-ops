// Supabase connection: login (Auth REST), loading all tables, and saving only what changed.
// No library needed: plain fetch to the Auth and PostgREST endpoints.
export const SUPABASE_URL = 'https://njrsppftllvudydykigh.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_5B6RPYuJYuZkdKMuACgn6g_P3thtCpf'; // publishable key: safe in the browser, data is protected by row-level security

const SKEY = 'asian-city-ops/session';
let session = JSON.parse(localStorage.getItem(SKEY) || 'null');
const setSession = (s) => { session = s; s ? localStorage.setItem(SKEY, JSON.stringify(s)) : localStorage.removeItem(SKEY); };
export const user = () => session?.user || null;

// Email links (sign-up, reset) come back to the page they were requested from: live site or local copy.
const back = () => `redirect_to=${encodeURIComponent(location.origin + location.pathname)}`;
async function authCall(path, body) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, { method: 'POST', headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(authMsg(j));
  return j;
}
const authMsg = (j) => {
  const m = j.error_description || j.msg || j.message || j.error || 'Lỗi đăng nhập';
  if (/invalid login/i.test(m)) return 'Sai email hoặc mật khẩu.';
  if (/not confirmed/i.test(m)) return 'Email chưa được xác nhận. Mở thư xác nhận Supabase gửi tới email này.';
  if (/already registered/i.test(m)) return 'Email này đã có tài khoản. Hãy đăng nhập.';
  if (/password/i.test(m) && /characters/i.test(m)) return 'Mật khẩu cần ít nhất 6 ký tự.';
  return m;
};
const keep = (j) => setSession({ access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user?.id, email: j.user?.email } });

// Links from Supabase emails (confirm sign-up, reset password) come back as #access_token=...&type=...
export async function takeLinkSession() {
  const h = new URLSearchParams(location.hash.replace(/^#/, ''));
  if (!h.get('access_token') && !h.get('error_description')) return null;
  history.replaceState(null, '', location.pathname);
  if (h.get('error_description')) throw new Error(h.get('error_description'));
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${h.get('access_token')}` } });
  const u = await r.json();
  keep({ access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_at: +h.get('expires_at') || undefined, expires_in: +h.get('expires_in') || 3600, user: u });
  return h.get('type');
}
export async function setPassword(password) {
  const r = await fetch(`${SUPABASE_URL}/auth/v1/user`, { method: 'PUT', headers: await headers(), body: JSON.stringify({ password }) });
  if (!r.ok) throw new Error(authMsg(await r.json().catch(() => ({}))));
}
export async function signIn(email, password) { keep(await authCall('token?grant_type=password', { email, password })); }
export async function signUp(email, password) {
  const j = await authCall(`signup?${back()}`, { email, password });
  if (j.access_token) { keep(j); return 'in'; }
  return 'confirm';
}
export async function resetPassword(email) { await authCall(`recover?${back()}`, { email }); }
export async function signOut() {
  try { await fetch(`${SUPABASE_URL}/auth/v1/logout`, { method: 'POST', headers: await headers() }); } catch { /* offline: just forget locally */ }
  setSession(null);
}

let refreshing = null;
async function token() {
  if (!session) throw Object.assign(new Error('Chưa đăng nhập'), { auth: true });
  if (session.expires_at - Date.now() / 1000 > 60) return session.access_token;
  refreshing ||= authCall('token?grant_type=refresh_token', { refresh_token: session.refresh_token })
    .then(keep)
    .catch((e) => { setSession(null); throw Object.assign(e, { auth: true }); })
    .finally(() => (refreshing = null));
  await refreshing;
  return session.access_token;
}
export const headers = async (extra = {}) => ({ apikey: SUPABASE_KEY, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', ...extra });

export async function rest(method, path, body, extra) {
  // x-app-build: the database refuses changes from app versions older than 2, which could overwrite newer data
  const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, { method, headers: await headers({ 'x-app-build': '2', ...extra }), body: body === undefined ? undefined : JSON.stringify(body) });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw Object.assign(new Error(j.message || `Lỗi máy chủ ${r.status}`), { status: r.status, auth: r.status === 401 });
  }
  return r.status === 204 || method !== 'GET' && !extra?.Prefer?.includes('return=representation') ? null : r.json();
}
export const rpc = (fn, args = {}) => rest('POST', `rpc/${fn}`, args, { Prefer: 'return=representation' });

export async function callFunction(name, body) {
  const r = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, { method: 'POST', headers: await headers(), body: JSON.stringify(body) });
  const ct = r.headers.get('content-type') || '';
  const out = ct.includes('json') ? await r.json().catch(() => ({})) : await r.text();
  if (!r.ok) throw Object.assign(new Error(out?.error || `Lỗi ${r.status}`), { status: r.status });
  return out;
}

// ---------- invoices that arrive by email (Gmail script -> inbox function -> private bucket) ----------
export const inboxList = (status = 'new') => rest('GET', `inbox?select=*&status=eq.${status}&order=received_at.desc&limit=200`);
export const inboxSet = (id, patch) => rest('PATCH', `inbox?id=eq.${encodeURIComponent(id)}`, patch);
// Short-lived link to a stored invoice file (the bucket is private).
export async function fileUrl(path) {
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/sign/invoice-files/${path.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', headers: await headers(), body: JSON.stringify({ expiresIn: 3600 }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.signedURL) throw new Error(j.message || 'Không mở được file');
  return `${SUPABASE_URL}/storage/v1${j.signedURL}`;
}

// ---------- table <-> app object mapping ----------
const RENAME = { group: 'grp', from: 'from_loc', to: 'to_loc', by: 'by_name' };
const col = (f) => RENAME[f] || f.replace(/[A-Z]/g, (c) => '_' + c.toLowerCase());
export const COLLECTIONS = {
  locations: { table: 'locations', key: ['id'], fields: ['id', 'name', 'type', 'address', 'posBranchId'] },
  suppliers: { table: 'suppliers', key: ['id'], fields: ['id', 'name', 'nip', 'group', 'contact', 'phone', 'email', 'note', 'costCategory'] },
  ingredients: { table: 'ingredients', key: ['id'], fields: ['id', 'name', 'group', 'unit', 'freq', 'threshold', 'par', 'supplierId', 'active', 'note'] },
  supplierItems: { table: 'supplier_items', key: ['supplierId', 'ingredientId'], fields: ['supplierId', 'ingredientId', 'buyUnit', 'factor', 'price', 'note'] },
  dishes: { table: 'dishes', key: ['id'], fields: ['id', 'name', 'groups', 'posCode', 'stores', 'active', 'priority', 'aliases'] },
  recipes: { table: 'recipes', key: ['dishId'], fields: ['dishId', 'lines'], dict: true },
  barcodes: { table: 'barcodes', key: ['code'], fields: ['code', 'ingredientId', 'factor', 'label', 'variableWeight'] },
  sales: { table: 'sales', key: ['id'], fields: ['id', 'date', 'locationId', 'dishId', 'qty', 'revenueNet', 'revenueGross', 'discountNet', 'demo'], order: 'date' },
  receipts: { table: 'receipts', key: ['id'], fields: ['id', 'date', 'locationId', 'supplierId', 'ingredientId', 'qty', 'unitPrice', 'invoice', 'source', 'demo'], order: 'date' },
  transfers: { table: 'transfers', key: ['id'], fields: ['id', 'date', 'from', 'to', 'ingredientId', 'qty', 'by', 'receivedBy', 'demo'], order: 'date' },
  snapshots: { table: 'snapshots', key: ['id'], fields: ['id', 'date', 'locationId', 'ingredientId', 'qty', 'kind', 'demo'], order: 'date' },
  counts: { table: 'counts', key: ['id'], fields: ['id', 'date', 'locationId', 'by', 'lines', 'demo'], order: 'date' },
  orders: { table: 'orders', key: ['id'], fields: ['id', 'date', 'supplierId', 'locationId', 'status', 'lines', 'receivedDate'], order: 'date' },
  invoices: { table: 'invoices', key: ['id'], fields: ['id', 'ksefNumber', 'number', 'date', 'supplierId', 'nip', 'sellerName', 'gross', 'mode', 'lines', 'importedAt', 'source', 'filePath'], order: 'date' },
  invoiceMaps: { table: 'invoice_maps', key: ['nip', 'key'], fields: ['nip', 'key', 'ingredientId', 'factor'] },
  expenses: { table: 'expenses', key: ['id'], fields: ['id', 'month', 'date', 'locationId', 'category', 'amount', 'note', 'source', 'ref', 'supplierId'], order: 'month' },
  ksefIgnored: { table: 'ksef_ignored', key: ['ksefNumber'], fields: ['ksefNumber'], strings: true },
};
const toRow = (c, o) => Object.fromEntries(c.fields.map((f) => {
  let v = o[f] ?? null;
  if (v === '' && /date|Id$|^id$/.test(f) && f !== 'id') v = null;
  if (f === 'demo') v = !!v;
  if (f === 'aliases') v = v || [];
  return [col(f), v];
}));
const fromRow = (c, r) => {
  const o = Object.fromEntries(c.fields.map((f) => [f, r[col(f)]]));
  if ('demo' in o && !o.demo) delete o.demo;
  return o;
};
const keyOf = (c, row) => c.key.map((k) => row[col(k)]).join('\u0001');
let seq = 0;
const newId = (name) => `${name.slice(0, 2).toUpperCase()}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 5)}`;

// rows of one collection as they should be in the database
function rowsOf(name, state) {
  const c = COLLECTIONS[name];
  if (c.dict) return Object.entries(state[name] || {}).map(([dishId, lines]) => toRow(c, { dishId, lines }));
  if (c.strings) return (state[name] || []).map((ksefNumber) => toRow(c, { ksefNumber }));
  return (state[name] || []).map((o) => {
    if (c.key[0] === 'id' && !o.id) o.id = newId(name);
    return toRow(c, o);
  });
}

// ---------- load ----------
async function fetchAll(c) {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const page = await rest('GET', `${c.table}?select=*&order=${c.order ? c.order + ',' : ''}${c.key.map(col).join(',')}`, undefined, { Range: `${from}-${from + 999}`, 'Range-Unit': 'items' });
    out.push(...page);
    if (page.length < 1000) return out;
  }
}
let synced = {}; // collection -> Map(key -> JSON of row) as last seen in the database

// Reading does not touch `synced`: the caller calls commit() only when it really adopts the new state.
// (Otherwise an old state would be compared with new rows, look like local edits, and overwrite other people's changes.)
export async function loadAll() {
  const state = {}, fresh = {};
  await Promise.all(Object.entries(COLLECTIONS).map(async ([name, c]) => {
    const rows = await fetchAll(c);
    fresh[name] = new Map(rows.map((r) => { const t = toRow(c, fromRow(c, r)); return [keyOf(c, t), JSON.stringify(t)]; }));
    if (c.dict) state[name] = Object.fromEntries(rows.map((r) => [r.dish_id, r.lines]));
    else if (c.strings) state[name] = rows.map((r) => r.ksef_number);
    else state[name] = rows.map((r) => fromRow(c, r));
  }));
  return { state, commit: () => { synced = fresh; } };
}
export async function membership() {
  const email = user()?.email?.toLowerCase();
  const rows = await rest('GET', `members?select=*&email=eq.${encodeURIComponent(email)}`);
  return rows[0] || null;
}

// ---------- save: only rows that changed since the last load/save ----------
export function pendingChanges(state) {
  const out = [];
  for (const [name, c] of Object.entries(COLLECTIONS)) {
    const before = synced[name] || new Map();
    const now = new Map(rowsOf(name, state).map((r) => [keyOf(c, r), r]));
    const upserts = [], deletes = [];
    for (const [k, r] of now) if (before.get(k) !== JSON.stringify(r)) upserts.push(r);
    for (const k of before.keys()) if (!now.has(k)) deletes.push(k);
    if (upserts.length || deletes.length) out.push({ name, c, upserts, deletes, now });
  }
  return out;
}
const pgList = (vals) => `(${vals.map((v) => `"${String(v).replace(/(["\\])/g, '\\$1')}"`).join(',')})`;

export async function pushChanges(state) {
  const changes = pendingChanges(state);
  for (const { name, c, upserts, deletes, now } of changes) {
    const done = synced[name] ||= new Map();
    for (let i = 0; i < upserts.length; i += 500) {
      const chunk = upserts.slice(i, i + 500);
      await rest('POST', `${c.table}?on_conflict=${c.key.map(col).join(',')}`, chunk, { Prefer: 'resolution=merge-duplicates,return=minimal' });
      chunk.forEach((r) => done.set(keyOf(c, r), JSON.stringify(r)));
    }
    if (c.key.length === 1) {
      for (let i = 0; i < deletes.length; i += 200) {
        const chunk = deletes.slice(i, i + 200);
        await rest('DELETE', `${c.table}?${col(c.key[0])}=in.${encodeURIComponent(pgList(chunk))}`);
        chunk.forEach((k) => done.delete(k));
      }
    } else {
      for (const k of deletes) {
        const parts = k.split('\u0001');
        await rest('DELETE', `${c.table}?${c.key.map((f, j) => `${col(f)}=eq.${encodeURIComponent(parts[j])}`).join('&')}`);
        done.delete(k);
      }
    }
    void now;
  }
  return changes.length;
}
export const hasPending = (state) => pendingChanges(state).length > 0;
