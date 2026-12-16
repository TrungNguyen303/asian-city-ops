// Camera scanner: barcodes (EAN/UPC/Code128), variable-weight scale labels and shelf QR codes.
// Uses the browser's own BarcodeDetector where it exists (Chrome on Android), otherwise the bundled
// ZXing library (needed on iPhone, whose Safari has no BarcodeDetector).
import * as S from './store.js?v=49bd497cb6';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = (n) => Number(n).toLocaleString('vi-VN', { maximumFractionDigits: 3 });

let zxingLoading = null;
export function loadZXing() {
  if (window.ZXing) return Promise.resolve(window.ZXing);
  zxingLoading ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = 'vendor/zxing-0.21.3.min.js';
    s.onload = () => ok(window.ZXing);
    s.onerror = () => fail(new Error('Không tải được thư viện quét mã'));
    document.head.append(s);
  });
  return zxingLoading;
}

// ---------- what a scanned code means ----------
export const SHELF_PREFIX = 'AC:';
export function resolveCode(raw) {
  const code = String(raw).trim();
  if (code.startsWith(SHELF_PREFIX)) {
    const id = code.slice(SHELF_PREFIX.length);
    return S.ing(id) ? { kind: 'shelf', code, ingredientId: id } : { kind: 'unknown', code };
  }
  const exact = S.state.barcodes.find((b) => !b.variableWeight && b.code === code);
  if (exact) return { kind: 'barcode', code, ingredientId: exact.ingredientId, factor: exact.factor, entry: exact };
  // In-store scale labels (EAN-13 starting with 2): 2 + item code (6 digits) + weight in grams (5) + check digit
  if (/^2\d{12}$/.test(code)) {
    const entry = S.state.barcodes.find((b) => b.variableWeight && b.code === code.slice(0, 7));
    if (entry) return { kind: 'weight', code, ingredientId: entry.ingredientId, qty: parseInt(code.slice(7, 12), 10) / 1000, entry };
  }
  return { kind: 'unknown', code };
}

// ---------- feedback ----------
let audio;
function beep() {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = 1320; g.gain.value = 0.08;
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 0.09);
  } catch (e) { /* sound is optional */ }
  navigator.vibrate?.(60);
}

// ---------- scanner overlay ----------
// handle(code, ui) is called for each scan; scanning pauses until ui.resume() is called.
export function openScanner({ title, subtitle = '', handle, onClose }) {
  const o = document.createElement('div');
  o.className = 'scan-overlay';
  o.innerHTML = `
    <div class="scan-top"><div><div class="scan-title">${esc(title)}</div><div class="scan-sub">${esc(subtitle)}</div></div><button class="btn small" data-x>Xong</button></div>
    <div class="scan-video"><video playsinline muted></video><div class="scan-frame"></div><div class="scan-status">Đang mở camera…</div></div>
    <form class="scan-manual"><input class="inp" inputmode="numeric" placeholder="Máy quét mã vạch hoặc gõ mã" autocomplete="off"><button class="btn">OK</button></form>
    <div class="scan-panel" hidden></div>
    <div class="scan-log"></div>`;
  document.body.append(o);
  const video = o.querySelector('video'), status = o.querySelector('.scan-status'), panel = o.querySelector('.scan-panel');
  let paused = false, lastCode = '', lastAt = 0, stopFn = () => {}, closed = false, camOn = false;
  const manual = o.querySelector('.scan-manual input');
  // computers with a handheld scanner: keep the code box ready (not on phones, it would pop up the keyboard)
  const focusManual = () => { if (!matchMedia('(pointer: coarse)').matches) setTimeout(() => manual.focus(), 0); };
  // Handheld (USB/Bluetooth) scanners type the code very fast and press Enter. Catch that anywhere in the window.
  let buf = '', bufAt = 0;
  const onKey = (e) => {
    if (closed || e.target === manual) return;
    const now = Date.now();
    if (now - bufAt > 80) buf = '';
    bufAt = now;
    if (e.key === 'Enter') {
      if (buf.length >= 6) { e.preventDefault(); e.stopPropagation(); lastCode = ''; if (!paused) found(buf); else if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) e.target.value = e.target.value.slice(0, -buf.length); }
      buf = '';
    } else if (e.key.length === 1) buf += e.key;
  };
  document.addEventListener('keydown', onKey, true);

  const ui = {
    panel,
    resume() { panel.hidden = true; panel.innerHTML = ''; paused = false; status.textContent = camOn ? 'Hướng camera vào mã vạch' : 'Quét bằng máy quét hoặc gõ mã'; focusManual(); },
    close,
    log(html) { const d = document.createElement('div'); d.className = 'scan-log-row'; d.innerHTML = html; o.querySelector('.scan-log').prepend(d); },
    setStatus(t) { status.textContent = t; },
  };

  function found(code) {
    const now = Date.now();
    if (paused || closed || (code === lastCode && now - lastAt < 2000)) return;
    lastCode = code; lastAt = now; paused = true;
    beep();
    status.textContent = 'Đã đọc: ' + code;
    panel.hidden = false;
    handle(code, ui);
  }
  function close() {
    if (closed) return;
    closed = true; stopFn(); document.removeEventListener('keydown', onKey, true); o.remove(); onClose?.();
  }
  o.querySelector('[data-x]').onclick = close;
  o.querySelector('.scan-manual').addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = e.target.querySelector('input'); const v = inp.value.trim();
    if (v) { lastCode = ''; paused = false; found(v); inp.value = ''; }
  });

  startCamera(video, found).then((stop) => {
    if (closed) return stop();
    stopFn = stop; camOn = true; status.textContent = 'Hướng camera vào mã vạch';
  }).catch((err) => {
    o.querySelector('.scan-video').classList.add('no-cam');
    status.textContent = !window.isSecureContext
      ? 'Camera chỉ chạy trên trang https. Gõ mã bằng tay bên dưới.'
      : err?.name === 'NotAllowedError' ? 'Chưa cho phép dùng camera. Bật lại trong cài đặt trình duyệt, hoặc gõ mã.'
      : err?.name === 'NotFoundError' ? 'Máy này không có camera. Quét bằng máy quét mã vạch hoặc gõ mã.' : 'Không mở được camera: ' + (err?.message || err);
  });
  focusManual();
  return ui;
}

async function startCamera(video, onCode) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('Trình duyệt không hỗ trợ camera');
  const constraints = { video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false };
  const native = 'BarcodeDetector' in window && (await window.BarcodeDetector.getSupportedFormats().catch(() => [])).includes('ean_13');
  if (native) {
    const stream = await navigator.mediaDevices.getUserMedia(constraints);
    video.srcObject = stream; await video.play();
    const det = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'qr_code'] });
    let alive = true;
    const tick = async () => {
      if (!alive) return;
      try { const r = await det.detect(video); if (r[0]) onCode(r[0].rawValue); } catch (e) { /* frame not ready */ }
      setTimeout(tick, 180);
    };
    tick();
    return () => { alive = false; stream.getTracks().forEach((t) => t.stop()); };
  }
  const Z = await loadZXing();
  const hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.QR_CODE]);
  const reader = new Z.BrowserMultiFormatReader(hints, 250);
  await reader.decodeFromConstraints(constraints, video, (result) => { if (result) onCode(result.getText()); });
  return () => reader.reset();
}

// ---------- shared panel pieces ----------
function ingOptions(sel) {
  const groups = [...new Set(S.state.ingredients.map((i) => i.group))];
  return groups.map((g) => `<optgroup label="${esc(g)}">${S.state.ingredients.filter((i) => i.group === g && i.active).map((i) => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.name)} (${esc(i.unit)})</option>`).join('')}</optgroup>`).join('');
}

// Unknown code: link it to an ingredient once, then it is recognised everywhere.
export function linkPanel(code, ui, then) {
  const scale = /^2\d{12}$/.test(code);
  ui.panel.innerHTML = `<div class="strong">Mã mới: <span class="mono">${esc(code)}</span></div>
    <div class="small">Gắn mã này với một nguyên liệu. Lần sau quét sẽ tự nhận ra.</div>
    <label class="field" style="margin-top:10px">Nguyên liệu<select id="lk-ing">${ingOptions()}</select></label>
    <div class="row" style="margin-top:8px"><label class="field" style="flex:1">Tên trên bao bì (tuỳ chọn)<input id="lk-label" placeholder="vd. Coca-Cola 0,33 l, thùng 24"></label>
      <label class="field" style="width:130px"><span>1 lần quét = <b id="lk-unit"></b></span><input id="lk-factor" type="number" step="any" value="1"></label></div>
    ${scale ? `<label class="row small" style="gap:6px;margin-top:8px"><input type="checkbox" id="lk-scale"> Tem cân (mã bắt đầu bằng 2, có in cân nặng)</label>` : ''}
    <div class="row end" style="margin-top:12px"><button class="btn" data-skip>Bỏ qua</button><button class="btn primary" data-link>Lưu mã</button></div>`;
  const unit = () => (ui.panel.querySelector('#lk-unit').textContent = S.ing(ui.panel.querySelector('#lk-ing').value)?.unit || '');
  unit(); ui.panel.querySelector('#lk-ing').onchange = unit;
  ui.panel.querySelector('[data-skip]').onclick = () => ui.resume();
  ui.panel.querySelector('[data-link]').onclick = () => {
    const isScale = ui.panel.querySelector('#lk-scale')?.checked;
    const entry = {
      code: isScale ? code.slice(0, 7) : code,
      ingredientId: ui.panel.querySelector('#lk-ing').value,
      factor: +ui.panel.querySelector('#lk-factor').value || 1,
      label: ui.panel.querySelector('#lk-label').value.trim(),
      variableWeight: !!isScale,
    };
    S.state.barcodes = S.state.barcodes.filter((b) => b.code !== entry.code);
    S.state.barcodes.push(entry);
    S.persist();
    then(resolveCode(code));
  };
}

// Ask how much to add for a resolved code. onAdd(ingredientId, qty, mode) where mode is 'add' or 'set'.
export function qtyPanel(r, ui, { current = null, allowSet = false, onAdd }) {
  const i = S.ing(r.ingredientId);
  const packs = r.kind === 'barcode';
  const hint = r.kind === 'barcode'
    ? (r.factor !== 1 ? `1 lần quét = ${nf(r.factor)} ${esc(i.unit)}${r.entry.label ? ' · ' + esc(r.entry.label) : ''}` : esc(r.entry.label || 'Mã vạch'))
    : r.kind === 'weight' ? `Tem cân: ${nf(r.qty)} kg` : 'Nhãn kệ: nhập số lượng đếm được';
  const start = r.kind === 'weight' ? r.qty : packs ? 1 : '';
  ui.panel.innerHTML = `<div class="row"><div style="flex:1"><div class="strong" style="font-size:17px">${esc(i.name)}</div><div class="small">${hint}</div></div>
      ${current != null ? `<div class="pill">Hiện tại: ${nf(current)} ${esc(i.unit)}</div>` : ''}</div>
    <div class="row" style="margin-top:12px"><label class="field" style="flex:1">${packs ? 'Số gói / chai / thùng' : `Số lượng (${esc(i.unit)})`}
      <input id="q-n" type="number" step="any" inputmode="decimal" value="${start}" style="font-size:20px"></label></div>
    <div class="small" id="q-eq" style="margin-top:6px"></div>
    <div class="row end" style="margin-top:12px"><button class="btn" data-skip>Bỏ qua</button>${allowSet ? '<button class="btn" data-set>Đặt bằng</button>' : ''}<button class="btn primary" data-add>Cộng vào</button></div>`;
  const n = ui.panel.querySelector('#q-n');
  const qty = () => (+n.value || 0) * (packs ? r.factor : 1);
  const eq = () => (ui.panel.querySelector('#q-eq').textContent = packs && r.factor !== 1 ? `= ${nf(qty())} ${i.unit}` : '');
  eq(); n.oninput = eq;
  setTimeout(() => { n.focus(); n.select(); }, 50);
  const done = (mode) => { const q = qty(); if (!q && mode === 'add') return ui.resume(); onAdd(r.ingredientId, q, mode); };
  ui.panel.querySelector('[data-skip]').onclick = () => ui.resume();
  ui.panel.querySelector('[data-add]').onclick = () => done('add');
  ui.panel.querySelector('[data-set]')?.addEventListener('click', () => done('set'));
  n.addEventListener('keydown', (e) => { if (e.key === 'Enter') done('add'); });
}

// Resolve, link if unknown, then ask quantity.
export function handleScan(code, ui, opts) {
  const r = resolveCode(code);
  if (r.kind === 'unknown') return linkPanel(code, ui, (r2) => (r2.kind === 'unknown' ? ui.resume() : qtyPanel(r2, ui, { ...opts, current: opts.currentOf?.(r2.ingredientId) ?? null })));
  qtyPanel(r, ui, { ...opts, current: opts.currentOf?.(r.ingredientId) ?? null });
}

// ---------- QR labels ----------
export async function qrSvg(text, size = 120) {
  const Z = await loadZXing();
  const h = new Map(); h.set(Z.EncodeHintType.MARGIN, 1);
  const m = new Z.QRCodeWriter().encode(text, Z.BarcodeFormat.QR_CODE, 0, 0, h);
  const w = m.getWidth();
  let path = '';
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) if (m.get(x, y)) path += `M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="0 0 ${w} ${w}" width="${size}" height="${size}" shape-rendering="crispEdges"><rect width="${w}" height="${w}" fill="#fff"/><path d="${path}" fill="#000"/></svg>`;
}
