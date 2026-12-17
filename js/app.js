import * as S from './store.js?v=cce5584f1e';
import * as SC from './scanner.js?v=cce5584f1e';

const st = () => S.state; // state can be replaced (reset/import), always read through st()

// ---------- small helpers ----------
const $ = (sel, root = document) => root.querySelector(sel);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n, d = 2) => (n == null || isNaN(n) ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: d, minimumFractionDigits: 0 }));
const money = (n) => (n == null ? '—' : Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 0 }) + ' zł');
const fmtDate = (iso) => { if (!iso) return '—'; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };
const shortDate = (iso) => { const [, m, d] = iso.split('-'); return `${+d}/${+m}`; };
const locName = (id) => (id === 'ALL' ? 'Tất cả địa điểm' : S.loc(id)?.name || id);
const curLoc = () => st().ui.location || 'ALL';
const COLORS = { CH01: '#b3261e', CH02: '#e0a33a', CH03: '#2f7d62', KHO: '#7a6f66' };

function toast(msg) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg; document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}
function download(name, text, type = 'text/csv;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['﻿' + text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const toCSV = (rows) => rows.map((r) => r.map((c) => { const s = String(c ?? ''); return /[",;\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(';')).join('\n');

function drawer(html, onMount) {
  const o = document.createElement('div');
  o.className = 'overlay';
  o.innerHTML = `<div class="drawer"><button class="btn small close" data-close>Đóng ✕</button>${html}</div>`;
  o.addEventListener('click', (e) => { if (e.target === o || e.target.closest('[data-close]')) o.remove(); });
  document.body.append(o);
  onMount?.(o.querySelector('.drawer'), () => o.remove());
}

// ---------- icons (simple line icons) ----------
const ic = (p) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const ICONS = {
  home: ic('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  sales: ic('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  box: ic('<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'),
  cart: ic('<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.5L21.5 8H6"/>'),
  coin: ic('<circle cx="12" cy="12" r="9"/><path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6.5V8M12 16v1.5"/>'),
  menu: ic('<path d="M4 5h16M4 12h16M4 19h10"/>'),
  book: ic('<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3"/><path d="M20 4v14h-7"/>'),
  tag: ic('<path d="M20 12 12 20 3 11V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>'),
  gear: ic('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
};

const NAV = [
  ['tong-quan', 'Tổng quan', 'home'],
  ['ban-hang', 'Bán hàng', 'sales'],
  ['lai-lo', 'Lãi lỗ', 'coin'],
  ['kho', 'Kho', 'box'],
  ['mua-hang', 'Mua hàng', 'cart'],
  ['thuc-don', 'Thực đơn', 'menu'],
  ['cong-thuc', 'Công thức', 'book'],
  ['danh-muc', 'Nguyên liệu & NCC', 'tag'],
  ['cai-dat', 'Dữ liệu & cài đặt', 'gear'],
];

// wages and other costs are for admins only (the expenses table is admin-only in the database)
const canCost = () => S.mode !== 'cloud' || S.me?.role === 'admin';
const costLocOptions = (sel) => S.stores().map((l) => `<option value="${l.id}" ${l.id === sel ? 'selected' : ''}>${esc(l.name)}</option>`).join('') + `<option value="SHARED" ${sel === 'SHARED' ? 'selected' : ''}>Chung cả 3 quán (chia theo doanh thu)</option>`;
const costCatOptions = (sel) => S.EXP_CATS.map(([k, n]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(n)}</option>`).join('');

// ---------- shared computations ----------
function checkItems() {
  const out = [];
  for (const l of st().locations) {
    const c = S.latestCount(l.id);
    if (!c) continue;
    for (const r of S.reconcile(c)) if (r.status === 'check') out.push({ loc: l.id, count: c, ...r });
  }
  return out.sort((a, b) => Math.abs(b.diff * (S.unitCost(b.ingredient.id) || 1)) - Math.abs(a.diff * (S.unitCost(a.ingredient.id) || 1)));
}
function soldByDish(locId, from, to) {
  const m = new Map();
  for (const s of S.salesIn(locId, from, to)) {
    const x = m.get(s.dishId) || { qty: 0, rev: 0, gross: null };
    x.qty += s.qty; x.rev += s.revenueNet || 0; if (s.revenueGross != null) x.gross = (x.gross || 0) + s.revenueGross; m.set(s.dishId, x);
  }
  return m;
}
function avgDailyUse(locId, ingId, end, days = 7) {
  if (locId === 'KHO') {
    const from = S.addDays(end, -days);
    return st().transfers.filter((t) => t.from === 'KHO' && t.ingredientId === ingId && t.date > from && t.date <= end).reduce((a, t) => a + Number(t.qty), 0) / days;
  }
  return S.theoreticalUse(locId, ingId, S.addDays(end, -days), end) / days;
}

// ---------- shell ----------
function renderShell(route) {
  const sel = $('#loc-select');
  sel.innerHTML = [['ALL', 'Tất cả địa điểm'], ...st().locations.map((l) => [l.id, `${l.id} · ${l.name}`])]
    .map(([v, t]) => `<option value="${v}" ${v === curLoc() ? 'selected' : ''}>${esc(t)}</option>`).join('');
  const l = S.loc(curLoc());
  $('#loc-hint').textContent = l ? (l.type === 'warehouse' ? 'Kho trung tâm cấp hàng cho 3 cửa hàng' : `Cửa hàng · ${l.address || 'Warszawa'}`) : '3 cửa hàng + kho trung tâm';
  const checks = checkItems().length;
  $('#nav').innerHTML = NAV.filter(([id]) => id !== 'lai-lo' || canCost()).map(([id, label, icon]) => `<a href="#/${id}" class="${route === id ? 'active' : ''}">${ICONS[icon]}<span>${label}</span>${id === 'kho' && checks ? `<span class="count">${checks}</span>` : ''}${id === 'mua-hang' && st().orders.some((o) => o.status === 'ordered') ? `<span class="count">${st().orders.filter((o) => o.status === 'ordered').length}</span>` : ''}</a>`).join('');
}

function demoNotice() {
  if (!S.hasDemo()) return '';
  return `<div class="notice demo no-print" style="margin-bottom:18px"><div><b>Đang hiển thị dữ liệu mẫu.</b> Doanh số, nhập hàng, chuyển kho và kiểm kho 14 ngày qua là số giả để xem thử. Danh mục, món và công thức là dữ liệu thật từ file Excel.</div><button class="btn small" data-act="remove-demo">Xóa dữ liệu mẫu</button></div>`;
}

// ---------- views ----------
const views = {};

views['tong-quan'] = () => {
  const L = curLoc();
  const end = S.lastSalesDate();
  const from7 = S.addDays(end, -6), prevFrom = S.addDays(end, -13), prevTo = S.addDays(end, -7);
  const sum = (arr, k) => arr.reduce((a, s) => a + (s[k] || 0), 0);
  const cur = S.salesIn(L, from7, end), prev = S.salesIn(L, prevFrom, prevTo);
  const rev = sum(cur, 'revenueNet'), revPrev = sum(prev, 'revenueNet');
  const delta = revPrev ? ((rev - revPrev) / revPrev) * 100 : null;
  const openDays = new Set(cur.map((s) => s.date)).size || 1;
  const checks = checkItems().filter((c) => L === 'ALL' || c.loc === L);
  const sold = soldByDish(L, from7, end);
  const recipeIds = new Set(Object.keys(st().recipes));
  const soldQty = [...sold.values()].reduce((a, x) => a + x.qty, 0);
  const coveredQty = [...sold.entries()].filter(([id]) => recipeIds.has(id)).reduce((a, [, x]) => a + x.qty, 0);
  const draftQty = [...sold.entries()].filter(([id]) => S.isDraft(id)).reduce((a, [, x]) => a + x.qty, 0);
  const coverage = soldQty ? (coveredQty / soldQty) * 100 : 0;
  const top = [...sold.entries()].sort((a, b) => b[1].qty - a[1].qty).slice(0, 7);
  const missing = [...sold.entries()].filter(([id]) => !recipeIds.has(id)).sort((a, b) => b[1].qty - a[1].qty).slice(0, 6);

  // chart: 14 days revenue per store
  const days = Array.from({ length: 14 }, (_, i) => S.addDays(end, i - 13));
  const storeIds = L === 'ALL' || L === 'KHO' ? S.stores().map((s) => s.id) : [L];
  const byDay = days.map((d) => storeIds.map((sid) => sum(st().sales.filter((s) => s.date === d && s.locationId === sid), 'revenueNet')));
  const max = Math.max(1, ...byDay.map((r) => r.reduce((a, b) => a + b, 0)));
  const W = 700, H = 210, bw = W / days.length;
  const bars = byDay.map((r, i) => {
    let y = H - 20;
    return r.map((v, j) => { const h = (v / max) * (H - 40); y -= h; return `<rect x="${i * bw + bw * 0.2}" y="${y}" width="${bw * 0.6}" height="${h}" rx="3" fill="${COLORS[storeIds[j]]}"><title>${esc(S.loc(storeIds[j]).name)} ${shortDate(days[i])}: ${money(v)}</title></rect>`; }).join('');
  }).join('') + days.map((d, i) => `<text x="${i * bw + bw / 2}" y="${H - 4}" font-size="10.5" fill="#7a6f66" text-anchor="middle">${shortDate(d)}</text>`).join('');

  // stock that runs out soonest at this location (stores only)
  const coverLocs = L === 'ALL' ? S.stores().map((s) => s.id) : [L];
  const cover = [];
  for (const lid of coverLocs) for (const iid of S.usedIngredientIds()) {
    const use = avgDailyUse(lid, iid, end);
    if (use <= 0) continue;
    const e = S.expectedAt(lid, iid, end), stock = e.expected;
    if (e.base.kind === 'none' && !e.receipts && !e.tIn) continue; // never counted or received: nothing to forecast from
    cover.push({ lid, iid, stock, days: stock / use });
  }
  cover.sort((a, b) => a.days - b.days);

  return `
  ${demoNotice()}
  <div class="page-head"><div><div class="eyebrow">Asian City · Tổng quan · ${esc(locName(L))}</div>
    <h1>Ba bếp, một bảng điều khiển<span class="dot">.</span></h1>
    <p class="sub">Doanh số từ Dotykačka, tồn kho, công thức và chênh lệch kho ở một nơi. Số liệu đến ngày ${fmtDate(end)}.</p></div>
    <div class="row no-print"><a class="btn" href="#/ban-hang">Nhập doanh số</a><a class="btn primary" href="#/kho/kiem">Kiểm kho hôm nay</a></div></div>
  <div class="grid g4">
    <div class="card kpi"><div class="label">Doanh thu chưa VAT · 7 ngày</div><div class="value">${money(rev)}</div><div class="meta">${delta == null ? 'Chưa có tuần trước để so' : `${delta >= 0 ? '+' : ''}${nf(delta, 1)}% so với 7 ngày trước`}</div></div>
    <div class="card kpi"><div class="label">Phần đã bán · 7 ngày</div><div class="value">${nf(soldQty, 0)}</div><div class="meta">${nf(soldQty / openDays, 0)} phần / ngày mở cửa</div></div>
    <div class="card kpi ${checks.length ? 'warn' : 'good'}"><div class="label">Mặt hàng cần kiểm tra</div><div class="value">${checks.length}</div><div class="meta">Chênh lệch vượt ngưỡng ở lần kiểm kho gần nhất</div></div>
    <div class="card kpi ${coverage < 60 ? 'warn' : 'good'}"><div class="label">Phần bán có công thức</div><div class="value">${nf(coverage, 0)}%</div><div class="meta"><div class="bar" style="margin-top:8px"><span style="width:${coverage}%"></span></div>${draftQty ? `${nf((draftQty / soldQty) * 100, 0)}% là công thức nháp` : ''}</div></div>
  </div>
  <div class="grid g-side" style="margin-top:18px">
    <div class="card chart"><div class="card-head"><div><h2>Nhịp doanh thu</h2><div class="small">Doanh thu chưa VAT theo ngày, 14 ngày</div></div><a class="btn ghost small" href="#/ban-hang">Chi tiết →</a></div>
      <div class="legend">${storeIds.map((s) => `<span><i style="background:${COLORS[s]}"></i>${esc(S.loc(s).name)}</span>`).join('')}</div>
      ${st().sales.length ? `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${bars}</svg>` : '<div class="empty">Chưa có doanh số. Nhập file từ Dotykačka ở mục Bán hàng.</div>'}</div>
    <div class="card"><div class="card-head"><div><h2>Cần kiểm tra</h2><div class="small">Chênh lệch kho lớn nhất (quy ra tiền)</div></div><a class="btn ghost small" href="#/kho/doi-chieu">Đối chiếu →</a></div>
      ${checks.length ? checks.slice(0, 6).map((c) => `<div class="list-row"><span class="pill store">${c.loc}</span><div style="flex:1"><div class="strong">${esc(c.ingredient.name)}</div><div class="small">Dự kiến ${nf(c.expected)} · đếm ${nf(c.counted)} ${esc(c.ingredient.unit)}</div></div><span class="pill check">${c.diff > 0 ? '+' : ''}${nf(c.diff)} ${esc(c.ingredient.unit)}</span></div>`).join('') : '<div class="empty">Không có dòng nào vượt ngưỡng.</div>'}
    </div>
  </div>
  <div class="grid g3" style="margin-top:18px">
    <div class="card"><h2>Món bán chạy</h2><div class="small" style="margin-bottom:8px">7 ngày · ${esc(locName(L))}</div>
      ${top.map(([id, x]) => `<div class="list-row clickable" data-dish="${id}" style="cursor:pointer"><div style="flex:1"><div class="strong">${esc(S.dish(id)?.name)}</div><div class="small">${money(x.rev)}</div></div><span class="mono strong">${x.qty}</span>${recipeIds.has(id) ? '<span class="pill ok">Có CT</span>' : '<span class="pill warn">Thiếu CT</span>'}</div>`).join('') || '<div class="empty">—</div>'}</div>
    <div class="card"><h2>Bán nhiều nhưng chưa có công thức</h2><div class="small" style="margin-bottom:8px">Tạo định lượng cho các món này trước để tính được hao hụt</div>
      ${missing.map(([id, x]) => `<div class="list-row"><div style="flex:1"><div class="strong">${esc(S.dish(id)?.name)}</div><div class="small">${x.qty} phần · ${esc(S.dish(id)?.stores.join(', '))}</div></div><button class="btn small" data-dish="${id}">Tạo công thức</button></div>`).join('') || '<div class="empty">Tất cả món bán ra đã có công thức.</div>'}</div>
    <div class="card"><h2>Sắp hết hàng</h2><div class="small" style="margin-bottom:8px">Tồn ước tính ÷ lượng dùng trung bình 7 ngày</div>
      ${cover.slice(0, 6).map((c) => `<div class="list-row"><span class="pill store">${c.lid}</span><div style="flex:1"><div class="strong">${esc(S.ing(c.iid).name)}</div><div class="small">Còn ${nf(c.stock, 1)} ${esc(S.ing(c.iid).unit)}</div></div><span class="pill ${c.days < 2 ? 'check' : c.days < 4 ? 'warn' : 'ok'}">${c.days <= 0 ? 'Hết' : `${nf(c.days, 1)} ngày`}</span></div>`).join('') || '<div class="empty">Chưa đủ dữ liệu để dự báo.</div>'}</div>
  </div>`;
};

// ----- Sales -----
views['ban-hang'] = () => {
  const L = curLoc();
  const end = S.lastSalesDate();
  const from = sessionStorage.salesFrom || S.addDays(end, -6);
  const to = sessionStorage.salesTo || end;
  const sold = soldByDish(L, from, to);
  const rows = [...sold.entries()].sort((a, b) => b[1].rev - a[1].rev);
  const total = rows.reduce((a, [, x]) => a + x.rev, 0);
  // Gross (with VAT) is only known for rows imported with that column; show how much of the period it covers.
  const grossOf = (list) => { const w = list.filter((x) => x.revenueGross != null); return { sum: w.reduce((a, x) => a + x.revenueGross, 0), full: w.length === list.length, any: w.length > 0 }; };
  const all = S.salesIn(L, from, to), totalG = grossOf(all);
  const perStore = S.stores().map((s) => { const l = S.salesIn(s.id, from, to); return { s, rev: l.reduce((a, x) => a + (x.revenueNet || 0), 0), g: grossOf(l), qty: l.reduce((a, x) => a + x.qty, 0) }; });
  const gTxt = (g) => (g.any ? `${money(g.sum)} có VAT${g.full ? '' : ' (thiếu một số ngày)'}` : 'chưa có số có VAT');
  return `${demoNotice()}
  <div class="page-head"><div><div class="eyebrow">Bán hàng · ${esc(locName(L))}</div><h1>Doanh số<span class="dot">.</span></h1><p class="sub">Dữ liệu xuất từ Dotykačka, ghép với danh mục món để tính lượng nguyên liệu đã dùng.</p></div>
    <div class="row">${S.mode === 'cloud' && S.me?.role === 'admin' ? '<button class="btn" data-act="pos-setup">Kết nối Dotykačka (webhook)</button><button class="btn primary" data-act="dotypos">Tải từ Dotykačka (API)</button>' : ''}<button class="btn primary" data-act="import-sales">Nhập file Dotykačka (CSV)</button></div></div>
  ${S.mode === 'cloud' && S.me?.role === 'admin' ? '<div id="dp-auto"></div>' : ''}
  <div class="grid g3">${perStore.map((p) => `<div class="card kpi"><div class="label">${esc(p.s.name)}</div><div class="value" style="color:${COLORS[p.s.id]}">${money(p.rev)}</div><div class="meta">chưa VAT · ${gTxt(p.g)}</div><div class="meta">${nf(p.qty, 0)} phần · ${fmtDate(from)} – ${fmtDate(to)}</div></div>`).join('')}</div>
  <div class="card"><div class="card-head"><div><h2>Theo món</h2><div class="small">${rows.length} món · tổng ${money(total)} chưa VAT${totalG.any ? ` · ${money(totalG.sum)} có VAT${totalG.full ? '' : ' (thiếu một số ngày)'}` : ''}</div></div>
    <div class="row"><label class="field">Từ ngày<input type="date" id="s-from" value="${from}"></label><label class="field">Đến ngày<input type="date" id="s-to" value="${to}"></label><button class="btn" data-act="export-sales">Xuất CSV</button></div></div>
    <div class="table-wrap"><table><thead><tr><th>Món</th><th>Nhóm</th><th class="num">Số lượng</th><th class="num">Doanh thu chưa VAT</th><th class="num">Doanh thu có VAT</th><th class="num">Giá vốn / phần</th><th class="num">% giá vốn</th><th>Công thức</th></tr></thead><tbody>
    ${rows.map(([id, x]) => { const d = S.dish(id); const pc = S.portionCost(id); const avg = x.rev / x.qty; return `<tr class="clickable" data-dish="${id}"><td class="strong">${esc(d?.name)}</td><td class="small">${esc(d ? S.dishGroup(d, L === 'ALL' ? null : L) : '')}</td><td class="num">${nf(x.qty, 0)}</td><td class="num">${money(x.rev)}</td><td class="num">${x.gross == null ? '—' : money(x.gross)}</td><td class="num">${pc == null ? '—' : nf(pc) + ' zł'}</td><td class="num">${pc == null ? '—' : `<span class="pill ${pc / avg > 0.35 ? 'check' : 'ok'}">${nf((pc / avg) * 100, 0)}%</span>`}</td><td>${st().recipes[id] ? '<span class="pill ok">Có</span>' : '<span class="pill warn">Chưa có</span>'}</td></tr>`; }).join('') || '<tr><td colspan="8" class="empty">Không có doanh số trong khoảng này.</td></tr>'}
    </tbody></table></div></div>`;
};

function parseCSV(text) {
  const first = text.split(/\r?\n/)[0] || '';
  const delim = [';', '\t', ','].sort((a, b) => first.split(b).length - first.split(a).length)[0];
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const toNum = (s) => { const n = parseFloat(String(s ?? '').replace(/\s|zł|Kč/g, '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const toISO = (s) => {
  s = String(s || '').trim();
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/); if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})/); if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  return null;
};

// pre: { locId, rows (first row = headings), title, note, onDone } when the rows come from the Dotykačka API instead of a file
function importSalesDrawer(pre = null) {
  const lockLoc = pre?.locId;
  drawer(`<h2>${pre ? esc(pre.title) : 'Nhập doanh số Dotykačka'}</h2><p class="sub">${pre ? esc(pre.note || '') : 'Xuất báo cáo “bán theo sản phẩm” từ Dotykačka dạng CSV cho từng cửa hàng, rồi chọn file ở đây.'} Món chưa có trong danh mục sẽ được hỏi để ghép hoặc tạo mới.</p>
    <div class="form-grid" style="margin-top:16px">
      <label class="field">Cửa hàng<select id="imp-loc" ${lockLoc ? 'disabled' : ''}>${S.stores().map((s) => `<option value="${s.id}" ${s.id === (lockLoc || curLoc()) ? 'selected' : ''}>${s.id} · ${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field" ${pre ? 'hidden' : ''}>Ngày bán (nếu file không có cột ngày)<input type="date" id="imp-date" value="${S.todayISO()}"></label>
      <label class="field" style="grid-column:1/-1${pre ? ';display:none' : ''}">File CSV<input type="file" id="imp-file" accept=".csv,.txt"></label>
    </div><div id="imp-map" style="margin-top:18px"></div>`, (el, close) => {
    let rows = [];
    const load = (rowsIn) => {
      rows = rowsIn;
      if (rows.length < 2) { el.querySelector('#imp-map').innerHTML = '<p class="pill check">File trống hoặc không đọc được.</p>'; return; }
      const head = rows[0];
      const guess = (re) => head.findIndex((h) => re.test(h));
      const opts = (sel) => `<option value="-1">— không dùng —</option>` + head.map((h, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(h)}</option>`).join('');
      el.querySelector('#imp-map').innerHTML = `<h3>Ghép cột</h3><div class="form-grid" style="margin-top:10px">
        <label class="field">Tên món *<select id="c-name">${opts(guess(/nazwa|název|name|produkt|product|tên|položka/i))}</select></label>
        <label class="field">Số lượng *<select id="c-qty">${opts(guess(/ilo|množ|qty|quant|số lượng|szt|ks/i))}</select></label>
        <label class="field">Doanh thu chưa VAT<select id="c-net">${opts([/^(?!.*(średnia|srednia|cena|price|průměr)).*(warto|obr[oó]t|sprzeda|tr[zž]ba|revenue|sales).*(netto|bez dph|net\b)/i, /^(?!.*(średnia|srednia|cena|price|průměr)).*(netto|bez dph|chưa vat|bez vat)/i].map(guess).find((i) => i >= 0) ?? -1)}</select></label>
        <label class="field">Doanh thu có VAT<select id="c-gross">${opts([/^(?!.*(średnia|srednia|cena|price|průměr)).*(warto|obr[oó]t|sprzeda|tr[zž]ba|revenue|sales).*(brutto|s dph|gross)/i, /^(?!.*(średnia|srednia|cena|price|průměr)).*(brutto|s dph|có vat)/i].map(guess).find((i) => i >= 0) ?? -1)}</select></label>
        <label class="field">Giảm giá (Rabat)<select id="c-disc">${opts([/^(?!.*(średnia|srednia|cena|price|průměr)).*(rabat|discount|sleva|zniżk|giảm).*(netto|bez dph|net\b)/i, /^(?!.*(średnia|srednia|cena|price|průměr)).*(rabat|discount|sleva|zniżk|giảm)/i].map(guess).find((i) => i >= 0) ?? -1)}</select></label>
        <label class="field">Ngày<select id="c-date">${opts(guess(/^data|datum|date|ngày|dzień/i))}</select></label>
      </div><div id="imp-prev" style="margin-top:14px"></div><div class="row end" style="margin-top:14px"><button class="btn" id="imp-check">Kiểm tra</button><button class="btn primary" id="imp-go" disabled>Nhập doanh số</button></div>`;
      let parsed = [], decisions = new Map();
      const check = () => {
        const c = (id) => +el.querySelector(id).value;
        const [ni, qi, vi, di, gi, ri] = [c('#c-name'), c('#c-qty'), c('#c-net'), c('#c-date'), c('#c-gross'), c('#c-disc')];
        // a gross discount (Rabat brutto) is turned into net with the row's own net/gross ratio
        const discGross = ri >= 0 && /brutto|gross|s dph/i.test(head[ri] || '');
        const locId = el.querySelector('#imp-loc').value, defDate = el.querySelector('#imp-date').value;
        if (ni < 0 || qi < 0) { el.querySelector('#imp-prev').innerHTML = '<span class="pill check">Cần chọn cột tên món và số lượng.</span>'; return; }
        parsed = rows.slice(1).map((r) => ({ name: r[ni], qty: toNum(r[qi]), net: vi >= 0 ? toNum(r[vi]) : 0, gross: gi >= 0 ? toNum(r[gi]) : null, disc: ri < 0 ? null : !discGross ? toNum(r[ri]) : (vi >= 0 && gi >= 0 && toNum(r[gi]) ? toNum(r[ri]) * toNum(r[vi]) / toNum(r[gi]) : toNum(r[ri]) / 1.08), date: (di >= 0 && toISO(r[di])) || defDate })).filter((r) => r.name && r.qty);
        parsed.forEach((p) => { p.dish = S.matchDish(p.name, locId); });
        // Names not in the menu (new dish, renamed dish, one-off special): link or create, remembered next time.
        const unk = new Map();
        parsed.filter((p) => !p.dish).forEach((p) => { const k = S.normName(p.name); const u = unk.get(k) || { name: p.name.trim(), qty: 0, net: 0, rows: 0 }; u.qty += p.qty; u.net += p.net; u.rows++; unk.set(k, u); });
        decisions = new Map([...unk].map(([k, u]) => [k, decisions.get(k) || { ...u, act: 'new' }]));
        const ok = parsed.filter((p) => p.dish);
        const unkRows = [...decisions.values()].sort((x, y) => y.qty - x.qty);
        el.querySelector('#imp-prev').innerHTML = `<div class="notice"><div><b>${ok.length}</b> dòng khớp món${unkRows.length ? ` · <b>${unkRows.length}</b> tên món chưa có trong danh mục (${nf(unkRows.reduce((a, u) => a + u.rows, 0), 0)} dòng, ${nf(unkRows.reduce((a, u) => a + u.qty, 0), 0)} phần)` : ''} · ${nf(parsed.reduce((a, p) => a + p.qty, 0), 0)} phần</div></div>
          ${unkRows.length ? `<h3 style="margin-top:14px">Món chưa có trong danh mục</h3>
          <p class="small" style="margin:4px 0 8px">Món mới, món đổi tên hoặc món làm riêng. Chọn món có sẵn nếu chỉ là tên khác (công thức và lịch sử giữ nguyên), hoặc tạo món mới (doanh số được tính ngay, công thức thêm sau). App nhớ lựa chọn cho lần nhập sau.</p>
          <div class="table-wrap"><table><thead><tr><th>Tên trong Dotykačka</th><th class="num">SL</th><th>Xử lý</th></tr></thead><tbody>
          ${unkRows.map((u) => { const k = S.normName(u.name); const sug = S.suggestDishes(u.name, locId); return `<tr><td class="strong">${esc(u.name)}</td><td class="num">${nf(u.qty, 0)}</td>
            <td><select class="inp" data-unk="${esc(k)}" style="max-width:340px"><option value="new" ${u.act === 'new' ? 'selected' : ''}>+ Tạo món mới “${esc(u.name)}”</option><option value="skip" ${u.act === 'skip' ? 'selected' : ''}>— Bỏ qua lần này —</option>
              ${sug.length ? `<optgroup label="Có thể là">${sug.map((d) => `<option value="d:${d.id}" ${u.act === 'd:' + d.id ? 'selected' : ''}>= ${esc(d.name)} (${esc(d.stores.join(', '))})</option>`).join('')}</optgroup>` : ''}
              ${u.act.startsWith('d:') && !sug.some((d) => 'd:' + d.id === u.act) ? `<option value="${u.act}" selected>= ${esc(S.dish(u.act.slice(2))?.name)}</option>` : ''}
              <option value="pick">Chọn món khác…</option></select>
              ${u.act === 'pick' ? `<input class="inp" list="imp-dishes" data-unkpick="${esc(k)}" placeholder="Gõ tên món trong danh mục" style="max-width:340px;margin-top:6px">` : ''}</td></tr>`; }).join('')}
          </tbody></table></div>
          <datalist id="imp-dishes">${st().dishes.map((d) => `<option value="${esc(d.name)} · ${d.id}">`).join('')}</datalist>` : ''}`;
        el.querySelectorAll('[data-unk]').forEach((n) => (n.onchange = () => { decisions.get(n.dataset.unk).act = n.value; check(); }));
        el.querySelectorAll('[data-unkpick]').forEach((n) => (n.onchange = () => { const id = n.value.split(' · ').pop(); if (S.dish(id)) { decisions.get(n.dataset.unkpick).act = 'd:' + id; check(); } else toast('Chọn một món trong danh sách gợi ý'); }));
        el.querySelector('#imp-go').disabled = !parsed.length;
      };
      el.querySelector('#imp-check').onclick = check; check();
      el.querySelector('#imp-go').onclick = () => {
        const locId = el.querySelector('#imp-loc').value;
        if ([...decisions.values()].some((u) => u.act === 'pick')) return toast('Còn món “Chọn món khác…” chưa chọn');
        let made = 0, linked = 0;
        for (const [k, u] of decisions) {
          if (u.act === 'new') {
            st().dishes.push({ id: S.nextDishId(), name: u.name, groups: { [locId]: 'Mới từ Dotykačka' }, posCode: '', stores: [locId], priority: 'Trung bình', active: true, aliases: [] });
            made++;
          } else if (u.act.startsWith('d:')) {
            const d = S.dish(u.act.slice(2));
            d.aliases = [...new Set([...(d.aliases || []), k])];
            if (!d.stores.includes(locId)) { d.stores.push(locId); d.groups[locId] ||= Object.values(d.groups)[0] || 'Mới từ Dotykačka'; }
            linked++;
          }
        }
        parsed.forEach((p) => { p.dish ||= S.matchDish(p.name, locId); });
        const ok = parsed.filter((p) => p.dish);
        const dates = new Set(ok.map((p) => p.date));
        // replacing a day's import for a store avoids double counting when the same export is loaded twice
        st().sales = st().sales.filter((s) => !(s.locationId === locId && dates.has(s.date) && !s.demo));
        const agg = new Map();
        for (const p of ok) { const k = p.date + '|' + p.dish.id; const x = agg.get(k) || { date: p.date, locationId: locId, dishId: p.dish.id, qty: 0, revenueNet: 0, revenueGross: p.gross == null ? null : 0, discountNet: p.disc == null ? null : 0 }; x.qty += p.qty; x.revenueNet += p.net; if (p.gross != null) x.revenueGross = (x.revenueGross || 0) + p.gross; if (p.disc != null) x.discountNet = S.round((x.discountNet || 0) + Math.abs(p.disc), 2); agg.set(k, x); }
        st().sales.push(...agg.values());
        S.save(); close(); toast(`Đã nhập ${agg.size} dòng doanh số cho ${locId}` + (made ? ` · ${made} món mới` : '') + (linked ? ` · ${linked} tên đã ghép` : ''));
        pre?.onDone?.();
      };
    };
    el.querySelector('#imp-file').addEventListener('change', async (e) => {
      const f = e.target.files[0]; if (!f) return;
      load(parseCSV(await f.text()));
    });
    if (pre) load(pre.rows);
  });
}

// ----- Inventory -----
const KHO_TABS = [['ton', 'Tồn kho'], ['nhap', 'Nhập hàng'], ['chuyen', 'Chuyển kho'], ['kiem', 'Kiểm kho'], ['doi-chieu', 'Đối chiếu']];
views['kho'] = (sub = 'ton') => {
  const tabs = `<div class="tabs no-print">${KHO_TABS.map(([id, t]) => `<a class="tab ${sub === id ? 'active' : ''}" href="#/kho/${id}">${t}</a>`).join('')}</div>`;
  const head = `${demoNotice()}<div class="page-head"><div><div class="eyebrow">Kho · ${esc(locName(curLoc()))}</div><h1>Kho &amp; nguyên liệu<span class="dot">.</span></h1><p class="sub">Tồn dự kiến = Tồn đầu + Nhập + Chuyển vào − Chuyển ra − Sử dụng lý thuyết (bán × định lượng × hao hụt).</p></div></div>`;
  return head + tabs + (KHO[sub] || KHO.ton)();
};
const KHO = {};

KHO.ton = () => {
  const L = curLoc();
  const today = S.todayISO();
  const locs = L === 'ALL' ? st().locations.map((l) => l.id) : [L];
  const q = (sessionStorage.stockQ || '').toLowerCase();
  const ings = st().ingredients.filter((i) => i.active && (!q || i.name.toLowerCase().includes(q) || i.group.toLowerCase().includes(q))).sort(byGroup);
  return `<div class="card"><div class="card-head"><div><h2>Tồn kho ước tính hôm nay</h2><div class="small">Tính từ lần kiểm kho / tồn đầu gần nhất và mọi nhập, chuyển, bán sau đó</div></div>
    <input class="inp" id="stock-q" placeholder="Tìm nguyên liệu hoặc nhóm" value="${esc(sessionStorage.stockQ || '')}" style="width:260px"></div>
    <div class="table-wrap"><table><thead><tr><th>Nguyên liệu</th><th>Nhóm</th><th>Đơn vị</th>${locs.map((l) => `<th class="num">${l}</th>`).join('')}${locs.length === 1 ? '<th>Mốc gần nhất</th><th class="num">Dùng / ngày</th><th>Đủ dùng</th>' : ''}</tr></thead><tbody>
    ${ings.map((i) => {
      const cells = locs.map((l) => S.expectedAt(l, i.id, today));
      const known = cells.some((c) => c.base.kind !== 'none' || c.receipts || c.tIn);
      let extra = '';
      if (locs.length === 1) {
        const c = cells[0]; const use = avgDailyUse(locs[0], i.id, today); const days = use > 0 ? c.expected / use : null;
        extra = `<td class="small">${c.base.kind === 'none' ? 'Chưa có' : `${c.base.kind === 'count' ? 'Kiểm kho' : 'Tồn đầu'} ${fmtDate(c.base.date)}`}</td><td class="num">${use ? nf(use) : '—'}</td><td>${days == null ? '<span class="small">—</span>' : `<span class="pill ${days < 2 ? 'check' : days < 4 ? 'warn' : 'ok'}">${days <= 0 ? 'Hết' : nf(days, 1) + ' ngày'}</span>`}</td>`;
      }
      return `<tr><td class="strong">${esc(i.name)}</td><td class="small">${esc(i.group)}</td><td class="small">${esc(i.unit)}</td>${cells.map((c) => `<td class="num ${c.expected < 0 ? 'strong' : ''}" style="${c.expected < 0 ? 'color:var(--accent)' : ''}">${known ? nf(c.expected) : '<span class="small">—</span>'}</td>`).join('')}${extra}</tr>`;
    }).join('')}
    </tbody></table></div><p class="small">“—” nghĩa là chưa có tồn đầu hoặc kiểm kho cho nguyên liệu này. Số âm là dấu hiệu thiếu nhập hàng, thiếu chuyển kho hoặc công thức quá cao.</p></div>`;
};

function ingOptions(sel) {
  const groups = ingGroups();
  return groups.map((g) => `<optgroup label="${esc(g)}">${st().ingredients.filter((i) => i.group === g && i.active).map((i) => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</optgroup>`).join('');
}
const locOptions = (sel, filter = () => true) => st().locations.filter(filter).map((l) => `<option value="${l.id}" ${l.id === sel ? 'selected' : ''}>${l.id} · ${esc(l.name)}</option>`).join('');

const getBatch = () => JSON.parse(sessionStorage.recvBatch || '[]');
const setBatch = (b) => { sessionStorage.recvBatch = JSON.stringify(b); };
function scanReceive() {
  SC.openScanner({
    title: 'Quét hàng về', subtitle: 'Quét từng mặt hàng trên phiếu giao, rồi kiểm tra và lưu',
    onClose: () => render(),
    handle: (code, ui) => SC.handleScan(code, ui, {
      currentOf: (id) => getBatch().find((b) => b.ingredientId === id)?.qty || 0,
      onAdd: (id, q) => {
        const b = getBatch(); const row = b.find((x) => x.ingredientId === id);
        if (row) row.qty = S.round(row.qty + q, 3); else b.push({ ingredientId: id, qty: S.round(q, 3), price: null });
        setBatch(b);
        const i = S.ing(id);
        ui.log(`<b>${esc(i.name)}</b> + ${nf(q, 3)} → <b>${nf(row ? row.qty : q, 3)} ${esc(i.unit)}</b>`);
        ui.resume();
      },
    }),
  });
}
function saveBatch() {
  const b = getBatch().filter((x) => x.qty > 0);
  if (!b.length) return toast('Phiếu trống');
  const date = $('#b-date').value, locationId = $('#b-loc').value, supplierId = $('#b-sup').value, invoice = $('#b-inv').value.trim();
  for (const x of b) st().receipts.push({ id: S.uid('R'), date, locationId, supplierId, ingredientId: x.ingredientId, qty: x.qty, unitPrice: x.price || null, invoice });
  sessionStorage.removeItem('recvBatch');
  const o = st().orders.find((x) => x.id === sessionStorage.recvOrderId);
  if (o) { o.status = 'received'; o.receivedDate = date; }
  ['recvOrderId', 'recvSupplier', 'recvLoc'].forEach((k) => sessionStorage.removeItem(k));
  S.save(); toast(`Đã lưu ${b.length} dòng nhập hàng`);
}

KHO.nhap = () => {
  const L = curLoc();
  const list = st().receipts.filter((r) => L === 'ALL' || r.locationId === L).sort((a, b) => (a.date < b.date ? 1 : -1));
  const total = list.reduce((a, r) => a + r.qty * (r.unitPrice || 0), 0);
  const batch = getBatch();
  const batchCard = batch.length ? `<div class="card" style="border:2px solid var(--accent)"><div class="card-head"><div><h2>Phiếu nhập đang quét</h2><div class="small">${sessionStorage.recvOrderId ? `Từ đơn ${esc(sessionStorage.recvOrderId)} · sửa theo số thực nhận · ` : ''}${batch.length} mặt hàng · kiểm tra số lượng, điền giá rồi lưu</div></div><div class="row"><button class="btn" data-act="scan-receive">${CAM} Quét tiếp</button><button class="btn ghost" data-act="clear-batch">Bỏ phiếu</button></div></div>
    <div class="form-grid">
      <label class="field">Ngày<input type="date" id="b-date" value="${S.todayISO()}"></label>
      <label class="field">Nơi nhận<select id="b-loc">${locOptions(sessionStorage.recvLoc || (L === 'ALL' ? 'KHO' : L))}</select></label>
      <label class="field">Nhà cung cấp<select id="b-sup">${st().suppliers.map((s) => `<option value="${s.id}" ${s.id === sessionStorage.recvSupplier ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field">Số hóa đơn<input id="b-inv"></label>
    </div>
    <div class="table-wrap" style="margin-top:12px"><table><thead><tr><th>Nguyên liệu</th><th class="num">Số lượng</th><th class="num">Giá / đơn vị chuẩn (zł)</th><th class="num">Thành tiền</th><th></th></tr></thead><tbody>
    ${batch.map((b, k) => { const i = S.ing(b.ingredientId); return `<tr><td class="strong">${esc(i?.name)}</td><td class="num"><input class="inp" type="number" step="any" data-b="${k}" data-bk="qty" value="${b.qty}"> <span class="small">${esc(i?.unit)}</span></td><td class="num"><input class="inp" type="number" step="any" data-b="${k}" data-bk="price" value="${b.price ?? ''}" placeholder="${S.unitCost(b.ingredientId) ? nf(S.unitCost(b.ingredientId)) : ''}"></td><td class="num">${b.price ? money(b.qty * b.price) : '—'}</td><td><button class="btn small ghost" data-brm="${k}">✕</button></td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="row end" style="margin-top:12px"><button class="btn primary" data-act="save-batch">Lưu phiếu nhập (${batch.length} dòng)</button></div></div>` : '';
  return `${batchCard}<div class="card"><div class="card-head"><div><h2>Ghi nhập hàng</h2><p class="small">Hàng về kho trung tâm thì chọn KHO; giao thẳng cửa hàng thì chọn cửa hàng.</p></div>${batch.length ? '' : `<button class="btn primary" data-act="scan-receive">${CAM} Quét hàng về</button>`}</div>
    <form id="f-receipt" class="form-grid" style="margin-top:12px">
      <label class="field">Ngày<input type="date" name="date" value="${S.todayISO()}" required></label>
      <label class="field">Nơi nhận<select name="locationId">${locOptions(L === 'ALL' ? 'KHO' : L)}</select></label>
      <label class="field">Nhà cung cấp<select name="supplierId">${st().suppliers.map((s) => `<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field">Nguyên liệu<select name="ingredientId">${ingOptions()}</select></label>
      <label class="field"><span id="buy-label">Số lượng (đơn vị mua)</span><input type="number" step="any" name="buyQty" required></label>
      <label class="field">Giá / đơn vị mua (zł)<input type="number" step="any" name="buyPrice"></label>
      <label class="field">Số hóa đơn<input name="invoice"></label>
      <button class="btn primary">Lưu nhập hàng</button>
    </form><div class="small" id="buy-hint" style="margin-top:8px"></div></div>
  <div class="card"><div class="card-head"><div><h2>Lịch sử nhập hàng</h2><div class="small">${list.length} dòng · ${money(total)}</div></div><button class="btn" data-act="export-receipts">Xuất CSV</button></div>
    <div class="table-wrap" style="max-height:520px"><table><thead><tr><th>Ngày</th><th>Nơi nhận</th><th>Nhà cung cấp</th><th>Nguyên liệu</th><th class="num">Số lượng</th><th class="num">Đơn giá</th><th class="num">Thành tiền</th><th>Hóa đơn</th><th></th></tr></thead><tbody>
    ${list.slice(0, 300).map((r) => `<tr><td>${fmtDate(r.date)}</td><td><span class="pill store">${r.locationId}</span></td><td class="small">${esc(S.supplier(r.supplierId)?.name)}</td><td class="strong">${esc(S.ing(r.ingredientId)?.name)}</td><td class="num">${nf(r.qty)} ${esc(S.ing(r.ingredientId)?.unit)}</td><td class="num">${r.unitPrice ? nf(r.unitPrice) + ' zł' : '—'}</td><td class="num">${money(r.qty * (r.unitPrice || 0))}</td><td class="small">${esc(r.invoice)}</td><td><button class="btn small ghost" data-del="receipts:${r.id}">Xóa</button></td></tr>`).join('') || '<tr><td colspan="9" class="empty">Chưa có nhập hàng.</td></tr>'}
    </tbody></table></div></div>`;
};

KHO.chuyen = () => {
  const L = curLoc();
  const list = st().transfers.filter((t) => L === 'ALL' || t.from === L || t.to === L).sort((a, b) => (a.date < b.date ? 1 : -1));
  return `<div class="card"><h2>Ghi chuyển kho / cấp hàng</h2>
    <form id="f-transfer" class="form-grid" style="margin-top:12px">
      <label class="field">Ngày<input type="date" name="date" value="${S.todayISO()}" required></label>
      <label class="field">Từ<select name="from">${locOptions('KHO')}</select></label>
      <label class="field">Đến<select name="to">${locOptions(L === 'ALL' || L === 'KHO' ? 'CH01' : L)}</select></label>
      <label class="field">Nguyên liệu<select name="ingredientId">${ingOptions()}</select></label>
      <label class="field">Số lượng (đơn vị chuẩn)<input type="number" step="any" name="qty" required></label>
      <label class="field">Người giao<input name="by"></label>
      <label class="field">Người nhận<input name="receivedBy"></label>
      <button class="btn primary">Lưu chuyển kho</button>
    </form></div>
  <div class="card"><div class="card-head"><div><h2>Lịch sử chuyển kho</h2><div class="small">${list.length} dòng</div></div></div>
    <div class="table-wrap" style="max-height:520px"><table><thead><tr><th>Ngày</th><th>Từ → Đến</th><th>Nguyên liệu</th><th class="num">Số lượng</th><th>Người giao</th><th>Người nhận</th><th></th></tr></thead><tbody>
    ${list.slice(0, 300).map((t) => `<tr><td>${fmtDate(t.date)}</td><td><span class="pill store">${t.from}</span> → <span class="pill store">${t.to}</span></td><td class="strong">${esc(S.ing(t.ingredientId)?.name)}</td><td class="num">${nf(t.qty)} ${esc(S.ing(t.ingredientId)?.unit)}</td><td class="small">${esc(t.by)}</td><td class="small">${esc(t.receivedBy)}</td><td><button class="btn small ghost" data-del="transfers:${t.id}">Xóa</button></td></tr>`).join('') || '<tr><td colspan="7" class="empty">Chưa có chuyển kho.</td></tr>'}
    </tbody></table></div></div>`;
};

const CAM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" style="vertical-align:-3px;margin-right:4px"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 8v8M10 8v8M14 8v8M17 8v8"/></svg>';
const draftKey = (L, date) => `countDraft:${L}:${date}`;
const getDraft = (L, date) => JSON.parse(sessionStorage[draftKey(L, date)] || '{}');
const setDraft = (L, date, d) => { sessionStorage[draftKey(L, date)] = JSON.stringify(d); };
function countVal(L, date, id) {
  const d = getDraft(L, date);
  if (d[id] !== undefined) return d[id];
  const l = st().counts.find((c) => c.locationId === L && c.date === date)?.lines.find((x) => x.ingredientId === id);
  return l ? l.qty : '';
}
function scanCount() {
  const L = $('#cnt-loc').value, date = $('#cnt-date').value;
  SC.openScanner({
    title: `Kiểm kho · ${S.loc(L).name}`, subtitle: `${fmtDate(date)} · quét mã vạch, tem cân hoặc nhãn kệ`,
    onClose: () => render(),
    handle: (code, ui) => SC.handleScan(code, ui, {
      allowSet: true,
      currentOf: (id) => +countVal(L, date, id) || 0,
      onAdd: (id, q, mode) => {
        const d = getDraft(L, date);
        const now = S.round(mode === 'set' ? q : (+countVal(L, date, id) || 0) + q, 3);
        d[id] = now; setDraft(L, date, d);
        const i = S.ing(id);
        ui.log(`<b>${esc(i.name)}</b> ${mode === 'set' ? '=' : '+'} ${nf(q, 3)} → <b>${nf(now, 3)} ${esc(i.unit)}</b>`);
        ui.resume();
      },
    }),
  });
}

KHO.kiem = () => {
  const L = curLoc() === 'ALL' ? 'CH01' : curLoc();
  const date = sessionStorage.countDate || S.todayISO();
  const freq = sessionStorage.countFreq || 'Hàng ngày';
  const existing = st().counts.find((c) => c.locationId === L && c.date === date);
  const showExp = sessionStorage.countShowExp === '1';
  const val = (id) => countVal(L, date, id);
  const draft = getDraft(L, date);
  // items scanned that the frequency filter would hide stay on the sheet
  const ings = st().ingredients.filter((i) => i.active && (freq === 'all' || i.freq === freq || (draft[i.id] ?? '') !== '')).sort(byGroup);
  return `<div class="card"><div class="card-head"><div><h2>Phiếu kiểm kho</h2><div class="small">Nhân viên chỉ điền số đếm được. Số dự kiến được ẩn để đếm khách quan.</div></div>
      <div class="row">${existing ? `<span class="pill ok">Đã lưu ${fmtDate(existing.date)} · ${esc(existing.by)}</span>` : ''}${Object.keys(draft).length ? '<span class="pill warn">Có số chưa lưu</span>' : ''}<button class="btn primary" data-act="scan-count">${CAM} Quét mã để đếm</button></div></div>
    <div class="form-grid">
      <label class="field">Địa điểm<select id="cnt-loc">${locOptions(L)}</select></label>
      <label class="field">Ngày kiểm<input type="date" id="cnt-date" value="${date}"></label>
      <label class="field">Tần suất<select id="cnt-freq"><option value="Hàng ngày" ${freq === 'Hàng ngày' ? 'selected' : ''}>Hàng ngày</option><option value="Hàng tuần" ${freq === 'Hàng tuần' ? 'selected' : ''}>Hàng tuần</option><option value="all" ${freq === 'all' ? 'selected' : ''}>Tất cả</option></select></label>
      <label class="field">Người đếm<input id="cnt-by" value="${esc(sessionStorage.cntBy || existing?.by || '')}" placeholder="Tên người đếm"></label>
      <label class="row small" style="gap:6px"><input type="checkbox" id="cnt-exp" ${showExp ? 'checked' : ''}> Hiện số dự kiến (quản lý)</label>
    </div>
    <div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Nguyên liệu</th><th class="hide-m">Nhóm</th><th>Đơn vị</th>${showExp ? '<th class="num">Dự kiến</th>' : ''}<th class="num">Số đếm thực tế</th></tr></thead><tbody>
    ${ings.map((i) => `<tr><td class="strong">${esc(i.name)}</td><td class="small hide-m">${esc(i.group)}</td><td class="small">${esc(i.unit)}</td>${showExp ? `<td class="num small">${nf(S.expectedAt(L, i.id, date, true).expected)}</td>` : ''}<td class="num"><input class="inp" type="number" step="any" data-count="${i.id}" value="${val(i.id)}"></td></tr>`).join('')}
    </tbody></table></div>
    <div class="row end" style="margin-top:14px"><span class="small">Ô để trống = không đếm mặt hàng đó</span><button class="btn primary" data-act="save-count">Lưu kiểm kho &amp; xem đối chiếu</button></div></div>`;
};

KHO['doi-chieu'] = () => {
  const L = curLoc();
  const counts = st().counts.filter((c) => L === 'ALL' || c.locationId === L).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.locationId.localeCompare(b.locationId)));
  if (!counts.length) return `<div class="card empty">Chưa có lần kiểm kho nào. <a href="#/kho/kiem">Tạo phiếu kiểm kho</a>.</div>`;
  const pick = counts.find((c) => c.id === sessionStorage.reconId) || counts[0];
  const rows = S.reconcile(pick).filter((r) => r.counted != null);
  const bad = rows.filter((r) => r.status === 'check');
  const lossValue = bad.reduce((a, r) => a + Math.min(0, r.diff) * (S.unitCost(r.ingredient.id) || 0), 0);
  return `<div class="card"><div class="card-head"><div><h2>Đối chiếu kho · ${esc(S.loc(pick.locationId).name)} · ${fmtDate(pick.date)}</h2>
      <div class="small">So với mốc trước đó · người đếm: ${esc(pick.by || '—')}</div></div>
      <div class="row no-print"><select class="inp" id="recon-pick">${counts.map((c) => `<option value="${c.id}" ${c.id === pick.id ? 'selected' : ''}>${fmtDate(c.date)} · ${c.locationId}</option>`).join('')}</select><button class="btn" data-act="export-recon">Xuất CSV</button><button class="btn" onclick="print()">In</button></div></div>
    <div class="grid g3" style="margin-bottom:16px">
      <div class="kpi"><div class="label">Dòng đã đếm</div><div class="value" style="font-size:24px">${rows.length}</div></div>
      <div class="kpi ${bad.length ? 'warn' : 'good'}"><div class="label">Cần kiểm tra</div><div class="value" style="font-size:24px">${bad.length}</div></div>
      <div class="kpi"><div class="label">Giá trị hao hụt vượt ngưỡng</div><div class="value" style="font-size:24px">${money(-lossValue)}</div></div>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Nguyên liệu</th><th>ĐV</th><th class="num">Tồn đầu</th><th class="num">Nhập</th><th class="num">Chuyển vào</th><th class="num">Chuyển ra</th><th class="num">Dùng lý thuyết</th><th class="num">Dự kiến</th><th class="num">Thực tế</th><th class="num">Chênh lệch</th><th class="num">Ngưỡng</th><th>Trạng thái</th></tr></thead><tbody>
    ${rows.sort((a, b) => (a.status === b.status ? 0 : a.status === 'check' ? -1 : 1)).map((r) => `<tr><td class="strong">${esc(r.ingredient.name)}<div class="small">mốc ${fmtDate(r.base.date === '0000-00-00' ? '' : r.base.date)}</div></td><td class="small">${esc(r.ingredient.unit)}</td><td class="num">${nf(r.base.qty)}</td><td class="num">${nf(r.receipts)}</td><td class="num">${nf(r.tIn)}</td><td class="num">${nf(r.tOut)}</td><td class="num">${nf(r.use)}</td><td class="num strong">${nf(r.expected)}</td><td class="num strong">${nf(r.counted)}</td><td class="num" style="color:${r.status === 'check' ? 'var(--accent)' : 'inherit'}">${r.diff > 0 ? '+' : ''}${nf(r.diff)}</td><td class="num small">±${nf(r.ingredient.threshold)}</td><td>${r.status === 'check' ? '<span class="pill check">KIỂM TRA</span>' : '<span class="pill ok">ỔN</span>'}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="small">Dòng KIỂM TRA: xem lại số đếm, nhập hàng, chuyển kho, doanh số hoặc định lượng công thức.</p></div>`;
};

// ----- Menu -----
views['thuc-don'] = () => {
  const L = curLoc();
  const words = S.normName(sessionStorage.menuQ || '').split(' ').filter(Boolean);
  const rf = sessionStorage.menuRecipe || 'all';
  const end = S.lastSalesDate();
  const sold = soldByDish(L === 'KHO' ? 'ALL' : L, S.addDays(end, -13), end);
  const inLoc = st().dishes.filter((d) => L === 'ALL' || L === 'KHO' || d.stores.includes(L));
  const groups = [...new Set(inLoc.map((d) => S.dishGroup(d, L.startsWith('CH') ? L : null)))].sort();
  // a group picked at another restaurant may not exist here: show every group instead of an empty list
  const grp = groups.includes(sessionStorage.menuGroup) ? sessionStorage.menuGroup : '';
  let list = inLoc.filter((d) => words.every((w) => S.normName(d.name + ' ' + d.id).includes(w))
    && (rf === 'all' || (rf === 'yes') === !!st().recipes[d.id])
    && (!grp || S.dishGroup(d, L.startsWith('CH') ? L : null) === grp));
  list.sort((a, b) => (sold.get(b.id)?.qty || 0) - (sold.get(a.id)?.qty || 0) || a.id.localeCompare(b.id));
  const PER = 50, pages = Math.ceil(list.length / PER);
  const page = Math.max(0, Math.min(+(sessionStorage.menuPage || 0), pages - 1)); // the list may have become shorter
  return `${demoNotice()}<div class="page-head"><div><div class="eyebrow">Thực đơn · ${esc(locName(L))}</div><h1>Danh mục món<span class="dot">.</span></h1><p class="sub">${st().dishes.length} món từ thực đơn Dotykačka của 3 cửa hàng. Giữ tên món đúng như trên máy POS để khớp doanh số.</p></div>
    <button class="btn primary" data-act="new-dish">Thêm món</button></div>
  <div class="card"><div class="row" style="margin-bottom:14px">
    <input class="inp" id="menu-q" placeholder="Tìm tên món hoặc mã" value="${esc(sessionStorage.menuQ || '')}" style="width:260px">
    <select class="inp" id="menu-group"><option value="">Tất cả nhóm</option>${groups.map((g) => `<option ${g === grp ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>
    <select class="inp" id="menu-recipe"><option value="all">Mọi trạng thái công thức</option><option value="yes" ${rf === 'yes' ? 'selected' : ''}>Có công thức</option><option value="no" ${rf === 'no' ? 'selected' : ''}>Chưa có công thức</option></select>
    <span class="spacer"></span><span class="small">${list.length} món</span></div>
    <div class="table-wrap"><table><thead><tr><th>Mã</th><th>Tên món</th><th>Nhóm</th><th>Bán ở</th><th class="num">Bán 14 ngày</th><th>Công thức</th><th>Ưu tiên</th></tr></thead><tbody>
    ${list.slice(page * PER, page * PER + PER).map((d) => `<tr class="clickable" data-dish="${d.id}"><td class="small">${d.id}</td><td class="strong">${esc(d.name)}</td><td class="small">${esc(S.dishGroup(d, L.startsWith('CH') ? L : null))}</td><td>${d.stores.map((s) => `<span class="pill store">${s}</span>`).join(' ')}</td><td class="num">${sold.get(d.id)?.qty || '—'}</td><td>${st().recipes[d.id] ? `<span class="pill ok">${st().recipes[d.id].length} NL</span>` : '<span class="pill warn">Chưa có</span>'}</td><td class="small">${esc(d.priority)}</td></tr>`).join('') || `<tr><td colspan="7"><div class="empty">Không có món nào khớp bộ lọc.<br><button class="btn small" data-act="menu-clear" style="margin-top:10px">Xóa bộ lọc</button></div></td></tr>`}
    </tbody></table></div>
    ${pages > 1 ? `<div class="pager"><button class="btn small" data-page="${page - 1}" ${page <= 0 ? 'disabled' : ''}>←</button>Trang ${page + 1} / ${pages}<button class="btn small" data-page="${page + 1}" ${page >= pages - 1 ? 'disabled' : ''}>→</button></div>` : ''}
  </div>`;
};

function dishDrawer(id) {
  const isNew = !id;
  const d = isNew ? { id: 'MON' + String(st().dishes.length + 1).padStart(4, '0'), name: '', groups: {}, stores: [], priority: 'Trung bình', active: true } : S.dish(id);
  let lines = JSON.parse(JSON.stringify(st().recipes[d.id] || []));
  const draft = S.isDraft(d.id);
  const end = S.lastSalesDate();
  const sold = S.salesIn('ALL', S.addDays(end, -13), end).filter((s) => s.dishId === d.id);
  const qty = sold.reduce((a, s) => a + s.qty, 0), rev = sold.reduce((a, s) => a + (s.revenueNet || 0), 0);
  drawer(`<div class="eyebrow">${d.id}</div>
    ${isNew ? `<h2>Món mới</h2>` : `<h2>${esc(d.name)}</h2><div class="row" style="margin:6px 0 10px">${d.stores.map((s) => `<span class="pill store">${s} · ${esc(d.groups[s] || '')}</span>`).join('')}</div>`}
    <div class="form-grid">
      <label class="field" style="grid-column:1/-1">Tên món (giống Dotykačka)<input id="d-name" value="${esc(d.name)}"></label>
      ${S.stores().map((s) => `<label class="row small" style="gap:6px"><input type="checkbox" data-store="${s.id}" ${d.stores.includes(s.id) ? 'checked' : ''}> ${esc(s.name)}</label>`).join('')}
      <label class="field">Ưu tiên tạo CT<select id="d-prio">${['Cao', 'Trung bình', 'Thấp'].map((p) => `<option ${p === d.priority ? 'selected' : ''}>${p}</option>`).join('')}</select></label>
    </div>
    ${!isNew ? `<p class="small" style="margin-top:12px">14 ngày: ${qty} phần · ${money(rev)}${qty ? ` · giá bán TB ${nf(rev / qty)} zł` : ''}</p>` : ''}
    <h3 style="margin-top:18px">Công thức / định lượng 1 phần</h3>
    ${draft ? '<p class="small" style="margin:0 0 8px"><span class="pill warn">Nháp</span> Định lượng ước tính theo tên món, bếp chưa kiểm tra. Sửa cho đúng rồi đánh dấu ô bên dưới.</p>' : ''}
    <div id="lines"></div>
    <div class="row" style="margin-top:10px"><button class="btn small" id="add-line">+ Thêm nguyên liệu</button><span class="spacer"></span><span class="strong" id="cost"></span></div>
    ${draft ? '<label class="row small" style="gap:8px;margin-top:14px"><input type="checkbox" id="d-checked"> Bếp đã kiểm tra công thức này</label>' : ''}
    <div class="row end" style="margin-top:22px">${!isNew && lines.length ? '<button class="btn danger" id="del-recipe">Xóa công thức</button>' : ''}<button class="btn primary" id="save-dish">Lưu</button></div>`, (el, close) => {
    const draw = () => {
      el.querySelector('#lines').innerHTML = lines.length ? `<table><thead><tr><th>Nguyên liệu</th><th class="num">Định lượng</th><th class="num">Hao hụt %</th><th class="num">Giá vốn</th><th></th></tr></thead><tbody>${lines.map((l, i) => { const c = S.unitCost(l.ingredientId); return `<tr><td><select class="inp" data-l="${i}" data-k="ingredientId" style="max-width:220px">${ingOptions(l.ingredientId)}</select></td><td class="num"><input class="inp" type="number" step="any" data-l="${i}" data-k="qty" value="${l.qty}" style="width:80px"> <span class="small">${esc(S.ing(l.ingredientId)?.unit)}</span></td><td class="num"><input class="inp" type="number" step="any" data-l="${i}" data-k="wastePct" value="${S.round(l.waste * 100, 1)}" style="width:64px"></td><td class="num small">${c == null ? '—' : nf(c * l.qty * (1 + l.waste)) + ' zł'}</td><td><button class="btn small ghost" data-rm="${i}">✕</button></td></tr>`; }).join('')}</tbody></table>` : '<div class="empty" style="padding:16px">Chưa có nguyên liệu. Thêm định lượng thật từ bếp.</div>';
      const cost = lines.reduce((a, l) => { const c = S.unitCost(l.ingredientId); return c == null || a == null ? null : a + c * l.qty * (1 + l.waste); }, 0);
      el.querySelector('#cost').textContent = lines.length ? (cost == null ? 'Giá vốn: thiếu giá nhập' : `Giá vốn / phần: ${nf(cost)} zł${qty ? ` (${nf((cost / (rev / qty)) * 100, 0)}% giá bán)` : ''}`) : '';
    };
    draw();
    el.querySelector('#lines').addEventListener('change', (e) => {
      const i = e.target.dataset.l; if (i == null) return;
      const k = e.target.dataset.k;
      if (k === 'ingredientId') lines[i].ingredientId = e.target.value;
      else if (k === 'qty') lines[i].qty = +e.target.value || 0;
      else lines[i].waste = (+e.target.value || 0) / 100;
      draw();
    });
    el.querySelector('#lines').addEventListener('click', (e) => { const i = e.target.dataset.rm; if (i != null) { lines.splice(i, 1); draw(); } });
    el.querySelector('#add-line').onclick = () => { lines.push({ ingredientId: st().ingredients[0].id, qty: 0.1, waste: 0.05 }); draw(); };
    el.querySelector('#del-recipe')?.addEventListener('click', () => { if (confirm('Xóa công thức của món này?')) { delete st().recipes[d.id]; S.save(); close(); toast('Đã xóa công thức'); } });
    el.querySelector('#save-dish').onclick = () => {
      const name = el.querySelector('#d-name').value.trim();
      if (!name) return toast('Cần nhập tên món');
      d.name = name; d.priority = el.querySelector('#d-prio').value;
      d.stores = [...el.querySelectorAll('[data-store]')].filter((c) => c.checked).map((c) => c.dataset.store);
      if (isNew) st().dishes.push(d);
      const keepDraft = draft && !el.querySelector('#d-checked').checked;
      const clean = lines.filter((l) => l.qty > 0).map(({ draft: _, ...l }) => (keepDraft ? { ...l, draft: true } : l));
      if (clean.length) st().recipes[d.id] = clean; else delete st().recipes[d.id];
      S.save(); close(); toast('Đã lưu ' + d.name);
    };
  });
}

// ----- Recipes overview -----
views['cong-thuc'] = () => {
  const L = S.stores().some((s) => s.id === curLoc()) ? curLoc() : 'ALL'; // the warehouse sells nothing: show every restaurant
  const here = (d) => L === 'ALL' || d.stores.includes(L);
  // search by name or code: accents and word order don't matter ("wolowina pho" finds "Pho wołowina")
  const q = sessionStorage.recipeQ || '', words = S.normName(q).split(' ').filter(Boolean);
  const hit = (d) => { const n = S.normName(d.name), id = d.id.toLowerCase(); return words.every((w) => n.includes(w) || (/^(mon)?\d{4}$/.test(w) && id.endsWith(w))); };
  const count = (list, all) => (words.length ? `${list.length} / ${all.length}` : all.length);
  const none = `<div class="empty">Không tìm thấy món nào khớp “${esc(q)}”.</div>`;
  // restaurants are imported on different days, so the 14 days end at this restaurant's own last sale
  const end = st().sales.reduce((m, s) => ((L === 'ALL' || s.locationId === L) && s.date > m ? s.date : m), '') || S.lastSalesDate();
  const sold = soldByDish(L, S.addDays(end, -13), end);
  const onlyDraft = sessionStorage.recipeDraft === '1';
  const bySold = (a, b) => (sold.get(b.id)?.qty || 0) - (sold.get(a.id)?.qty || 0);
  const haveAll = Object.keys(st().recipes).map((id) => S.dish(id)).filter((d) => d && here(d)).sort(bySold);
  const drafts = haveAll.filter((d) => S.isDraft(d.id)).length;
  const withAll = onlyDraft ? haveAll.filter((d) => S.isDraft(d.id)) : haveAll;
  const withR = withAll.filter(hit);
  const prioRank = { Cao: 0, 'Trung bình': 1, Thấp: 2 };
  const todoAll = st().dishes.filter((d) => d.active && here(d) && !st().recipes[d.id]).sort((a, b) => (sold.get(b.id)?.qty || 0) - (sold.get(a.id)?.qty || 0) || (prioRank[a.priority] ?? 1) - (prioRank[b.priority] ?? 1));
  const todo = todoAll.filter(hit);
  const perStore = S.stores().filter((s) => L === 'ALL' || s.id === L).map((s) => { const all = st().dishes.filter((d) => d.stores.includes(s.id)); const has = all.filter((d) => st().recipes[d.id]).length; return { s, all: all.length, has, draft: all.filter((d) => S.isDraft(d.id)).length }; });
  return `${demoNotice()}<div class="page-head"><div><div class="eyebrow">Công thức · ${esc(L === 'ALL' ? 'Tất cả cửa hàng' : locName(L))}</div><h1>Định lượng &amp; giá vốn<span class="dot">.</span></h1><p class="sub">Mỗi món bán ra trừ nguyên liệu theo định lượng × (1 + hao hụt). Món chưa có công thức thì không trừ kho.</p></div></div>
  <div class="tabs no-print" style="margin-bottom:18px">${[['ALL', 'Tất cả'], ...S.stores().map((s) => [s.id, s.name])].map(([id, t]) => `<button type="button" class="tab ${id === L ? 'active' : ''}" data-recloc="${id}" aria-pressed="${id === L}">${esc(t)}</button>`).join('')}
    <input class="inp" id="recipe-q" type="search" aria-label="Tìm món" placeholder="Tìm tên món hoặc mã" value="${esc(q)}" style="flex:1 1 220px;max-width:340px"></div>
  <div id="recipe-results"><div class="grid g3">${perStore.map((p) => `<div class="card kpi"><div class="label">${esc(p.s.name)}</div><div class="value" style="color:${COLORS[p.s.id]}">${p.has} / ${p.all}</div><div class="meta">món có công thức${p.draft ? ` · ${p.draft} là nháp` : ''}<div class="bar" style="margin-top:8px"><span style="width:${p.all ? (p.has / p.all) * 100 : 0}%;background:${COLORS[p.s.id]}"></span></div></div></div>`).join('')}</div>
  <div class="grid g2" style="margin-top:18px">
    <div class="card"><h2>Món đã có công thức (${count(withR, withAll)})</h2><div class="row small" style="margin-bottom:8px;gap:10px"><span style="flex:1 1 220px">${drafts ? `${drafts} công thức nháp là số ước tính, cần bếp kiểm tra. Món bán nhiều xếp trước.` : 'Món bán nhiều xếp trước.'}</span>${drafts || onlyDraft ? `<label class="row" style="gap:6px"><input type="checkbox" id="recipe-draft" ${onlyDraft ? 'checked' : ''}> Chỉ hiện nháp</label>` : ''}</div>
      <div class="table-wrap"><table><thead><tr><th>Món</th><th>Nguyên liệu</th><th class="num">Giá vốn</th></tr></thead><tbody>
      ${withR.map((d) => { const pc = S.portionCost(d.id); return `<tr class="clickable" data-dish="${d.id}"><td class="strong">${esc(d.name)}${S.isDraft(d.id) ? ' <span class="pill warn">Nháp</span>' : ''}<div class="small">${d.stores.join(', ')}</div></td><td class="small">${st().recipes[d.id].map((l) => `${esc(S.ing(l.ingredientId)?.name)} ${nf(l.qty, 3)}${esc(S.ing(l.ingredientId)?.unit)}`).join(' · ')}</td><td class="num">${pc == null ? '—' : nf(pc) + ' zł'}</td></tr>`; }).join('') || `<tr><td colspan="3">${words.length ? none : `<div class="empty">${onlyDraft ? 'Không còn công thức nháp.' : 'Chưa có món nào có công thức.'}</div>`}</td></tr>`}
      </tbody></table></div></div>
    <div class="card"><h2>Cần tạo công thức (${count(todo, todoAll)})</h2><div class="small" style="margin-bottom:8px">Xếp theo số phần bán 14 ngày đến ${fmtDate(end)}, rồi theo mức ưu tiên</div>
      ${todo.map((d) => `<div class="list-row"><div style="flex:1"><div class="strong">${esc(d.name)}</div><div class="small">${d.stores.join(', ')} · ${esc(S.dishGroup(d, L === 'ALL' ? null : L))}</div></div><span class="mono small">${sold.get(d.id)?.qty || 0} phần</span><button class="btn small" data-dish="${d.id}">Tạo</button></div>`).join('') || (words.length ? none : '<div class="empty">Tất cả món đã có công thức.</div>')}
    </div></div></div>`;
};

// ----- Catalog: ingredients & suppliers -----
// Categories of the ingredient list: [name, groups in it]. The last part of each list is the older group names.
const SECTIONS = [
  ['Thịt & hải sản', ['Thịt bò & bê', 'Thịt heo', 'Gia cầm', 'Thịt khác', 'Xương & nước dùng', 'Cá & hải sản', 'Thịt', 'Hải sản', 'Nước dùng']],
  ['Rau, củ & trái cây', ['Rau & nấm', 'Củ & quả nấu ăn', 'Rau thơm, hành & tỏi', 'Trái cây', 'Đồ muối chua', 'Rau', 'Rau quả']],
  ['Mì, gạo & đồ khô', ['Mì, bún & miến', 'Gạo', 'Bột & bánh tráng', 'Đồ khô', 'Mì/Bún', 'Gạo/Cơm']],
  ['Gia vị & nước sốt', ['Nước mắm, tương & dầu', 'Sốt & nước cốt', 'Gia vị khô', 'Gia vị', 'Sốt']],
  ['Trứng, sữa & đậu', ['Trứng', 'Sữa, bơ & phô mai', 'Đậu phụ', 'Sữa & bơ', 'Đậu/Chay']],
  ['Làm sẵn & đông lạnh', ['Nem, há cảo & bánh bao', 'Rau quả đông lạnh', 'Topping', 'Đông lạnh']],
  ['Đồ uống', ['Trà & cà phê', 'Nước ngọt & nước suối', 'Nước ép & pha chế', 'Đồ uống']],
  ['Bia & rượu', ['Bia', 'Rượu mạnh', 'Vang & rượu trái cây', 'Rượu & bia']],
  ['Bao bì', ['Bao bì']],
];
const GROUP_POS = new Map(SECTIONS.flatMap(([, gs], a) => gs.map((g, b) => [g, a * 100 + b])));
const groupPos = (g) => GROUP_POS.get(g) ?? 9999; // a group typed in by hand: at the end, under "Khác"
const sectionOf = (g) => SECTIONS[Math.floor(groupPos(g) / 100)]?.[0] || 'Khác';
const byGroup = (a, b) => groupPos(a.group) - groupPos(b.group) || a.group.localeCompare(b.group, 'vi');
const ingGroups = () => [...new Set(st().ingredients.map((i) => i.group))].sort((a, b) => byGroup({ group: a }, { group: b }));
const SUP_KINDS = ['Thực phẩm tươi', 'Đồ khô, gia vị & đông lạnh', 'Đồ uống', 'Bao bì', 'Khác'];
const supKind = (s) => {
  const g = (s.group || '').toLowerCase();
  if (!g) return 'Khác';
  if (/bao bì/.test(g)) return 'Bao bì';
  if (/uống|rượu|bia|trà|cà phê/.test(g)) return 'Đồ uống';
  if (/khô|gia vị|đông lạnh/.test(g)) return SUP_KINDS[1];
  return /thịt|gia cầm|hải sản|cá|rau|trái cây/.test(g) && !/há cảo/.test(g) ? SUP_KINDS[0] : SUP_KINDS[1];
};

views['danh-muc'] = () => {
  const tab = sessionStorage.catTab === 'ncc' ? 'ncc' : 'nl';
  const q = sessionStorage.catQ || '', words = S.normName(q).split(' ').filter(Boolean);
  const hit = (...t) => { const n = S.normName(t.join(' ')); return words.every((w) => n.includes(w)); };
  const none = `<div class="empty">Không tìm thấy “${esc(q)}”.</div>`;
  let body;
  if (tab === 'nl') {
    const found = st().ingredients.filter((i) => hit(i.id, i.name, i.group)).sort(byGroup);
    const names = [...SECTIONS.map(([n]) => n), 'Khác'].filter((n) => st().ingredients.some((i) => sectionOf(i.group) === n));
    const sec = names.includes(sessionStorage.catSec) ? sessionStorage.catSec : '';
    const tabs = `<div class="tabs"><button class="tab ${sec ? '' : 'active'}" data-catsec="">Tất cả (${found.length})</button>${names.map((n) => `<button class="tab ${n === sec ? 'active' : ''}" data-catsec="${esc(n)}">${esc(n)} (${found.filter((i) => sectionOf(i.group) === n).length})</button>`).join('')}</div>`;
    body = tabs + (names.filter((n) => !sec || n === sec).map((n) => {
      const ings = found.filter((i) => sectionOf(i.group) === n);
      if (!ings.length) return '';
      return `<div class="card"><h2>${esc(n)} (${ings.length})</h2>
    <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Mã</th><th>Tên</th><th>ĐV chuẩn</th><th>Tần suất kiểm</th><th class="num">Ngưỡng</th><th class="num">Giá TB</th><th>Nhà cung cấp</th><th>Ghi chú</th></tr></thead><tbody>
    ${ings.map((i, k) => `${i.group !== ings[k - 1]?.group ? `<tr class="group-row"><th colspan="8" scope="colgroup">${esc(i.group)} <span class="small">(${ings.filter((x) => x.group === i.group).length})</span></th></tr>` : ''}<tr class="clickable" data-ing="${i.id}"><td class="small">${i.id}</td><td class="strong">${esc(i.name)}${i.active ? '' : ' <span class="pill">Ngừng</span>'}</td><td>${esc(i.unit)}</td><td class="small">${esc(i.freq)}</td><td class="num">${nf(i.threshold)}</td><td class="num">${S.unitCost(i.id) == null ? '—' : nf(S.unitCost(i.id)) + ' zł'}</td><td class="small">${esc(S.supplier(mainSupplier(i))?.name || '—')}</td><td class="small">${esc(i.note)}</td></tr>`).join('')}
    </tbody></table></div></div>`;
    }).join('') || `<div class="card">${none}</div>`);
  } else {
    const items = new Map();
    for (const i of st().ingredients) { const id = mainSupplier(i); if (!items.has(id)) items.set(id, []); items.get(id).push(i); }
    const found = st().suppliers.filter((s) => hit(s.id, s.name, s.group, s.contact));
    body = SUP_KINDS.map((n) => {
      const sups = found.filter((s) => supKind(s) === n);
      if (!sups.length) return '';
      return `<div class="card"><h2>${esc(n)} (${sups.length})</h2>
    <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Mã</th><th>Tên</th><th>Nhóm hàng</th><th>Liên hệ</th><th>Điện thoại</th><th>Email</th><th>Mặt hàng</th></tr></thead><tbody>
    ${sups.map((s) => { const own = (items.get(s.id) || []).slice().sort(byGroup), gs = [...new Set(own.map((i) => i.group))]; return `<tr class="clickable" data-sup="${s.id}"><td class="small">${s.id}</td><td class="strong">${esc(s.name)}</td><td class="small">${esc(s.group)}</td><td>${esc(s.contact)}</td><td>${esc(s.phone)}</td><td>${esc(s.email)}</td><td class="small">${own.length ? `<b>${own.length}</b> · ${esc(gs.join(', '))}` : '—'}</td></tr>`; }).join('')}
    </tbody></table></div></div>`;
    }).join('') || `<div class="card">${none}</div>`;
    body = `<p class="small">Bấm vào dòng để điền tên thật, người liên hệ, điện thoại và xem các mặt hàng.</p>` + body;
  }
  return `<div class="page-head"><div><div class="eyebrow">Danh mục</div><h1>Nguyên liệu &amp; nhà cung cấp<span class="dot">.</span></h1><p class="sub">Danh sách chuẩn dùng cho nhập hàng, kiểm kho và công thức. Ngưỡng chênh lệch quyết định khi nào một dòng bị đánh dấu KIỂM TRA.</p></div>
    <div class="row"><a class="btn" href="#/nhan-qr">In nhãn QR cho kệ</a><button class="btn" data-act="new-supplier">Thêm nhà cung cấp</button><button class="btn primary" data-act="new-ing">Thêm nguyên liệu</button></div></div>
  <div class="row" style="margin-bottom:12px"><div class="row" style="gap:8px"><button class="btn ${tab === 'nl' ? 'primary' : ''}" aria-pressed="${tab === 'nl'}" data-cattab="nl">Nguyên liệu (${st().ingredients.length})</button><button class="btn ${tab === 'ncc' ? 'primary' : ''}" aria-pressed="${tab === 'ncc'}" data-cattab="ncc">Nhà cung cấp (${st().suppliers.length})</button></div>
    <input class="inp" id="cat-q" type="search" aria-label="Tìm trong danh mục" placeholder="${tab === 'nl' ? 'Tìm nguyên liệu, nhóm hoặc mã' : 'Tìm nhà cung cấp, nhóm hàng hoặc mã'}" value="${esc(q)}" style="flex:1 1 220px;max-width:340px"></div>
  <div id="cat-results">${body}</div>`;
};

function ingDrawer(id) {
  const isNew = !id;
  const i = isNew ? { id: 'NL' + String(st().ingredients.length + 1).padStart(3, '0'), name: '', group: '', unit: 'kg', freq: 'Hàng ngày', threshold: 0.5, active: true, note: '' } : { ...S.ing(id) };
  const groups = ingGroups();
  drawer(`<div class="eyebrow">${i.id}</div><h2>${isNew ? 'Nguyên liệu mới' : esc(i.name)}</h2>
    <div class="form-grid" style="margin-top:14px">
      <label class="field" style="grid-column:1/-1">Tên<input id="i-name" value="${esc(i.name)}"></label>
      <label class="field">Nhóm<input id="i-group" list="grp" value="${esc(i.group)}"><datalist id="grp">${groups.map((g) => `<option>${esc(g)}</option>`).join('')}</datalist></label>
      <label class="field">Đơn vị chuẩn<input id="i-unit" value="${esc(i.unit)}"></label>
      <label class="field">Tần suất kiểm<select id="i-freq">${['Hàng ngày', 'Hàng tuần', 'Hàng tháng'].map((f) => `<option ${f === i.freq ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="field">Ngưỡng chênh lệch<input id="i-thr" type="number" step="any" value="${i.threshold}"></label>
      <label class="field">Tồn tối thiểu (cả hệ thống)<input id="i-par" type="number" step="any" value="${i.par ?? ''}" placeholder="không đặt"></label>
      <label class="field">Nhà cung cấp chính<select id="i-sup">${st().suppliers.map((s) => `<option value="${s.id}" ${s.id === (isNew ? '' : mainSupplier(i)) ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
      <label class="field" id="i-price-label">${esc(`Giá nhập (zł / ${i.unit}, chưa VAT)`)}<input id="i-price" type="number" step="any" min="0" inputmode="decimal" placeholder="chưa có giá"></label>
      <p class="small" id="i-price-note" style="grid-column:1/-1;margin:-4px 0 0"></p>
      <label class="row small" style="gap:6px"><input type="checkbox" id="i-active" ${i.active ? 'checked' : ''}> Đang dùng</label>
      <label class="field" style="grid-column:1/-1">Ghi chú<textarea id="i-note" rows="3">${esc(i.note)}</textarea></label>
    </div>
    ${isNew ? '' : `<h3 style="margin-top:20px">Mã vạch đã gắn</h3><div id="bc-list"></div><p class="small">Mã mới được gắn khi quét lần đầu ở Kiểm kho hoặc Nhập hàng. Nhãn kệ: <span class="mono">AC:${i.id}</span></p>`}
    <div class="row end" style="margin-top:18px"><button class="btn primary" id="save">Lưu</button></div>`, (el, close) => {
    const drawBc = () => {
      const list = st().barcodes.filter((b) => b.ingredientId === i.id);
      const box = el.querySelector('#bc-list'); if (!box) return;
      box.innerHTML = list.length ? list.map((b) => `<div class="list-row"><span class="mono" style="flex:1">${esc(b.code)}${b.variableWeight ? '… <span class="pill">tem cân</span>' : ''}<div class="small">${esc(b.label || '')}${b.variableWeight ? '' : ` · 1 lần quét = ${nf(b.factor, 3)} ${esc(i.unit)}`}</div></span><button class="btn small ghost" data-bc="${esc(b.code)}">Gỡ</button></div>`).join('') : '<div class="small">Chưa có.</div>';
      box.querySelectorAll('[data-bc]').forEach((btn) => (btn.onclick = () => { st().barcodes = st().barcodes.filter((b) => b.code !== btn.dataset.bc); S.persist(); drawBc(); }));
    };
    drawBc();
    // purchase price: kept on the main supplier's product line, per standard unit (a carton price is divided by its size)
    const supItem = (sid) => st().supplierItems.find((x) => x.supplierId === sid && x.ingredientId === i.id);
    const fillPrice = () => {
      const si = supItem(el.querySelector('#i-sup').value);
      const perUnit = si?.price ? S.round(si.price / (si.factor || 1), 4) : '';
      el.querySelector('#i-price').value = perUnit;
      const rs = st().receipts.filter((r) => r.ingredientId === i.id && r.unitPrice);
      el.querySelector('#i-price-note').textContent = rs.length
        ? `Giá vốn đang dùng giá trung bình từ ${rs.length} phiếu nhập: ${nf(S.unitCost(i.id))} zł / ${i.unit}. Giá ở đây chỉ dùng khi chưa có phiếu nhập.`
        : si && si.factor !== 1 ? `Mua theo ${si.buyUnit} (1 ${si.buyUnit} = ${nf(si.factor)} ${i.unit}): nhập giá cho 1 ${i.unit}.` : '';
    };
    fillPrice();
    el.querySelector('#i-sup').onchange = () => { if (supItem(el.querySelector('#i-sup').value)?.price) fillPrice(); };
    el.querySelector('#i-unit').oninput = (e) => { el.querySelector('#i-price-label').firstChild.textContent = `Giá nhập (zł / ${e.target.value.trim() || 'kg'}, chưa VAT)`; };
    el.querySelector('#save').onclick = () => {
      const v = (s) => el.querySelector(s).value.trim();
      if (!v('#i-name')) return toast('Cần nhập tên');
      Object.assign(i, { name: v('#i-name'), group: v('#i-group') || 'Khác', unit: v('#i-unit') || 'kg', freq: v('#i-freq'), threshold: +v('#i-thr') || 0, active: el.querySelector('#i-active').checked, note: v('#i-note'), par: v('#i-par') === '' ? null : +v('#i-par'), supplierId: v('#i-sup') });
      const raw = v('#i-price'), price = raw === '' ? null : Number(raw);
      if (price != null && !(price >= 0)) return toast('Giá nhập không hợp lệ');
      if (isNew) st().ingredients.push(i); else Object.assign(S.ing(id), i);
      let si = supItem(i.supplierId);
      if (!si && price != null) st().supplierItems.push((si = { supplierId: i.supplierId, ingredientId: i.id, buyUnit: i.unit, factor: 1, price: null, note: '' }));
      if (si) si.price = price == null ? null : S.round(price * (si.factor || 1), 4);
      S.save(); close(); toast('Đã lưu ' + i.name);
    };
  });
}
function supplierItemsHtml(id) {
  const own = st().ingredients.filter((i) => mainSupplier(i) === id).sort(byGroup);
  if (!own.length) return '<p class="small" style="margin-top:16px">Chưa có nguyên liệu nào lấy nhà cung cấp này làm nhà cung cấp chính.</p>';
  const item = (i) => { const x = st().supplierItems.find((y) => y.supplierId === id && y.ingredientId === i.id); return esc(i.name) + (x && x.factor !== 1 ? ` (1 ${esc(x.buyUnit)} = ${nf(x.factor)} ${esc(i.unit)})` : ''); };
  return `<h3 style="margin-top:20px">Mặt hàng (${own.length})</h3>${[...new Set(own.map((i) => i.group))].map((g) => `<div class="list-row"><div><div class="strong">${esc(g)}</div><div class="small">${own.filter((i) => i.group === g).map(item).join(', ')}</div></div></div>`).join('')}`;
}
function supDrawer(id) {
  const isNew = !id;
  const s = isNew ? { id: 'NCC' + String(st().suppliers.length + 1).padStart(3, '0'), name: '', group: '', contact: '', phone: '', email: '', note: '' } : { ...S.supplier(id) };
  drawer(`<div class="eyebrow">${s.id}</div><h2>${isNew ? 'Nhà cung cấp mới' : esc(s.name)}</h2>
    <div class="form-grid" style="margin-top:14px">${[['name', 'Tên'], ['nip', 'NIP'], ['group', 'Nhóm hàng'], ['contact', 'Người liên hệ'], ['phone', 'Điện thoại'], ['email', 'Email'], ['note', 'Ghi chú giao hàng']].map(([k, t]) => `<label class="field">${t}<input data-k="${k}" value="${esc(s[k])}"></label>`).join('')}</div>
    ${isNew ? '' : supplierItemsHtml(id)}
    <div class="row end" style="margin-top:18px"><button class="btn primary" id="save">Lưu</button></div>`, (el, close) => {
    el.querySelector('#save').onclick = () => {
      el.querySelectorAll('[data-k]').forEach((x) => (s[x.dataset.k] = x.value.trim()));
      if (!s.name) return toast('Cần nhập tên');
      if (isNew) st().suppliers.push(s); else Object.assign(S.supplier(id), s);
      S.save(); close(); toast('Đã lưu ' + s.name);
    };
  });
}

// ----- Purchasing: shopping list, store top-ups, orders -----
const GROUP_SUPPLIER = { 'Cá & hải sản': 'NCC002', 'Hải sản': 'NCC002', 'Nước dùng': 'NCC005', 'Đồ muối chua': 'NCC005', 'Mì, bún & miến': 'NCC004', 'Gạo': 'NCC004', 'Mì/Bún': 'NCC004', 'Gạo/Cơm': 'NCC004' };
const SECTION_SUPPLIER = { 'Thịt & hải sản': 'NCC001', 'Rau, củ & trái cây': 'NCC003', 'Làm sẵn & đông lạnh': 'NCC009', 'Đồ uống': 'NCC006', 'Bia & rượu': 'NCC007', 'Bao bì': 'NCC008' };
function mainSupplier(i) {
  if (i.supplierId && S.supplier(i.supplierId)) return i.supplierId;
  const si = st().supplierItems.find((x) => x.ingredientId === i.id);
  if (si && S.supplier(si.supplierId)) return si.supplierId;
  if (/rượu|cồn/i.test(i.name)) return 'NCC007';
  return GROUP_SUPPLIER[i.group] || SECTION_SUPPLIER[sectionOf(i.group)] || 'NCC005';
}
function buyInfo(ingId, supId) {
  const si = st().supplierItems.find((x) => x.ingredientId === ingId && x.supplierId === supId) || st().supplierItems.find((x) => x.ingredientId === ingId);
  return { unit: si?.buyUnit || S.ing(ingId).unit, factor: si?.factor || 1 };
}
function roundBuy(qty, buy, unit) {
  if (buy.factor > 1) return Math.ceil(qty / buy.factor - 1e-9);
  if (/^(pcs|chai|szt)$/i.test(unit)) return Math.ceil(qty - 1e-9);
  return Math.ceil(qty * 2 - 1e-9) / 2; // kg / l: half units
}
const onOrder = (ingId) => st().orders.filter((o) => o.status === 'ordered').flatMap((o) => o.lines).filter((l) => l.ingredientId === ingId).reduce((a, l) => a + l.qty, 0);
const dailyUse = (locId, ingId) => avgDailyUse(locId, ingId, S.lastSalesDate(), 14);
const stockNow = (locId, ingId) => Math.max(0, S.expectedAt(locId, ingId, S.todayISO()).expected);
const getJ = (k, d) => JSON.parse(sessionStorage[k] || JSON.stringify(d));
const setJ = (k, v) => { sessionStorage[k] = JSON.stringify(v); };

function purchasePlan() {
  const days = +(sessionStorage.buyDays || 3), safety = +(sessionStorage.buySafety || 1);
  const edits = getJ('buyEdits', {});
  const lines = [], noData = [];
  for (const i of st().ingredients.filter((x) => x.active)) {
    const daily = S.stores().reduce((a, s) => a + dailyUse(s.id, i.id), 0);
    const stock = st().locations.reduce((a, l) => a + stockNow(l.id, i.id), 0);
    const ordered = onOrder(i.id);
    const need = daily * (days + safety);
    let short = need - stock - ordered;
    if (i.par) short = Math.max(short, i.par - stock - ordered);
    const supplierId = mainSupplier(i), buy = buyInfo(i.id, supplierId);
    const suggested = short > 1e-6 ? roundBuy(short, buy, i.unit) : 0;
    const buyQty = edits[i.id] !== undefined ? edits[i.id] : suggested;
    if (!daily && !i.par && edits[i.id] === undefined) { noData.push(i); continue; }
    if (buyQty > 0 || (edits[i.id] === undefined && suggested > 0)) lines.push({ i, daily, stock, ordered, need, short, supplierId, buy, suggested, buyQty, manual: edits[i.id] !== undefined && !suggested });
  }
  return { days, safety, lines, noData };
}

function orderText(supplierId, lines, locId, date) {
  const s = S.supplier(supplierId), l = S.loc(locId);
  return `Đơn đặt hàng Asian City · ${fmtDate(date)}\nGửi: ${s?.name || ''}\nGiao đến: ${l?.name || ''}${l?.address ? ', ' + l.address : ''}\n\n` +
    lines.map((x) => `- ${S.ing(x.ingredientId).name}: ${nf(x.buyQty, 2)} ${x.buyUnit}${x.factor !== 1 ? ` (= ${nf(x.qty, 2)} ${S.ing(x.ingredientId).unit})` : ''}`).join('\n') + '\n\nCảm ơn!';
}
function messageDrawer(text, supplierId) {
  const s = S.supplier(supplierId);
  drawer(`<h2>Tin nhắn đặt hàng</h2><p class="small">Gửi cho ${esc(s?.name)} qua tin nhắn, Zalo, WhatsApp hoặc email.</p>
    <textarea class="inp" id="msg" rows="14" style="width:100%;margin-top:10px">${esc(text)}</textarea>
    <div class="row end" style="margin-top:12px">${s?.phone ? `<a class="btn" href="sms:${esc(s.phone)}?&body=${encodeURIComponent(text)}">SMS</a>` : ''}${s?.email ? `<a class="btn" href="mailto:${esc(s.email)}?subject=${encodeURIComponent('Zamówienie / Đơn hàng Asian City')}&body=${encodeURIComponent(text)}">Email</a>` : ''}<button class="btn primary" id="copy">Sao chép</button></div>
    ${!s?.phone && !s?.email ? '<p class="small">Điền điện thoại / email nhà cung cấp ở Nguyên liệu &amp; NCC để gửi thẳng từ đây.</p>' : ''}`, (el) => {
    el.querySelector('#copy').onclick = async () => {
      const t = el.querySelector('#msg');
      try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); }
      toast('Đã sao chép');
    };
  });
}

const MUA_TABS = [['de-xuat', 'Danh sách mua'], ['cap-hang', 'Cấp hàng cho cửa hàng'], ['don', 'Đơn đã đặt'], ['hoa-don', 'Hóa đơn']];
views['mua-hang'] = (sub = 'de-xuat') => {
  const open = st().orders.filter((o) => o.status === 'ordered').length;
  const tabs = `<div class="tabs no-print">${MUA_TABS.map(([id, t]) => `<a class="tab ${sub === id ? 'active' : ''}" href="#/mua-hang/${id}">${t}${id === 'don' && open ? ` (${open})` : ''}</a>`).join('')}</div>`;
  return `${demoNotice()}<div class="page-head"><div><div class="eyebrow">Mua hàng</div><h1>Danh sách mua hàng<span class="dot">.</span></h1><p class="sub">Đề xuất từ tồn kho hiện tại, lượng dùng 14 ngày qua và hàng đang đặt. Kiểm tra, sửa số rồi gửi cho nhà cung cấp.</p></div></div>` + tabs + (MUA[sub] || MUA['de-xuat'])();
};
const MUA = {};

MUA['de-xuat'] = () => {
  const p = purchasePlan();
  const bySup = new Map();
  for (const l of p.lines) { if (!bySup.has(l.supplierId)) bySup.set(l.supplierId, []); bySup.get(l.supplierId).push(l); }
  const dest = sessionStorage.buyLoc || 'KHO';
  const total = p.lines.reduce((a, l) => a + l.buyQty * l.buy.factor * (S.unitCost(l.i.id) || 0), 0);
  return `<div class="card"><div class="form-grid">
      <label class="field">Mua đủ dùng cho (ngày)<input type="number" min="1" id="buy-days" value="${p.days}"></label>
      <label class="field">Dự phòng thêm (ngày)<input type="number" min="0" id="buy-safety" value="${p.safety}"></label>
      <label class="field">Giao đến<select id="buy-loc">${locOptions(dest)}</select></label>
      <div class="field">Ước tính tổng<span class="strong" style="font-size:20px;color:var(--ink)">${money(total)}</span></div>
    </div>
    <p class="small" style="margin-top:10px">Cần mua = dùng/ngày (cả 3 cửa hàng) × (${p.days} + ${p.safety} ngày) − tồn hiện có ở mọi nơi − hàng đang đặt. Nếu nguyên liệu có “tồn tối thiểu”, luôn mua đủ mức đó. Làm tròn theo đơn vị mua (thùng, bao…).</p>${Object.keys(st().recipes).some(S.isDraft) ? '<p class="small"><span class="pill warn">Ước tính</span> Một phần số lượng dựa trên công thức nháp chưa được bếp kiểm tra. Xem lại trước khi đặt hàng.</p>' : ''}</div>
  ${[...bySup.entries()].map(([sid, lines]) => {
    const s = S.supplier(sid);
    const sum = lines.reduce((a, l) => a + l.buyQty * l.buy.factor * (S.unitCost(l.i.id) || 0), 0);
    return `<div class="card"><div class="card-head"><div><h2>${esc(s?.name)}</h2><div class="small">${esc(s?.group)}${s?.phone ? ' · ' + esc(s.phone) : ''}${s?.contact ? ' · ' + esc(s.contact) : ''} · ${lines.length} mặt hàng · ${money(sum)}</div></div>
      <div class="row"><button class="btn" data-msg="${sid}">Tin nhắn</button><button class="btn primary" data-order="${sid}">Tạo đơn đặt hàng</button></div></div>
      <div class="table-wrap"><table><thead><tr><th>Nguyên liệu</th><th class="num hide-m">Tồn hiện có</th><th class="num hide-m">Đang đặt</th><th class="num hide-m">Dùng / ngày</th><th class="num">Mua</th><th class="num hide-m">Ước tính</th><th></th></tr></thead><tbody>
      ${lines.map((l) => `<tr><td class="strong">${esc(l.i.name)}${l.i.par ? `<div class="small">tối thiểu ${nf(l.i.par)} ${esc(l.i.unit)}</div>` : ''}${l.manual ? '<div class="small">thêm tay</div>' : ''}</td>
        <td class="num hide-m">${nf(l.stock, 1)} ${esc(l.i.unit)}</td><td class="num hide-m">${l.ordered ? nf(l.ordered, 1) : '—'}</td><td class="num hide-m">${l.daily ? nf(l.daily, 2) : '—'}</td>
        <td class="num"><input class="inp" type="number" step="any" min="0" data-buy="${l.i.id}" value="${l.buyQty}" style="width:80px"> <span class="small">${esc(l.buy.unit)}</span>${l.buy.factor !== 1 ? `<div class="small">= ${nf(l.buyQty * l.buy.factor)} ${esc(l.i.unit)}</div>` : ''}${l.buyQty !== l.suggested && l.suggested ? `<div class="small">đề xuất ${nf(l.suggested)}</div>` : ''}</td>
        <td class="num hide-m">${S.unitCost(l.i.id) ? money(l.buyQty * l.buy.factor * S.unitCost(l.i.id)) : '—'}</td>
        <td><button class="btn small ghost" data-buyrm="${l.i.id}">✕</button></td></tr>`).join('')}
      </tbody></table></div></div>`;
  }).join('') || '<div class="card empty">Không có gì cần mua với các thông số này.</div>'}
  <div class="card"><h2>Thêm mặt hàng</h2>
    <div class="row" style="margin-top:10px"><select class="inp" id="add-ing" style="flex:1;min-width:200px">${ingOptions()}</select><input class="inp" type="number" step="any" min="0" id="add-qty" placeholder="Số lượng (đơn vị mua)" style="width:180px"><button class="btn" data-act="buy-add">Thêm</button></div>
    ${p.noData.length ? `<p class="small" style="margin-top:12px"><b>Chưa dự báo được ${p.noData.length} mặt hàng</b> (chưa có công thức nên chưa biết lượng dùng): ${p.noData.map((i) => esc(i.name)).join(', ')}. Đặt “tồn tối thiểu” cho chúng ở mục Nguyên liệu &amp; NCC, hoặc thêm tay ở trên.</p>` : ''}
    ${Object.keys(getJ('buyEdits', {})).length ? '<button class="btn small ghost" data-act="buy-reset" style="margin-top:8px">Bỏ mọi chỉnh sửa, quay về đề xuất</button>' : ''}</div>`;
};

MUA['cap-hang'] = () => {
  const days = +(sessionStorage.capDays || 2);
  const edits = getJ('capEdits', {});
  const cards = S.stores().map((s) => {
    const lines = [];
    for (const i of st().ingredients.filter((x) => x.active)) {
      const daily = dailyUse(s.id, i.id); if (!daily && edits[s.id + ':' + i.id] === undefined) continue;
      const stock = stockNow(s.id, i.id), kho = stockNow('KHO', i.id);
      const sug = Math.max(0, Math.ceil((daily * days - stock) * 10) / 10);
      const qty = edits[s.id + ':' + i.id] ?? sug;
      if (qty > 0 || sug > 0) lines.push({ i, daily, stock, kho, sug, qty });
    }
    return `<div class="card"><div class="card-head"><div><h2 style="color:${COLORS[s.id]}">${esc(s.name)}</h2><div class="small">${lines.length} mặt hàng cần cấp từ kho trung tâm</div></div>${lines.length ? `<button class="btn primary" data-cap="${s.id}">Tạo phiếu chuyển kho</button>` : ''}</div>
      ${lines.length ? `<div class="table-wrap"><table><thead><tr><th>Nguyên liệu</th><th class="num hide-m">Tồn cửa hàng</th><th class="num hide-m">Dùng / ngày</th><th class="num">Cấp</th><th class="num">Kho còn</th></tr></thead><tbody>
      ${lines.map((l) => `<tr><td class="strong">${esc(l.i.name)}</td><td class="num hide-m">${nf(l.stock, 1)}</td><td class="num hide-m">${nf(l.daily, 2)}</td><td class="num"><input class="inp" type="number" step="any" min="0" data-capq="${s.id}:${l.i.id}" value="${l.qty}" style="width:80px"> <span class="small">${esc(l.i.unit)}</span></td><td class="num">${l.kho < l.qty ? `<span class="pill check">${nf(l.kho, 1)}</span>` : nf(l.kho, 1)}</td></tr>`).join('')}
      </tbody></table></div>` : '<div class="empty" style="padding:14px">Đủ hàng.</div>'}</div>`;
  }).join('');
  return `<div class="card"><div class="row"><label class="field">Cấp đủ dùng cho (ngày)<input type="number" min="1" id="cap-days" value="${days}"></label><p class="small" style="flex:1;margin:0">Cấp = dùng/ngày × ${days} − tồn ở cửa hàng. Ô đỏ ở “Kho còn” nghĩa là kho trung tâm không đủ: thêm vào danh sách mua.</p></div></div>${cards}`;
};

MUA['don'] = () => {
  const list = [...st().orders].sort((a, b) => (a.date < b.date ? 1 : -1));
  if (!list.length) return '<div class="card empty">Chưa có đơn nào. Tạo đơn từ tab Danh sách mua.</div>';
  return list.map((o) => {
    const sum = o.lines.reduce((a, l) => a + l.qty * (l.price || 0), 0);
    return `<div class="card"><div class="card-head"><div><h2>${esc(S.supplier(o.supplierId)?.name)}</h2><div class="small">${o.id} · đặt ${fmtDate(o.date)} · giao đến ${esc(S.loc(o.locationId)?.name)} · ${money(sum)}</div></div>
      <div class="row">${o.status === 'ordered' ? `<span class="pill warn">Đang chờ hàng</span><button class="btn" data-omsg="${o.id}">Tin nhắn</button><button class="btn ghost" data-ocancel="${o.id}">Hủy</button><button class="btn primary" data-orecv="${o.id}">Nhận hàng</button>` : `<span class="pill ok">Đã nhận ${fmtDate(o.receivedDate)}</span>`}</div></div>
      <div class="small">${o.lines.map((l) => `${esc(S.ing(l.ingredientId)?.name)} ${nf(l.buyQty)} ${esc(l.buyUnit)}`).join(' · ')}</div></div>`;
  }).join('');
};

function createOrder(sid) {
  const p = purchasePlan();
  const lines = p.lines.filter((l) => l.supplierId === sid && l.buyQty > 0).map((l) => ({ ingredientId: l.i.id, buyQty: l.buyQty, buyUnit: l.buy.unit, factor: l.buy.factor, qty: S.round(l.buyQty * l.buy.factor, 3), price: S.unitCost(l.i.id) }));
  if (!lines.length) return toast('Đơn trống');
  const date = S.todayISO();
  const o = { id: `DH-${date.replace(/-/g, '')}-${sid}-${st().orders.length + 1}`, date, supplierId: sid, locationId: sessionStorage.buyLoc || 'KHO', status: 'ordered', lines };
  st().orders.push(o);
  const e = getJ('buyEdits', {}); lines.forEach((l) => delete e[l.ingredientId]); setJ('buyEdits', e);
  S.save(); toast('Đã tạo đơn ' + o.id);
  messageDrawer(orderText(sid, lines, o.locationId, date), sid);
}
function receiveOrder(id) {
  const o = st().orders.find((x) => x.id === id);
  setBatch(o.lines.map((l) => ({ ingredientId: l.ingredientId, qty: l.qty, price: l.price ? S.round(l.price, 2) : null })));
  sessionStorage.recvOrderId = o.id; sessionStorage.recvSupplier = o.supplierId; sessionStorage.recvLoc = o.locationId;
  location.hash = '#/kho/nhap';
  toast('Kiểm số thực nhận, quét nếu cần, rồi lưu');
}

// ----- KSeF invoices (FA(2)/FA(3) XML) -> costs and receipts -----
// Reads the structured invoice XML that KSeF stores. Element names are matched without namespaces so
// both schema versions work. The live KSeF API fetch needs a server holding the company's KSeF token;
// it will feed the same importInvoices() later.
const xText = (el, name) => { const n = el && [...el.getElementsByTagNameNS('*', name)][0]; return n ? n.textContent.trim() : ''; };
const xNum = (el, name) => { const t = xText(el, name); return t === '' ? null : parseFloat(t.replace(',', '.')); };
const normKey = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

function parseKsefXml(text, fileName) {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Không đọc được XML');
  const root = doc.documentElement;
  if (root.localName !== 'Faktura') throw new Error('Không phải hóa đơn KSeF (thiếu thẻ Faktura)');
  const seller = [...root.getElementsByTagNameNS('*', 'Podmiot1')][0];
  const fa = [...root.getElementsByTagNameNS('*', 'Fa')][0];
  const lines = [...root.getElementsByTagNameNS('*', 'FaWiersz')].map((w) => {
    const qty = xNum(w, 'P_8B') ?? 1;
    const vat = parseFloat(xText(w, 'P_12')) || 0;
    let net = xNum(w, 'P_9A'); // net unit price
    if (net == null && xNum(w, 'P_11') != null) net = xNum(w, 'P_11') / qty;
    if (net == null && xNum(w, 'P_9B') != null) net = xNum(w, 'P_9B') / (1 + vat / 100); // gross-priced invoices
    if (net == null && xNum(w, 'P_11A') != null) net = xNum(w, 'P_11A') / qty / (1 + vat / 100);
    return { no: xText(w, 'NrWierszaFa'), name: xText(w, 'P_7'), index: xText(w, 'Indeks'), gtin: xText(w, 'GTIN'), unit: xText(w, 'P_8A') || 'szt', qty, net: net ?? 0, vat };
  });
  return {
    file: fileName,
    nip: xText(seller, 'NIP'), sellerName: xText(seller, 'Nazwa'),
    number: xText(fa, 'P_2'), date: xText(fa, 'P_1') || S.todayISO(), currency: xText(fa, 'KodWaluty') || 'PLN',
    gross: xNum(fa, 'P_15'), lines,
  };
}

function invoiceSupplier(inv) {
  return st().suppliers.find((s) => s.nip && s.nip.replace(/\D/g, '') === inv.nip.replace(/\D/g, ''));
}
function lineMatch(inv, line) {
  const key = line.gtin || line.index || normKey(line.name);
  const m = st().invoiceMaps.find((x) => x.nip === inv.nip && x.key === key);
  if (m) return { key, ingredientId: m.ingredientId, factor: m.factor, known: true };
  if (line.gtin) { const b = st().barcodes.find((x) => x.code === line.gtin && !x.variableWeight); if (b) return { key, ingredientId: b.ingredientId, factor: b.factor, known: true }; }
  return { key, ingredientId: undefined, factor: 1, known: false };
}

// ----- KSeF API connection (via the local connector in tools/serve.py; token stays on the computer) -----
async function ksefApi(path, body) {
  if (S.mode === 'cloud') {
    const [name, rest] = path.split(/[/?]/, 2);
    const args = name === 'purchases' ? { from: new URLSearchParams(path.split('?')[1]).get('from') } : name === 'invoice' ? { ksefNumber: decodeURIComponent(path.slice(8)) } : body || {};
    return S.cloud.callFunction('ksef', { action: name, ...args });
  }
  if (S.mode === 'demo') throw Object.assign(new Error('Bản dùng thử không kết nối KSeF.'), { status: 0 });
  let r;
  try {
    r = await fetch('/api/ksef/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch { throw new Error('Không gọi được bộ kết nối KSeF trên máy.'); }
  const isJson = (r.headers.get('content-type') || '').includes('json');
  if (!r.ok) { const j = isJson ? await r.json().catch(() => ({})) : {}; const e = new Error(j.error || `Lỗi ${r.status}`); e.status = r.status; throw e; }
  return isJson ? r.json() : r.text();
}
const KSEF_ENVS = { prod: 'Chính thức (dữ liệu thật)', demo: 'Demo (thử, dữ liệu thật của công ty)', test: 'Test (dữ liệu giả)' };

async function mountKsefConn(box) {
  let s;
  try { s = await ksefApi('status'); } catch (e) {
    box.innerHTML = `<div class="small"><b>Kết nối KSeF tự động</b> cần mở app qua bộ chạy trên máy: <code>python3 tools/serve.py</code> rồi vào <code>http://localhost:5178</code>. ${e.status === 403 ? 'Không dùng được qua đường link chia sẻ ra ngoài, để bảo vệ token.' : ''}</div>`;
    return;
  }
  const since = s.lastSync ? new Date(s.lastSync) : null;
  box.innerHTML = `<div class="card-head" style="margin-bottom:8px"><div><h3>Kết nối KSeF</h3><div class="small">${s.configured ? `NIP ${esc(s.nip)} · ${esc(KSEF_ENVS[s.env])}${s.lastOk ? ` · lần tải gần nhất ${fmtDate(s.lastOk.slice(0, 10))} ${s.lastOk.slice(11, 16)} UTC` : ' · chưa tải lần nào'}` : 'Chưa kết nối'}</div></div>
      ${s.configured ? `<button class="btn primary" id="kc-sync">Tải hóa đơn mới</button>` : ''}</div>
    <div id="kc-msg" class="small" style="margin-bottom:8px"></div>
    <details ${s.configured ? '' : 'open'}><summary class="small strong" style="cursor:pointer">Cài đặt kết nối</summary>
      <div class="form-grid" style="margin-top:10px">
        <label class="field">Môi trường<select id="kc-env">${Object.entries(KSEF_ENVS).map(([k, v]) => `<option value="${k}" ${k === s.env ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="field">NIP công ty (người mua)<input id="kc-nip" class="inp" inputmode="numeric" value="${esc(s.nip)}" placeholder="10 chữ số"></label>
        <label class="field">Token KSeF<input id="kc-token" class="inp" type="password" autocomplete="off" placeholder="${s.hasToken ? 'Đã lưu, để trống nếu không đổi' : 'Dán token vào đây'}"></label>
        ${!since ? `<label class="field">Tải hóa đơn từ ngày<input id="kc-from" class="inp" type="date" value="${S.addDays(S.todayISO(), -30)}"></label>` : ''}
      </div>
      <p class="small" style="margin:6px 0 10px">Tạo token trong Aplikacja Podatnika KSeF → Tokeny, chỉ cần quyền <b>przeglądanie faktur</b> (InvoiceRead). Token được lưu trong file trên máy này, không lưu trong trình duyệt và không gửi đi đâu ngoài KSeF.</p>
      <div class="row"><button class="btn primary" id="kc-save">Lưu và kiểm tra</button>${s.hasToken ? '<button class="btn" id="kc-forget">Xóa token khỏi máy</button>' : ''}</div>
    </details>`;
  const msg = (t, bad) => { const m = box.querySelector('#kc-msg'); m.innerHTML = t; m.style.color = bad ? 'var(--accent)' : ''; };
  box.querySelector('#kc-save').onclick = async (e) => {
    e.target.disabled = true; msg('Đang lưu và đăng nhập thử vào KSeF…');
    try {
      await ksefApi('config', { env: box.querySelector('#kc-env').value, nip: box.querySelector('#kc-nip').value, token: box.querySelector('#kc-token').value || undefined });
      const f = box.querySelector('#kc-from'); if (f) sessionStorage.ksefFrom = f.value;
      await ksefApi('test', {});
      toast('Đã kết nối KSeF'); mountKsefConn(box);
    } catch (err) { msg(esc(err.message), true); e.target.disabled = false; }
  };
  box.querySelector('#kc-forget')?.addEventListener('click', async () => { if (!confirm('Xóa token KSeF khỏi máy này?')) return; await ksefApi('forget', {}); toast('Đã xóa token'); mountKsefConn(box); });
  box.querySelector('#kc-sync')?.addEventListener('click', async (e) => {
    e.target.disabled = true;
    try {
      const from = s.lastSync || new Date((sessionStorage.ksefFrom || S.addDays(S.todayISO(), -30)) + 'T00:00:00Z').toISOString();
      msg('Đang hỏi KSeF danh sách hóa đơn mua…');
      const res = await ksefApi('purchases?from=' + encodeURIComponent(from));
      const known = new Set([...st().invoices.map((x) => x.ksefNumber), ...st().ksefIgnored].filter(Boolean));
      const todo = res.invoices.filter((m) => !known.has(m.ksefNumber) && m.formCode?.value === 'FA');
      const invs = [], errs = [];
      for (const [n, m] of todo.entries()) {
        msg(`Đang tải hóa đơn ${n + 1}/${todo.length}: ${esc(m.seller?.name || m.seller?.nip)} · ${esc(m.invoiceNumber)}`);
        try { const inv = parseKsefXml(await ksefApi('invoice/' + encodeURIComponent(m.ksefNumber)), m.ksefNumber); inv.ksefNumber = m.ksefNumber; inv.invoiceType = m.invoiceType; invs.push(inv); }
        catch (err) { errs.push(`${m.invoiceNumber}: ${err.message}`); }
      }
      const done = () => ksefApi('synced', { until: res.until }).then(() => mountKsefConn(box));
      if (!invs.length) { if (!errs.length) await done(); msg(errs.length ? esc(errs.join(' · ')) : `Không có hóa đơn mới (đã kiểm tra ${res.invoices.length}).`, !!errs.length); e.target.disabled = false; return; }
      msg(`Đã tải ${invs.length} hóa đơn mới.${errs.length ? ' Lỗi: ' + esc(errs.join(' · ')) : ''}`, !!errs.length);
      e.target.disabled = false;
      ksefDrawer(invs, errs.length ? null : done);
    } catch (err) {
      msg(esc(err.message) + (err.status === 429 ? ' KSeF giới hạn số lần tải, thử lại sau ít phút.' : ''), true);
      e.target.disabled = false;
    }
  });
}

function ksefDrawer(pre = [], onSaved = null) {
  drawer(`<h2>${pre.length ? 'Hóa đơn mới từ KSeF' : 'Nhập hóa đơn KSeF'}</h2>
    ${pre.length ? '<p class="sub">Kiểm tra từng hóa đơn, gắn dòng hàng với nguyên liệu (chỉ lần đầu), rồi lưu. Hóa đơn điện, thuê nhà, phí app…: chọn “Cách ghi: Chi phí hoạt động” để vào lãi lỗ. “Bỏ qua” khi không liên quan tới quán.</p>' : ''}<p class="sub" ${pre.length ? 'hidden' : ''}>Tải file XML hóa đơn mua hàng từ KSeF (Aplikacja Podatnika KSeF → Faktury zakupowe → pobierz XML), rồi chọn ở đây. Có thể chọn nhiều file một lúc.</p>
    <label class="field" style="margin-top:14px;${pre.length ? 'display:none' : ''}">File XML<input type="file" id="kx-file" accept=".xml,text/xml" multiple></label>
    <div id="kx-body" style="margin-top:16px"></div>`, (el, close) => {
    el.style.width = 'min(980px, 100%)';
    let invs = [...pre];
    el.querySelector('#kx-file').addEventListener('change', async (e) => {
      invs = [];
      const errs = [];
      for (const f of e.target.files) { try { invs.push(parseKsefXml(await f.text(), f.name)); } catch (err) { errs.push(`${f.name}: ${err.message}`); } }
      draw(errs);
    });
    const draw = (errs = []) => {
      el.querySelector('#kx-body').innerHTML = (errs.length ? `<div class="notice" style="margin-bottom:12px"><span class="pill check">Lỗi</span> ${esc(errs.join(' · '))}</div>` : '') + invs.map((inv, k) => {
        const sup = invoiceSupplier(inv);
        const dup = st().invoices.find((x) => (inv.ksefNumber && x.ksefNumber === inv.ksefNumber) || (x.nip === inv.nip && x.number === inv.number));
        const hasReceipts = st().receipts.some((r) => r.invoice && r.invoice === inv.number);
        inv.supplierId ??= sup?.id || mainSupplierByName(inv.sellerName);
        const cc = canCost() && S.supplier(inv.supplierId)?.costCategory;
        inv.mode ??= cc ? 'expense' : hasReceipts ? 'price' : 'receive';
        inv.expCat ??= cc || 'other';
        inv.expLoc ??= 'SHARED';
        const netSum = inv.lines.reduce((a, l) => a + l.qty * l.net, 0);
        inv.locationId ??= 'KHO';
        inv.lines.forEach((l) => { if (l.map === undefined) l.map = lineMatch(inv, l); });
        return `<div class="card" style="box-shadow:none;border:1px solid var(--line);padding:16px;margin-bottom:14px">
          <div class="card-head"><div><h3>${esc(inv.sellerName)} · ${esc(inv.number)}</h3><div class="small">NIP ${esc(inv.nip)} · ${fmtDate(inv.date)} · ${inv.lines.length} dòng${inv.gross != null ? ` · ${nf(inv.gross)} ${esc(inv.currency)} brutto` : ''}${inv.invoiceType && inv.invoiceType !== 'Vat' ? ` · <b>${esc(inv.invoiceType === 'Kor' ? 'Hóa đơn điều chỉnh' : inv.invoiceType)}</b>` : ''}</div></div><div class="row">${dup ? '<span class="pill check">Đã nhập trước đây</span>' : ''}<button class="btn small" data-kdrop="${k}">Bỏ qua</button></div></div>
          <div class="form-grid">
            <label class="field">Nhà cung cấp trong app<select data-kx="${k}" data-kf="supplierId"><option value="__new" ${inv.supplierId === '__new' ? 'selected' : ''}>+ Thêm mới: ${esc(inv.sellerName || inv.nip)}</option>${st().suppliers.map((s) => `<option value="${s.id}" ${s.id === inv.supplierId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
            <label class="field">Cách ghi<select data-kx="${k}" data-kf="mode"><option value="receive" ${inv.mode === 'receive' ? 'selected' : ''}>Ghi nhập kho + giá</option><option value="price" ${inv.mode === 'price' ? 'selected' : ''}>Chỉ cập nhật giá (hàng đã nhập)</option>${canCost() || inv.mode === 'expense' ? `<option value="expense" ${inv.mode === 'expense' ? 'selected' : ''}>Chi phí hoạt động (điện, thuê nhà, phí app…)</option>` : ''}</select></label>
            ${inv.mode === 'receive' ? `<label class="field">Nơi nhận<select data-kx="${k}" data-kf="locationId">${locOptions(inv.locationId)}</select></label>` : ''}
            ${inv.mode === 'expense' ? `<label class="field">Khoản chi<select data-kx="${k}" data-kf="expCat">${costCatOptions(inv.expCat)}</select></label><label class="field">Cho quán<select data-kx="${k}" data-kf="expLoc">${costLocOptions(inv.expLoc)}</select></label>` : ''}
          </div>
          ${!sup && inv.supplierId !== '__new' ? `<p class="small" style="margin:8px 0 0">Lần đầu thấy NIP này: app sẽ lưu NIP${/^Nhà cung cấp /.test(S.supplier(inv.supplierId)?.name || '') ? ' và đổi tên mẫu thành tên thật trên hóa đơn' : ''} cho nhà cung cấp đã chọn.</p>` : ''}
          ${hasReceipts && inv.mode === 'receive' ? '<p class="small" style="margin:8px 0 0;color:var(--accent)">Đã có phiếu nhập cùng số hóa đơn. Chọn “Chỉ cập nhật giá” để tránh nhập kho hai lần.</p>' : ''}
          ${inv.mode === 'expense' ? `<p style="margin:10px 0 0">Ghi vào lãi lỗ tháng ${esc(inv.date.slice(5, 7))}/${esc(inv.date.slice(0, 4))}: <b>${money(netSum)}</b> chưa VAT (${inv.lines.length} dòng: ${esc(inv.lines.slice(0, 3).map((l) => l.name).join('; '))}${inv.lines.length > 3 ? '…' : ''}). Không nhập kho.</p>` : `
          <div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Dòng hóa đơn</th><th class="num">SL</th><th class="num">Giá netto</th><th>Nguyên liệu</th><th class="num">1 ĐV HĐ =</th><th class="num">Giá / ĐV chuẩn</th></tr></thead><tbody>
          ${inv.lines.map((l, j) => {
            const i = l.map.ingredientId ? S.ing(l.map.ingredientId) : null;
            const per = i ? l.net / (l.map.factor || 1) : null;
            const old = i ? S.unitCost(i.id) : null;
            const ch = per != null && old ? ((per - old) / old) * 100 : null;
            return `<tr><td><div class="strong">${esc(l.name)}</div><div class="small">${l.gtin ? 'GTIN ' + esc(l.gtin) : esc(l.index)}${l.map.known ? ' · đã nhớ' : ''}</div></td>
              <td class="num">${nf(l.qty)} ${esc(l.unit)}</td><td class="num">${nf(l.net)} zł</td>
              <td><select class="inp" data-kl="${k}:${j}" data-kk="ingredientId" style="max-width:200px"><option value="">— chọn —</option><option value="__skip" ${l.map.ingredientId === null ? 'selected' : ''}>Không theo dõi</option>${ingOptions(l.map.ingredientId || '')}</select></td>
              <td class="num">${i ? `<input class="inp" type="number" step="any" data-kl="${k}:${j}" data-kk="factor" value="${l.map.factor}" style="width:70px"> <span class="small">${esc(i.unit)}</span>` : ''}</td>
              <td class="num">${per != null ? `${nf(per)} zł/${esc(i.unit)}${ch != null && Math.abs(ch) >= 1 ? `<div><span class="pill ${ch > 5 ? 'check' : ch < -1 ? 'ok' : 'warn'}">${ch > 0 ? '+' : ''}${nf(ch, 0)}%</span></div>` : ''}` : '—'}</td></tr>`;
          }).join('')}</tbody></table></div>`}</div>`;
      }).join('') + (invs.length ? `<div class="row end"><span class="small">Dòng “— chọn —” sẽ bị bỏ qua. Lựa chọn được nhớ cho lần sau theo NIP.</span><button class="btn primary" id="kx-save">Lưu ${invs.length} hóa đơn</button></div>` : '');
      el.querySelectorAll('[data-kx]').forEach((s) => (s.onchange = () => { invs[s.dataset.kx][s.dataset.kf] = s.value; draw(); }));
      el.querySelectorAll('[data-kl]').forEach((s) => (s.onchange = () => {
        const [k, j] = s.dataset.kl.split(':'); const m = invs[k].lines[j].map;
        if (s.dataset.kk === 'ingredientId') { m.ingredientId = s.value === '__skip' ? null : s.value || undefined; m.known = false; }
        else m.factor = +s.value || 1;
        draw();
      }));
      el.querySelectorAll('[data-kdrop]').forEach((b) => (b.onclick = () => {
        const [inv] = invs.splice(+b.dataset.kdrop, 1);
        if (inv.ksefNumber) { st().ksefIgnored.push(inv.ksefNumber); S.persist(); }
        if (!invs.length) { close(); onSaved?.(); toast('Đã bỏ qua'); } else draw();
      }));
      el.querySelector('#kx-save')?.addEventListener('click', () => { const n = importInvoices(invs); close(); toast(n); onSaved?.(); });
    };
    if (invs.length) draw();
  });
}
function mainSupplierByName(name) {
  const n = normKey(name);
  return st().suppliers.find((s) => normKey(s.name) === n)?.id || '__new';
}
function newSupplierId() {
  const max = Math.max(0, ...st().suppliers.map((s) => +String(s.id).replace(/\D/g, '') || 0));
  return 'NCC' + String(max + 1).padStart(3, '0');
}

function importInvoices(invs) {
  let rec = 0, prices = 0, costs = 0;
  for (const inv of invs) {
    if (inv.supplierId === '__new') {
      inv.supplierId = newSupplierId();
      st().suppliers.push({ id: inv.supplierId, name: inv.sellerName || inv.nip, nip: inv.nip, group: inv.mode === 'expense' ? 'Chi phí' : '', contact: '', phone: '', email: '', note: 'Tạo từ hóa đơn' });
    }
    const sup = S.supplier(inv.supplierId);
    if (!sup.nip) sup.nip = inv.nip;
    if (/^Nhà cung cấp /.test(sup.name) && inv.sellerName) { sup.note = [sup.note, `Tên mẫu cũ: ${sup.name}`].filter(Boolean).join(' · '); sup.name = inv.sellerName; }
    const lines = [];
    if (inv.mode === 'expense') {
      // operating cost: goes to the P&L, not to stock; the category is remembered for this supplier
      const amount = S.round(inv.expAmount ?? inv.lines.reduce((a, l) => a + l.qty * l.net, 0), 2);
      st().expenses = st().expenses.filter((e) => !(e.source !== 'manual' && e.ref === inv.number && e.supplierId === sup.id));
      st().expenses.push({ id: S.uid('CP'), month: inv.date.slice(0, 7), date: inv.date, locationId: inv.expLoc || 'SHARED', category: inv.expCat || 'other', amount, source: inv.source || (inv.ksefNumber ? 'ksef' : 'xml'), ref: inv.number, supplierId: sup.id, note: inv.sellerName || null });
      sup.costCategory = inv.expCat || 'other';
      costs++;
    }
    for (const l of inv.mode === 'expense' ? [] : inv.lines) {
      const m = l.map;
      if (m.ingredientId === undefined) continue;
      if (!inv.manual) st().invoiceMaps = st().invoiceMaps.filter((x) => !(x.nip === inv.nip && x.key === m.key));
      if (!inv.manual) st().invoiceMaps.push({ nip: inv.nip, key: m.key, ingredientId: m.ingredientId, factor: m.factor || 1 });
      if (m.ingredientId === null) continue;
      const qty = S.round(l.qty * (m.factor || 1), 3), unitPrice = S.round(l.net / (m.factor || 1), 4);
      lines.push({ ingredientId: m.ingredientId, qty, unitPrice, name: l.name });
      if (inv.mode === 'receive') {
        st().receipts.push({ id: S.uid('R'), date: inv.date, locationId: inv.locationId, supplierId: sup.id, ingredientId: m.ingredientId, qty, unitPrice, invoice: inv.number, source: inv.source || 'ksef' });
        rec++;
      } else {
        const rs = st().receipts.filter((r) => r.invoice === inv.number && r.ingredientId === m.ingredientId);
        rs.forEach((r) => { r.unitPrice = unitPrice; });
        const si = st().supplierItems.find((x) => x.supplierId === sup.id && x.ingredientId === m.ingredientId);
        if (si) { si.price = S.round(unitPrice * (si.factor || 1), 4); } else st().supplierItems.push({ supplierId: sup.id, ingredientId: m.ingredientId, buyUnit: S.ing(m.ingredientId).unit, factor: 1, price: unitPrice, note: inv.manual ? 'Từ hóa đơn email' : 'Từ hóa đơn KSeF' });
        prices++;
      }
    }
    st().invoices = st().invoices.filter((x) => !(x.number === inv.number && (x.nip === inv.nip || x.supplierId === sup.id)) && !(inv.ksefNumber && x.ksefNumber === inv.ksefNumber));
    inv.savedId = S.uid('HD');
    st().invoices.push({ id: inv.savedId, source: inv.source || (inv.ksefNumber ? 'ksef' : 'xml'), filePath: inv.filePath || null, ksefNumber: inv.ksefNumber || null, number: inv.number, date: inv.date, supplierId: sup.id, nip: inv.nip, sellerName: inv.sellerName, gross: inv.gross, mode: inv.mode, lines, importedAt: S.todayISO() });
  }
  S.save();
  return inv_summary(invs.length, rec, prices) + (costs ? ` · ${costs} khoản chi vào lãi lỗ` : '');
}
const inv_summary = (n, rec, prices) => `Đã lưu ${n} hóa đơn` + (rec ? ` · ${rec} dòng nhập kho` : '') + (prices ? ` · ${prices} giá cập nhật` : '');

MUA['hoa-don'] = () => {
  const list = [...st().invoices].sort((a, b) => (a.date < b.date ? 1 : -1));
  // latest price per ingredient vs the one before it, from all receipts
  const changes = st().ingredients.map((i) => {
    const rs = st().receipts.filter((r) => r.ingredientId === i.id && r.unitPrice).sort((a, b) => (a.date < b.date ? -1 : 1));
    if (rs.length < 2) return null;
    const last = rs[rs.length - 1], prev = [...rs].reverse().find((r) => r.unitPrice !== last.unitPrice);
    return prev ? { i, last, prev, pct: ((last.unitPrice - prev.unitPrice) / prev.unitPrice) * 100 } : null;
  }).filter((x) => x && Math.abs(x.pct) >= 1).sort((a, b) => b.pct - a.pct);
  return `<div class="card"><div class="card-head"><div><h2>Hóa đơn từ KSeF</h2><div class="small">Giá vốn món ăn và giá trị hao hụt lấy giá từ đây. Dòng hóa đơn được gắn với nguyên liệu một lần, lần sau tự nhận ra.</div></div><button class="btn primary" data-act="ksef-import">Nhập file XML</button></div>
    <div id="ksef-conn" class="notice" style="box-shadow:none;border:1px solid var(--line);display:block"><div class="small">Đang kiểm tra kết nối KSeF…</div></div></div>
  ${S.mode === 'cloud' ? '<div class="card" id="gmail-inbox"><h2>Hóa đơn từ Gmail</h2><div class="small">Đang tải…</div></div>' : ''}
  ${changes.length ? `<div class="card"><h2>Giá thay đổi</h2><div class="small" style="margin-bottom:8px">Giá mua gần nhất so với lần trước</div>
    ${changes.slice(0, 10).map((c) => `<div class="list-row"><div style="flex:1"><div class="strong">${esc(c.i.name)}</div><div class="small">${nf(c.prev.unitPrice)} → ${nf(c.last.unitPrice)} zł/${esc(c.i.unit)} · ${fmtDate(c.last.date)} · ${esc(S.supplier(c.last.supplierId)?.name)}</div></div><span class="pill ${c.pct > 0 ? 'check' : 'ok'}">${c.pct > 0 ? '+' : ''}${nf(c.pct, 0)}%</span></div>`).join('')}</div>` : ''}
  <div class="card"><h2>Đã nhập (${list.length})</h2>
    ${list.length ? `<div class="table-wrap" style="margin-top:10px"><table><thead><tr><th>Ngày</th><th>Số hóa đơn</th><th>Nhà cung cấp</th><th class="num">Dòng</th><th class="num">Netto (dòng đã gắn)</th><th>Cách ghi</th><th>Nguồn</th></tr></thead><tbody>
    ${list.map((x) => `<tr><td>${fmtDate(x.date)}</td><td class="strong">${esc(x.number)}</td><td>${esc(x.sellerName)}${x.nip ? `<div class="small">NIP ${esc(x.nip)}</div>` : ''}</td><td class="num">${x.lines.length}</td><td class="num">${money(x.lines.reduce((a, l) => a + l.qty * l.unitPrice, 0))}</td><td>${x.mode === 'receive' ? '<span class="pill ok">Nhập kho + giá</span>' : x.mode === 'expense' ? '<span class="pill warn">Chi phí</span>' : '<span class="pill">Chỉ giá</span>'}</td><td>${{ gmail: 'Email', ksef: 'KSeF', xml: 'File XML' }[x.source] || 'KSeF'}${x.filePath ? ` · <a href="#" data-gfile="${esc(x.filePath)}">file</a>` : ''}</td></tr>`).join('')}
    </tbody></table></div>` : '<div class="empty">Chưa có hóa đơn nào.</div>'}</div>`;
};

// ----- Invoices that arrive by email (Gmail script -> inbox) -> typed in by hand -----
const GMAIL_LABEL = 'Faktury', GMAIL_DONE = 'Faktury-app';
const GMAIL_DEFAULT_SUPPLIERS = ['ramensky.pl', 'pepsico.com', 'stickybusiness.pl'];
// Supplier email domains for the Gmail script: the known ones plus any supplier email saved in the app.
const gmailDomains = () => [...new Set([...GMAIL_DEFAULT_SUPPLIERS, ...st().suppliers.map((x) => (x.email || '').split('@')[1]).filter(Boolean).map((d) => d.toLowerCase().trim())])];
const gmailScript = (key) => `// Asian City: gửi hóa đơn (PDF, ảnh) từ Gmail vào app. Chạy mỗi 15 phút.
// Trong Gmail, gắn nhãn "${GMAIL_LABEL}" cho thư hóa đơn (tự động bằng bộ lọc).
// Sau khi gửi xong, script gắn thêm nhãn "${GMAIL_DONE}" để không gửi lại.
const KEY = '${key}';
const ENDPOINT = '${S.cloud.SUPABASE_URL}/functions/v1/inbox';
const LABEL = '${GMAIL_LABEL}', DONE = '${GMAIL_DONE}';
// Chỉ lấy thư từ các nhà cung cấp này (tên miền email). Thêm/bớt rồi bấm Lưu.
// Thư lẻ từ nơi khác: gắn nhãn LABEL bằng tay trong Gmail.
const SUPPLIERS = [${gmailDomains().map((d) => `'${d}'`).join(', ')}];
const SEARCH = SUPPLIERS.length ? 'from:(' + SUPPLIERS.join(' OR ') + ') has:attachment after:${S.addDays(S.addDays(S.todayISO().slice(0, 8) + '01', -1).slice(0, 8) + '01', -1).replace(/-/g, '/')} -in:sent -in:chats' : '';

// Chạy hàm này một lần (nút ▶ Chạy) để cấp quyền và bật lịch chạy.
function setup() {
  GmailApp.getUserLabelByName(LABEL) || GmailApp.createLabel(LABEL);
  GmailApp.getUserLabelByName(DONE) || GmailApp.createLabel(DONE);
  ScriptApp.getProjectTriggers().forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendInvoices').timeBased().everyMinutes(15).create();
  const r = call({ action: 'ping' });
  if (!r.ok) throw new Error(r.error);
  Logger.log('Đã kết nối với app. Script sẽ tự chạy mỗi 15 phút.');
  sendInvoices();
}

function sendInvoices() {
  const done = GmailApp.getUserLabelByName(DONE) || GmailApp.createLabel(DONE);
  const label = GmailApp.getUserLabelByName(LABEL) || GmailApp.createLabel(LABEL);
  if (SEARCH) {
    const found = GmailApp.search(SEARCH + ' -label:' + LABEL + ' -label:' + DONE, 0, 100);
    found.forEach((t) => t.addLabel(label));
    if (found.length) Logger.log('Tự gắn nhãn ' + LABEL + ' cho ' + found.length + ' thư mới.');
  }
  const threads = label.getThreads(0, 50).filter((t) => !t.getLabels().some((l) => l.getName() === DONE));
  Logger.log('Thư có nhãn ' + LABEL + ' chưa gửi: ' + threads.length);
  for (const t of threads) {
    let sent = 0, failed = 0;
    Logger.log('• ' + t.getFirstMessageSubject());
    for (const m of t.getMessages()) {
      for (const a of m.getAttachments({ includeInlineImages: true })) {
        const type = a.getContentType(), name = a.getName(), size = a.getSize();
        const isPdf = /pdf/i.test(type) || /\\.pdf$/i.test(name);
        const isImg = /^image\\/(jpeg|png|heic|webp)/i.test(type) && size > 30000; // bỏ logo, chữ ký nhỏ
        Logger.log('   ' + name + ' | ' + type + ' | ' + Math.round(size / 1024) + ' KB' + (isPdf || isImg ? '' : ' → bỏ qua'));
        if (!isPdf && !isImg) continue;
        const r = call({ action: 'upload', gmailId: m.getId(), from: m.getFrom(), subject: m.getSubject(), date: m.getDate().toISOString(), fileName: name, contentType: type, data: Utilities.base64Encode(a.getBytes()) });
        if (r.ok) { sent++; Logger.log('   → đã gửi vào app' + (r.duplicate ? ' (đã có từ trước)' : '')); } else { failed++; Logger.log('   → lỗi: ' + r.error); }
      }
    }
    if (sent && !failed) t.addLabel(done);
    else if (!sent && !failed) Logger.log('   → không có file PDF hoặc ảnh trong thư này');
  }
}

function call(body) {
  body.key = KEY;
  const res = UrlFetchApp.fetch(ENDPOINT, { method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { error: 'HTTP ' + res.getResponseCode() }; }
}
`;

// Open a stored invoice file. The tab is opened before the await so phones don't block it as a pop-up.
async function openInvoiceFile(path) {
  const w = window.open('', '_blank');
  try { const u = await S.cloud.fileUrl(path); if (w) w.location = u; else location.href = u; }
  catch (e) { w?.close(); toast(e.message); }
}
const senderName = (f) => (String(f || '').match(/^\s*"?([^"<]+?)"?\s*</) || [, f || ''])[1];

async function mountInbox(box) {
  let items, skipped = [];
  const admin0 = S.me?.role === 'admin';
  try { items = await S.cloud.inboxList('new'); if (admin0) skipped = await S.cloud.inboxList('ignored'); }
  catch (e) { box.innerHTML = `<h2>Hóa đơn từ Gmail</h2><div class="small" style="color:var(--accent)">${esc(e.message)}</div>`; return; }
  const admin = admin0;
  box.innerHTML = `<div class="card-head"><div><h2>Hóa đơn từ Gmail${items.length ? ` <span class="pill warn">${items.length} chờ nhập</span>` : ''}</h2><div class="small">Hóa đơn gửi qua email (nhà cung cấp nước ngoài, cửa hàng nhỏ). Mở file, gõ các dòng hàng vào, rồi lưu.</div></div>${admin ? '<button class="btn" id="gm-setup">Kết nối Gmail</button>' : ''}</div>
    ${items.length ? items.map((x) => `<div class="list-row" style="flex-wrap:wrap;gap:8px"><div style="flex:1;min-width:200px"><div class="strong">${esc(senderName(x.from_addr))}</div><div class="small">${esc(x.subject || '(không có tiêu đề)')}</div><div class="small">${x.mail_date ? fmtDate(x.mail_date.slice(0, 10)) + ' · ' : ''}${esc(x.file_name)}</div></div>
      <div class="row"><button class="btn small" data-gopen="${esc(x.path)}">Xem file</button><button class="btn small primary" data-gin="${x.id}">Nhập</button><button class="btn small ghost" data-gskip="${x.id}">Bỏ qua</button>${admin ? `<button class="btn small ghost" data-gdel="${x.id}">Xóa</button>` : ''}</div></div>`).join('')
      : `<div class="empty">Không có hóa đơn mới. Thư có nhãn “${GMAIL_LABEL}” trong Gmail sẽ hiện ở đây trong vòng 15 phút.</div>`}
    ${skipped.length ? `<div class="list-row" style="flex-wrap:wrap;gap:8px"><span class="small" style="flex:1">Đã bỏ qua ${skipped.length} file (${esc([...new Set(skipped.map((x) => senderName(x.from_addr)))].slice(0, 6).join(', '))}${new Set(skipped.map((x) => senderName(x.from_addr))).size > 6 ? '…' : ''}). File vẫn còn lưu trên máy chủ.</span><button class="btn small" id="gm-purge">Xóa hẳn ${skipped.length} file đã bỏ qua</button></div>` : ''}`;
  const again = () => mountInbox(box);
  box.querySelector('#gm-setup')?.addEventListener('click', () => gmailSetupDrawer());
  const del = async (ids, what) => {
    if (!confirm(`Xóa hẳn ${what}? File bị xóa khỏi máy chủ, không khôi phục được (thư gốc vẫn còn trong Gmail).`)) return;
    try { const r = await S.cloud.callFunction('inbox', { action: 'delete', ids }); toast(`Đã xóa ${r.deleted} file`); again(); } catch (e) { toast(e.message); }
  };
  box.querySelectorAll('[data-gdel]').forEach((b) => (b.onclick = () => del([b.dataset.gdel], 'file này')));
  box.querySelector('#gm-purge')?.addEventListener('click', () => del(skipped.map((x) => x.id), `${skipped.length} file đã bỏ qua`));
  box.querySelectorAll('[data-gopen]').forEach((b) => (b.onclick = () => openInvoiceFile(b.dataset.gopen)));
  box.querySelectorAll('[data-gin]').forEach((b) => (b.onclick = () => manualInvoiceDrawer(items.find((x) => x.id === b.dataset.gin), again)));
  box.querySelectorAll('[data-gskip]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Bỏ qua file này? (không phải hóa đơn hàng cho bếp, hoặc đã nhập rồi)')) return;
    try { await S.cloud.inboxSet(b.dataset.gskip, { status: 'ignored' }); toast('Đã bỏ qua'); again(); } catch (e) { toast(e.message); }
  }));
}

function manualInvoiceDrawer(item, onDone) {
  const sup0 = st().suppliers.find((s) => s.email && item.from_addr?.toLowerCase().includes(s.email.toLowerCase())) || st().suppliers[0];
  const cc0 = canCost() && sup0.costCategory;
  const f = { supplierId: sup0.id, nip: sup0.nip || '', number: '', date: (item.mail_date || item.received_at).slice(0, 10), gross: '', mode: cc0 ? 'expense' : 'receive', locationId: 'KHO', expCat: cc0 || 'other', expLoc: 'SHARED', net: '' };
  const rows = [{ ingredientId: '', qty: '', price: '' }];
  const wide = matchMedia('(min-width: 900px)').matches;
  drawer(`<h2>Nhập hóa đơn từ email</h2>
    <p class="sub">${esc(senderName(item.from_addr))} · ${esc(item.subject || '')} · <a href="#" id="mi-open">${esc(item.file_name)} ↗</a></p>
    ${wide ? '<iframe id="mi-pdf" title="Hóa đơn" style="width:100%;height:440px;border:1px solid var(--line);border-radius:12px;margin:10px 0;background:#fff"></iframe>' : ''}
    <div id="mi-body" style="margin-top:12px"></div>`, (el, close) => {
    el.style.width = 'min(980px, 100%)';
    el.querySelector('#mi-open').onclick = (e) => { e.preventDefault(); openInvoiceFile(item.path); };
    if (wide) S.cloud.fileUrl(item.path).then((u) => { el.querySelector('#mi-pdf').src = u; }).catch(() => {});
    const draw = () => {
      const sum = rows.reduce((a, r) => a + (+r.qty || 0) * (+r.price || 0), 0);
      el.querySelector('#mi-body').innerHTML = `<div class="form-grid">
        <label class="field">Nhà cung cấp<select id="mi-sup">${st().suppliers.map((s) => `<option value="${s.id}" ${s.id === f.supplierId ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></label>
        <label class="field">NIP / mã thuế (nếu có)<input class="inp" id="mi-nip" value="${esc(f.nip)}" placeholder="VD: 5251234567 hoặc DE123456789"></label>
        <label class="field">Số hóa đơn<input class="inp" id="mi-number" value="${esc(f.number)}" placeholder="FV/123/2026"></label>
        <label class="field">Ngày hóa đơn<input class="inp" type="date" id="mi-date" value="${f.date}"></label>
        <label class="field">Tổng brutto (để đối chiếu)<input class="inp" type="number" step="0.01" inputmode="decimal" id="mi-gross" value="${f.gross}"></label>
        <label class="field">Cách ghi<select id="mi-mode"><option value="receive" ${f.mode === 'receive' ? 'selected' : ''}>Ghi nhập kho + giá</option><option value="price" ${f.mode === 'price' ? 'selected' : ''}>Chỉ cập nhật giá (hàng đã nhập)</option>${canCost() ? `<option value="expense" ${f.mode === 'expense' ? 'selected' : ''}>Chi phí hoạt động (điện, thuê nhà, phí app…)</option>` : ''}</select></label>
        ${f.mode === 'receive' ? `<label class="field">Nơi nhận<select id="mi-loc">${locOptions(f.locationId)}</select></label>` : ''}
        ${f.mode === 'expense' ? `<label class="field">Khoản chi<select id="mi-cat">${costCatOptions(f.expCat)}</select></label><label class="field">Cho quán<select id="mi-eloc">${costLocOptions(f.expLoc)}</select></label><label class="field">Số tiền chưa VAT (netto)<input class="inp" type="number" step="0.01" inputmode="decimal" id="mi-net" value="${f.net}"></label>` : ''}
      </div>
      ${f.mode === 'expense' ? '' : `
      <div class="table-wrap" style="margin-top:14px"><table><thead><tr><th>Nguyên liệu</th><th class="num">Số lượng</th><th class="num">Giá netto / đơn vị</th><th class="num">Thành tiền</th><th></th></tr></thead><tbody>
      ${rows.map((r, j) => { const i = r.ingredientId ? S.ing(r.ingredientId) : null; return `<tr>
        <td><select class="inp" data-mr="${j}:ingredientId" style="max-width:240px"><option value="">— chọn —</option>${ingOptions(r.ingredientId)}</select></td>
        <td class="num"><input class="inp" type="number" step="any" inputmode="decimal" data-mr="${j}:qty" value="${r.qty}" style="width:90px"> <span class="small">${i ? esc(i.unit) : ''}</span></td>
        <td class="num"><input class="inp" type="number" step="any" inputmode="decimal" data-mr="${j}:price" value="${r.price}" style="width:100px"> <span class="small">zł${i ? '/' + esc(i.unit) : ''}</span></td>
        <td class="num">${(+r.qty || 0) * (+r.price || 0) ? money((+r.qty) * (+r.price)) : '—'}</td>
        <td>${rows.length > 1 ? `<button class="btn small ghost" data-mrm="${j}">✕</button>` : ''}</td></tr>`; }).join('')}
      </tbody></table></div>
      <div class="row" style="margin-top:10px;justify-content:space-between"><button class="btn small" id="mi-add">+ Thêm dòng</button><span class="small">Tổng netto các dòng: <b>${money(sum)}</b>${+f.gross ? ` · brutto trên hóa đơn ${money(+f.gross)}` : ''}</span></div>
      <p class="small" style="margin:10px 0 0">Số lượng và giá tính theo đơn vị của nguyên liệu trong app (kg, l, cái…). Hàng không dùng cho bếp thì bỏ qua, không cần gõ.</p>`}
      <div class="row end" style="margin-top:14px"><button class="btn primary" id="mi-save">Lưu hóa đơn</button></div>`;
      const b = el.querySelector('#mi-body');
      const bind = (id, k, redraw) => { const n = b.querySelector(id); if (n) n[redraw ? 'onchange' : 'oninput'] = () => { f[k] = n.value; if (redraw) draw(); }; };
      bind('#mi-number', 'number'); bind('#mi-date', 'date'); bind('#mi-nip', 'nip'); bind('#mi-gross', 'gross', true); bind('#mi-mode', 'mode', true); bind('#mi-loc', 'locationId', true);
      bind('#mi-cat', 'expCat', true); bind('#mi-eloc', 'expLoc', true); bind('#mi-net', 'net');
      b.querySelector('#mi-sup').onchange = (e) => { f.supplierId = e.target.value; const sp = S.supplier(f.supplierId); f.nip = sp.nip || f.nip; if (canCost() && sp.costCategory) { f.mode = 'expense'; f.expCat = sp.costCategory; } draw(); };
      b.querySelectorAll('[data-mr]').forEach((n) => (n.onchange = () => { const [j, k] = n.dataset.mr.split(':'); rows[j][k] = n.value; draw(); }));
      b.querySelectorAll('[data-mrm]').forEach((n) => (n.onclick = () => { rows.splice(+n.dataset.mrm, 1); draw(); }));
      b.querySelector('#mi-add')?.addEventListener('click', () => { rows.push({ ingredientId: '', qty: '', price: '' }); draw(); });
      b.querySelector('#mi-save').onclick = async (e) => {
        const isCost = f.mode === 'expense';
        const lines = isCost ? [] : rows.filter((r) => r.ingredientId && +r.qty > 0 && r.price !== '' && +r.price >= 0);
        if (!f.number.trim()) return toast('Nhập số hóa đơn');
        if (isCost && !(+f.net > 0)) return toast('Nhập số tiền chưa VAT');
        if (!isCost && !lines.length) return toast('Cần ít nhất một dòng có nguyên liệu, số lượng và giá');
        const nip = f.nip.replace(/[\s-]/g, '');
        if (st().invoices.some((x) => x.number === f.number.trim() && (x.supplierId === f.supplierId || (nip && x.nip === nip))) && !confirm('Hóa đơn số này của nhà cung cấp này đã được nhập. Nhập lại sẽ ghi thêm hàng vào kho. Tiếp tục?')) return;
        const sup = S.supplier(f.supplierId);
        const inv = { manual: true, source: 'gmail', filePath: item.path, nip, sellerName: sup.name, number: f.number.trim(), date: f.date, currency: 'PLN', gross: f.gross === '' ? null : +f.gross, supplierId: f.supplierId, mode: f.mode, locationId: f.locationId, expCat: f.expCat, expLoc: f.expLoc, expAmount: isCost ? +f.net : undefined,
          lines: lines.map((r) => ({ name: S.ing(r.ingredientId).name, qty: +r.qty, unit: S.ing(r.ingredientId).unit, net: +r.price, map: { key: '', ingredientId: r.ingredientId, factor: 1 } })) };
        e.target.disabled = true;
        const msg = importInvoices([inv]);
        try { await S.cloud.inboxSet(item.id, { status: 'done', invoice_id: inv.savedId }); } catch (err) { toast('Đã lưu hóa đơn, nhưng chưa đánh dấu được thư: ' + err.message); }
        close(); toast(msg); onDone?.();
      };
    };
    draw();
  });
}

async function gmailSetupDrawer() {
  drawer(`<h2>Kết nối Gmail</h2><p class="sub">Một script nhỏ chạy trong tài khoản Google của công ty, mỗi 15 phút gửi file hóa đơn từ các thư có nhãn “${GMAIL_LABEL}” vào app. App không cần mật khẩu Gmail và không đọc thư nào khác.</p><div id="gm-body" class="small">Đang kiểm tra…</div>`, async (el) => {
    el.style.width = 'min(820px, 100%)';
    const body = el.querySelector('#gm-body');
    const show = (st0, key) => {
      body.innerHTML = `<p>${st0.hasKey ? `Đã có mã kết nối (tạo ${fmtDate(st0.createdAt.slice(0, 10))}${st0.createdBy ? ' bởi ' + esc(st0.createdBy) : ''}). Tạo mã mới sẽ làm script cũ ngừng gửi cho tới khi dán script mới.` : 'Chưa kết nối.'}</p>
        ${key ? `<ol style="padding-left:18px;line-height:1.7">
          <li>Mở <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com → Dự án mới</a> bằng tài khoản Gmail nhận hóa đơn.</li>
          <li>Xóa hết nội dung có sẵn, dán đoạn dưới đây vào, bấm Lưu.</li>
          <li>Chọn hàm <b>setup</b> ở thanh trên, bấm <b>▶ Chạy</b>, rồi đồng ý cấp quyền (Google sẽ báo “ứng dụng chưa được xác minh”: bấm Nâng cao → Đi tới… vì đây là script của chính bạn).</li>
          <li>Script chỉ lấy thư từ: <b>${esc(gmailDomains().join(', '))}</b>. Nhà cung cấp mới: thêm email của họ ở mục Nhà cung cấp rồi tạo lại script, hoặc sửa dòng SUPPLIERS trong script. Thư lẻ từ nơi khác: gắn nhãn <b>“${GMAIL_LABEL}”</b> bằng tay.</li></ol>
          <p style="color:var(--accent)"><b>Mã chỉ hiện một lần.</b> Đừng gửi đoạn script này cho người khác: ai có mã đều gửi được file vào app.</p>
          <textarea class="inp mono" id="gm-script" readonly style="width:100%;height:260px;font-size:12px">${esc(gmailScript(key))}</textarea>
          <div class="row" style="margin-top:8px"><button class="btn primary" id="gm-copy">Chép script</button></div>`
        : `<div class="row" style="margin-top:8px"><button class="btn primary" id="gm-new">${st0.hasKey ? 'Tạo mã mới và script mới' : 'Tạo mã kết nối'}</button></div>`}`;
      body.querySelector('#gm-copy')?.addEventListener('click', async () => { const t = body.querySelector('#gm-script'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } toast('Đã chép script'); });
      body.querySelector('#gm-new')?.addEventListener('click', async (e) => {
        if (st0.hasKey && !confirm('Script đang chạy sẽ ngừng gửi cho tới khi dán script mới. Tiếp tục?')) return;
        e.target.disabled = true;
        try { const { key: k } = await S.cloud.callFunction('inbox', { action: 'new-key' }); show(await S.cloud.callFunction('inbox', { action: 'key-status' }), k); }
        catch (err) { toast(err.message); e.target.disabled = false; }
      });
    };
    try { show(await S.cloud.callFunction('inbox', { action: 'key-status' })); } catch (e) { body.textContent = e.message; }
  });
}

// ----- Dotykačka webhook (Obroty -> pos_events; turned into sales once the payload format is known) -----
// ----- Dotykačka API v2: pull sales per dish -----
// Nightly Dotykačka pull (runs on the server): days it held back because of unknown dish names, and the last run.
async function mountDpAuto(box) {
  let pend = [], last = null;
  try {
    [pend, [last]] = await Promise.all([
      S.cloud.rest('GET', 'pos_pending?select=*&status=eq.open&order=date,location_id'),
      S.cloud.rest('GET', 'pos_sync_log?select=*&order=ran_at.desc&limit=1'),
    ]);
  } catch { return; }
  if (!box.isConnected || (!pend.length && !last)) return;
  const when = last ? new Date(last.ran_at).toLocaleString('vi-VN', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
  box.innerHTML = `${pend.length ? `<div class="card"><div class="card-head"><div><h2>Doanh số tự động chờ ghép món</h2><div class="small">Bản tải đêm có tên món chưa có trong danh mục, nên chưa lưu những ngày này. Mở từng ngày, ghép hoặc tạo món rồi lưu. App nhớ lựa chọn cho các đêm sau.</div></div></div>
      <div class="table-wrap"><table><tbody>${pend.map((p, i) => `<tr><td class="strong">${esc(S.loc(p.location_id)?.name || p.location_id)}</td><td>${fmtDate(p.date)}</td><td class="small">${p.unmatched.map(esc).join(', ')}</td><td class="num"><button class="btn" data-dppend="${i}">Xem &amp; lưu</button></td></tr>`).join('')}</tbody></table></div></div>` : ''}
    ${last ? `<p class="small" style="margin:0 0 12px;${last.ok ? '' : 'color:var(--accent)'}">Dotykačka tự tải mỗi đêm · lần gần nhất ${esc(when)}: ${esc(last.message || '')}</p>` : ''}`;
  box.querySelectorAll('[data-dppend]').forEach((b) => (b.onclick = () => {
    const p = pend[+b.dataset.dppend];
    importSalesDrawer({ locId: p.location_id, rows: [API_HEAD, ...p.rows], title: `Doanh số ${S.loc(p.location_id)?.name || p.location_id} · ${fmtDate(p.date)}`, note: 'Từ bản tải tự động đêm qua. Lưu sẽ thay doanh số của quán này trong ngày đó.',
      onDone: async () => {
        try { await S.cloud.rest('PATCH', `pos_pending?location_id=eq.${encodeURIComponent(p.location_id)}&date=eq.${p.date}`, { status: 'done', updated_at: new Date().toISOString() }); } catch (err) { toast(err.message); }
        const now = document.querySelector('#dp-auto'); // saving redraws the page, so use the current box
        if (now) mountDpAuto(now);
      } });
  }));
}
const API_HEAD = ['Dzień', 'Produkt', 'Sprzedana ilość', 'Wartość sprzedaży netto', 'Wartość sprzedaży brutto', 'Rabat netto'];
function dotyposDrawer() {
  drawer(`<h2>Tải doanh số từ Dotykačka</h2><p class="sub">App hỏi thẳng Dotykačka số món bán ra từng ngày ở từng quán, không cần xuất file.</p><div id="dp-body" class="small">Đang kiểm tra…</div>`, async (el) => {
    el.style.width = 'min(820px, 100%)';
    const body = el.querySelector('#dp-body');
    const call = (b) => S.cloud.callFunction('pos', b);
    const fail = (e) => { body.insertAdjacentHTML('afterbegin', `<div class="notice" style="margin-bottom:10px"><span class="pill check">Lỗi</span> ${esc(e.message)}</div>`); };
    const credsForm = (st0) => {
      body.innerHTML = `<p>${st0?.hasClient ? 'Nhập lại để thay Client ID / Secret. <b>Mọi cloud đã kết nối sẽ phải duyệt lại.</b>' : 'Bước 1: dán <b>Client ID</b> và <b>Client Secret</b> trong email Dotykačka gửi. Secret được cất trên máy chủ, sau đó không hiện lại.'}</p>
        <div class="form-grid" style="margin-top:10px"><label class="field">Client ID<input class="inp" id="dp-id" autocomplete="off" value="${esc(st0?.clientId || '')}"></label>
        <label class="field">Client Secret<input class="inp" id="dp-secret" type="password" autocomplete="new-password"></label></div>
        <div class="row end" style="margin-top:12px">${st0?.hasClient ? '<button class="btn" id="dp-back">Thôi</button>' : ''}<button class="btn primary" id="dp-save">Lưu</button></div>`;
      body.querySelector('#dp-back')?.addEventListener('click', refresh);
      body.querySelector('#dp-save').onclick = async (e) => {
        e.target.disabled = true;
        try { await call({ action: 'api-config', clientId: body.querySelector('#dp-id').value, clientSecret: body.querySelector('#dp-secret').value }); toast('Đã lưu'); refresh(); }
        catch (err) { e.target.disabled = false; fail(err); }
      };
    };
    const connect = async (e) => {
      e.target.disabled = true;
      try {
        // Dotykačka's connector page must be opened with a form POST; the signature comes from the server
        const r = await call({ action: 'api-connect' });
        const f = document.createElement('form'); f.method = 'POST'; f.action = r.action;
        for (const [n, v] of Object.entries(r.fields)) { const i = document.createElement('input'); i.type = 'hidden'; i.name = n; i.value = v; f.appendChild(i); }
        document.body.appendChild(f); f.submit();
      } catch (err) { e.target.disabled = false; fail(err); }
    };
    const pull = async (from, to) => {
      const btn = body.querySelector('#dp-go'); btn.disabled = true;
      const msg = body.querySelector('#dp-msg');
      const all = []; let items = 0, canceled = 0;
      try {
        for (let d = from; d <= to; d = S.addDays(d, 3)) {
          const end = S.addDays(d, 2) < to ? S.addDays(d, 2) : to;
          msg.textContent = `Đang tải ${fmtDate(d)} – ${fmtDate(end)}…`;
          const r = await call({ action: 'api-sales', from: d, to: end });
          all.push(...r.rows); items += r.items; canceled += r.canceled;
        }
      } catch (err) { btn.disabled = false; msg.textContent = ''; return fail(err); }
      btn.disabled = false;
      const byLoc = new Map(), unmapped = new Map();
      for (const r of all) {
        const loc = st().locations.find((l) => l.posBranchId === r.branchId);
        if (!loc) { unmapped.set(r.branchId, (unmapped.get(r.branchId) || 0) + r.qty); continue; }
        if (!byLoc.has(loc.id)) byLoc.set(loc.id, []);
        byLoc.get(loc.id).push([r.date, r.name, r.qty, r.net, r.gross, r.discNet]);
      }
      msg.innerHTML = `Đã tải ${nf(items, 0)} dòng món${canceled ? ` (bỏ ${nf(canceled, 0)} dòng đã hủy)` : ''}.${unmapped.size ? ` <b>${nf([...unmapped.values()].reduce((a, b) => a + b, 0), 0)} phần</b> thuộc chi nhánh chưa gắn quán, đã bỏ qua.` : ''}`;
      if (!byLoc.size) return toast('Không có doanh số cho quán nào trong khoảng này');
      const queue = [...byLoc.entries()];
      const next = () => {
        const it = queue.shift(); if (!it) return toast('Đã nhập xong doanh số từ Dotykačka');
        const [locId, rows] = it;
        importSalesDrawer({ locId, rows: [API_HEAD, ...rows], title: `Doanh số ${S.loc(locId).name} · ${fmtDate(from)} – ${fmtDate(to)}`, note: `Từ Dotykačka. Lưu sẽ thay doanh số của quán này trong các ngày đó.${queue.length ? ` Sau đó còn ${queue.length} quán.` : ''}`, onDone: next });
      };
      next();
    };
    const connected = async (st0) => {
      const cloudList = () => `<h3>Cloud Dotykačka đã kết nối</h3>
        <div class="table-wrap" style="margin-top:8px"><table><tbody>${st0.clouds.map((c) => `<tr><td class="strong">${esc(c.name || 'Cloud ' + c.cloudId)} <span class="small mono">#${esc(c.cloudId)}</span></td><td class="small">${c.connectedAt ? fmtDate(c.connectedAt.slice(0, 10)) : ''}${c.connectedBy ? ' · ' + esc(c.connectedBy) : ''}</td><td class="num"><a href="#" class="small" data-dpoff="${esc(c.cloudId)}">Ngắt</a></td></tr>`).join('')}</tbody></table></div>
        <div class="row" style="margin-top:8px;justify-content:space-between"><span class="small">Mỗi quán có cloud riêng thì kết nối từng cloud một (đăng nhập Dotykačka, chọn cloud của quán đó, cho phép).</span><button class="btn" id="dp-more">+ Kết nối thêm cloud</button></div>`;
      body.innerHTML = `${cloudList()}<div id="dp-br" style="margin-top:16px">Đang tải danh sách chi nhánh…</div>`;
      body.querySelector('#dp-more').onclick = connect;
      body.querySelectorAll('[data-dpoff]').forEach((a) => (a.onclick = async (e) => { e.preventDefault(); if (!confirm('Ngắt kết nối cloud này? Muốn dùng lại phải duyệt lại trên trang Dotykačka.')) return; try { await call({ action: 'api-disconnect', cloudId: a.dataset.dpoff }); refresh(); } catch (err) { fail(err); } }));
      let branches, brErrors = [];
      try { const r = await call({ action: 'api-branches' }); branches = r.branches.filter((b) => !b.deleted); brErrors = r.errors || []; }
      catch (err) { body.querySelector('#dp-br').innerHTML = ''; fail(err); return; }
      brErrors.forEach((m) => fail(new Error(m)));
      // a new connection: guess branch -> restaurant by name
      for (const b of branches) {
        if (st().locations.some((l) => l.posBranchId === b.id)) continue;
        const n = S.normName(b.name);
        const l = S.stores().find((x) => !x.posBranchId && (n.includes(S.normName(x.name)) || S.normName(x.name).includes(n)));
        if (l) l.posBranchId = b.id;
      }
      const end = S.addDays(S.todayISO(), -1);
      const last = S.lastSalesDate();
      const from0 = last && last < end ? S.addDays(last, 1) : S.addDays(end, -6);
      body.querySelector('#dp-br').innerHTML = `<h3>Chi nhánh trong Dotykačka</h3>
        <div class="table-wrap" style="margin-top:8px"><table><thead><tr><th>Chi nhánh</th><th>Là quán</th></tr></thead><tbody>
        ${branches.map((b) => { const cur = st().locations.find((l) => l.posBranchId === b.id)?.id || ''; return `<tr><td class="strong">${esc(b.name)} <span class="small mono">#${esc(b.id)}</span>${st0.clouds.length > 1 ? `<div class="small">${esc(b.cloudName || 'Cloud ' + b.cloudId)}</div>` : ''}</td><td><select class="inp" data-br="${esc(b.id)}"><option value="">— không dùng —</option>${S.stores().map((l) => `<option value="${l.id}" ${l.id === cur ? 'selected' : ''}>${esc(l.name)}</option>`).join('')}</select></td></tr>`; }).join('')}
        </tbody></table></div>
        <h3 style="margin-top:16px">Tải doanh số</h3>
        <div class="form-grid" style="margin-top:8px"><label class="field">Từ ngày<input type="date" id="dp-from" value="${from0 <= end ? from0 : end}"></label><label class="field">Đến ngày<input type="date" id="dp-to" value="${end}" max="${S.todayISO()}"></label></div>
        <p class="small" style="margin:8px 0 0">Ngày tính theo giờ Warszawa, theo lúc đóng hóa đơn. Tải lại cùng ngày sẽ thay số cũ, không cộng hai lần. Hôm nay chưa xong thì nên tải từ ngày mai.</p>
        <div class="row" style="margin-top:12px;justify-content:space-between"><span id="dp-msg" class="small"></span><button class="btn primary" id="dp-go">Tải doanh số</button></div>
        ${S.stores().some((l) => !l.posBranchId) ? `<p class="small" style="margin:10px 0 0;color:var(--accent)">Chưa có chi nhánh cho: ${S.stores().filter((l) => !l.posBranchId).map((l) => esc(l.name)).join(', ')}. Quán đó nhập bằng file CSV (nút “Nhập file Dotykačka (CSV)”), hoặc nếu cloud của quán có giấy phép KOMPLET thì bấm “+ Kết nối thêm cloud” ở trên.</p>` : ''}
        <h3 style="margin-top:16px">Tự động mỗi đêm</h3>
        <p class="small" style="margin:6px 0 0">Khoảng 4:30 sáng, máy chủ tự tải 3 ngày gần nhất cho các quán đã gắn chi nhánh và lưu luôn. Ngày nào có tên món lạ thì giữ lại để bạn ghép trên trang Bán hàng.</p>
        <div class="row" style="margin-top:8px;justify-content:space-between"><span id="dp-auto-msg" class="small"></span><button class="btn" id="dp-now">Chạy ngay</button></div>
        <div class="row" style="margin-top:18px;gap:14px"><a href="#" id="dp-creds" class="small">Đổi Client ID / Secret</a></div>`;
      body.querySelector('#dp-now').onclick = async (e) => {
        if (S.unsaved()) return toast('Đang lưu thay đổi, thử lại sau vài giây');
        e.target.disabled = true; const m = body.querySelector('#dp-auto-msg'); m.textContent = 'Đang tải 3 ngày gần nhất…';
        try { const r = await call({ action: 'api-nightly' }); m.textContent = r.message; await S.reloadCloud(); render(); }
        catch (err) { m.textContent = ''; fail(err); }
        e.target.disabled = false;
      };
      S.save();
      body.querySelectorAll('[data-br]').forEach((sel) => (sel.onchange = () => {
        st().locations.forEach((l) => { if (l.posBranchId === sel.dataset.br) l.posBranchId = null; });
        if (sel.value) { const l = S.loc(sel.value); l.posBranchId = sel.dataset.br; }
        S.save(); connected(st0);
      }));
      body.querySelector('#dp-go').onclick = () => {
        const from = body.querySelector('#dp-from').value, to = body.querySelector('#dp-to').value;
        if (!from || !to || to < from) return toast('Chọn khoảng ngày');
        if (S.addDays(from, 92) < to) return toast('Tối đa khoảng 3 tháng mỗi lần');
        if (!st().locations.some((l) => l.posBranchId)) return toast('Gắn ít nhất một chi nhánh với quán');
        pull(from, to);
      };
      body.querySelector('#dp-creds').onclick = (e) => { e.preventDefault(); credsForm(st0); };
    };
    const refresh = async () => {
      let st0;
      try { st0 = await call({ action: 'api-status' }); } catch (err) { body.innerHTML = ''; return fail(err); }
      if (!st0.hasClient) return credsForm(st0);
      if (!st0.connected) {
        body.innerHTML = `<p>Bước 2: bấm nút dưới đây. Trang Dotykačka sẽ mở ra: đăng nhập, chọn cloud của công ty và bấm cho phép. Xong sẽ tự quay về app.</p>
          <div class="row" style="margin-top:12px;justify-content:space-between"><a href="#" id="dp-creds" class="small">Đổi Client ID / Secret</a><button class="btn primary" id="dp-connect">Kết nối với Dotykačka</button></div>`;
        body.querySelector('#dp-connect').onclick = connect;
        body.querySelector('#dp-creds').onclick = (e) => { e.preventDefault(); credsForm(st0); };
        return;
      }
      connected(st0);
    };
    refresh();
  });
}

function posSetupDrawer() {
  drawer(`<h2>Kết nối Dotykačka (webhook)</h2><p class="sub">Dotykačka tự gửi từng hóa đơn bán ra tới app ngay khi đóng bàn, không cần xuất file CSV.</p><div id="pos-body" class="small">Đang kiểm tra…</div>`, async (el) => {
    el.style.width = 'min(760px, 100%)';
    const body = el.querySelector('#pos-body');
    const show = (st0, key) => {
      const url = key ? `${S.cloud.SUPABASE_URL}/functions/v1/pos?e=obroty&k=${key}` : '';
      body.innerHTML = `<p>${st0.hasKey ? `Đã có địa chỉ webhook (tạo ${fmtDate(st0.createdAt.slice(0, 10))}). ${st0.lastEvent ? `Lần nhận gần nhất: <b>${fmtDate(st0.lastEvent.received_at.slice(0, 10))} ${st0.lastEvent.received_at.slice(11, 16)} UTC</b>.` : 'Chưa nhận được gì từ Dotykačka.'}` : 'Chưa kết nối.'}</p>
        ${key ? `<ol style="padding-left:18px;line-height:1.7">
          <li>Trong Dotykačka (admin.dotykacka.cz) mở <b>Webhooki → Dodaj element webhook</b>.</li>
          <li>Chọn <b>Obroty</b>, phương thức <b>POST</b>, dán địa chỉ dưới đây vào <b>Adres URL</b>, rồi lưu.</li>
          <li>Bán thử một món ở bất kỳ cửa hàng nào và đóng hóa đơn.</li></ol>
          <p style="color:var(--accent)"><b>Địa chỉ chỉ hiện một lần</b> và có mã bí mật: đừng gửi cho người khác.</p>
          <input class="inp mono" id="pos-url" readonly value="${esc(url)}" style="width:100%;font-size:12px">
          <div class="row" style="margin-top:8px"><button class="btn primary" id="pos-copy">Chép địa chỉ</button></div>`
        : `<div class="row" style="margin-top:8px"><button class="btn primary" id="pos-new">${st0.hasKey ? 'Tạo địa chỉ mới' : 'Tạo địa chỉ webhook'}</button></div>`}`;
      body.querySelector('#pos-copy')?.addEventListener('click', async () => { const t = body.querySelector('#pos-url'); try { await navigator.clipboard.writeText(t.value); } catch { t.select(); document.execCommand('copy'); } toast('Đã chép địa chỉ'); });
      body.querySelector('#pos-new')?.addEventListener('click', async (e) => {
        if (st0.hasKey && !confirm('Địa chỉ cũ sẽ ngừng hoạt động cho tới khi dán địa chỉ mới vào Dotykačka. Tiếp tục?')) return;
        e.target.disabled = true;
        try { const { key: k } = await S.cloud.callFunction('pos', { action: 'new-key' }); show(await S.cloud.callFunction('pos', { action: 'key-status' }), k); }
        catch (err) { toast(err.message); e.target.disabled = false; }
      });
    };
    try { show(await S.cloud.callFunction('pos', { action: 'key-status' })); } catch (e) { body.textContent = e.message; }
  });
}

// ----- Shelf QR labels -----
views['nhan-qr'] = () => {
  const grp = sessionStorage.qrGroup || '';
  const groups = ingGroups();
  const ings = st().ingredients.filter((i) => i.active && (!grp || i.group === grp)).sort(byGroup);
  return `<div class="page-head no-print"><div><div class="eyebrow">Danh mục · Nhãn kệ</div><h1>Nhãn QR cho kệ &amp; thùng<span class="dot">.</span></h1><p class="sub">Dán lên kệ, thùng, hộp trong tủ lạnh cho hàng không có mã vạch (thịt, cá, rau, nước dùng, sốt). Quét nhãn rồi nhập số đếm được.</p></div>
    <div class="row"><select class="inp" id="qr-group"><option value="">Tất cả nhóm</option>${groups.map((g) => `<option ${g === grp ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select><button class="btn primary" onclick="print()">In ${ings.length} nhãn</button></div></div>
  <div class="label-sheet">${ings.map((i) => `<div class="qr-label"><div data-qr="${SC.SHELF_PREFIX}${i.id}" class="qr-box"></div><div><div class="strong">${esc(i.name)}</div><div class="small">${esc(i.group)} · đếm theo ${esc(i.unit)}</div><div class="small mono">${i.id}</div></div></div>`).join('')}</div>`;
};

// ----- Settings -----
// ---------- Lãi lỗ (profit & loss) ----------
const prevMonth = (m) => { const [y, mo] = m.split('-').map(Number); return mo === 1 ? `${y - 1}-12` : `${y}-${String(mo - 1).padStart(2, '0')}`; };
const plMonth = () => sessionStorage.plMonth || (S.lastSalesDate() || S.todayISO()).slice(0, 7);
views['lai-lo'] = () => {
  if (!canCost()) return '<div class="card"><p>Chỉ quản trị viên xem được trang lãi lỗ.</p></div>';
  const m = plMonth();
  const inv = st().expenses.filter((e) => e.month === m && e.source !== 'manual').sort((a, b) => (a.date < b.date ? -1 : 1));
  const cell = (loc, cat) => st().expenses.find((e) => e.id === `M-${m}-${loc}-${cat}`);
  const fromInv = (loc, cat) => inv.filter((e) => e.locationId === loc && e.category === cat).reduce((a, e) => a + Number(e.amount), 0);
  const locs = [...S.stores().map((l) => [l.id, l.name]), ['SHARED', 'Chung']];
  return `${demoNotice()}<div class="page-head"><div><div class="eyebrow">Tài chính</div><h1>Lãi lỗ<span class="dot">.</span></h1><p class="sub">Doanh thu từ Dotykačka, nguyên liệu từ kho (kiểm kho đầu và cuối tháng), chi phí từ hóa đơn và số nhập tay. Tất cả chưa VAT.</p></div>
    <div class="row"><label class="field">Tháng<input type="month" id="pl-month" value="${m}"></label><button class="btn" data-act="export-pl">Xuất CSV</button></div></div>
  <div class="card" id="pl-table"></div>
  <div class="card"><div class="card-head"><div><h2>Chi phí tháng ${m.slice(5)}/${m.slice(0, 4)}</h2><div class="small">Gõ số tiền chưa VAT. Hóa đơn ghi là chi phí được cộng tự động (dòng nhỏ dưới ô). Cột “Chung”: chi phí cả công ty (kho trung tâm, văn phòng, lương quản lý…), chia cho 3 quán theo doanh thu.</div></div>
    <button class="btn" id="pl-copy">Chép số tháng ${prevMonth(m).slice(5)} sang</button></div>
    <div class="table-wrap"><table><thead><tr><th>Khoản</th>${locs.map(([, n]) => `<th class="num">${esc(n)}</th>`).join('')}</tr></thead><tbody>
    ${S.EXP_CATS.map(([k, n]) => `<tr><td>${esc(n)}</td>${locs.map(([id]) => { const v = cell(id, k)?.amount; const fi = fromInv(id, k); return `<td class="num"><input class="inp" type="number" step="0.01" inputmode="decimal" data-pl="${id}:${k}" value="${v ?? ''}" placeholder="0" style="width:110px;text-align:right">${fi ? `<div class="small">+ ${money(fi)} từ HĐ</div>` : ''}</td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></div>
  <div class="card"><h2>Chi phí từ hóa đơn trong tháng</h2>
    ${inv.length ? `<div class="table-wrap"><table><thead><tr><th>Ngày</th><th>Hóa đơn</th><th>Nhà cung cấp</th><th>Khoản</th><th>Quán</th><th class="num">Chưa VAT</th><th></th></tr></thead><tbody>
    ${inv.map((e) => `<tr><td>${fmtDate(e.date)}</td><td>${esc(e.ref || '')}</td><td>${esc(S.supplier(e.supplierId)?.name || e.note || '')}</td><td>${esc(S.expCat(e.category))}</td><td>${e.locationId === 'SHARED' ? 'Chung' : esc(S.loc(e.locationId)?.name || e.locationId)}</td><td class="num">${money(e.amount)}</td><td><button class="btn small ghost" data-pldel="${e.id}" title="Xóa khỏi lãi lỗ">✕</button></td></tr>`).join('')}</tbody></table></div>`
    : '<p class="small">Chưa có. Khi duyệt hóa đơn KSeF hoặc email (điện, thuê nhà, phí Wolt…), chọn “Cách ghi: Chi phí hoạt động”. App nhớ khoản chi theo nhà cung cấp.</p>'}</div>`;
};
function pnlTable(m) {
  const p = S.pnl(m);
  const cols = p.cols, n = cols.length;
  const tot = (f) => cols.reduce((a, c) => a + f(c), 0);
  const anyDisc = cols.some((c) => c.hasDisc);
  const cats = S.EXP_CATS.filter(([k]) => cols.some((c) => c.costs[k]));
  const pct = (v, base) => (base ? `<div class="small">${nf(Math.round((v / base) * 1000) / 10 + 0, 1)}%</div>` : '');
  const row0 = (label, f0, o = {}) => { const f = (c) => f0(c) + 0; return row(label, f, o); }; // +0 turns -0 into 0
  const row = (label, f, o = {}) => `<tr class="${o.strong ? 'strong' : ''}"${o.strong ? ' style="border-top:2px solid var(--line)"' : ''}><td style="min-width:200px">${label}</td>${cols.map((c) => `<td class="num">${money(f(c))}${o.pct ? pct(f(c), c.net) : ''}${o.extra ? o.extra(c) : ''}</td>`).join('')}<td class="num">${money(tot(f))}${o.pct ? pct(tot(f), p.netAll) : ''}</td></tr>`;
  const foodTag = (c) => { const f = c.food; return `<div class="small">${f.method === 'stock' ? `<span class="pill ok">kiểm kho ${fmtDate(f.open)} → ${fmtDate(f.close)}</span>` : f.method === 'purchases' ? '<span class="pill warn">tạm tính theo hàng nhập</span>' : '<span class="pill check">chưa có số</span>'}${f.noPrice ? ` · ${f.noPrice} món thiếu giá` : ''}</div>`; };
  const incomplete = cols.some((c) => c.food.method !== 'stock') || !cols.some((c) => c.costTotal) ;
  const sharedList = S.EXP_CATS.filter(([k]) => p.shared[k]).map(([k, nm]) => `${esc(nm)} ${money(p.shared[k])}`).concat(p.khoLoss ? [`hao hụt kho trung tâm ${money(p.khoLoss)}`] : []);
  const rc = (c) => (c.recipe.portions ? `${money(c.recipe.value)}<div class="small">${nf((c.recipe.covered / c.recipe.portions) * 100, 0)}% phần bán có công thức</div>` : '—');
  return `<div class="card-head"><div><h2>Kết quả tháng ${m.slice(5)}/${m.slice(0, 4)}</h2><div class="small">% tính trên doanh thu thuần.${incomplete ? ' <b>Chưa đủ số liệu</b>: xem ghi chú bên dưới.' : ''}</div></div></div>
  <div class="table-wrap"><table><thead><tr><th></th>${cols.map((c) => `<th class="num" style="color:${COLORS[c.id] || 'inherit'}">${esc(S.loc(c.id).name)}</th>`).join('')}<th class="num">Tổng</th></tr></thead><tbody>
  ${anyDisc ? row0('Doanh thu trước giảm giá', (c) => c.net + c.disc) + row0('− Giảm giá (Rabat)', (c) => -c.disc, { pct: true }) : ''}
  ${row0('Doanh thu thuần', (c) => c.net, { strong: true })}
  ${row0('− Nguyên liệu &amp; đồ uống', (c) => -c.food.value, { pct: true, extra: foodTag })}
  ${row0('Lãi gộp', (c) => c.gp, { strong: true, pct: true })}
  ${cats.map(([k, nm]) => row0('− ' + esc(nm), (c) => -c.costs[k], { pct: true })).join('')}
  ${p.sharedTotal ? row0('− Chi phí chung (chia theo doanh thu)', (c) => -c.sharedPart, { pct: true }) : ''}
  ${row0('Lợi nhuận hoạt động', (c) => c.op, { strong: true, pct: true })}
  <tr><td class="small">Để so sánh: nguyên liệu theo công thức</td>${cols.map((c) => `<td class="num small">${rc(c)}</td>`).join('')}<td></td></tr>
  </tbody></table></div>
  <div class="small" style="margin-top:12px;line-height:1.6">
    ${sharedList.length ? `<div>Chi phí chung ${money(p.sharedTotal)}: ${sharedList.join(' · ')}.</div>` : ''}
    ${p.kho && p.kho.method !== 'stock' && p.kho.purchases > 0 ? `<div>Kho trung tâm: hàng nhập ${money(p.kho.purchases)} chỉ tính vào chi phí khi chuyển cho quán. Kiểm kho trung tâm đầu và cuối tháng để thấy hao hụt.</div>` : ''}
    ${cols.some((c) => c.food.method !== 'stock') ? '<div><b>Nguyên liệu:</b> chính xác nhất khi mỗi quán kiểm kho ngày cuối tháng (hoặc ngày 1 tháng sau). Thiếu lần kiểm thì app tạm tính bằng hàng nhập và chuyển đến trong tháng.</div>' : ''}
    ${!cols.some((c) => c.costTotal) && !p.sharedTotal ? '<div><b>Chi phí:</b> chưa nhập lương, thuê nhà… cho tháng này (bảng bên dưới).</div>' : ''}
  </div>`;
}
function mountPnl(v) {
  const m = plMonth();
  const draw = () => { v.querySelector('#pl-table').innerHTML = pnlTable(m); };
  draw();
  v.querySelector('#pl-month').onchange = (e) => { if (e.target.value) { sessionStorage.plMonth = e.target.value; render(); } };
  v.querySelectorAll('[data-pl]').forEach((n) => (n.onchange = () => {
    const [loc, cat] = n.dataset.pl.split(':'); const id = `M-${m}-${loc}-${cat}`;
    st().expenses = st().expenses.filter((e) => e.id !== id);
    if (n.value !== '' && +n.value) st().expenses.push({ id, month: m, date: null, locationId: loc, category: cat, amount: S.round(+n.value, 2), source: 'manual', ref: null, supplierId: null, note: null });
    S.persist(); draw();
  }));
  v.querySelector('#pl-copy').onclick = () => {
    const pm = prevMonth(m); let k = 0;
    for (const e of st().expenses.filter((x) => x.month === pm && x.source === 'manual')) {
      const id = `M-${m}-${e.locationId}-${e.category}`;
      if (st().expenses.some((x) => x.id === id)) continue;
      st().expenses.push({ ...e, id, month: m }); k++;
    }
    if (!k) return toast(`Tháng ${pm.slice(5)} không có số nhập tay nào để chép (hoặc ô đã có số)`);
    S.save(); toast(`Đã chép ${k} khoản. Sửa lại số nào thay đổi.`);
  };
  v.querySelectorAll('[data-pldel]').forEach((b) => (b.onclick = () => {
    if (!confirm('Bỏ khoản chi này khỏi lãi lỗ? Hóa đơn vẫn còn trong danh sách hóa đơn.')) return;
    st().expenses = st().expenses.filter((e) => e.id !== b.dataset.pldel); S.save();
  }));
}

views['cai-dat'] = () => `<div class="page-head"><div><div class="eyebrow">Dữ liệu</div><h1>Dữ liệu &amp; cài đặt<span class="dot">.</span></h1><p class="sub">${S.mode === 'cloud' ? 'Dữ liệu lưu trên Supabase, mọi người dùng chung. Mỗi thay đổi được ghi lại người sửa và thời gian.' : 'Bản dùng thử: dữ liệu mẫu chỉ nằm trong trình duyệt này.'}</p></div></div>
  <div class="grid g2">
    ${S.mode === 'cloud' ? `<div class="card"><h2>Nhân viên</h2><p class="small">Người trong danh sách mới đăng nhập và xem được dữ liệu.${S.me?.role === 'admin' ? '' : ' Chỉ quản trị viên thêm hoặc khóa được.'}</p><div id="members" style="margin-top:10px"><div class="small">Đang tải…</div></div></div>` : ''}
    <div class="card"><h2>Sao lưu</h2><p class="small">Tải toàn bộ dữ liệu (danh mục, công thức, doanh số, kho) thành một file JSON, hoặc khôi phục từ file đã lưu.</p>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-act="backup">Tải bản sao lưu</button><label class="btn">Khôi phục từ file<input type="file" id="restore" accept=".json" hidden></label></div></div>
    <div class="card"><h2>Dữ liệu mẫu</h2><p class="small">${S.hasDemo() ? 'Đang có doanh số, nhập hàng, chuyển kho và kiểm kho mẫu. Xóa trước khi bắt đầu nhập số thật.' : 'Không có dữ liệu mẫu.'}</p>
      <div class="row" style="margin-top:12px">${S.hasDemo() ? '<button class="btn" data-act="remove-demo">Xóa dữ liệu mẫu</button>' : ''}${S.mode === 'demo' ? '<button class="btn danger" data-act="reset">Khôi phục về file Excel gốc</button>' : ''}</div></div>
    <div class="card"><h2>Tóm tắt dữ liệu</h2>
      ${[['Địa điểm', st().locations.length], ['Nguyên liệu', st().ingredients.length], ['Nhà cung cấp', st().suppliers.length], ['Món', st().dishes.length], ['Món có công thức', Object.keys(st().recipes).length], ['Dòng doanh số', st().sales.length], ['Nhập hàng', st().receipts.length], ['Chuyển kho', st().transfers.length], ['Lần kiểm kho', st().counts.length], ['Mã vạch đã gắn', st().barcodes.length], ['Hóa đơn mua', st().invoices.length], ['Đơn đặt hàng', st().orders.length]].map(([k, v]) => `<div class="list-row"><span style="flex:1">${k}</span><span class="strong mono">${nf(v, 0)}</span></div>`).join('')}</div>
    <div class="card"><h2>Lưu ý từ file Excel</h2>
      <div class="list-row"><span>Định lượng công thức trong file là <b>số ví dụ</b>. Cần bếp đo lại trước khi tin vào kết quả đối chiếu.</span></div>
      <div class="list-row"><span>Nhà cung cấp mới có tên mẫu, chưa có liên hệ thật.</span></div>
      <div class="list-row"><span>Sheet 13 áp cùng công thức cho cả 3 cửa hàng, kể cả món cửa hàng đó không bán. Ở đây công thức gắn với món, chỉ trừ kho tại nơi món thật sự được bán.</span></div>
      <div class="list-row"><span>Một số tên nguyên liệu khác nhau giữa các sheet (“Rau sống” và “Rau sống / rau mix”, “Cơm” và “Gạo / cơm”, “Nem” và “Nem / chả giò”, “Vịt quay” và “Thịt vịt / vịt quay”). Đã gộp về một mã.</span></div>
    </div>
  </div>`;

// ---------- router ----------
function render() {
  const back = location.hash.match(/\?dotypos=([a-z]+)/);
  if (back) {
    history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/\?dotypos=[a-z]+/, ''));
    setTimeout(() => { toast(back[1] === 'ok' ? 'Đã kết nối Dotykačka' : back[1] === 'expired' ? 'Kết nối Dotykačka hết hạn, thử lại' : 'Chưa cho phép truy cập Dotykačka'); if (S.mode === 'cloud' && S.me?.role === 'admin') dotyposDrawer(); }, 300);
  }
  const [route = 'tong-quan', sub] = location.hash.replace(/^#\/?/, '').split('/');
  const name = views[route] ? route : 'tong-quan';
  renderShell(name === 'nhan-qr' ? 'danh-muc' : name);
  $('#view').innerHTML = views[name](sub);
  bindView(name, sub);
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

// Published builds: reload once when a newer version is online (browsers may keep old files for 10 minutes).
async function checkVersion() {
  if (!window.APP_VERSION) return; // local copy, not a published build
  try {
    const { v } = await (await fetch('version.json?t=' + Date.now(), { cache: 'no-store' })).json();
    if (!v || v === window.APP_VERSION) return;
    if (S.unsaved()) return; // never drop changes that are still being saved
    const u = new URL(location.href);
    if (u.searchParams.get('v') === v) return; // already tried this version: avoid a reload loop
    u.searchParams.set('v', v);
    location.replace(u.toString());
  } catch { /* offline: keep the current version */ }
}
checkVersion();
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') checkVersion(); });
S.onChange(render);

$('#loc-select').addEventListener('change', (e) => { st().ui.location = e.target.value; sessionStorage.menuPage = 0; S.save(); });

function bindView(name, sub) {
  const v = $('#view');
  if (v.querySelector('#ksef-conn')) mountKsefConn(v.querySelector('#ksef-conn'));
  if (v.querySelector('#gmail-inbox')) mountInbox(v.querySelector('#gmail-inbox'));
  v.querySelectorAll('[data-gfile]').forEach((a) => (a.onclick = (e) => { e.preventDefault(); openInvoiceFile(a.dataset.gfile); }));
  if (v.querySelector('#members')) mountMembers(v.querySelector('#members'));
  if (v.querySelector('#pl-table')) mountPnl(v);
  if (v.querySelector('#dp-auto')) mountDpAuto(v.querySelector('#dp-auto'));
  v.querySelectorAll('[data-recloc]').forEach((b) => (b.onclick = () => { st().ui.location = b.dataset.recloc; sessionStorage.menuPage = 0; S.save(); }));
  const on = (sel, ev, fn) => v.querySelector(sel)?.addEventListener(ev, fn);
  on('#s-from', 'change', (e) => { sessionStorage.salesFrom = e.target.value; render(); });
  on('#s-to', 'change', (e) => { sessionStorage.salesTo = e.target.value; render(); });
  on('#stock-q', 'input', debounce((e) => { sessionStorage.stockQ = e.target.value; render(); $('#stock-q').focus(); $('#stock-q').setSelectionRange(99, 99); }));
  on('#menu-q', 'input', debounce((e) => { sessionStorage.menuQ = e.target.value; sessionStorage.menuPage = 0; render(); $('#menu-q').focus(); $('#menu-q').setSelectionRange(99, 99); }));
  on('#recipe-results', 'change', (e) => { if (e.target.id !== 'recipe-draft') return; sessionStorage.recipeDraft = e.target.checked ? '1' : ''; render(); });
  // only the lists are redrawn, so the box keeps its focus and Vietnamese (Telex) typing isn't interrupted
  // search redraws only the list, so the keyboard stays open while typing
  on('#cat-q', 'input', debounce((e) => {
    sessionStorage.catQ = e.target.value;
    const box = v.querySelector('#cat-results'); if (!box) return;
    const tmp = document.createElement('div'); tmp.innerHTML = views['danh-muc']();
    box.innerHTML = tmp.querySelector('#cat-results').innerHTML;
  }, 150));
  on('#recipe-q', 'input', debounce((e) => {
    sessionStorage.recipeQ = e.target.value;
    const box = $('#recipe-results'); if (!box) return;
    const tmp = document.createElement('div'); tmp.innerHTML = views['cong-thuc']();
    box.innerHTML = tmp.querySelector('#recipe-results').innerHTML;
  }, 150));
  on('#menu-group', 'change', (e) => { sessionStorage.menuGroup = e.target.value; sessionStorage.menuPage = 0; render(); });
  on('#menu-recipe', 'change', (e) => { sessionStorage.menuRecipe = e.target.value; sessionStorage.menuPage = 0; render(); });
  on('#recon-pick', 'change', (e) => { sessionStorage.reconId = e.target.value; render(); });
  on('#cnt-loc', 'change', (e) => { st().ui.location = e.target.value; S.save(); });
  on('#cnt-date', 'change', (e) => { sessionStorage.countDate = e.target.value; render(); });
  on('#cnt-freq', 'change', (e) => { sessionStorage.countFreq = e.target.value; render(); });
  v.querySelectorAll('[data-count]').forEach((inp) => inp.addEventListener('input', () => {
    const L = $('#cnt-loc').value, date = $('#cnt-date').value, d = getDraft(L, date);
    d[inp.dataset.count] = inp.value; setDraft(L, date, d);
  }));
  on('#cnt-by', 'input', (e) => { sessionStorage.cntBy = e.target.value; });
  on('#cnt-exp', 'change', (e) => { sessionStorage.countShowExp = e.target.checked ? '1' : '0'; render(); });
  on('#restore', 'change', async (e) => {
    try {
      const data = JSON.parse(await e.target.files[0].text()); if (!data.ingredients || !data.dishes) throw 0;
      if (S.mode === 'cloud' && (S.me?.role !== 'admin' || !confirm('Khôi phục sẽ thay TOÀN BỘ dữ liệu trên máy chủ bằng nội dung file này, cho mọi người. Tiếp tục?'))) { e.target.value = ''; return; }
      S.replaceState({ ...data, ui: st().ui }); toast('Đã khôi phục dữ liệu');
    }
    catch { toast('File sao lưu không hợp lệ'); }
  });

  const fReceipt = v.querySelector('#f-receipt');
  if (fReceipt) {
    const hint = () => {
      const fd = new FormData(fReceipt);
      const si = st().supplierItems.find((x) => x.ingredientId === fd.get('ingredientId') && x.supplierId === fd.get('supplierId')) || st().supplierItems.find((x) => x.ingredientId === fd.get('ingredientId'));
      const unit = S.ing(fd.get('ingredientId'))?.unit;
      const f = si?.factor || 1;
      $('#buy-label').textContent = `Số lượng (${si?.buyUnit || unit})`;
      $('#buy-hint').textContent = f !== 1 ? `Quy đổi: 1 ${si.buyUnit} = ${nf(f)} ${unit}. Kho sẽ ghi theo ${unit}.` : `Ghi theo đơn vị chuẩn: ${unit}.`;
      return f;
    };
    hint(); fReceipt.addEventListener('change', hint);
    fReceipt.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = hint(); const fd = Object.fromEntries(new FormData(fReceipt));
      const qty = +fd.buyQty * f; const unitPrice = fd.buyPrice ? +fd.buyPrice / f : null;
      st().receipts.push({ id: S.uid('R'), date: fd.date, locationId: fd.locationId, supplierId: fd.supplierId, ingredientId: fd.ingredientId, qty, unitPrice, invoice: fd.invoice });
      S.save(); toast('Đã lưu nhập hàng');
    });
  }
  v.querySelectorAll('[data-b]').forEach((inp) => inp.addEventListener('change', () => {
    const b = getBatch(); b[inp.dataset.b][inp.dataset.bk] = inp.value === '' ? null : +inp.value; setBatch(b); render();
  }));
  v.querySelectorAll('[data-brm]').forEach((btn) => btn.addEventListener('click', () => {
    const b = getBatch(); b.splice(+btn.dataset.brm, 1); setBatch(b); render();
  }));
  v.querySelectorAll('[data-qr]').forEach(async (el) => { el.innerHTML = await SC.qrSvg(el.dataset.qr, 110); });
  on('#buy-days', 'change', (e) => { sessionStorage.buyDays = Math.max(1, +e.target.value || 1); render(); });
  on('#buy-safety', 'change', (e) => { sessionStorage.buySafety = Math.max(0, +e.target.value || 0); render(); });
  on('#buy-loc', 'change', (e) => { sessionStorage.buyLoc = e.target.value; });
  on('#cap-days', 'change', (e) => { sessionStorage.capDays = Math.max(1, +e.target.value || 1); render(); });
  v.querySelectorAll('[data-buy]').forEach((inp) => inp.addEventListener('change', () => { const e = getJ('buyEdits', {}); e[inp.dataset.buy] = Math.max(0, +inp.value || 0); setJ('buyEdits', e); render(); }));
  v.querySelectorAll('[data-capq]').forEach((inp) => inp.addEventListener('change', () => { const e = getJ('capEdits', {}); e[inp.dataset.capq] = Math.max(0, +inp.value || 0); setJ('capEdits', e); }));
  on('#qr-group', 'change', (e) => { sessionStorage.qrGroup = e.target.value; render(); });
  const fTransfer = v.querySelector('#f-transfer');
  fTransfer?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(fTransfer));
    if (fd.from === fd.to) return toast('Nơi xuất và nơi nhận phải khác nhau');
    st().transfers.push({ id: S.uid('T'), date: fd.date, from: fd.from, to: fd.to, ingredientId: fd.ingredientId, qty: +fd.qty, by: fd.by, receivedBy: fd.receivedBy });
    S.save(); toast('Đã lưu chuyển kho');
  });
}

const debounce = (fn, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

// global click actions
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-catsec],[data-cattab],[data-act],[data-dish],[data-ing],[data-sup],[data-del],[data-page],[data-msg],[data-order],[data-buyrm],[data-cap],[data-omsg],[data-ocancel],[data-orecv]');
  if (!t || t.closest('.drawer')) return;
  if (t.dataset.msg) { const p = purchasePlan(); const lines = p.lines.filter((l) => l.supplierId === t.dataset.msg && l.buyQty > 0).map((l) => ({ ingredientId: l.i.id, buyQty: l.buyQty, buyUnit: l.buy.unit, factor: l.buy.factor, qty: l.buyQty * l.buy.factor })); return messageDrawer(orderText(t.dataset.msg, lines, sessionStorage.buyLoc || 'KHO', S.todayISO()), t.dataset.msg); }
  if (t.dataset.order) return createOrder(t.dataset.order);
  if (t.dataset.buyrm) { const e = getJ('buyEdits', {}); e[t.dataset.buyrm] = 0; setJ('buyEdits', e); return render(); }
  if (t.dataset.omsg) { const o = st().orders.find((x) => x.id === t.dataset.omsg); return messageDrawer(orderText(o.supplierId, o.lines, o.locationId, o.date), o.supplierId); }
  if (t.dataset.ocancel) { if (confirm('Hủy đơn này?')) { st().orders = st().orders.filter((x) => x.id !== t.dataset.ocancel); S.save(); } return; }
  if (t.dataset.orecv) return receiveOrder(t.dataset.orecv);
  if (t.dataset.cap) {
    const sid = t.dataset.cap;
    const rows = [...document.querySelectorAll(`[data-capq^="${sid}:"]`)].map((i) => ({ ingredientId: i.dataset.capq.split(':')[1], qty: +i.value })).filter((r) => r.qty > 0);
    if (!rows.length) return toast('Không có gì để cấp');
    rows.forEach((r) => st().transfers.push({ id: S.uid('T'), date: S.todayISO(), from: 'KHO', to: sid, ingredientId: r.ingredientId, qty: r.qty, by: '', receivedBy: '' }));
    const e = getJ('capEdits', {}); Object.keys(e).filter((k) => k.startsWith(sid + ':')).forEach((k) => delete e[k]); setJ('capEdits', e);
    S.save(); return toast(`Đã tạo ${rows.length} dòng chuyển kho cho ${S.loc(sid).name}`);
  }
  if (t.dataset.catsec !== undefined) { sessionStorage.catSec = t.dataset.catsec; return render(); }
  if (t.dataset.cattab) { sessionStorage.catTab = t.dataset.cattab; return render(); }
  if (t.dataset.dish) return dishDrawer(t.dataset.dish);
  if (t.dataset.ing) return ingDrawer(t.dataset.ing);
  if (t.dataset.sup) return supDrawer(t.dataset.sup);
  if (t.dataset.page) { sessionStorage.menuPage = t.dataset.page; return render(); }
  if (t.dataset.del) {
    const [k, id] = t.dataset.del.split(':');
    if (confirm('Xóa dòng này?')) { st()[k] = st()[k].filter((x) => x.id !== id); S.save(); }
    return;
  }
  const act = t.dataset.act;
  const L = curLoc();
  if (act === 'remove-demo' && confirm('Xóa toàn bộ doanh số, nhập hàng, chuyển kho và kiểm kho mẫu? Danh mục và công thức được giữ nguyên.')) { S.removeDemo(); toast('Đã xóa dữ liệu mẫu'); }
  if (act === 'reset' && confirm('Xóa mọi thay đổi và nạp lại dữ liệu từ file Excel gốc (kèm dữ liệu mẫu)?')) { S.resetToSeed(true); toast('Đã khôi phục'); }
  if (act === 'import-sales') importSalesDrawer();
  if (act === 'pos-setup') posSetupDrawer();
  if (act === 'dotypos') dotyposDrawer();
  if (act === 'menu-clear') { for (const k of ['menuQ', 'menuGroup', 'menuRecipe', 'menuPage']) sessionStorage.removeItem(k); render(); }
  if (act === 'new-dish') dishDrawer(null);
  if (act === 'new-ing') ingDrawer(null);
  if (act === 'new-supplier') supDrawer(null);
  if (act === 'backup') download(`asian-city-sao-luu-${S.todayISO()}.json`, JSON.stringify(st(), null, 1), 'application/json');
  if (act === 'scan-count') return scanCount();
  if (act === 'scan-receive') return scanReceive();
  if (act === 'save-batch') return saveBatch();
  if (act === 'clear-batch') { if (confirm('Bỏ phiếu nhập đang quét?')) { ['recvBatch', 'recvOrderId', 'recvSupplier', 'recvLoc'].forEach((k) => sessionStorage.removeItem(k)); render(); } return; }
  if (act === 'ksef-import') return ksefDrawer();
  if (act === 'buy-reset') { sessionStorage.removeItem('buyEdits'); return render(); }
  if (act === 'buy-add') {
    const id = $('#add-ing').value, q = +$('#add-qty').value;
    if (!q) return toast('Nhập số lượng');
    const e = getJ('buyEdits', {}); e[id] = q; setJ('buyEdits', e); return render();
  }
  if (act === 'save-count') {
    const locId = $('#cnt-loc').value, date = $('#cnt-date').value, by = $('#cnt-by').value.trim();
    if (!by) return toast('Điền tên người đếm');
    const merged = { ...getDraft(locId, date) };
    document.querySelectorAll('[data-count]').forEach((i) => { merged[i.dataset.count] = i.value; });
    const lines = Object.entries(merged).filter(([, v]) => v !== '' && v != null).map(([ingredientId, v]) => ({ ingredientId, qty: +v }));
    sessionStorage.removeItem(draftKey(locId, date));
    if (!lines.length) return toast('Chưa có số đếm nào');
    const existing = st().counts.find((c) => c.locationId === locId && c.date === date);
    if (existing) { const keep = existing.lines.filter((l) => !lines.some((n) => n.ingredientId === l.ingredientId)); existing.lines = [...keep, ...lines]; existing.by = by; delete existing.demo; }
    else st().counts.push({ id: S.uid('K'), date, locationId: locId, by, lines });
    sessionStorage.reconId = (existing || st().counts[st().counts.length - 1]).id;
    S.save(); location.hash = '#/kho/doi-chieu'; toast('Đã lưu kiểm kho');
  }
  if (act === 'export-pl') {
    const m = plMonth(), p = S.pnl(m);
    const line = (label, f) => [label, ...p.cols.map((c) => S.round(f(c), 2)), S.round(p.cols.reduce((a, c) => a + f(c), 0), 2)];
    const rows = [['Khoản', ...p.cols.map((c) => S.loc(c.id).name), 'Tổng'], line('Doanh thu trước giảm giá', (c) => c.net + c.disc), line('Giảm giá', (c) => -c.disc), line('Doanh thu thuần', (c) => c.net), line('Nguyên liệu & đồ uống', (c) => -c.food.value), line('Lãi gộp', (c) => c.gp),
      ...S.EXP_CATS.map(([k, n]) => line(n, (c) => -c.costs[k])), line('Chi phí chung (chia theo doanh thu)', (c) => -c.sharedPart), line('Lợi nhuận hoạt động', (c) => c.op)];
    download(`lai-lo-${m}.csv`, toCSV(rows));
  }
  if (act === 'export-sales') {
    const from = $('#s-from').value, to = $('#s-to').value;
    const rows = S.salesIn(L, from, to).map((s) => [s.date, s.locationId, S.loc(s.locationId)?.name, S.dish(s.dishId)?.name, s.qty, s.revenueNet, s.revenueGross ?? '', s.discountNet ?? '']);
    download(`doanh-so-${from}-${to}.csv`, toCSV([['Ngày', 'Mã cửa hàng', 'Cửa hàng', 'Món', 'Số lượng', 'Doanh thu chưa VAT', 'Doanh thu có VAT', 'Giảm giá chưa VAT'], ...rows]));
  }
  if (act === 'export-receipts') {
    const rows = st().receipts.filter((r) => L === 'ALL' || r.locationId === L).map((r) => [r.date, r.locationId, S.supplier(r.supplierId)?.name, S.ing(r.ingredientId)?.name, S.ing(r.ingredientId)?.unit, r.qty, r.unitPrice, r.qty * (r.unitPrice || 0), r.invoice]);
    download('nhap-hang.csv', toCSV([['Ngày', 'Nơi nhận', 'Nhà cung cấp', 'Nguyên liệu', 'Đơn vị', 'Số lượng', 'Đơn giá', 'Thành tiền', 'Hóa đơn'], ...rows]));
  }
  if (act === 'export-recon') {
    const c = st().counts.find((x) => x.id === $('#recon-pick').value);
    const rows = S.reconcile(c).filter((r) => r.counted != null).map((r) => [c.locationId, r.ingredient.name, r.ingredient.unit, S.round(r.base.qty), S.round(r.receipts), S.round(r.tIn), S.round(r.tOut), S.round(r.use), S.round(r.expected), r.counted, S.round(r.diff), r.ingredient.threshold, r.status === 'check' ? 'KIỂM TRA' : 'ỔN']);
    download(`doi-chieu-${c.locationId}-${c.date}.csv`, toCSV([['Mã cửa hàng', 'Tên nguyên liệu', 'Đơn vị', 'Tồn đầu', 'Nhập hàng', 'Chuyển vào', 'Chuyển ra', 'Sử dụng lý thuyết', 'Tồn dự kiến', 'Kiểm kho thực tế', 'Chênh lệch', 'Ngưỡng chênh lệch', 'Trạng thái'], ...rows]));
  }
});

// ---------- start: login, cloud load, save status ----------
function loginScreen(msg = '', kind = 'login') {
  document.body.innerHTML = `<div class="login-wrap"><form class="card login" id="login">
    <div class="brand" style="margin-bottom:14px"><div class="brand-mark">AC</div><div><div class="brand-name">Asian City</div><div class="brand-sub">VẬN HÀNH</div></div></div>
    <h2>${kind === 'signup' ? 'Tạo mật khẩu lần đầu' : 'Đăng nhập'}</h2>
    <p class="small" style="margin:4px 0 14px">${kind === 'signup' ? 'Dùng email quản lý đã thêm cho bạn.' : 'Dùng email và mật khẩu của bạn.'}</p>
    <label class="field">Email<input class="inp" name="email" type="email" autocomplete="username" required value="${esc(sessionStorage.loginEmail || '')}"></label>
    <label class="field" style="margin-top:10px">Mật khẩu<input class="inp" name="password" type="password" autocomplete="${kind === 'signup' ? 'new-password' : 'current-password'}" minlength="6" required></label>
    <div id="login-msg" class="small" style="margin:10px 0;min-height:1em">${msg}</div>
    <button class="btn primary" style="width:100%">${kind === 'signup' ? 'Tạo tài khoản' : 'Đăng nhập'}</button>
    <div class="row" style="justify-content:space-between;margin-top:12px">
      <a href="#" class="small" id="lg-switch">${kind === 'signup' ? 'Đã có mật khẩu? Đăng nhập' : 'Lần đầu dùng? Tạo mật khẩu'}</a>
      ${kind === 'login' ? '<a href="#" class="small" id="lg-forgot">Quên mật khẩu</a>' : ''}
    </div>
    ${S.hasSeed ? `<hr style="border:0;border-top:1px solid var(--line);margin:16px 0 10px">
    <a href="#" class="small" id="lg-demo">Xem thử với dữ liệu mẫu (không lưu lên máy chủ)</a>` : ''}
  </form></div>`;
  const f = $('#login'), m = $('#login-msg');
  const say = (t, bad) => { m.innerHTML = t; m.style.color = bad ? 'var(--accent)' : ''; };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const email = f.email.value.trim().toLowerCase(), pw = f.password.value;
    sessionStorage.loginEmail = email;
    f.querySelector('button').disabled = true; say('Đang xử lý…');
    try {
      if (kind === 'signup') {
        if ((await S.cloud.signUp(email, pw)) === 'confirm') { f.querySelector('button').disabled = false; return say('Đã gửi thư xác nhận tới email này. Bấm link trong thư, rồi quay lại đây đăng nhập.'); }
      } else await S.cloud.signIn(email, pw);
      location.reload();
    } catch (err) { say(esc(err.message), true); f.querySelector('button').disabled = false; }
  };
  $('#lg-switch').onclick = (e) => { e.preventDefault(); loginScreen('', kind === 'signup' ? 'login' : 'signup'); };
  $('#lg-forgot')?.addEventListener('click', async (e) => {
    e.preventDefault();
    const email = f.email.value.trim();
    if (!email) return say('Nhập email trước.', true);
    try { await S.cloud.resetPassword(email); say('Đã gửi thư đặt lại mật khẩu (nếu email có tài khoản).'); } catch (err) { say(esc(err.message), true); }
  });
  $('#lg-demo') && ($('#lg-demo').onclick = (e) => { e.preventDefault(); sessionStorage.acDemo = '1'; location.reload(); });
}

function messageScreen(title, text, buttons = '') {
  document.body.innerHTML = `<div class="login-wrap"><div class="card login"><div class="brand" style="margin-bottom:14px"><div class="brand-mark">AC</div><div><div class="brand-name">Asian City</div><div class="brand-sub">VẬN HÀNH</div></div></div>
    <h2>${title}</h2><p class="small" style="margin:8px 0 16px">${text}</p><div class="row">${buttons}<button class="btn" id="ms-out">Đăng xuất</button></div></div></div>`;
  $('#ms-out').onclick = async () => { await S.cloud.signOut(); location.reload(); };
}

function syncBadge() {
  let b = $('#sync');
  if (!b) { b = document.createElement('div'); b.id = 'sync'; document.body.append(b); }
  const st_ = S.sync.status;
  b.className = 'sync ' + st_;
  b.innerHTML = st_ === 'saving' ? 'Đang lưu…' : st_ === 'error' ? `Chưa lưu được: ${esc(S.sync.error)} <button class="btn small" id="sync-retry">Thử lại</button>` : 'Đã lưu';
  $('#sync-retry')?.addEventListener('click', () => (S.sync.error.includes('đăng nhập') ? loginScreen('Phiên đã hết, đăng nhập lại để lưu tiếp.') : S.flush()));
}

function sideFoot() {
  const f = document.querySelector('.side-foot');
  if (!f) return;
  f.innerHTML = S.mode === 'cloud'
    ? `${esc(S.me?.name || S.cloud.user()?.email)} · ${S.me?.role === 'admin' ? 'quản trị' : 'nhân viên'}<br><a href="#" id="sf-out">Đăng xuất</a> · dữ liệu trên Supabase`
    : 'Bản dùng thử · dữ liệu mẫu trong trình duyệt<br><a href="#" id="sf-out">Thoát bản dùng thử</a>';
  $('#sf-out').onclick = async (e) => { e.preventDefault(); if (S.mode === 'cloud') { await S.flush(); await S.cloud.signOut(); } else delete sessionStorage.acDemo; location.reload(); };
}

function newPasswordScreen() {
  messageScreen('Đặt mật khẩu mới', `<form id="np"><label class="field">Mật khẩu mới<input class="inp" name="pw" type="password" minlength="6" autocomplete="new-password" required></label><div id="np-msg" class="small" style="margin-top:8px"></div><button class="btn primary" style="margin-top:10px">Lưu mật khẩu</button></form>`);
  $('#np').onsubmit = async (e) => {
    e.preventDefault();
    try { await S.cloud.setPassword(e.target.pw.value); location.reload(); } catch (err) { $('#np-msg').textContent = err.message; }
  };
}

async function boot() {
  try { if ((await S.cloud.takeLinkSession()) === 'recovery') return newPasswordScreen(); }
  catch (e) { return loginScreen(esc(e.message), 'login'); }
  if (sessionStorage.acDemo) { S.startDemo(); sideFoot(); return render(); }
  const view = $('#view');
  view.innerHTML = '<div class="empty" style="margin-top:20vh">Đang tải…</div>';
  let r;
  try { r = await S.startCloud((t) => (view.innerHTML = `<div class="empty" style="margin-top:20vh">${esc(t)}</div>`)); }
  catch (e) { if (e.auth) return loginScreen('Phiên đăng nhập đã hết, đăng nhập lại.'); return messageScreen('Không tải được dữ liệu', esc(e.message), '<button class="btn primary" onclick="location.reload()">Thử lại</button>'); }
  if (r === 'login') return loginScreen();
  if (r === 'not-member') return messageScreen('Tài khoản chưa được cấp quyền', `Email <b>${esc(S.cloud.user()?.email)}</b> đã đăng nhập nhưng chưa có trong danh sách nhân viên. Nhờ quản lý thêm email này ở Dữ liệu &amp; cài đặt → Nhân viên.`);
  if (r === 'empty') return messageScreen('Chưa có dữ liệu', 'Quản trị viên cần đăng nhập lần đầu để nạp danh mục từ file Excel.');
  S.onSync(syncBadge); syncBadge(); sideFoot();
  render();
  window.addEventListener('beforeunload', (e) => { if (S.unsaved()) { e.preventDefault(); e.returnValue = ''; } });
  const pull = () => { if (!document.querySelector('.overlay') && !document.querySelector('.scanner')) S.reloadCloud().catch(() => {}); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') pull(); });
  setInterval(pull, 5 * 60 * 1000);
}

// ---------- people (admin) ----------
async function mountMembers(box) {
  let rows;
  try { rows = await S.cloud.rest('GET', 'members?select=*&order=role,email'); } catch (e) { box.innerHTML = `<p class="small">${esc(e.message)}</p>`; return; }
  const admin = S.me?.role === 'admin';
  box.innerHTML = `${rows.map((m) => `<div class="list-row"><div style="flex:1"><div class="strong">${esc(m.name || m.email)}</div><div class="small">${esc(m.email)}${m.location_id ? ' · ' + esc(locName(m.location_id)) : ''}</div></div>
      <span class="pill ${m.active ? (m.role === 'admin' ? 'check' : 'ok') : ''}">${m.active ? (m.role === 'admin' ? 'Quản trị' : 'Nhân viên') : 'Đã khóa'}</span>
      ${admin && m.email !== S.me.email ? `<button class="btn small" data-mtoggle="${esc(m.email)}">${m.active ? 'Khóa' : 'Mở'}</button>` : ''}</div>`).join('')}
    ${admin ? `<form id="m-add" class="form-grid" style="margin-top:12px">
      <label class="field">Email<input class="inp" name="email" type="email" required></label>
      <label class="field">Tên<input class="inp" name="name"></label>
      <label class="field">Quyền<select name="role"><option value="staff">Nhân viên</option><option value="admin">Quản trị</option></select></label>
      <label class="field">Nơi làm<select name="loc"><option value="">Tất cả</option>${st().locations.map((l) => `<option value="${l.id}">${esc(l.name)}</option>`).join('')}</select></label>
      <div class="row" style="align-items:end"><button class="btn primary">Thêm</button></div></form>
      <p class="small" style="margin-top:8px">Sau khi thêm, người đó mở app, chọn “Lần đầu dùng? Tạo mật khẩu” với đúng email này.</p>` : ''}`;
  box.querySelectorAll('[data-mtoggle]').forEach((b) => (b.onclick = async () => {
    const m = rows.find((x) => x.email === b.dataset.mtoggle);
    await S.cloud.rest('PATCH', `members?email=eq.${encodeURIComponent(m.email)}`, { active: !m.active });
    mountMembers(box);
  }));
  box.querySelector('#m-add')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    try {
      await S.cloud.rest('POST', 'members', { email: f.email.value.trim().toLowerCase(), name: f.name.value.trim() || null, role: f.role.value, location_id: f.loc.value || null });
      toast('Đã thêm'); mountMembers(box);
    } catch (err) { toast(/duplicate/.test(err.message) ? 'Email này đã có' : err.message); }
  });
}

boot();
