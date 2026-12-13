// Data layer: one state object, saved to localStorage. Every screen reads through these helpers,
// so swapping localStorage for a real backend (Supabase/Postgres) later only touches this file.
import { SEED } from './seed.js';
import * as C from './cloud.js';

const KEY = 'asian-city-ops/v1';
const clone = (x) => JSON.parse(JSON.stringify(x));
let listeners = [];

export let state = null;
export let mode = 'cloud'; // 'cloud' = Supabase (real data), 'demo' = sample data in this browser only
export let me = null; // members row of the signed-in person in cloud mode
export const cloud = C;
export const hasSeed = SEED.dishes.length > 0; // the public build ships without the spreadsheet data

function fresh(withDemo = true) {
  const s = clone(SEED);
  s.barcodes = []; // {code, ingredientId, factor, label, variableWeight}
  s.invoices = [];
  s.invoiceMaps = [];
  s.ksefIgnored = [];
  s.orders = []; // supplier orders: {id,date,supplierId,locationId,status:'ordered'|'received',lines:[{ingredientId,buyQty,buyUnit,factor,qty,price}]}
  s.counts = []; // stock counts: {id,date,locationId,by,lines:[{ingredientId,qty}]}
  s.ui = { location: 'ALL' };
  delete s.demo;
  if (withDemo) applyDemo(s);
  return s;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return migrate(JSON.parse(raw));
  } catch (e) { /* fall through to seed */ }
  const s = fresh(true);
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked: still usable for this visit */ }
  return s;
}

function migrate(s) {
  s.barcodes ||= [];
  s.orders ||= [];
  s.invoices ||= []; // imported KSeF invoices: {id, number, date, supplierId, nip, sellerName, net, gross, mode, lines}
  s.invoiceMaps ||= []; // remembered invoice line -> ingredient: {nip, key, ingredientId|null (ignored), factor}
  s.ksefIgnored ||= []; // KSeF numbers the user chose to skip (not kitchen purchases)
  (s.dishes || []).forEach((d) => { d.aliases ||= []; }); // other names the dish is sold under in Dotykačka (normalised)
  return s;
}

// ---------- saving ----------
// demo: whole state in localStorage. cloud: changed rows are sent to Supabase shortly after each change.
export const sync = { status: 'ok', error: '' }; // ok | saving | error
let syncListeners = [], timer = null, running = null;
export const onSync = (f) => syncListeners.push(f);
const setSync = (status, error = '') => { Object.assign(sync, { status, error }); syncListeners.forEach((f) => f()); };
function scheduleSync(delay = 400) {
  if (mode !== 'cloud') return;
  setSync('saving');
  clearTimeout(timer);
  timer = setTimeout(flush, delay);
}
export async function flush() {
  if (mode !== 'cloud') return;
  if (running) { await running; return flush(); }
  running = (async () => {
    try { await C.pushChanges(state); setSync('ok'); }
    catch (e) { setSync('error', e.auth ? 'Phiên đăng nhập đã hết, hãy đăng nhập lại.' : e.message); clearTimeout(timer); timer = setTimeout(flush, 15000); }
  })();
  await running; running = null;
}
export const unsaved = () => mode === 'cloud' && (sync.status !== 'ok' || C.hasPending(state));

// write without re-rendering the page (for changes made inside an open scanner)
export function persist() { if (mode === 'demo') localStorage.setItem(KEY, JSON.stringify(state)); else scheduleSync(); }

export function save() {
  persist();
  if (mode === 'cloud') saveUi();
  listeners.forEach((f) => f());
}
export const onChange = (f) => listeners.push(f);
export function resetToSeed(withDemo) { if (mode !== 'demo') throw new Error('Chỉ dùng cho bản dùng thử'); state = fresh(withDemo); save(); }
export function replaceState(s) { state = migrate(s); save(); }

export const hasDemo = () =>
  state.sales.some((x) => x.demo) || state.receipts.some((x) => x.demo) || state.snapshots.some((x) => x.demo) || state.counts.some((x) => x.demo);

export function removeDemo() {
  for (const k of ['sales', 'receipts', 'transfers', 'snapshots', 'counts']) state[k] = state[k].filter((x) => !x.demo);
  save();
}

function applyDemo(s) {
  const d = clone(SEED.demo);
  s.sales.push(...d.sales);
  s.receipts.push(...d.receipts);
  s.transfers.push(...d.transfers);
  s.snapshots.push(...d.snapshots);
  // A demo stock count yesterday at every location: expected stock with small noise, a few real gaps.
  const prev = state; state = s;
  let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const date = '2026-12-08';
  for (const loc of ['CH01', 'CH02', 'CH03', 'KHO']) {
    const lines = usedIngredientIds().map((id) => {
      const exp = Math.max(0, expectedAt(loc, id, date).expected);
      const gap = rnd() < 0.18 ? -(ing(id).threshold * (1.5 + rnd() * 3)) : (rnd() - 0.5) * ing(id).threshold;
      return { ingredientId: id, qty: round(Math.max(0, exp + gap), 2) };
    });
    s.counts.push({ id: `K-${loc}-${date}`, date, locationId: loc, by: loc === 'KHO' ? 'Minh' : 'Quản lý ca', lines, demo: true });
  }
  state = prev;
}

// ---------- lookups ----------
export const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
export const ing = (id) => state.ingredients.find((i) => i.id === id);
export const dish = (id) => state.dishes.find((d) => d.id === id);
export const loc = (id) => state.locations.find((l) => l.id === id);
export const supplier = (id) => state.suppliers.find((s) => s.id === id);
export const stores = () => state.locations.filter((l) => l.type === 'store');
export const usedIngredientIds = () => [...new Set(Object.values(state.recipes).flat().map((l) => l.ingredientId))];
export const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const todayISO = () => new Date().toISOString().slice(0, 10);

export function dishGroup(d, locId) {
  if (locId && d.groups[locId]) return d.groups[locId];
  return Object.values(d.groups)[0] || '—';
}

// ---------- inventory maths (same rule as sheet 14: opening + in + transfers in − out − theoretical use) ----------
export function theoreticalUse(locId, ingId, from, to) {
  // from exclusive, to inclusive (ISO dates)
  let total = 0;
  for (const s of state.sales) {
    if (s.locationId !== locId || s.date <= from || s.date > to) continue;
    const lines = state.recipes[s.dishId];
    if (!lines) continue;
    for (const l of lines) if (l.ingredientId === ingId) total += s.qty * l.qty * (1 + l.waste);
  }
  return total;
}

// latest stock snapshot (opening entry or count) on or before `date`, optionally strictly before
export function baseline(locId, ingId, date, strict = false) {
  let best = null;
  const consider = (d, qty, kind) => {
    if (strict ? d >= date : d > date) return;
    if (!best || d > best.date || (d === best.date && kind === 'count')) best = { date: d, qty, kind };
  };
  for (const s of state.snapshots) if (s.locationId === locId && s.ingredientId === ingId) consider(s.date, s.qty, s.kind);
  for (const c of state.counts) {
    if (c.locationId !== locId) continue;
    const line = c.lines.find((l) => l.ingredientId === ingId);
    if (line && line.qty !== '' && line.qty != null) consider(c.date, Number(line.qty), 'count');
  }
  return best || { date: '0000-00-00', qty: 0, kind: 'none' };
}

export function flows(locId, ingId, from, to) {
  const inRange = (d) => d > from && d <= to;
  const receipts = state.receipts.filter((r) => r.locationId === locId && r.ingredientId === ingId && inRange(r.date)).reduce((a, r) => a + Number(r.qty), 0);
  const tIn = state.transfers.filter((t) => t.to === locId && t.ingredientId === ingId && inRange(t.date)).reduce((a, t) => a + Number(t.qty), 0);
  const tOut = state.transfers.filter((t) => t.from === locId && t.ingredientId === ingId && inRange(t.date)).reduce((a, t) => a + Number(t.qty), 0);
  const use = theoreticalUse(locId, ingId, from, to);
  return { receipts, tIn, tOut, use };
}

// expected stock at end of `date`. strictBaseline=true ignores a count made on that same date (used for reconciliation)
export function expectedAt(locId, ingId, date, strictBaseline = false) {
  const b = baseline(locId, ingId, date, strictBaseline);
  const f = flows(locId, ingId, b.date, date);
  return { base: b, ...f, expected: b.qty + f.receipts + f.tIn - f.tOut - f.use };
}

export function reconcile(count) {
  return count.lines.map((line) => {
    const e = expectedAt(count.locationId, line.ingredientId, count.date, true);
    const i = ing(line.ingredientId);
    const counted = line.qty === '' || line.qty == null ? null : Number(line.qty);
    const diff = counted == null ? null : counted - e.expected;
    const status = counted == null ? 'missing' : Math.abs(diff) > (i?.threshold ?? 0) ? 'check' : 'ok';
    return { ...e, ingredient: i, counted, diff, status };
  });
}

export function latestCount(locId) {
  return state.counts.filter((c) => c.locationId === locId).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
}

// average purchase price per standard unit, from receipts (fallback: supplier list price / factor)
export function unitCost(ingId) {
  const rs = state.receipts.filter((r) => r.ingredientId === ingId && r.unitPrice);
  if (rs.length) {
    const qty = rs.reduce((a, r) => a + Number(r.qty), 0);
    return qty ? rs.reduce((a, r) => a + r.qty * r.unitPrice, 0) / qty : null;
  }
  const si = state.supplierItems.find((s) => s.ingredientId === ingId && s.price);
  return si ? si.price / (si.factor || 1) : null;
}

export function portionCost(dishId) {
  const lines = state.recipes[dishId];
  if (!lines?.length) return null;
  let total = 0;
  for (const l of lines) {
    const c = unitCost(l.ingredientId);
    if (c == null) return null;
    total += c * l.qty * (1 + l.waste);
  }
  return total;
}

// ---------- sales helpers ----------
export function salesIn(locId, from, to) {
  return state.sales.filter((s) => (locId === 'ALL' || s.locationId === locId) && s.date >= from && s.date <= to);
}
export function addDays(iso, n) {
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}
export function lastSalesDate() {
  return state.sales.reduce((m, s) => (s.date > m ? s.date : m), '') || todayISO();
}

// match a POS product name to a dish (exact, then case/space-insensitive)
const norm = (s) => String(s || '').toLowerCase().replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const normName = norm;
// A sold name matches a dish by its own name or by a name linked to it earlier (aliases). This store first.
export function matchDish(name, locId) {
  const n = norm(name);
  const cands = state.dishes.filter((d) => norm(d.name) === n || (d.aliases || []).includes(n));
  return cands.find((d) => d.stores.includes(locId)) || cands[0] || null;
}
// Likely dishes for an unknown sold name: share of its words found in the dish name, this store first.
export function suggestDishes(name, locId, max = 4) {
  const words = norm(name).split(' ').filter((w) => w.length > 1);
  if (!words.length) return [];
  return state.dishes.filter((d) => d.active !== false).map((d) => {
    const dw = new Set(norm(d.name).split(' '));
    const score = words.filter((w) => dw.has(w)).length / words.length + (d.stores.includes(locId) ? 0.01 : 0);
    return { d, score };
  }).filter((x) => x.score >= 0.5).sort((a, b) => b.score - a.score).slice(0, max).map((x) => x.d);
}
export function nextDishId() {
  const n = Math.max(0, ...state.dishes.map((d) => +String(d.id).replace(/\D/g, '') || 0)) + 1;
  return 'MON' + String(n).padStart(4, '0');
}

// ---------- start ----------
export function startDemo() { mode = 'demo'; state = load(); }

// Cloud: load everything the signed-in member can see. Returns 'login' | 'not-member' | 'ready'.
export async function startCloud(onProgress = () => {}) {
  mode = 'cloud';
  if (!C.user()) return 'login';
  me = await C.membership();
  if (!me || !me.active) return 'not-member';
  onProgress('Đang tải dữ liệu…');
  const s = await C.loadAll();
  if (!s.locations.length) {
    if (me.role !== 'admin' || !hasSeed) return 'empty';
    // First start: upload the catalog from the Excel file (no sample sales).
    onProgress('Lần đầu: đang nạp danh mục từ file Excel lên máy chủ…');
    state = migrate({ ...fresh(false), ...Object.fromEntries(Object.entries(s).filter(([, v]) => (Array.isArray(v) ? v.length : Object.keys(v).length))) });
    await C.pushChanges(state);
  } else {
    state = migrate({ ...s, ui: JSON.parse(localStorage.getItem(KEY + ':ui') || '{"location":"ALL"}') });
  }
  return 'ready';
}

// Pick up other people's changes (only when nothing of ours is waiting to be saved).
export async function reloadCloud() {
  if (mode !== 'cloud' || unsaved()) return false;
  const s = await C.loadAll();
  if (unsaved()) return false;
  state = migrate({ ...s, ui: state.ui });
  listeners.forEach((f) => f());
  return true;
}
export const saveUi = () => localStorage.setItem(KEY + ':ui', JSON.stringify(state.ui));
