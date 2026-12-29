'use strict';
/* =========================================================
   GIAO DIỆN ĐẠI TU BỔ ĐA NHÂN TỐ (8 NHÓM NHÂN TỐ · 76 ĐẦU VÀO)
   Huấn luyện · Kiểm chứng trọng số 8 nhân tố · Chẩn đoán & Dự báo sớm · Thư mục du-lieu
   ========================================================= */

const $ = id => document.getElementById(id);
const LS = { model: 'nongai.model', cases: 'nongai.cases', pin: 'nongai.pin' };
let INPUT_LABELS = [], CLASS_LABELS = [];
function refreshLabels() {
  INPUT_LABELS = [...CROPS.map(c => 'Cây: ' + c.short), ...SYMPTOMS.map(s => s.short)];
  CLASS_LABELS = CLASSES.map(c => c.short);
}
refreshLabels();

const DEFAULT_USER_CSV = '03-nhat-ky-vuon-nha.csv';

const state = {
  isAdmin: false, unlockedPin: null,
  model: null, meta: null, history: [], training: false, stop: false,
  serverOk: false, dataDir: 'du-lieu\\',
  diskDatasets: [], diskModels: [],
  activeFile: DEFAULT_USER_CSV,
  activeRows: loadJSON(LS.cases, []),
  allDiskCases: [],
  conf: null, layer: 0, heatHit: {},
};

function loadJSON(key, fallback) {
  try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : fallback; } catch { return fallback; }
}
function saveJSON(key, v) {
  try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) { console.warn('Không lưu được', key, e); }
}

function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k === 'style') Object.assign(el.style, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, '');
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid instanceof Node ? kid : String(kid));
  return el;
}

const fmt = (v, d = 4) => (Number.isFinite(v) ? v.toFixed(d) : '–');
const pct = v => (v * 100).toFixed(1) + '%';
const nextTick = () => new Promise(r => setTimeout(r, 0));
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ---------------- Giao tiếp thư mục du-lieu trên máy ---------------- */
async function apiJson(url, opts = {}) {
  const r = await fetch(url, opts);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function openLocalFolder(sub = '') {
  if (!state.serverOk) {
    return alert('Bạn đang mở file trực tiếp (file:///). Hãy chạy file Chay-Nong-AI.bat (hoặc Mo-Thu-Muc-Du-Lieu.bat) trong thư mục dự án để kết nối trực tiếp với thư mục du-lieu trên máy!');
  }
  await apiJson('/api/open-folder?sub=' + encodeURIComponent(sub), { method: 'POST' });
}

async function syncDisk(loadActive = true) {
  const connected = state.serverOk;
  try {
    const info = await apiJson('/api/info');
    state.serverOk = true;
    state.dataDir = info.dataDir;
    state.diskDatasets = info.datasets || [];
    state.diskModels = info.models || [];
    $('dataDirPath').textContent = info.dataDir;

    const allRes = await apiJson('/api/dataset?name=*ALL*');
    state.allDiskCases = parseCasesCsv(allRes.content);

    if (state.diskDatasets.length && !state.diskDatasets.some(f => f.name === state.activeFile)) {
      state.activeFile = state.diskDatasets.find(f => f.name === DEFAULT_USER_CSV)?.name || state.diskDatasets[0].name;
    }
    if (loadActive && state.activeFile) {
      const requested = state.activeFile;
      state.journalError = 'Đang đọc nhật ký. Vui lòng chờ.';
      const fRes = await apiJson('/api/dataset?name=' + encodeURIComponent(requested));
      if (requested !== state.activeFile) return;
      state.journalError = '';
      try {
        state.activeRows = parseCasesCsv(fRes.content, true);
      } catch (error) {
        state.activeRows = [];
        state.journalError = error.message;
        $('dataDirPath').textContent = state.activeFile + ' · Chỉ đọc. ' + error.message;
        alert(state.activeFile + ' · Không thay đổi tệp gốc. ' + error.message);
      }
    }
    rebuildSourceDropdowns();
    updateCaseHint();
    if (!$('panel-data').hidden) renderDataTab();
  } catch (error) {
    if (connected || state.serverOk) {
      state.journalError = 'Đọc dữ liệu thất bại. Hãy tải lại trước khi ghi.';
      $('dataDirPath').textContent = state.journalError;
      return;
    }
    state.serverOk = false;
    $('dataDirPath').textContent = 'du-lieu\\ (hãy chạy Chay-Nong-AI.bat để kết nối ổ cứng)';
    rebuildSourceDropdowns();
    updateCaseHint();
  }
}

function rebuildSourceDropdowns() {
  const srcSel = $('srcSelect');
  const prevSrc = srcSel.value || 'mixed';
  const totalRows = state.diskDatasets.reduce((s, f) => s + f.rows, 0);
  if (state.serverOk) {
    const opts = [
      h('option', { value: 'mixed' }, `Tri thức 8 nhân tố + tất cả file CSV (${totalRows} dòng)`),
      h('option', { value: 'disk:*ALL*' }, `📂 Tất cả file CSV trong du-lieu/ (${totalRows} dòng – 100% file máy)`),
      ...state.diskDatasets.map(f => h('option', { value: 'disk:' + f.name }, `📄 Chỉ file: ${f.name} (${f.rows} dòng)`)),
    ];
    srcSel.replaceChildren(...opts);
    srcSel.value = [...srcSel.options].some(o => o.value === prevSrc) ? prevSrc : 'mixed';

    const actSel = $('activeFileSel');
    actSel.replaceChildren(...state.diskDatasets.map(f => h('option', { value: f.name }, `${f.name} (${f.rows} dòng)`)));
    actSel.value = state.activeFile;

    const modSel = $('diskModelSel');
    modSel.replaceChildren(
      h('option', { value: '' }, state.diskModels.length ? `-- Nạp mô hình trên máy (${state.diskModels.length}) --` : '-- Chưa lưu mô hình nào --'),
      ...state.diskModels.map(m => h('option', { value: m.name }, `${m.name} (${m.updated})`)));
  } else {
    srcSel.replaceChildren(
      h('option', { value: 'mixed' }, `Tri thức 8 nhân tố + bộ nhớ tạm (${state.activeRows.length} dòng)`),
      h('option', { value: 'local' }, `Chỉ học bộ nhớ tạm (${state.activeRows.length} dòng)`));
  }
}

let savingCases = false;

async function saveCases(rows, fileName = state.activeFile, append = false, create = false) {
  if (savingCases) { alert('Đang ghi dữ liệu. Vui lòng chờ.'); return false; }
  savingCases = true;
  try {
    if (state.journalError && !create) throw Error(state.journalError);
    const onDisk = state.serverOk;
    let next = append ? [...state.activeRows, ...rows] : rows;
    if (onDisk) {
      const url = '/api/dataset?name=' + encodeURIComponent(fileName);
      if (create) {
        const {datasets} = await apiJson('/api/info');
        if (datasets.some(f => f.name.toLowerCase() === fileName.toLowerCase())) {
          throw Error('Tên tệp đã tồn tại. Hãy chọn tên khác.');
        }
      }
      if (append) {
        // Never replace the existing journal when reading it failed.
        const previous = await apiJson(url);
        if (!previous.content?.trim()) throw Error('Không đọc được nhật ký gốc.');
        next = [...parseCasesCsv(previous.content, true), ...rows];
      }
      await apiJson(url, { method: 'POST', body: serializeCasesCsv(next) });
    } else {
      if (create && state.activeRows.length) throw Error('Hãy xuất CSV trước. Bộ nhớ tạm chỉ hỗ trợ một nhật ký.');
      localStorage.setItem(LS.cases, JSON.stringify(next));
    }
    if (create) { state.activeFile = fileName; state.journalError = ''; }
    if (!onDisk || state.activeFile === fileName) state.activeRows = next;
    state.ds = null;
    if (onDisk) await syncDisk(false);
    else { rebuildSourceDropdowns(); updateCaseHint(); }
    return true;
  } catch (error) {
    alert('Không lưu được nhật ký. ' + error.message);
    return false;
  } finally {
    savingCases = false;
  }
}

/* ---------------- Tabs ---------------- */
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab) {
  for (const t of tabs) {
    const on = t === tab;
    t.setAttribute('aria-selected', on);
    t.tabIndex = on ? 0 : -1;
    $(t.getAttribute('aria-controls')).hidden = !on;
  }
  if (tab.id === 'tab-weights') renderWeightsTab();
  if (tab.id === 'tab-diag') runDiagnosis();
  if (tab.id === 'tab-data') renderDataTab();
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => selectTab(t));
  t.addEventListener('keydown', e => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const n = tabs[(i + d + tabs.length) % tabs.length];
    n.focus(); selectTab(n);
  });
});

/* ---------------- Canvas helpers ---------------- */
function setupCanvas(canvas, w, hgt) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr);
  canvas.style.width = w + 'px'; canvas.style.height = hgt + 'px';
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, hgt);
  ctx.font = '12px "Segoe UI", system-ui, sans-serif';
  return ctx;
}

function divergingColor(t) {
  t = Math.max(-1, Math.min(1, t));
  const a = Math.abs(t);
  const [r, g, b] = t >= 0 ? [215, 48, 31] : [33, 102, 172];
  return `rgb(${Math.round(255 + (r - 255) * a)},${Math.round(255 + (g - 255) * a)},${Math.round(255 + (b - 255) * a)})`;
}
function seqColor(t) {
  t = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(255 - 208 * t)},${Math.round(255 - 130 * t)},${Math.round(255 - 205 * t)})`;
}

function drawHeatmap(canvas, o) {
  const { data, rows, cols, rowLabels, colLabels, extra = null, mode = 'div', maxCell = 24, minCell = 10, highlightRow = -1 } = o;
  const tmp = canvas.getContext('2d');
  tmp.font = '12px "Segoe UI", system-ui, sans-serif';
  const left = Math.ceil(Math.max(...rowLabels.map(s => tmp.measureText(s).width))) + 10;
  const top = Math.ceil(Math.max(...colLabels.map(s => tmp.measureText(s).width), extra ? 30 : 0) * 0.72) + 16;
  const avail = Math.max(300, (canvas.parentElement.clientWidth || 900) - left - 70);
  const nCols = cols + (extra ? 1 : 0);
  const cell = Math.max(minCell, Math.min(maxCell, Math.floor(avail / nCols)));
  const gap = extra ? 6 : 0;
  const W = left + cols * cell + gap + (extra ? cell : 0) + 60, H = top + rows * cell + 8;
  const ctx = setupCanvas(canvas, W, H);

  let maxAbs = o.maxAbs || 1e-9;
  if (!o.maxAbs) {
    for (const v of data) maxAbs = Math.max(maxAbs, Math.abs(v));
    if (extra) for (const v of extra) maxAbs = Math.max(maxAbs, Math.abs(v));
  }
  const color = v => (mode === 'div' ? divergingColor(v / maxAbs) : seqColor(v / maxAbs));

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      ctx.fillStyle = color(data[r * cols + c]);
      ctx.fillRect(left + c * cell, top + r * cell, cell - 1, cell - 1);
    }
    if (extra) {
      ctx.fillStyle = color(extra[r]);
      ctx.fillRect(left + cols * cell + gap, top + r * cell, cell - 1, cell - 1);
    }
  }
  if (highlightRow >= 0) {
    ctx.strokeStyle = '#1f2a1c'; ctx.lineWidth = 2;
    ctx.strokeRect(left - 1, top + highlightRow * cell - 1, cols * cell + 1, cell + 1);
  }
  ctx.fillStyle = '#1f2a1c'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  rowLabels.forEach((s, r) => ctx.fillText(s, left - 6, top + r * cell + cell / 2));
  ctx.textAlign = 'left';
  const colText = extra ? [...colLabels, 'bias'] : colLabels;
  colText.forEach((s, c) => {
    const x = left + c * cell + (c >= cols ? gap : 0) + cell / 2;
    ctx.save(); ctx.translate(x, top - 5); ctx.rotate(-Math.PI / 4); ctx.fillText(s, 0, 0); ctx.restore();
  });
  const lx = W - 44, lh = Math.min(140, rows * cell);
  for (let i = 0; i < lh; i++) {
    const t = 1 - i / lh;
    ctx.fillStyle = mode === 'div' ? divergingColor(t * 2 - 1) : seqColor(t);
    ctx.fillRect(lx, top + i, 12, 1);
  }
  ctx.fillStyle = '#5d6b58'; ctx.font = '10px "Segoe UI", sans-serif';
  ctx.textBaseline = 'bottom';
  ctx.fillText(mode === 'div' ? '+' + maxAbs.toFixed(2) : maxAbs.toFixed(2), lx - 4, top - 2);
  ctx.textBaseline = 'top';
  ctx.fillText(mode === 'div' ? '−' + maxAbs.toFixed(2) : '0', lx - 4, top + lh + 3);

  return { left, top, cell, rows, cols, gap, extra, data, rowLabels, colLabels };
}

function hitTest(layout, ev, canvas) {
  if (!layout) return null;
  const rect = canvas.getBoundingClientRect();
  const x = ev.clientX - rect.left, y = ev.clientY - rect.top;
  const { left, top, cell, rows, cols, gap, extra } = layout;
  const r = Math.floor((y - top) / cell);
  if (r < 0 || r >= rows) return null;
  const c = Math.floor((x - left) / cell);
  if (c >= 0 && c < cols) return { r, c, v: layout.data[r * cols + c], col: layout.colLabels[c] };
  if (extra) {
    const bx = left + cols * cell + gap;
    if (x >= bx && x < bx + cell) return { r, c: -1, v: extra[r], col: 'bias' };
  }
  return null;
}

function attachHeatHover(canvas, key, describe, onClick) {
  const tip = $('tooltip');
  canvas.addEventListener('mousemove', ev => {
    const hit = hitTest(state.heatHit[key], ev, canvas);
    if (!hit) { tip.hidden = true; canvas.style.cursor = ''; return; }
    tip.textContent = describe(hit, state.heatHit[key]);
    tip.hidden = false;
    tip.style.left = Math.min(ev.clientX + 14, innerWidth - 330) + 'px';
    tip.style.top = ev.clientY + 14 + 'px';
    canvas.style.cursor = onClick ? 'pointer' : '';
  });
  canvas.addEventListener('mouseleave', () => { tip.hidden = true; });
  if (onClick) canvas.addEventListener('click', ev => {
    const hit = hitTest(state.heatHit[key], ev, canvas);
    if (hit) onClick(hit);
  });
}

/* ---------------- Biểu đồ loss / accuracy ---------------- */
function drawChart() {
  const canvas = $('chart');
  const W = canvas.parentElement.clientWidth - 40 || 600, H = 260;
  const ctx = setupCanvas(canvas, W, H);
  const hs = state.history;
  const pad = { l: 44, r: 44, t: 26, b: 26 };
  const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
  ctx.strokeStyle = '#dfe7d8'; ctx.fillStyle = '#5d6b58'; ctx.lineWidth = 1;
  const maxLoss = Math.max(0.5, ...hs.map(e => Math.max(e.loss, e.vloss)));
  for (let i = 0; i <= 4; i++) {
    const y = pad.t + (ph * i) / 4;
    ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + pw, y); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillText((maxLoss * (1 - i / 4)).toFixed(2), pad.l - 6, y + 4);
    ctx.textAlign = 'left'; ctx.fillText(100 - i * 25 + '%', pad.l + pw + 6, y + 4);
  }
  ctx.textAlign = 'center';
  ctx.fillText('epoch', pad.l + pw / 2, H - 6);
  if (!hs.length) {
    ctx.fillText('Bấm “Học 1 vòng” hoặc “Học tiếp” để xem đường cong học', pad.l + pw / 2, pad.t + ph / 2);
    return;
  }
  const n = Math.max(2, state.targetPoints || 0, hs.length);
  const X = i => pad.l + (pw * i) / (n - 1 || 1);
  const line = (key, scale, color, dash = []) => {
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.setLineDash(dash); ctx.beginPath();
    hs.forEach((e, i) => { const y = pad.t + ph * (1 - e[key] / scale); i ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); });
    ctx.stroke(); ctx.setLineDash([]);
  };
  line('loss', maxLoss, '#e07b00');
  line('vloss', maxLoss, '#e07b00', [5, 4]);
  line('acc', 1, '#2f7d32');
  const legend = [['Loss huấn luyện', '#e07b00', []], ['Loss kiểm tra', '#e07b00', [5, 4]], ['Độ chính xác kiểm tra', '#2f7d32', []]];
  let lx = pad.l;
  ctx.textAlign = 'left';
  for (const [t, c, d] of legend) {
    ctx.strokeStyle = c; ctx.setLineDash(d); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(lx, 12); ctx.lineTo(lx + 22, 12); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#1f2a1c'; ctx.fillText(t, lx + 26, 16);
    lx += 40 + ctx.measureText(t).width;
  }
}

function drawHistogram(canvas, values) {
  const W = canvas.parentElement.clientWidth - 40 || 500, H = 220;
  const ctx = setupCanvas(canvas, W, H);
  if (!values.length) return;
  let mn = Infinity, mx = -Infinity;
  for (const v of values) { if (v < mn) mn = v; if (v > mx) mx = v; }
  const bins = 40, counts = new Array(bins).fill(0), span = (mx - mn) || 1;
  for (const v of values) counts[Math.min(bins - 1, Math.floor(((v - mn) / span) * bins))]++;
  const cmax = Math.max(...counts), pad = { l: 36, b: 24, t: 10 };
  const bw = (W - pad.l - 10) / bins, ph = H - pad.b - pad.t;
  counts.forEach((c, i) => {
    const center = mn + (i + 0.5) * span / bins;
    ctx.fillStyle = divergingColor(center / Math.max(Math.abs(mn), Math.abs(mx)) * 1.2);
    const hgt = (c / cmax) * ph;
    ctx.fillRect(pad.l + i * bw, pad.t + ph - hgt, bw - 1, hgt);
  });
  ctx.fillStyle = '#5d6b58'; ctx.textAlign = 'left';
  ctx.fillText(mn.toFixed(2), pad.l, H - 6);
  ctx.textAlign = 'right'; ctx.fillText(mx.toFixed(2), W - 10, H - 6);
  ctx.textAlign = 'center';
  if (mn < 0 && mx > 0) {
    const zx = pad.l + ((0 - mn) / span) * (W - pad.l - 10);
    ctx.strokeStyle = '#1f2a1c'; ctx.beginPath(); ctx.moveTo(zx, pad.t); ctx.lineTo(zx, pad.t + ph); ctx.stroke();
    ctx.fillText('0', zx, H - 6);
  }
  ctx.save(); ctx.translate(12, pad.t + ph / 2); ctx.rotate(-Math.PI / 2); ctx.fillText('số lượng', 0, 0); ctx.restore();
}

function layerLabels(model, l) {
  const nIn = model.sizes[l], nOut = model.sizes[l + 1];
  const last = l === model.L - 1;
  const colLabels = l === 0 ? INPUT_LABELS : Array.from({ length: nIn }, (_, i) => `L${l}·h${i + 1}`);
  const rowLabels = last ? CLASS_LABELS : Array.from({ length: nOut }, (_, i) => `L${l + 1}·h${i + 1}`);
  return { rowLabels, colLabels };
}

/* ---------------- Huấn luyện ---------------- */
function readConfig() {
  const f = new FormData($('trainForm'));
  const num = (k, d) => {
    const raw = String(f.get(k) ?? '').trim().replace(',', '.');
    const v = Number(raw);
    return raw !== '' && Number.isFinite(v) ? v : d;
  };
  const hidden = String(f.get('hidden')).split(',').map(s => parseInt(s, 10)).filter(n => n > 0)
    .slice(0, 3).map(n => Math.min(128, Math.max(2, n)));
  return {
    source: String(f.get('source') || 'mixed'),
    delay: Math.max(0, num('delay', 0) | 0),
    samples: Math.max(300, Math.min(35000, num('samples', 10880) | 0)),
    hidden: hidden.length ? hidden : [72, 44],
    act: f.get('act') === 'tanh' ? 'tanh' : 'relu',
    lr: num('lr', 0.0075), epochs: Math.max(1, Math.min(500, num('epochs', 60) | 0)),
    batch: Math.max(1, Math.min(512, num('batch', 32) | 0)), l2: num('l2', 0.0001), seed: num('seed', 7) | 0,
  };
}

function splitCasesStratified(cases, seed) {
  const valid = cases.filter(c => c.label in CLASS_INDEX && c.cropId in CROP_INDEX);
  if (!valid.length) return null;
  const rawX = valid.map(c => encodeCase(c.cropId, c.symptomIds));
  const rawY = valid.map(c => CLASS_INDEX[c.label]);
  const rng = mulberry32(seed);
  const idx = shuffleInPlace([...valid.keys()], rng);
  const byClass = new Map();
  idx.forEach(i => { const y = rawY[i]; if (!byClass.has(y)) byClass.set(y, []); byClass.get(y).push(i); });
  const valIdx = [], trIdx = [];
  for (const list of byClass.values()) {
    const k = list.length >= 3 ? Math.max(1, Math.round(list.length * 0.2)) : (list.length === 2 ? 1 : 0);
    valIdx.push(...list.slice(0, k));
    trIdx.push(...list.slice(k));
  }
  const evalIdx = valIdx.length >= 2 ? valIdx : idx;
  const rep = Math.max(6, Math.ceil(180 / trIdx.length));
  const Xt = [], Yt = [];
  for (let r = 0; r < rep; r++) for (const i of trIdx) { Xt.push(rawX[i]); Yt.push(rawY[i]); }
  return { Xt, Yt, Xv: evalIdx.map(i => rawX[i]), Yv: evalIdx.map(i => rawY[i]), rawCount: valid.length };
}

async function resolveDataset(cfg) {
  if (state.serverOk && cfg.source.startsWith('disk:')) {
    const name = cfg.source.slice(5);
    const res = await apiJson('/api/dataset?name=' + encodeURIComponent(name));
    const cases = parseCasesCsv(res.content);
    return splitCasesStratified(cases, cfg.seed);
  }
  if (cfg.source === 'local') {
    return splitCasesStratified(state.activeRows, cfg.seed);
  }
  if (state.serverOk) {
    try {
      const res = await apiJson('/api/dataset?name=*ALL*');
      state.allDiskCases = parseCasesCsv(res.content);
    } catch {}
  }
  const extraCases = state.serverOk ? state.allDiskCases : state.activeRows;
  const { X, Y } = generateDataset(cfg.samples, cfg.seed, extraCases);
  const nVal = Math.round(X.length * 0.2);
  return { Xt: X.slice(nVal), Yt: Y.slice(nVal), Xv: X.slice(0, nVal), Yv: Y.slice(0, nVal), rawCount: extraCases.length };
}

async function resetModel() {
  if (state.training) return;
  const cfg = readConfig();
  const ds = (await resolveDataset(cfg)) || (await resolveDataset({ ...cfg, source: 'mixed' }));
  state.ds = ds;
  const model = new MLP([N_IN, ...cfg.hidden, N_OUT], { act: cfg.act, seed: cfg.seed });
  const ev = model.evaluate(ds.Xv, ds.Yv);
  state.model = model;
  state.epoch = 0;
  state.history = [{ epoch: 0, loss: ev.loss, vloss: ev.loss, acc: ev.acc }];
  state.targetPoints = 2;
  state.conf = ev.conf;
  state.meta = { ...cfg, trainedAt: new Date().toISOString(), epochsDone: 0, valAcc: ev.acc, history: state.history };
  $('stEpoch').textContent = '0 (chưa học)';
  $('stLoss').textContent = fmt(ev.loss);
  $('stVLoss').textContent = fmt(ev.loss);
  $('stAcc').textContent = pct(ev.acc);
  $('stParams').textContent = model.paramCount().toLocaleString('vi-VN');
  $('stTime').textContent = '0.0 giây';
  $('trainProgress').value = 0;
  saveJSON(LS.model, model.toJSON(state.meta));
  drawChart(); drawLiveHeat(); drawConfusion(); updateBadge();
}

async function train(cfgOverride, stepCount = null) {
  if (state.training) return;
  state.training = true; state.stop = false;
  $('btnTrain').disabled = true; $('btnStep').disabled = true; $('btnReset').disabled = true; $('btnStop').disabled = false;
  try {
    const cfg = cfgOverride || readConfig();
    const runEpochs = stepCount ?? cfg.epochs;
    const ds = await resolveDataset(cfg);
    if (!ds) {
      alert('File CSV bạn chọn chưa có dòng dữ liệu hợp lệ nào!\nHãy sang tab ④ để thêm dòng vào file.');
      selectTab($('tab-data'));
      return;
    }
    state.ds = ds;

    const wantSizes = [N_IN, ...cfg.hidden, N_OUT].join(',');
    if (!state.model || state.model.sizes.join(',') !== wantSizes || state.model.act !== cfg.act || cfgOverride) {
      state.model = new MLP([N_IN, ...cfg.hidden, N_OUT], { act: cfg.act, seed: cfg.seed });
      state.epoch = 0;
      state.history = [];
    }
    const model = state.model;
    const startEpoch = state.epoch || 0;
    state.targetPoints = state.history.length + runEpochs;
    $('stParams').textContent = model.paramCount().toLocaleString('vi-VN');
    const rng = mulberry32(cfg.seed + 1 + startEpoch);
    const order = [...ds.Xt.keys()];
    const t0 = performance.now();

    for (let step = 1; step <= runEpochs && !state.stop; step++) {
      const ep = startEpoch + step;
      shuffleInPlace(order, rng);
      let sum = 0, nb = 0;
      for (let s = 0; s < order.length; s += cfg.batch) {
        const idx = order.slice(s, s + cfg.batch);
        sum += model.trainBatch(idx.map(i => ds.Xt[i]), idx.map(i => ds.Yt[i]), cfg.lr, cfg.l2);
        nb++;
      }
      const ev = model.evaluate(ds.Xv, ds.Yv);
      state.epoch = ep;
      state.history.push({ epoch: ep, loss: sum / nb, vloss: ev.loss, acc: ev.acc });
      state.conf = ev.conf;
      $('stEpoch').textContent = `${ep} (+${step}/${runEpochs})`;
      $('stLoss').textContent = fmt(sum / nb);
      $('stVLoss').textContent = fmt(ev.loss);
      $('stAcc').textContent = pct(ev.acc);
      $('stTime').textContent = ((performance.now() - t0) / 1000).toFixed(1) + ' giây';
      $('trainProgress').value = step / runEpochs;
      drawChart();
      drawLiveHeat();
      if (cfg.delay > 0) await sleep(cfg.delay); else await nextTick();
    }

    state.meta = {
      ...cfg, trainedAt: new Date().toISOString(), nTrain: ds.Xt.length, nVal: ds.Xv.length,
      cases: ds.rawCount, epochsDone: state.epoch, valAcc: state.history.at(-1)?.acc, history: state.history,
    };
    saveJSON(LS.model, model.toJSON(state.meta));
    drawConfusion();
    updateBadge();
    return state.meta;
  } finally {
    state.training = false;
    $('btnTrain').disabled = false; $('btnStep').disabled = false; $('btnReset').disabled = false; $('btnStop').disabled = true;
  }
}

function drawLiveHeat() {
  const m = state.model; if (!m) return;
  const { rowLabels, colLabels } = layerLabels(m, 0);
  state.heatHit.live = drawHeatmap($('liveHeat'), { data: m.W[0], rows: m.sizes[1], cols: m.sizes[0], rowLabels, colLabels, extra: m.b[0], maxCell: 18 });
}

function drawConfusion() {
  const conf = state.conf;
  if (!conf) return;
  const K = conf.length, data = new Float64Array(K * K);
  conf.forEach((row, r) => { const s = row.reduce((a, b) => a + b, 0) || 1; row.forEach((v, c) => { data[r * K + c] = v / s; }); });
  state.heatHit.conf = drawHeatmap($('confHeat'), { data, rows: K, cols: K, rowLabels: CLASS_LABELS, colLabels: CLASS_LABELS, mode: 'seq', maxAbs: 1, maxCell: 26 });
}

function updateBadge() {
  const m = state.model, b = $('modelBadge');
  if (!m) { b.textContent = 'Đang chuẩn bị...'; return; }
  if (!state.isAdmin) {
    b.textContent = '🟢 Sẵn sàng chẩn đoán';
    return;
  }
  const acc = state.meta?.valAcc;
  b.textContent = `🔓 Quản trị · ${m.sizes.join('→')} (${m.paramCount()} tham số)` + (acc != null ? ` · ${pct(acc)}` : '');
}

/* ---------------- Chế độ Quản trị (Ẩn / Hiện mục kỹ thuật) ---------------- */
async function verifyAdminPin(pin) {
  if (state.serverOk) {
    const r = await apiJson('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'verify', pin }) });
    return !!r.ok;
  }
  const localPin = localStorage.getItem(LS.pin) || '1234';
  return pin === localPin;
}

function applyAdminMode(on, jumpToTrain = false) {
  state.isAdmin = !!on;
  document.querySelectorAll('.admin-only').forEach(el => { el.hidden = !state.isAdmin; });
  $('btnUnlockAdmin').hidden = state.isAdmin;
  $('headerSub').textContent = state.isAdmin
    ? 'Chế độ Quản trị – Huấn luyện 8 nhóm nhân tố (76 đầu vào), kiểm tra trọng số & quản lý du-lieu.'
    : 'Trợ lý chẩn đoán & dự báo sâu bệnh rau màu, cây dược liệu đa nhân tố tại vườn.';
  if (!state.isAdmin) {
    state.unlockedPin = null;
    if (location.hash === '#admin') history.replaceState(null, '', location.pathname + location.search);
    selectTab($('tab-diag'));
  } else if (jumpToTrain) {
    selectTab($('tab-train'));
    drawChart(); drawLiveHeat(); drawConfusion();
  }
  updateBadge();
  runDiagnosis();
}

function openPinDialog() {
  if (state.isAdmin) return;
  const dlg = $('pinDialog');
  $('pinInput').value = '';
  $('pinErr').hidden = true;
  dlg.showModal();
  setTimeout(() => $('pinInput').focus(), 30);
}

$('btnUnlockAdmin').addEventListener('click', openPinDialog);
$('btnCancelPin').addEventListener('click', () => $('pinDialog').close());
$('pinForm').addEventListener('submit', async e => {
  e.preventDefault();
  const pin = $('pinInput').value.trim();
  try {
    const ok = await verifyAdminPin(pin);
    if (!ok) { $('pinErr').hidden = false; $('pinInput').select(); return; }
    state.unlockedPin = pin;
    $('pinDialog').close();
    applyAdminMode(true, true);
  } catch {
    $('pinErr').hidden = false;
  }
});

$('btnLockAdmin').addEventListener('click', () => applyAdminMode(false));

$('btnChangePin').addEventListener('click', async () => {
  const oldPin = state.unlockedPin || prompt('Nhập mã PIN hiện tại:');
  if (!oldPin) return;
  const newPin = prompt('Nhập mã PIN mới của bạn (dễ nhớ, ví dụ 4–8 ký tự):');
  if (!newPin || !newPin.trim()) return;
  if (state.serverOk) {
    const r = await fetch('/api/auth', { method: 'POST', body: JSON.stringify({ action: 'change', oldPin, newPin: newPin.trim() }) });
    const j = await r.json();
    if (!j.ok) return alert('Không đổi được PIN: ' + (j.error || 'Lỗi'));
  } else {
    localStorage.setItem(LS.pin, newPin.trim());
  }
  state.unlockedPin = newPin.trim();
  alert('Đã cập nhật mã PIN mới thành công!');
});

addEventListener('keydown', e => {
  if (e.altKey && (e.key === 'a' || e.key === 'A')) {
    e.preventDefault();
    if (state.isAdmin) applyAdminMode(false); else openPinDialog();
  }
});

$('btnOpenRoot').addEventListener('click', () => openLocalFolder(''));
$('trainForm').addEventListener('submit', e => { e.preventDefault(); train(); });
$('btnReset').addEventListener('click', () => resetModel());
$('btnStep').addEventListener('click', () => train(null, 1));
$('btnStop').addEventListener('click', () => { state.stop = true; });
$('srcSelect').addEventListener('change', () => updateCaseHint());
document.querySelectorAll('[data-goto]').forEach(btn => {
  btn.addEventListener('click', () => { const t = $(btn.dataset.goto); if (t) selectTab(t); });
});

/* ---------------- Tab trọng số & Bảng hội tụ 8 Nhóm Nhân Tố ---------------- */
function computeFactorGroupStats(model) {
  const eff = model.effectiveMatrix();
  const W0 = model.W[0], h1 = model.sizes[1], nin = model.sizes[0];
  return FACTOR_GROUPS.map(fg => {
    let sumW0 = 0, cntW0 = 0;
    let sumEff = 0, cntEff = 0;
    let bestPos = { v: -Infinity, inIdx: 0, clsIdx: 0 };
    let bestNeg = { v: Infinity, inIdx: 0, clsIdx: 0 };

    for (const col of fg.indices) {
      if (col >= nin) continue;
      for (let r = 0; r < h1; r++) {
        sumW0 += Math.abs(W0[r * nin + col]);
        cntW0++;
      }
      for (let c = 0; c < eff.rows; c++) {
        const val = eff.M[c * eff.cols + col];
        sumEff += Math.abs(val);
        cntEff++;
        if (val > bestPos.v) bestPos = { v: val, inIdx: col, clsIdx: c };
        if (val < bestNeg.v) bestNeg = { v: val, inIdx: col, clsIdx: c };
      }
    }
    return {
      ...fg,
      meanAbsW0: cntW0 ? sumW0 / cntW0 : 0,
      meanAbsEff: cntEff ? sumEff / cntEff : 0,
      bestPosText: `${INPUT_LABELS[bestPos.inIdx]} → ${CLASS_LABELS[bestPos.clsIdx]} (+${bestPos.v.toFixed(2)})`,
      bestNegText: `${INPUT_LABELS[bestNeg.inIdx]} → ${CLASS_LABELS[bestNeg.clsIdx]} (${bestNeg.v.toFixed(2)})`,
      bestPosVal: bestPos.v,
      bestNegVal: bestNeg.v,
    };
  });
}

function renderFactorWeightTable() {
  const tbl = $('factorWeightTable');
  if (!tbl || !state.model) return;
  const stats = computeFactorGroupStats(state.model);
  tbl.replaceChildren(
    h('tr', {}, ...['Nhóm nhân tố nghiên cứu', 'Số nơ-ron', '|W₁| trung bình', '|W_eff| tổng hợp', 'Liên kết kích phát mạnh nhất (+)', 'Liên kết ức chế mạnh nhất (−)'].map(t => h('th', {}, t))),
    ...stats.map(st => h('tr', {},
      h('td', {}, h('b', {}, st.name)),
      h('td', { class: 'c' }, String(st.indices.length)),
      h('td', {}, fmt(st.meanAbsW0, 3)),
      h('td', {}, fmt(st.meanAbsEff, 2)),
      h('td', {}, h('span', { class: 'tag core' }, st.bestPosText)),
      h('td', {}, h('span', { class: 'tag med' }, st.bestNegText)))));
}

function renderWeightsTab() {
  const m = state.model, sel = $('layerSel');
  if (!m) {
    $('wStats').textContent = 'Chưa có mô hình – hãy huấn luyện ở tab ①.';
    return;
  }
  if (sel.options.length !== m.L || sel.dataset.sizes !== m.sizes.join()) {
    sel.replaceChildren(...m.W.map((_, l) => h('option', { value: l },
      `Lớp ${l + 1}: ${l === 0 ? 'đầu vào' : 'ẩn ' + l} (${m.sizes[l]}) → ${l === m.L - 1 ? 'bệnh' : 'ẩn ' + (l + 1)} (${m.sizes[l + 1]})`)));
    sel.dataset.sizes = m.sizes.join();
    state.layer = 0;
  }
  sel.value = state.layer;
  drawWeightLayer();
  renderFactorWeightTable();
  const eff = m.effectiveMatrix();
  state.heatHit.eff = drawHeatmap($('effHeat'), { data: eff.M, rows: eff.rows, cols: eff.cols, rowLabels: CLASS_LABELS, colLabels: INPUT_LABELS, maxCell: 19 });
}

function drawWeightLayer(highlightRow = -1) {
  const m = state.model, l = state.layer;
  const { rowLabels, colLabels } = layerLabels(m, l);
  state.heatHit.w = drawHeatmap($('wHeat'), { data: m.W[l], rows: m.sizes[l + 1], cols: m.sizes[l], rowLabels, colLabels, extra: m.b[l], highlightRow, maxCell: 20 });
  const vals = Array.from(m.W[l]);
  drawHistogram($('wHist'), vals);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const std = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
  const small = vals.filter(v => Math.abs(v) < 0.05).length / vals.length;
  $('wStats').replaceChildren(...[
    ['Số trọng số', vals.length + ' + ' + m.b[l].length + ' bias'], ['Nhỏ nhất', fmt(Math.min(...vals), 3)], ['Lớn nhất', fmt(Math.max(...vals), 3)],
    ['Trung bình', fmt(mean, 3)], ['Độ lệch chuẩn', fmt(std, 3)], ['|w| < 0.05', pct(small)],
  ].map(([k, v]) => h('div', {}, h('span', {}, k), h('b', {}, v))));
}

function barList(items, maxAbs) {
  return items.map(([label, v]) => {
    const w = (Math.abs(v) / (maxAbs || 1)) * 50;
    return h('div', { class: 'bar-row' }, h('span', {}, label),
      h('div', { class: 'bar-track' }, h('div', { class: 'mid' }),
        h('div', { class: 'bar-fill', style: { background: v >= 0 ? '#d7301f' : '#2166ac', left: v >= 0 ? '50%' : 50 - w + '%', width: w + '%' } })),
      h('span', { class: 'num' }, fmt(v, 3)));
  });
}

function showNeuron(r) {
  const m = state.model, l = state.layer;
  const { rowLabels, colLabels } = layerLabels(m, l);
  const nin = m.sizes[l];
  const items = colLabels.map((c, i) => [c, m.W[l][r * nin + i]]).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  const maxAbs = Math.abs(items[0][1]);
  $('neuronTitle').textContent = `${rowLabels[r]} · bias = ${fmt(m.b[l][r], 3)}`;
  $('neuronDetail').replaceChildren(
    h('p', { class: 'hint' }, 'Trọng số đi vào nơ-ron này, sắp theo độ lớn. Đỏ: kích thích, xanh: ức chế.'),
    ...barList(items, maxAbs));
  drawWeightLayer(r);
}

$('layerSel').addEventListener('change', e => { state.layer = +e.target.value; drawWeightLayer(); $('neuronDetail').replaceChildren(); $('neuronTitle').textContent = '(bấm vào một hàng)'; });
attachHeatHover($('wHeat'), 'w', hit => `${state.heatHit.w.rowLabels[hit.r]} ← ${hit.col}: w = ${fmt(hit.v, 4)}`, hit => showNeuron(hit.r));
attachHeatHover($('liveHeat'), 'live', hit => `${state.heatHit.live.rowLabels[hit.r]} ← ${hit.col}: w = ${fmt(hit.v, 4)}`);
attachHeatHover($('confHeat'), 'conf', hit => {
  const n = state.conf[hit.r][hit.c];
  return `Thật: ${CLASSES[hit.r].name} → đoán: ${CLASSES[hit.c].name}: ${n} mẫu (${pct(hit.v)})`;
});
attachHeatHover($('effHeat'), 'eff', hit => `${CLASSES[hit.r].name} ← ${hit.col}: ${fmt(hit.v, 3)}`, hit => {
  const eff = state.model.effectiveMatrix();
  const items = INPUT_LABELS.map((c, i) => [c, eff.M[hit.r * eff.cols + i]]).sort((a, b) => b[1] - a[1]);
  $('neuronTitle').textContent = 'Ảnh hưởng tổng hợp 8 nhân tố → ' + CLASSES[hit.r].name;
  $('neuronDetail').replaceChildren(h('p', { class: 'hint' }, 'Các nhân tố đầu vào đẩy mạnh nhất về / ức chế bệnh này:'),
    ...barList([...items.slice(0, 10), ...items.slice(-5)], Math.max(Math.abs(items[0][1]), Math.abs(items.at(-1)[1]))));
  $('neuronDetail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

async function saveModelToDisk(customName = null) {
  if (!state.model) return alert('Chưa có mô hình để lưu.');
  const json = state.model.toJSON({ ...state.meta, inputs: INPUT_LABELS, classes: CLASSES.map(c => c.id) });
  const accTag = Math.round((state.meta?.valAcc || 0) * 100);
  const defName = customName || `mo-hinh-${state.model.sizes.join('-')}-ep${state.epoch || 0}-${accTag}pct.json`;
  if (!state.serverOk) {
    return alert('Hãy chạy Chay-Nong-AI.bat để lưu thẳng vào thư mục du-lieu/mo-hinh-da-luu (hoặc dùng nút Tải JSON bên cạnh).');
  }
  const r = await apiJson('/api/model?name=' + encodeURIComponent(defName), {
    method: 'POST', body: JSON.stringify(json, null, 2),
  });
  await syncDisk(false);
  return r;
}

async function loadModelFromDisk(name) {
  if (!name) return;
  const j = await apiJson('/api/model?name=' + encodeURIComponent(name));
  if (j.format !== 'nong-ai-mlp-v1') throw new Error('Định dạng mô hình không hợp lệ');
  if (j.sizes[0] !== N_IN || j.sizes.at(-1) !== N_OUT) throw new Error('Số đầu vào/đầu ra không khớp danh mục 76 đầu vào hiện tại');
  loadModel(j);
  saveJSON(LS.model, j);
  if (!$('panel-weights').hidden) renderWeightsTab();
}

$('btnSaveDiskModel').addEventListener('click', async () => {
  try {
    const r = await saveModelToDisk();
    if (r?.name) alert(`Đã lưu vào du-lieu\\mo-hinh-da-luu\\${r.name}`);
  } catch (err) { alert('Lỗi lưu mô hình: ' + err.message); }
});

$('diskModelSel').addEventListener('change', async e => {
  const name = e.target.value; e.target.value = '';
  if (!name) return;
  try { await loadModelFromDisk(name); } catch (err) { alert('Lỗi nạp mô hình: ' + err.message); }
});

$('btnExport').addEventListener('click', () => {
  if (!state.model) return alert('Chưa có mô hình để xuất.');
  const json = state.model.toJSON({ ...state.meta, history: undefined, inputs: INPUT_LABELS, classes: CLASSES.map(c => c.id) });
  const url = URL.createObjectURL(new Blob([JSON.stringify(json, null, 1)], { type: 'application/json' }));
  const a = h('a', { href: url, download: `nong-ai-trong-so-${state.model.sizes.join('-')}.json` });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

$('fileImport').addEventListener('change', async e => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (j.format !== 'nong-ai-mlp-v1') throw new Error('Không phải file trọng số Nông AI');
    if (j.sizes[0] !== N_IN || j.sizes.at(-1) !== N_OUT) throw new Error('Số đầu vào/đầu ra không khớp bảng tri thức hiện tại');
    loadModel(j);
    saveJSON(LS.model, j);
    renderWeightsTab();
    alert('Đã nạp trọng số thành công.');
  } catch (err) { alert('Lỗi nạp file: ' + err.message); }
});

function loadModel(j) {
  state.model = MLP.fromJSON(j);
  state.meta = j.meta || {};
  state.history = j.meta?.history || [];
  state.epoch = j.meta?.epochsDone ?? state.history.at(-1)?.epoch ?? 0;
  state.targetPoints = state.history.length;
  updateBadge(); drawChart(); drawLiveHeat();
  $('stParams').textContent = state.model.paramCount().toLocaleString('vi-VN');
  if (state.history.length) {
    const last = state.history.at(-1);
    $('stEpoch').textContent = last.epoch; $('stLoss').textContent = fmt(last.loss);
    $('stVLoss').textContent = fmt(last.vloss); $('stAcc').textContent = pct(last.acc);
  }
}

/* ---------------- Chẩn đoán & Dự báo Đa Nhân Tố ---------------- */
function renderCropChips() {
  const cyc = $('filterCycle')?.value || 'all';
  const clim = $('filterClimate')?.value || 'all';
  const prev = document.querySelector('input[name="crop"]:checked')?.value || CROPS[0].id;
  const list = CROPS.filter(c => (cyc === 'all' || c.cycleGroup === cyc) && (clim === 'all' || c.climateGroup === clim));
  const shown = list.length ? list : CROPS;
  const selId = shown.some(c => c.id === prev) ? prev : shown[0].id;
  $('cropChips').replaceChildren(...shown.map(c => h('label', {},
    h('input', { type: 'radio', name: 'crop', value: c.id, checked: c.id === selId }),
    c.short + (c.medicinal ? ' 🌿' : ''))));
}

function buildCalendarTable() {
  const cycName = id => CYCLE_GROUPS.find(g => g.id === id)?.label || id;
  $('calTable').replaceChildren(
    h('tr', {}, ...['Cây trồng', 'Nhóm chu kỳ', 'Thời gian sinh trưởng', 'Khí hậu & Thời vụ', 'Khoảng thời gian thu hoạch'].map(t => h('th', {}, t))),
    ...CROPS.map(c => h('tr', {},
      h('td', {}, h('button', {
        type: 'button', class: 'btn-sm',
        onclick: () => {
          $('filterCycle').value = 'all'; $('filterClimate').value = 'all';
          renderCropChips();
          const r = document.querySelector(`input[name="crop"][value="${c.id}"]`);
          if (r) r.checked = true;
          $('calDialog').close();
          syncStageFromDate();
          runDiagnosis();
        },
      }, (c.medicinal ? '🌿 ' : '') + c.name)),
      h('td', {}, cycName(c.cycleGroup)),
      h('td', {}, h('b', {}, c.cycleText)),
      h('td', {}, c.climateText),
      h('td', {}, c.harvestText))));
}

function buildDiagForm() {
  $('filterCycle').replaceChildren(...CYCLE_GROUPS.map(g => h('option', { value: g.id }, g.label)));
  $('filterClimate').replaceChildren(...CLIMATE_GROUPS.map(g => h('option', { value: g.id }, g.label)));
  renderCropChips();

  $('stageChips').replaceChildren(
    h('label', {}, h('input', { type: 'radio', name: 'stage', value: '', checked: true }), 'Mọi giai đoạn'),
    ...STAGE_LIST.map(s => h('label', {}, h('input', { type: 'radio', name: 'stage', value: s.id }), s.name)));

  $('harvestChips').replaceChildren(
    h('label', {}, h('input', { type: 'radio', name: 'harvest', value: '', checked: true }), 'Tự động / Mọi kỳ'),
    ...HARVEST_LIST.map(hv => h('label', { title: hv.name }, h('input', { type: 'radio', name: 'harvest', value: hv.id }), hv.short)));

  $('weatherChips').replaceChildren(
    h('label', {}, h('input', { type: 'radio', name: 'weather', value: '', checked: true }), 'Chưa chọn / Bình thường'),
    ...WEATHER_LIST.map(w => h('label', {}, h('input', { type: 'radio', name: 'weather', value: w.id }), w.name)));

  // Nhân tố ④ Đất & Nước · ⑤ Dinh dưỡng · ⑥ Canh tác IPM
  const agroConfigs = [
    { title: '💧 ④ Nền Đất – Giá thể & Nước tưới', name: 'soil', items: SOIL_LIST },
    { title: '🧪 ⑤ Chế độ Dinh dưỡng & Phân bón', name: 'nutri', items: NUTRITION_LIST },
    { title: '🛡 ⑥ Canh tác – Mật độ & Phòng hộ IPM', name: 'ipm', items: IPM_LIST },
  ];
  $('agroFactorBoxes').replaceChildren(...agroConfigs.map(cfg =>
    h('div', { class: 'agro-subcard' },
      h('h3', {}, cfg.title),
      h('div', { class: 'chips' }, ...cfg.items.map(it =>
        h('label', { class: it.isHealthy ? 'healthy-opt' : 'risk-opt', title: it.name },
          h('input', { type: 'checkbox', name: cfg.name, value: it.id, 'data-healthy': it.isHealthy ? '1' : '0' }),
          it.name))))));

  // Nhân tố ⑧ Triệu chứng bệnh học thực địa (4 nhóm: Lá, Sâu & Nhện, Thân/Gốc/Rễ, Hoa & Quả)
  const plantGroups = [...new Set(SYMPTOMS.filter(s => !CONTEXT_FACTOR_GROUPS.has(s.group)).map(s => s.group))];
  $('symptomBoxes').replaceChildren(...plantGroups.map(g => h('div', { class: 'symgroup' }, h('h3', {}, g),
    h('div', { class: 'symgrid' }, ...SYMPTOMS.filter(s => s.group === g).map(s =>
      h('label', {}, h('input', { type: 'checkbox', name: 'sym', value: s.id }), s.name))))));

  buildCalendarTable();
}

function syncStageFromDate() {
  const dateStr = $('plantDateInput')?.value;
  $('btnClearDate').hidden = !dateStr;
  if (!dateStr) return;
  const cropId = document.querySelector('input[name="crop"]:checked')?.value || CROPS[0].id;
  const crop = CROPS.find(c => c.id === cropId) || CROPS[0];
  const tl = computeCropTimeline(crop, dateStr);
  if (tl && tl.days >= 0) {
    const stRadio = document.querySelector(`input[name="stage"][value="${tl.stageId}"]`);
    if (stRadio) stRadio.checked = true;
    const hvRadio = document.querySelector(`input[name="harvest"][value="${tl.harvestStateId}"]`);
    if (hvRadio) hvRadio.checked = true;
  }
}

function openRefDialog(highlightId = '') {
  $('refTable').replaceChildren(
    h('tr', {}, ...['Mã', 'Phân loại nguồn', 'Tác giả / Cơ quan', 'Năm', 'Tên bài báo / Chuyên khảo / Quy chuẩn', 'Tạp chí / Nơi công bố'].map(t => h('th', {}, t))),
    ...SCIENTIFIC_SOURCES.map(s => h('tr', { id: 'ref-row-' + s.id, class: s.id === highlightId ? 'ref-highlight' : '' },
      h('td', {}, h('code', {}, s.id)),
      h('td', {}, h('span', { class: 'tag' }, s.cat)),
      h('td', {}, h('b', {}, s.authors)),
      h('td', {}, String(s.year)),
      h('td', {}, s.title),
      h('td', {}, h('i', {}, s.venue)))));
  $('refDialog').showModal();
  if (highlightId) {
    setTimeout(() => document.getElementById('ref-row-' + highlightId)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40);
  }
}

function renderRefBar(refIds) {
  if (!refIds?.length) return null;
  return h('div', { class: 'ref-chips' },
    h('span', {}, '📚 Dẫn chứng khoa học:'),
    ...refIds.map(id => h('button', {
      type: 'button', class: 'ref-chip', title: 'Bấm để xem chi tiết công trình khoa học',
      onclick: () => openRefDialog(id),
    }, formatRefShort(id))));
}

$('filterCycle').addEventListener('change', () => { renderCropChips(); syncStageFromDate(); runDiagnosis(); });
$('filterClimate').addEventListener('change', () => { renderCropChips(); syncStageFromDate(); runDiagnosis(); });
$('plantDateInput').addEventListener('change', () => { syncStageFromDate(); runDiagnosis(); });
$('btnClearDate').addEventListener('click', () => {
  $('plantDateInput').value = '';
  $('btnClearDate').hidden = true;
  const hv0 = document.querySelector('input[name="harvest"][value=""]');
  if (hv0) hv0.checked = true;
  runDiagnosis();
});
$('btnOpenCal').addEventListener('click', () => { buildCalendarTable(); $('calDialog').showModal(); });
$('btnCloseCal').addEventListener('click', () => $('calDialog').close());
$('btnOpenRefs').addEventListener('click', () => openRefDialog(''));
$('btnCloseRefs').addEventListener('click', () => $('refDialog').close());

$('panel-diag').addEventListener('change', e => {
  const nm = e.target.name;
  if (nm === 'crop') { syncStageFromDate(); runDiagnosis(); return; }
  if ((nm === 'soil' || nm === 'nutri' || nm === 'ipm') && e.target.checked) {
    // Giữ logic nhất quán: chọn mục "Chuẩn lành mạnh" sẽ tự bỏ các mục rủi ro cùng nhóm và ngược lại
    const isHealthy = e.target.dataset.healthy === '1';
    document.querySelectorAll(`input[name="${nm}"]`).forEach(cb => {
      if (cb !== e.target && (cb.dataset.healthy === '1') !== isHealthy) cb.checked = false;
    });
  }
  if (['stage', 'harvest', 'weather', 'soil', 'nutri', 'ipm', 'sym'].includes(nm)) runDiagnosis();
});

$('btnClear').addEventListener('click', () => {
  ['sym', 'soil', 'nutri', 'ipm'].forEach(nm => {
    document.querySelectorAll(`input[name="${nm}"]`).forEach(i => { i.checked = false; });
  });
  ['weather', 'harvest'].forEach(nm => {
    const r0 = document.querySelector(`input[name="${nm}"][value=""]`);
    if (r0) r0.checked = true;
  });
  runDiagnosis();
});

function currentInput() {
  const cropId = document.querySelector('input[name="crop"]:checked')?.value || CROPS[0].id;
  const stageId = document.querySelector('input[name="stage"]:checked')?.value || '';
  const harvestId = document.querySelector('input[name="harvest"]:checked')?.value || '';
  const weatherId = document.querySelector('input[name="weather"]:checked')?.value || '';
  const soilIds = [...document.querySelectorAll('input[name="soil"]:checked')].map(i => i.value);
  const nutriIds = [...document.querySelectorAll('input[name="nutri"]:checked')].map(i => i.value);
  const ipmIds = [...document.querySelectorAll('input[name="ipm"]:checked')].map(i => i.value);
  const plantSyms = [...document.querySelectorAll('input[name="sym"]:checked')].map(i => i.value);

  const contextIds = [...(weatherId ? [weatherId] : []), ...soilIds, ...nutriIds, ...ipmIds, ...(harvestId ? [harvestId] : [])];
  const symptomIds = [...(stageId ? [stageId] : []), ...contextIds, ...plantSyms];
  return { cropId, stageId, harvestId, weatherId, soilIds, nutriIds, ipmIds, plantSyms, contextIds, symptomIds };
}

function diagnose(cropId, symptomIds) {
  const x = encodeCase(cropId, symptomIds);
  const p = state.model.predict(x);
  const ranked = [...p.keys()].sort((a, b) => p[b] - p[a]);
  return { x, p, ranked };
}

function stageNamesText(stageArr) {
  if (!stageArr?.length || stageArr.length === STAGE_LIST.length) return 'Mọi giai đoạn sinh trưởng';
  return stageArr.map(id => STAGE_LIST.find(s => s.id === id)?.short || id).join(', ');
}

function renderDiseaseDetail(cls, crop, probText = null, harvestWarn = false) {
  const kids = [
    h('div', { class: 'result-top' },
      h('h3', {}, probText ? `${cls.name} – ${probText}` : cls.name),
      h('p', { class: 'cause' }, 'Tác nhân định danh: ' + cls.cause),
      h('div', { class: 'meta-badges' },
        h('span', { class: 'meta-badge' }, '⏳ Giai đoạn mẫn cảm: ' + stageNamesText(cls.stages)),
        cls.climateNote && h('span', { class: 'meta-badge clim' }, '🌦 Tổ hợp bùng phát: ' + cls.climateNote)),
      h('p', {}, cls.desc)),
  ];
  if (harvestWarn) {
    kids.push(h('div', { class: 'alert' }, '🛑 CẢNH BÁO AN TOÀN KỲ THU HOẠCH: Cây đang cận hoặc trong khoảng thời gian thu hoạch! Tuyệt đối KHÔNG phun thuốc BVTV hóa học và không bón thúc đạm urê lúc này; chỉ tỉa bỏ bộ phận bệnh, bao trái hoặc dùng giải pháp sinh học/thảo mộc không tồn dư (PHI = 0).'));
  }
  if (cls.epiThreshold) {
    kids.push(h('div', { class: 'epi-box' }, h('b', {}, '🔬 Cơ chế Đa Nhân Tố & Sinh lý bệnh học: '), cls.epiThreshold));
  }
  if (cls.check) {
    kids.push(h('div', { class: 'check-box' }, h('b', {}, '🔍 Kiểm chứng chẩn đoán phân biệt tại vườn: '), cls.check));
  }
  kids.push(h('h3', {}, 'Phác đồ Quản lý dịch hại tổng hợp (IPM)'), h('ul', { class: 'advice' }, ...cls.advice.map(a => h('li', {}, a))));
  if (crop.medicinal) {
    kids.push(h('div', { class: 'alert' }, '🌿 Chuẩn dược liệu GACP-WHO & Dược điển VN V: Tuyệt đối ưu tiên biện pháp canh tác & kiểm soát sinh học; thu hái đúng giai đoạn đỉnh hoạt chất và không để tồn dư hóa chất BVTV.'));
  }
  const refBar = renderRefBar(cls.refs);
  if (refBar) kids.push(refBar);
  return kids;
}

function applyTypicalMultiFactorSample(cls) {
  document.querySelectorAll('input[name="sym"]').forEach(i => { i.checked = cls.core.includes(i.value); });
  if (cls.stages?.[0]) {
    const sr = document.querySelector(`input[name="stage"][value="${cls.stages[0]}"]`);
    if (sr) sr.checked = true;
  }
  if (cls.harvestStates?.[0]) {
    const hr = document.querySelector(`input[name="harvest"][value="${cls.harvestStates[0]}"]`);
    if (hr) hr.checked = true;
  }
  if (cls.climates?.[0]) {
    const wr = document.querySelector(`input[name="weather"][value="${cls.climates[0]}"]`);
    if (wr) wr.checked = true;
  }
  const pickFirst = (nm, arr) => {
    document.querySelectorAll(`input[name="${nm}"]`).forEach(cb => { cb.checked = arr?.[0] === cb.value; });
  };
  pickFirst('soil', cls.soils);
  pickFirst('nutri', cls.nutritions);
  pickFirst('ipm', cls.ipms);
  runDiagnosis();
}

function showCropHandbook(box, crop, inp, previewCls = null, harvestWarn = false, forecastBlock = null) {
  const { stageId, weatherId } = inp;
  const allForCrop = CLASSES.filter(c => c.id !== 'khoe' && c.crops.includes(crop.id));
  const filtered = allForCrop.filter(c =>
    (!stageId || !c.stages || c.stages.includes(stageId)) &&
    (!weatherId || c.climates?.includes(weatherId) || c.subClimates?.includes(weatherId)));
  const shown = filtered.length ? filtered : allForCrop;
  const stageLabel = STAGE_LIST.find(s => s.id === stageId)?.short;
  const weatherLabel = WEATHER_LIST.find(w => w.id === weatherId)?.short;
  const filterDesc = [stageLabel, weatherLabel].filter(Boolean).join(' + ');

  const axisFocus = previewCls || forecastBlock?.focusCls || null;
  const axisProb = previewCls ? null : (forecastBlock?.focusProb ?? null);

  const kids = [
    ...(forecastBlock ? forecastBlock.elements : []),
    renderProjectionAxis(crop, inp, axisFocus, axisProb, !!forecastBlock && !previewCls),
    h('h2', { style: { marginTop: '1rem' } }, filterDesc
      ? `📖 Dịch hại mẫn cảm trên ${crop.short} khi (${filterDesc})`
      : `📖 Cẩm nang sâu bệnh & rối loạn dinh dưỡng trên ${crop.short}`),
    h('p', { class: 'hint' }, 'Tích chọn triệu chứng bên trái để AI chẩn đoán, chọn nhân tố Đất/Dinh dưỡng/IPM để dự báo sớm, hoặc bấm vào một bệnh dưới đây để đối chiếu:'),
    h('div', { class: 'chips' }, ...shown.map(c => h('button', {
      type: 'button',
      class: 'btn-sm' + (previewCls?.id === c.id ? ' primary' : ''),
      onclick: () => showCropHandbook(box, crop, inp, c, harvestWarn, forecastBlock),
    }, c.short))),
  ];
  if (previewCls) {
    kids.push(...renderDiseaseDetail(previewCls, crop, null, harvestWarn),
      h('div', { class: 'row' }, h('button', {
        type: 'button', class: 'primary', onclick: () => applyTypicalMultiFactorSample(previewCls),
      }, '⚡ Nạp thử trọn bộ 8 nhân tố & triệu chứng điển hình của bệnh này')));
  }
  box.replaceChildren(...kids);
}

function renderCropMetaPanel(crop, stageId, harvestId) {
  const [d0, d1, d2] = crop.stageDays || [15, 35, 55];
  $('cropGuideBox').replaceChildren(
    h('div', { class: 'meta-item' },
      h('b', {}, crop.name + ' '),
      crop.sciName && h('span', { class: 'sci-name' }, `(${crop.sciName})`),
      h('br'),
      h('b', {}, '⏳ Thời gian sinh trưởng: '), crop.cycleText,
      h('span', { class: 'hint' }, ` (Cây con: 1–${d0} ngày · Thân lá: ${d0 + 1}–${d1} ngày · Hoa/củ: ${d1 + 1}–${d2} ngày)`)),
    h('div', { class: 'meta-item' }, h('b', {}, '🌦 Sinh thái khí hậu & Thời vụ: '), crop.climateText),
    h('div', { class: 'meta-item' }, h('b', {}, '🧺 Khoảng thời gian thu hoạch: '), crop.harvestText),
    crop.bioactive && h('div', { class: 'meta-item' }, h('b', {}, '🧪 Chỉ tiêu hoạt chất / Sinh lý thu hái: '), crop.bioactive),
    crop.guide && h('div', { class: 'meta-item' }, h('b', {}, '🌱 Kỹ thuật canh tác chuẩn: '), crop.guide, renderRefBar(crop.refs)));

  const dateStr = $('plantDateInput')?.value;
  const tlBox = $('timelineStatus');
  if (!dateStr) {
    tlBox.replaceChildren();
    return stageId === 'gd_thu_hoach' || harvestId === 'th_cua_so_thu_hoach';
  }
  const tl = computeCropTimeline(crop, dateStr);
  if (!tl || tl.days < 0) {
    tlBox.replaceChildren(h('div', { class: 'timeline-pill warn' }, '📅 Ngày gieo trồng đang ở tương lai – hãy chọn ngày đã xuống giống để tính tuổi cây.'));
    return false;
  }
  let statusMsg = '';
  if (tl.inHarvestWindow) {
    statusMsg = `🎉 ĐANG TRONG KHOẢNG THỜI GIAN THU HOẠCH (${tl.harvestFromDate} → ${tl.harvestToDate})!`;
  } else if (tl.nearHarvest) {
    statusMsg = `⚠ Sắp tới kỳ thu hoạch (còn khoảng ${tl.daysToHarvest} ngày – dự kiến thu từ ${tl.harvestFromDate} đến ${tl.harvestToDate}).`;
  } else if (tl.daysToHarvest > 0) {
    statusMsg = `Dự kiến khoảng thu hoạch lứa chính: từ ${tl.harvestFromDate} đến ${tl.harvestToDate} (còn ~${tl.daysToHarvest} ngày).`;
  } else {
    statusMsg = `Đã qua mốc thu lứa đầu (${tl.harvestFromDate} – ${tl.harvestToDate}); đang ở chế độ lưu gốc / thu tái sinh lứa kế tiếp.`;
  }
  const warn = tl.inHarvestWindow || tl.nearHarvest || stageId === 'gd_thu_hoach' || harvestId === 'th_cua_so_thu_hoach';
  tlBox.replaceChildren(h('div', { class: 'timeline-pill' + (warn ? ' warn' : '') },
    h('b', {}, `Tuổi cây: ${tl.days} ngày sau trồng (${tl.stageObj?.short || ''} · ${tl.harvestObj?.short || ''}). `), statusMsg));
  return warn;
}

/* ---------- Trục Gióng Đa Nhân Tố (chiếu trực tiếp 8 nhóm nhân tố đang chọn lên trục sinh trưởng) ---------- */
function renderProjectionAxis(crop, inp, focusCls, probVal = null, isForecast = false) {
  const { stageId, harvestId, weatherId, soilIds, nutriIds, ipmIds, plantSyms } = inp;
  const [d0, d1, d2] = crop.stageDays || [15, 35, 55];
  const dateStr = $('plantDateInput')?.value;
  const tl = dateStr ? computeCropTimeline(crop, dateStr) : null;
  const activeStage = stageId || (tl && tl.days >= 0 ? tl.stageId : (harvestId === 'th_luu_goc_tai_sinh' ? 'hau_thu_hoach' : ''));

  const fmtSpan = (a, b) => b >= 730 ? `${(a / 365).toFixed(1)}–${(b / 365).toFixed(1)} năm`
    : b >= 150 ? `${Math.round(a / 30 * 10) / 10}–${Math.round(b / 30 * 10) / 10} tháng`
      : `Ngày ${a}–${b}`;
  const addCal = k => {
    if (!dateStr) return null;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) return null;
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + k);
    return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
  };

  const wObj = WEATHER_LIST.find(w => w.id === weatherId);
  const hObj = HARVEST_LIST.find(hv => hv.id === harvestId);
  const soilObjs = soilIds.map(id => SOIL_LIST.find(s => s.id === id)).filter(Boolean);
  const nutriObjs = nutriIds.map(id => NUTRITION_LIST.find(n => n.id === id)).filter(Boolean);
  const ipmObjs = ipmIds.map(id => IPM_LIST.find(i => i.id === id)).filter(Boolean);
  const symPicked = plantSyms.map(id => SYMPTOMS[SYMPTOM_INDEX[id]]?.short).filter(Boolean);

  const stageRisks = st => CLASSES.filter(c =>
    c.id !== 'khoe' && c.crops.includes(crop.id) && c.stages?.includes(st) &&
    (!weatherId || c.climates?.includes(weatherId) || c.subClimates?.includes(weatherId))).slice(0, 3);
  const climShort = crop.climateText.split('·')[0].trim();

  const nodes = [
    {
      key: 'gd_cay_con', idx: '01', icon: '🌱', title: 'Cây con / Bén rễ',
      span: fmtSpan(1, d0), cal: addCal(0) ? `${addCal(0)} → ${addCal(d0)}` : null,
      climate: 'Ẩm giá thể 70%, tránh mưa dầm úng cổ rễ',
      nutri: 'Xử lý vôi pH 6,2–6,8 + Lân kích rễ + Trichoderma',
      action: 'Che vòm lưới mắt 1 mm, tỉa thưa đón nắng sáng',
      harvest: 'Chưa thu hoạch · Kiến thiết bộ rễ khỏe',
    },
    {
      key: 'gd_than_la', idx: '02', icon: '🌿', title: 'Vươn thân – Lá',
      span: fmtSpan(d0 + 1, d1), cal: addCal(d0 + 1) ? `${addCal(d0 + 1)} → ${addCal(d1)}` : null,
      climate: climShort,
      nutri: 'Thúc Đạm hữu cơ / dịch trùn quế, tưới đủ ẩm',
      action: 'Treo bẫy dính vàng/xanh, tỉa lá chân thông gió',
      harvest: 'Mở rộng diện tích lá quang hợp tối đa',
    },
    {
      key: 'gd_hoa_qua', idx: '03', icon: '🌼', title: 'Ra hoa / Tạo củ',
      span: fmtSpan(d1 + 1, crop.harvestStart - 1), cal: addCal(d1 + 1) ? `${addCal(d1 + 1)} → ${addCal(crop.harvestStart - 1)}` : null,
      climate: 'Ổn định ẩm độ, tránh khô hạn xen mưa rào sốc nước',
      nutri: 'Tăng Kali (K₂SO₄) + phun Canxi–Bo, giảm Đạm',
      action: 'Bao trái non / phun Bt, Neem phòng sâu đục quả',
      harvest: `Chuẩn bị thu · Kiểm soát cách ly trước ngày ${crop.harvestStart}`,
    },
    {
      key: 'gd_thu_hoach', idx: '04', icon: '🧺', title: 'Cửa sổ Thu hoạch',
      span: fmtSpan(crop.harvestStart, crop.harvestEnd), cal: addCal(crop.harvestStart) ? `${addCal(crop.harvestStart)} → ${addCal(crop.harvestEnd)}` : null,
      climate: 'Ưu tiên thu ngày nắng ráo sau khi tan sương',
      nutri: 'Ngưng hẳn đạm vô cơ ≥ 7–10 ngày (chuẩn VietGAP)',
      action: 'Cấm thuốc hóa học · Chỉ dùng sinh học PHI = 0',
      harvest: crop.medicinal ? 'Đỉnh hoạt chất dược liệu (GACP)' : `Thu hoạch chính (${fmtSpan(crop.harvestStart, crop.harvestEnd)})`,
    },
    {
      key: 'hau_thu_hoach', idx: '05', icon: '🔄', title: 'Sau thu / Lưu gốc',
      span: `Sau ngày ${crop.harvestEnd}`, cal: addCal(crop.harvestEnd) ? `Từ ${addCal(crop.harvestEnd)}` : null,
      climate: 'Phơi ải đất nắng gắt hoặc vệ sinh tàn dư',
      nutri: 'Bổ sung hữu cơ vi sinh phục hồi gốc / luân canh',
      action: 'Dọn sạch tàn dư bệnh, cắt đứt nguồn hạch nấm & nhộng',
      harvest: crop.cycleGroup === 'ngan_ngay' ? 'Luân canh cây khác họ' : 'Chăm tái sinh lứa kế tiếp',
    },
  ];

  const totalEnd = Math.round(crop.harvestEnd * 1.12);
  const todayPct = tl && tl.days >= 0 ? Math.min(98, Math.max(2, (tl.days / totalEnd) * 100)) : null;

  // Dải tóm tắt toàn bộ 8 nhóm nhân tố đang nhập
  const summaryBar = h('div', { class: 'pa-summary' },
    h('span', { class: 'pa-chip crop' }, `🌱 ${crop.short} (${crop.cycleText})`),
    activeStage && STAGE_LIST.find(s => s.id === activeStage) && h('span', { class: 'pa-chip stage' }, `⏳ ${STAGE_LIST.find(s => s.id === activeStage).short}`),
    hObj && h('span', { class: 'pa-chip harv' }, `🧺 ${hObj.short}`),
    wObj && h('span', { class: 'pa-chip clim' }, `🌦 ${wObj.short}`),
    ...soilObjs.map(s => h('span', { class: 'pa-chip soil' }, `💧 ${s.short}`)),
    ...nutriObjs.map(n => h('span', { class: 'pa-chip nutri' }, `🧪 ${n.short}`)),
    ...ipmObjs.map(i => h('span', { class: 'pa-chip ipm' }, `🛡 ${i.short}`)),
    ...symPicked.slice(0, 3).map(s => h('span', { class: 'pa-chip sym' }, `🔍 ${s}`)),
    symPicked.length > 3 && h('span', { class: 'pa-chip sym' }, `+${symPicked.length - 3} triệu chứng`),
    focusCls && focusCls.id !== 'khoe' && h('span', { class: 'pa-chip diag' },
      `${isForecast ? '🔮 Dự báo: ' : '🎯 '}${focusCls.short}` + (probVal != null ? ` (${pct(probVal)})` : '')));

  const liveBadge = (objs, fallbackObj = null) => {
    const arr = objs?.length ? objs : (fallbackObj ? [fallbackObj] : []);
    if (!arr.length) return null;
    const allOk = arr.every(o => o.isHealthy);
    return h('span', { class: 'pa-live-input' + (allOk ? ' ok' : '') },
      (allOk ? '✓ Thực tế: ' : '⚡ Thực tế: ') + arr.map(o => o.short).join(', '));
  };

  const cols = nodes.map((nd, idx) => {
    const isCurrentStage = nd.key === activeStage || (nd.key === 'hau_thu_hoach' && ((tl && tl.pastFirstWindow) || harvestId === 'th_luu_goc_tai_sinh'));
    const isDiseaseHit = focusCls && focusCls.id !== 'khoe' && (
      focusCls.stages?.includes(nd.key) ||
      (nd.key === 'hau_thu_hoach' && focusCls.harvestStates?.includes('th_luu_goc_tai_sinh')));
    const rk = stageRisks(nd.key);

    return h('div', {
      class: 'pa-col' + (isCurrentStage ? ' is-now' : '') + (isDiseaseHit ? ' is-hit' : ''),
      onclick: () => {
        if (STAGE_IDS.includes(nd.key)) {
          const r = document.querySelector(`input[name="stage"][value="${nd.key}"]`);
          if (r) { r.checked = true; runDiagnosis(); }
        } else if (nd.key === 'hau_thu_hoach') {
          const hr = document.querySelector('input[name="harvest"][value="th_luu_goc_tai_sinh"]');
          if (hr) { hr.checked = true; runDiagnosis(); }
        }
      },
      title: 'Bấm để chọn mốc này trên trục',
    },
      // TẦNG TRÊN: Khí hậu & Đất + Dinh dưỡng + Dịch hại gióng XUỐNG trục
      h('div', { class: 'pa-upper' },
        h('div', { class: 'pa-factor clim' },
          h('span', { class: 'pa-k' }, '🌦 Khí hậu · Đất'),
          isCurrentStage && liveBadge([...(wObj ? [{ short: wObj.short, isHealthy: false }] : []), ...soilObjs]),
          nd.climate),
        h('div', { class: 'pa-factor nutri' },
          h('span', { class: 'pa-k' }, '🧪 Dinh dưỡng'),
          isCurrentStage && liveBadge(nutriObjs),
          nd.nutri),
        h('div', { class: 'pa-factor pest' + (isDiseaseHit ? ' hit' : '') },
          h('span', { class: 'pa-k' }, isDiseaseHit ? (isForecast ? '🔮 Nguy cơ dự báo' : '🎯 Khớp bệnh chẩn đoán') : '🦠 Rủi ro dịch hại'),
          isDiseaseHit
            ? h('b', { class: 'pa-hit-name' }, `${focusCls.short}${probVal != null ? ' · ' + pct(probVal) : ''}`)
            : (rk.length ? rk.map(c => c.short).join(', ') : 'Ít dịch hại chính'))),

      h('div', { class: 'pa-proj down' }, h('span', { class: 'pa-line' }), h('span', { class: 'pa-arrow' }, '▼')),

      h('div', { class: 'pa-axis-slot' },
        h('div', { class: 'pa-rail-bg' + (idx === 0 ? ' first' : '') + (idx === nodes.length - 1 ? ' last' : '') }),
        h('div', { class: 'pa-node' }, h('span', { class: 'pa-icon' }, nd.icon)),
        h('div', { class: 'pa-node-label' },
          h('b', {}, nd.title),
          h('span', { class: 'pa-span' }, nd.span),
          nd.cal && h('span', { class: 'pa-cal' }, '📅 ' + nd.cal),
          isCurrentStage && h('span', { class: 'pa-now-tag' }, '📍 Đang ở mốc này'))),

      h('div', { class: 'pa-proj up' }, h('span', { class: 'pa-dot' }), h('span', { class: 'pa-line' })),

      // TẦNG DƯỚI: Tác động IPM & Lịch Thu hoạch gióng TỪ trục xuống
      h('div', { class: 'pa-lower' },
        h('div', { class: 'pa-factor act' },
          h('span', { class: 'pa-k' }, '🛡 Canh tác · IPM'),
          isCurrentStage && liveBadge(ipmObjs),
          nd.action),
        h('div', { class: 'pa-factor harv' + (nd.key === 'gd_thu_hoach' ? ' peak' : '') },
          h('span', { class: 'pa-k' }, '🧺 Thu hoạch & Cách ly'),
          isCurrentStage && hObj && h('span', { class: 'pa-live-input ok' }, '⏱ ' + hObj.short),
          nd.harvest)));
  });

  const [s0, s1, s2, s3] = [
    (d0 / totalEnd) * 100,
    ((d1 - d0) / totalEnd) * 100,
    ((crop.harvestStart - d1) / totalEnd) * 100,
    ((crop.harvestEnd - crop.harvestStart) / totalEnd) * 100,
  ];
  const ruler = h('div', { class: 'pa-ruler-wrap' },
    h('div', { class: 'pa-ruler' },
      h('div', { style: { width: s0 + '%', background: '#a5d6a7' }, title: `Cây con: 1–${d0} ngày` }),
      h('div', { style: { width: s1 + '%', background: '#66bb6a' }, title: `Thân lá: ${d0 + 1}–${d1} ngày` }),
      h('div', { style: { width: s2 + '%', background: '#ffd54f' }, title: `Ra hoa/củ: ${d1 + 1}–${crop.harvestStart} ngày` }),
      h('div', { style: { width: s3 + '%', background: '#ff8a65' }, title: `Khoảng thu hoạch: ${crop.harvestStart}–${crop.harvestEnd} ngày` }),
      h('div', { style: { flex: 1, background: '#cfd8dc' }, title: 'Sau thu hoạch / Lưu gốc' }),
      todayPct != null && h('div', { class: 'pa-today-pin', style: { left: todayPct + '%' } },
        h('span', {}, `📍 Ngày ${tl.days}`))),
    h('div', { class: 'pa-ruler-ticks' },
      h('span', {}, 'Ngày 0'),
      h('span', {}, `Mốc thân lá (${d0}d)`),
      h('span', {}, `Mốc hoa/củ (${d1}d)`),
      h('span', { class: 'harv-tick' }, `🧺 Mở thu hoạch (${crop.harvestStart}–${crop.harvestEnd}d)`)));

  return h('div', { class: 'pa-card' },
    h('div', { class: 'pa-head' },
      h('div', {},
        h('h3', {}, `🧭 Trục Gióng Đa Nhân Tố – ${crop.name}`),
        h('p', { class: 'hint', style: { margin: 0 } }, 'Toàn bộ 8 nhóm nhân tố (Cây · Sinh trưởng · Khí hậu · Đất · Dinh dưỡng · IPM · Thu hoạch · Dịch hại) gióng thẳng xuống từng điểm mốc trên trục.')),
    ),
    summaryBar,
    ruler,
    h('div', { class: 'pa-scroll' }, h('div', { class: 'pa-grid' }, ...cols)));
}

function buildEarlyWarningBlock(crop, inp, harvestWarn) {
  const { p, ranked } = diagnose(crop.id, inp.symptomIds);
  const topIdx = ranked[0];
  const topCls = CLASSES[topIdx];
  const topProb = p[topIdx];
  const diseaseRanked = ranked.filter(k => CLASSES[k].id !== 'khoe' && CLASSES[k].crops.includes(crop.id));

  if (topCls.id === 'khoe' && topProb >= 0.55) {
    return {
      focusCls: topCls,
      focusProb: topProb,
      elements: [
        h('div', { class: 'diag-hero safe' },
          h('div', { class: 'diag-hero-main' },
            h('span', { class: 'diag-kicker' }, `DỰ BÁO SỚM ĐA NHÂN TỐ TRÊN ${crop.short.toUpperCase()}`),
            h('h2', { class: 'diag-title' }, '🌱 Hệ sinh thái vườn cân bằng – Nguy cơ dịch hại thấp'),
            h('span', { class: 'diag-sub' }, 'Nền đất, dinh dưỡng và phòng hộ IPM đang tạo sức đề kháng tốt cho cây.')),
          h('div', { class: 'diag-gauge' }, h('b', {}, pct(topProb)), h('span', {}, 'An toàn cao'))),
      ],
    };
  }

  const leadIdx = topCls.id !== 'khoe' ? topIdx : (diseaseRanked[0] ?? topIdx);
  const leadCls = CLASSES[leadIdx];
  const leadProb = p[leadIdx];
  const topRisks = diseaseRanked.slice(0, 4);

  return {
    focusCls: leadCls,
    focusProb: leadProb,
    elements: [
      h('div', { class: 'diag-hero forecast' },
        h('div', { class: 'diag-hero-main' },
          h('span', { class: 'diag-kicker' }, `🔮 DỰ BÁO SỚM TỪ ĐA NHÂN TỐ ĐẦU VÀO (CHƯA CHỌN TRIỆU CHỨNG LÁ)`),
          h('h2', { class: 'diag-title' }, 'Nguy cơ số 1: ' + leadCls.name),
          h('span', { class: 'diag-sub' }, 'Cơ chế kích phát: ' + (leadCls.climateNote || leadCls.cause))),
        h('div', { class: 'diag-gauge' }, h('b', {}, pct(leadProb)), h('span', {}, 'Xác suất nguy cơ'))),
      h('div', { class: 'forecast-box' },
        h('h3', {}, `📊 Xếp hạng nguy cơ dịch hại từ ${inp.contextIds.length} nhân tố môi trường – canh tác đã chọn`),
        ...topRisks.map(k => h('div', { class: 'prob-row' },
          h('span', {}, CLASSES[k].short),
          h('div', { class: 'prob-track' }, h('div', { class: 'prob-fill warn', style: { width: Math.max(3, p[k] * 100).toFixed(1) + '%' } })),
          h('span', { class: 'num' }, pct(p[k])))),
        h('p', { class: 'hint', style: { margin: '.45rem 0 0' } }, '💡 Bấm tên bệnh ở cẩm nang bên dưới để xem phác đồ phòng ngừa sớm trước khi vết bệnh xuất hiện, hoặc tích thêm triệu chứng ở mục 5 nếu cây đã nhiễm bệnh.')),
    ],
  };
}

function runDiagnosis() {
  const inp = currentInput();
  const { cropId, stageId, harvestId, weatherId, plantSyms, contextIds, symptomIds } = inp;
  const crop = CROPS.find(c => c.id === cropId) || CROPS[0];
  const harvestWarn = renderCropMetaPanel(crop, stageId, harvestId);
  const wBox = $('weatherWmoBox');
  const wObj = WEATHER_LIST.find(w => w.id === weatherId);
  if (wBox) {
    wBox.hidden = !wObj;
    if (wObj) wBox.replaceChildren(h('b', {}, '🌦 Phân tích Khí tượng bệnh cây (WMO-134 / IMHEN): '), wObj.wmoNote);
  }

  const box = $('diagResult');
  if (!state.model) {
    box.replaceChildren(h('div', { class: 'empty' }, 'Hệ thống đang khởi tạo bộ chẩn đoán đa nhân tố, vui lòng đợi giây lát...'));
    return;
  }

  // Nếu chưa tích triệu chứng thực địa trên cây: chạy Dự báo sớm Đa Nhân Tố (nếu đã chọn nhân tố bối cảnh) + Cẩm nang
  if (!plantSyms.length) {
    const forecastBlock = contextIds.length ? buildEarlyWarningBlock(crop, inp, harvestWarn) : null;
    showCropHandbook(box, crop, inp, null, harvestWarn, forecastBlock);
    return;
  }

  const { x, p, ranked } = diagnose(cropId, symptomIds);
  const top = CLASSES[ranked[0]];
  const topProb = p[ranked[0]];

  const kids = [
    h('div', { class: 'diag-hero' },
      h('div', { class: 'diag-hero-main' },
        h('span', { class: 'diag-kicker' }, `CHẨN ĐOÁN ĐA NHÂN TỐ TRÊN ${crop.short.toUpperCase()}`),
        h('h2', { class: 'diag-title' }, top.name),
        h('span', { class: 'diag-sub' }, 'Tác nhân: ' + top.cause)),
      h('div', { class: 'diag-gauge' + (topProb < 0.5 ? ' low' : '') },
        h('b', {}, pct(topProb)),
        h('span', {}, topProb >= 0.75 ? 'Độ khớp cao' : topProb >= 0.5 ? 'Khá khớp' : 'Cần kiểm chứng'))),
    renderProjectionAxis(crop, inp, top, topProb, false),
  ];
  if (topProb < 0.5) kids.push(h('div', { class: 'alert' }, '⚠ Dấu hiệu chưa thật sự rõ ràng. Bạn nên thực hiện bước kiểm chứng thực địa bên dưới hoặc hỏi cán bộ khuyến nông địa phương.'));
  if (!top.crops.includes(cropId)) kids.push(h('div', { class: 'alert' }, `⚠ Lưu ý: Bệnh này ít gặp trên ${crop.short} theo tài liệu khuyến nông – hãy kiểm tra kỹ lại dấu hiệu.`));
  if (stageId && top.stages?.length && !top.stages.includes(stageId)) {
    kids.push(h('div', { class: 'alert' }, `ℹ Lưu ý giai đoạn: ${top.short} thường gặp ở ${stageNamesText(top.stages)} hơn là giai đoạn bạn đang chọn.`));
  }
  if (weatherId && top.forbidClimates?.includes(weatherId)) {
    kids.push(h('div', { class: 'alert' }, `🌦 Lưu ý khí tượng: ${top.short} thường bị ức chế dưới hình thế “${wObj?.short}” – hãy kiểm tra xem vườn có tiểu khí hậu ẩm/khô cục bộ (nhà màng, tưới phun) không.`));
  }
  kids.push(...renderDiseaseDetail(top, crop, pct(topProb), harvestWarn));

  kids.push(h('h3', {}, 'Các khả năng gần nhất'),
    ...ranked.slice(0, 4).map(k => h('div', { class: 'prob-row' }, h('span', {}, CLASSES[k].short),
      h('div', { class: 'prob-track' }, h('div', { class: 'prob-fill', style: { width: (p[k] * 100).toFixed(1) + '%' } })),
      h('span', { class: 'num' }, pct(p[k])))));

  if (state.isAdmin) {
    const grad = state.model.inputGradient(x, ranked[0]);
    const contrib = [...x.keys()].filter(i => x[i] > 0).map(i => [INPUT_LABELS[i], grad[i] * x[i]]).sort((a, b) => b[1] - a[1]);
    const maxC = Math.max(...contrib.map(c => Math.abs(c[1])), 1e-9);
    kids.push(h('h3', {}, '🔍 [Quản trị] Giải thích đóng góp của từng nhân tố đầu vào (gradient × x)'),
      ...barList(contrib, maxC));

    const labelSel = h('select', { 'aria-label': 'Bệnh đúng' }, ...CLASSES.map(c => h('option', { value: c.id, selected: c.id === top.id }, c.name)));
    const targetFile = state.serverOk ? DEFAULT_USER_CSV : 'bộ nhớ tạm';
    kids.push(h('h3', {}, '💾 [Quản trị] Ghi ca đa nhân tố này vào CSV để dạy thêm cho AI'),
      h('div', { class: 'row' }, labelSel, h('button', {
        type: 'button', onclick: async () => {
          if (!await saveCases([{
            cropId, symptomIds, label: labelSel.value, note: 'Lưu đa nhân tố từ Chẩn đoán ' + new Date().toLocaleDateString('vi-VN'),
          }], DEFAULT_USER_CSV, true)) return;
          alert(`Đã ghi ca đa nhân tố vào file ${targetFile}!`);
        },
      }, `💾 Lưu vào ${targetFile}`)));
  }
  box.replaceChildren(...kids);
}

/* ---------------- Tab ④ Quản lý thư mục du-lieu ---------------- */
function populateTeachControls() {
  $('teachCrop').replaceChildren(...CROPS.map(c => h('option', { value: c.id }, c.name)));
  $('teachLabel').replaceChildren(...CLASSES.map(c => h('option', { value: c.id }, c.name)));
  $('teachSyms').replaceChildren(...SYMPTOMS.map(s =>
    h('label', { title: s.name }, h('input', { type: 'checkbox', name: 'teachSym', value: s.id }), `${s.short} (${s.group})`)));
}

function wireDataTabEvents() {
  $('btnOpenTrainDir').addEventListener('click', () => openLocalFolder('train'));
  $('btnOpenModelDir').addEventListener('click', () => openLocalFolder('model'));
  $('btnOpenCatDir').addEventListener('click', () => openLocalFolder('cat'));
  $('btnRefreshDisk').addEventListener('click', async () => {
    try {
      const cat = await apiJson('/api/catalog');
      applyCatalogFromCsv(cat.crops, cat.symptoms);
      refreshLabels(); buildDiagForm(); populateTeachControls();
    } catch {}
    await syncDisk(true);
    renderDataTab();
  });

  $('btnNewCsvFile').addEventListener('click', async () => {
    const raw = prompt('Nhập tên file CSV mới (ví dụ: 06-vu-dong-xuan-2026.csv):', '06-du-lieu-moi.csv');
    if (!raw) return;
    const clean = raw.trim().endsWith('.csv') ? raw.trim() : raw.trim() + '.csv';
    if (!await saveCases([], clean, false, true)) return;
    renderDataTab();
  });

  $('activeFileSel').addEventListener('change', async e => {
    state.journalError = 'Đang đọc nhật ký.';
    state.activeFile = e.target.value;
    await syncDisk(true);
    renderDataTab();
  });

  $('btnAddTeach').addEventListener('click', async () => {
    const cropId = $('teachCrop').value;
    const label = $('teachLabel').value;
    const note = $('teachNote').value.trim();
    const symptomIds = [...document.querySelectorAll('input[name="teachSym"]:checked')].map(i => i.value);
    if (!symptomIds.length && label !== 'khoe') {
      return alert('Hãy tích ít nhất 1 nhân tố hoặc triệu chứng cho ca này (trừ khi chọn nhãn “Cây khỏe”).');
    }
    if (!await saveCases([...state.activeRows, { cropId, symptomIds, label, note }])) return;
    document.querySelectorAll('input[name="teachSym"]').forEach(i => { i.checked = false; });
    $('teachNote').value = '';
    renderDataTab();
  });

  $('btnTrainActiveFile').addEventListener('click', async () => {
    if (!state.activeRows.length) return alert('File đang mở chưa có dòng dữ liệu nào!');
    const targetVal = state.serverOk ? 'disk:' + state.activeFile : 'local';
    rebuildSourceDropdowns();
    $('srcSelect').value = targetVal;
    updateCaseHint();
    selectTab($('tab-train'));
    await resetModel();
    await train();
  });

  $('btnExportCSV').addEventListener('click', () => {
    if (state.journalError) return alert(state.journalError);
    const url = URL.createObjectURL(new Blob(['\uFEFF' + serializeCasesCsv(state.activeRows)], { type: 'text/csv;charset=utf-8' }));
    const a = h('a', { href: url, download: state.activeFile || 'du-lieu-nong-ai.csv' });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  $('fileImportCSV').addEventListener('change', async e => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    try {
      const parsed = parseCasesCsv(await file.text(), true);
      if (!parsed.length) throw new Error('Không tìm thấy dòng hợp lệ (cột: ma_cay,cac_trieu_chung,ma_benh)');
      if (!await saveCases([...state.activeRows, ...parsed])) return;
      renderDataTab();
      alert(`Đã nhập thêm ${parsed.length} dòng vào ${state.activeFile}.`);
    } catch (err) { alert('Lỗi nhập CSV: ' + err.message); }
  });
}

function updateCaseHint() {
  const src = $('srcSelect')?.value || 'mixed';
  if (src === 'disk:*ALL*') {
    $('caseHint').textContent = `Đang lấy 100% từ tất cả file CSV trong du-lieu\\mau-huan-luyen (${state.allDiskCases.length} dòng).`;
  } else if (src.startsWith('disk:')) {
    const fn = src.slice(5);
    const f = state.diskDatasets.find(x => x.name === fn);
    $('caseHint').textContent = `Đang chỉ học từ file du-lieu\\mau-huan-luyen\\${fn} (${f ? f.rows : '?'} dòng).`;
  } else {
    const cnt = state.serverOk ? state.allDiskCases.length : state.activeRows.length;
    $('caseHint').textContent = `Kết hợp tri thức 8 nhóm nhân tố (${N_IN} đầu vào) + ${cnt} dòng chuẩn thực tế trong du-lieu\\mau-huan-luyen.`;
  }
}

function renderDataTab() {
  const cropName = id => CROPS.find(c => c.id === id)?.short || id;
  const symName = id => SYMPTOMS.find(s => s.id === id)?.short || id;

  $('diskFilesTable').replaceChildren(
    h('tr', {}, h('th', {}, 'Tên file CSV'), h('th', {}, 'Số dòng'), h('th', {}, 'Cập nhật'), h('th', {}, 'Thao tác')),
    ...(state.diskDatasets.length
      ? state.diskDatasets.map(f => h('tr', { class: f.name === state.activeFile ? 'active-row' : '' },
        h('td', {}, h('b', {}, f.name)),
        h('td', {}, f.rows + ' dòng'),
        h('td', {}, f.updated),
        h('td', {}, h('div', { class: 'row', style: { marginTop: 0 } },
          h('button', { type: 'button', class: 'btn-sm', onclick: async () => { state.journalError = 'Đang đọc nhật ký.'; state.activeFile = f.name; await syncDisk(true); renderDataTab(); } }, 'Xem/Sửa'),
          h('button', { type: 'button', class: 'btn-sm primary', onclick: async () => {
            $('srcSelect').value = 'disk:' + f.name; updateCaseHint(); selectTab($('tab-train')); await resetModel(); await train();
          } }, '▶ Học file này'),
          state.diskDatasets.length > 1 && h('button', { type: 'button', class: 'btn-sm', onclick: async () => {
            if (!confirm(`Xóa file ${f.name} khỏi thư mục du-lieu?`)) return;
            await apiJson('/api/dataset?name=' + encodeURIComponent(f.name), { method: 'DELETE' });
            await syncDisk(true); renderDataTab();
          } }, 'Xóa')))))
      : [h('tr', {}, h('td', { colspan: 4 }, 'Chưa kết nối máy chủ cục bộ (chạy Chay-Nong-AI.bat để xem file trên ổ cứng).'))]));

  $('diskModelsTable').replaceChildren(
    h('tr', {}, h('th', {}, 'Tên file trọng số'), h('th', {}, 'Cỡ'), h('th', {}, 'Cập nhật'), h('th', {}, 'Thao tác')),
    ...(state.diskModels.length
      ? state.diskModels.map(m => h('tr', {},
        h('td', {}, h('b', {}, m.name)),
        h('td', {}, m.sizeKb + ' KB'),
        h('td', {}, m.updated),
        h('td', {}, h('div', { class: 'row', style: { marginTop: 0 } },
          h('button', { type: 'button', class: 'btn-sm primary', onclick: async () => { await loadModelFromDisk(m.name); selectTab($('tab-weights')); } }, 'Nạp xem'),
          h('button', { type: 'button', class: 'btn-sm', onclick: async () => {
            if (!confirm(`Xóa mô hình ${m.name}?`)) return;
            await apiJson('/api/model?name=' + encodeURIComponent(m.name), { method: 'DELETE' });
            await syncDisk(false); renderDataTab();
          } }, 'Xóa')))))
      : [h('tr', {}, h('td', { colspan: 4 }, 'Chưa có mô hình nào lưu trong du-lieu\\mo-hinh-da-luu (bấm “Lưu vào du-lieu/mo-hinh-da-luu” ở tab ②).'))]));

  $('caseCountLabel').textContent = `(${state.activeFile} – ${state.activeRows.length} dòng)`;
  $('caseList').replaceChildren(state.activeRows.length
    ? h('table', {}, h('tr', {}, h('th', {}, '#'), h('th', {}, 'Cây'), h('th', {}, 'Các nhân tố & Triệu chứng'), h('th', {}, 'Bệnh thật'), h('th', {}, 'Ghi chú'), h('th', {}, '')),
      ...state.activeRows.map((c, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, cropName(c.cropId)),
        h('td', {}, c.symptomIds.length ? c.symptomIds.map(symName).join(', ') : '(không có)'),
        h('td', {}, CLASSES[CLASS_INDEX[c.label]]?.name || c.label),
        h('td', {}, c.note || ''),
        h('td', {}, h('button', { type: 'button', class: 'btn-sm', onclick: async () => {
          if (await saveCases(state.activeRows.filter((_, index) => index !== i))) renderDataTab();
        } }, 'Xóa dòng')))))
    : h('p', { class: 'hint' }, 'File này đang trống. Hãy thêm dòng ở khung phía trên hoặc mở trực tiếp bằng Excel!'));

  $('kbTable').replaceChildren(
    h('tr', {}, ...['Mã bệnh', 'Bệnh / vấn đề', 'Sinh trưởng · Khí hậu · Đất · Dinh dưỡng · IPM', 'Cây thường gặp', 'Triệu chứng thực địa'].map(t => h('th', {}, t))),
    ...CLASSES.map(c => h('tr', {}, h('td', {}, h('code', {}, c.id)), h('td', {}, h('b', {}, c.name), h('br'), h('small', {}, c.cause)),
      h('td', {},
        h('b', {}, stageNamesText(c.stages)), h('br'),
        h('span', { class: 'hint' }, c.climateNote || ''), h('br'),
        ...[...(c.soils || []), ...(c.nutritions || []), ...(c.ipms || [])].map(id => h('span', { class: 'tag' }, symName(id)))),
      h('td', {}, ...c.crops.filter(id => id in CROP_INDEX).map(id => h('span', { class: 'tag' + (CROPS[CROP_INDEX[id]].medicinal ? ' med' : '') }, cropName(id)))),
      h('td', {}, ...c.core.map(s => h('span', { class: 'tag core', title: 'chính' }, symName(s))),
        ...c.common.map(s => h('span', { class: 'tag common', title: 'hay gặp' }, symName(s))),
        ...c.rare.map(s => h('span', { class: 'tag', title: 'đôi khi' }, symName(s)))))));

  const { X, Y } = generateDataset(12, 123);
  $('sampleTable').replaceChildren(
    h('tr', {}, h('th', {}, '#'), ...INPUT_LABELS.map(l => h('th', { title: l }, l)), h('th', {}, 'Nhãn')),
    ...X.map((x, n) => h('tr', {}, h('td', {}, n + 1), ...Array.from(x, v => h('td', { class: 'c', style: v ? { background: '#c8e6c9' } : {} }, v)), h('td', {}, CLASS_LABELS[Y[n]]))));
}

/* ---------------- Khởi động ---------------- */
async function init() {
  applyAdminMode(false);
  try {
    const cat = await apiJson('/api/catalog');
    applyCatalogFromCsv(cat.crops, cat.symptoms);
    refreshLabels();
  } catch {}
  buildDiagForm();
  populateTeachControls();
  wireDataTabEvents();
  await syncDisk(true);

  let loaded = false;
  if (state.serverOk && state.diskModels.length) {
    const pref = state.diskModels.find(m => m.name === 'mo-hinh-mac-dinh.json') || state.diskModels[0];
    try { await loadModelFromDisk(pref.name); loaded = true; } catch {}
  }
  if (!loaded) {
    const saved = loadJSON(LS.model, null);
    if (saved?.sizes?.[0] === N_IN && saved.sizes.at(-1) === N_OUT) {
      try { loadModel(saved); loaded = true; } catch {}
    }
  }
  if (!loaded && location.hash !== '#selftest') {
    await train();
    if (state.serverOk) { try { await saveModelToDisk('mo-hinh-mac-dinh.json'); } catch {} }
  }
  runDiagnosis();

  let rt;
  addEventListener('resize', () => {
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (state.isAdmin) { drawChart(); drawLiveHeat(); drawConfusion(); if (!$('panel-weights').hidden) renderWeightsTab(); }
    }, 200);
  });

  if (location.hash === '#demo') {
    const dt = new Date(); dt.setDate(dt.getDate() - 52);
    $('plantDateInput').value = dt.toISOString().slice(0, 10);
    const wr = document.querySelector('input[name="weather"][value="kh_lanh_suong"]');
    if (wr) wr.checked = true;
    [
      ['soil', 'dat_ung'],
      ['nutri', 'dd_thua_dam_ure'],
      ['ipm', 'ipm_tan_ram_tuoi_mua'],
      ['sym', 'loang_ung'],
      ['sym', 'moc_trang_duoi'],
    ].forEach(([nm, val]) => {
      const cb = document.querySelector(`input[name="${nm}"][value="${val}"]`);
      if (cb) cb.checked = true;
    });
    syncStageFromDate();
    runDiagnosis();
  }
  if (location.hash === '#demo-forecast') {
    const dt = new Date(); dt.setDate(dt.getDate() - 48);
    $('plantDateInput').value = dt.toISOString().slice(0, 10);
    const wr = document.querySelector('input[name="weather"][value="kh_nang_gat_kho"]');
    if (wr) wr.checked = true;
    [
      ['soil', 'tuoi_khong_deu'],
      ['nutri', 'dd_thieu_canxi_bo_mg'],
      ['nutri', 'dd_thua_dam_ure'],
    ].forEach(([nm, val]) => {
      const cb = document.querySelector(`input[name="${nm}"][value="${val}"]`);
      if (cb) cb.checked = true;
    });
    syncStageFromDate();
    runDiagnosis();
  }
  if (location.hash === '#admin') openPinDialog();
  if (location.hash === '#selftest') selfTest();
}

/* Tự kiểm tra Đại Tu Bổ 8 Nhóm Nhân Tố (76 đầu vào -> 72 -> 44 -> 34) */
async function selfTest() {
  const out = $('selftest'); out.hidden = false;
  const log = s => { out.textContent += s + '\n'; };
  try {
    if (!state.model) {
      await train();
      if (state.serverOk) await saveModelToDisk('mo-hinh-mac-dinh.json');
    }
    log(`KB crops=${CROPS.length} syms=${SYMPTOMS.length} nIn=${N_IN} classes=${CLASSES.length} sizes=${state.model.sizes.join('->')} params=${state.model.paramCount()} valAcc=${pct(state.meta.valAcc)}`);
    const pubHidden = $('adminTabs').hidden && $('panel-train').hidden && !$('panel-diag').hidden;
    const rightOk = await verifyAdminPin('1234');
    log(`PUBLIC hidden=${pubHidden} authOk=${rightOk}`);
    const tlTest = computeCropTimeline(CROPS[0], '2026-09-15', new Date(2026, 10, 25));
    log(`TIMELINE days=${tlTest.days} stage=${tlTest.stageId} harvest=${tlTest.harvestStateId} inHarvest=${tlTest.inHarvestWindow}`);

    // 1. Kiểm chứng hội tụ của cả 8 Nhóm Nhân Tố Nghiên Cứu
    const fgStats = computeFactorGroupStats(state.model);
    let fgActive = 0;
    for (const fg of fgStats) {
      const active = fg.meanAbsW0 > 0.12 && fg.bestPosVal > 3.0 && fg.bestNegVal < -3.0;
      if (active) fgActive++;
      log(`FACTOR_GROUP ${fg.key}(${fg.indices.length}): |W1|=${fg.meanAbsW0.toFixed(3)} |Weff|=${fg.meanAbsEff.toFixed(2)} max=${fg.bestPosVal.toFixed(1)} min=${fg.bestNegVal.toFixed(1)}`);
    }
    log(`FACTOR_GROUP_ACTIVE ${fgActive}/${fgStats.length}`);

    // 2. Kiểm chứng phân tách trọng số đối kháng trên tất cả nhân tố (Khí hậu · Đất · Dinh dưỡng · IPM · Lịch thu hoạch)
    const eff = state.model.effectiveMatrix();
    const effW = (clsId, symId) => eff.M[CLASS_INDEX[clsId] * eff.cols + CROPS.length + SYMPTOM_INDEX[symId]];
    const factorSepChecks = [
      // Khí hậu
      ['moc_suong', 'kh_lanh_suong', 'kh_nang_gat_kho'],
      ['heo_xanh_vk', 'kh_mua_nong_am', 'kh_lanh_suong'],
      ['nhen_do', 'kh_nang_gat_kho', 'kh_mua_nong_am'],
      // Đất & Nước
      ['sung_re_cai', 'dat_chua_ngheo_voi', 'dat_cat_kho_kiem'],
      ['tuyen_trung', 'dat_cat_kho_kiem', 'dat_ung'],
      ['thoi_day_qua', 'tuoi_khong_deu', 'dat_toi_xop_chuan'],
      // Dinh dưỡng
      ['moc_suong', 'dd_thua_dam_ure', 'dd_can_doi_huu_co'],
      ['lo_co_re', 'dd_phan_tuoi_kem_huu_co', 'dd_can_doi_huu_co'],
      ['thoi_day_qua', 'dd_thieu_canxi_bo_mg', 'dd_can_doi_huu_co'],
      ['thieu_kali_chay_bia', 'dd_thieu_kali_nuoi_qua', 'dd_can_doi_huu_co'],
      // Canh tác & IPM
      ['heo_xanh_vk', 'ipm_doc_canh_tan_du', 'ipm_sinh_hoc_luan_canh'],
      ['moc_xam_botrytis', 'ipm_tan_ram_tuoi_mua', 'ipm_sinh_hoc_luan_canh'],
      ['nhen_do', 'ipm_lam_dung_hoa_hoc', 'ipm_sinh_hoc_luan_canh'],
      ['sau_duc_qua_ruoi', 'ipm_khong_che_chan_bay', 'ipm_sinh_hoc_luan_canh'],
      // Lịch thu hoạch & Lưu gốc
      ['than_thu', 'th_cua_so_thu_hoach', 'th_kien_thiet_som'],
      ['gi_sat', 'th_luu_goc_tai_sinh', 'th_kien_thiet_som'],
    ];
    let sepOk = 0;
    for (const [cId, favId, forbId] of factorSepChecks) {
      const wf = effW(cId, favId), wx = effW(cId, forbId);
      if (wf > wx) sepOk++;
      log(`SEP ${cId}: ${favId}=${wf.toFixed(2)} > ${forbId}=${wx.toFixed(2)} (${wf > wx ? 'OK' : 'FAIL'})`);
    }
    log(`FACTOR_SEPARATION ${sepOk}/${factorSepChecks.length}`);

    // 3. Kiểm chứng Dự báo sớm trước triệu chứng (0 triệu chứng lá – thuần nhân tố nghiên cứu)
    const earlyChecks = [
      ['cachua', ['gd_hoa_qua', 'kh_giao_mua', 'dat_toi_xop_chuan', 'dd_can_doi_huu_co', 'ipm_sinh_hoc_luan_canh', 'th_mang_tai_nuoi_qua'], ['khoe']],
      ['raucai', ['gd_than_la', 'kh_mua_nong_am', 'dat_chua_ngheo_voi', 'dat_ung', 'dd_thieu_canxi_bo_mg', 'ipm_doc_canh_tan_du', 'th_kien_thiet_som'], ['sung_re_cai']],
      ['dualeo', ['gd_hoa_qua', 'kh_nang_gat_kho', 'dat_cat_kho_kiem', 'dd_thua_dam_ure', 'ipm_lam_dung_hoa_hoc', 'th_mang_tai_nuoi_qua'], ['nhen_do', 'bo_tri']],
      ['cachua', ['gd_hoa_qua', 'kh_nang_gat_kho', 'tuoi_khong_deu', 'dd_thieu_canxi_bo_mg', 'dd_thua_dam_ure', 'th_mang_tai_nuoi_qua'], ['thoi_day_qua', 'thieu_bo_nut_qua']],
      ['ot', ['gd_thu_hoach', 'kh_mua_nong_am', 'dat_ung', 'dd_thieu_canxi_bo_mg', 'ipm_tan_ram_tuoi_mua', 'th_cua_so_thu_hoach'], ['than_thu']],
    ];
    let ewOk = 0;
    for (const [cr, ctx, acceptTop2] of earlyChecks) {
      const { p, ranked } = diagnose(cr, ctx);
      const top2Ids = ranked.slice(0, 2).map(i => CLASSES[i].id);
      const hit = acceptTop2.some(w => top2Ids.includes(w));
      if (hit) ewOk++;
      log(`EARLY_WARN ${cr} -> top1=${top2Ids[0]}(${pct(p[ranked[0]])}) top2=${top2Ids[1]}(${pct(p[ranked[1]])}) want=${acceptTop2.join('|')} [${hit ? 'OK' : 'FAIL'}]`);
    }
    log(`EARLY_WARNING_DONE ${ewOk}/${earlyChecks.length}`);

    // 4. Kiểm chứng phân giải cùng triệu chứng nhờ nhân tố Đất & Khí hậu
    const pClub = diagnose('raucai', ['gd_than_la', 're_u', 'dat_chua_ngheo_voi', 'ipm_doc_canh_tan_du']).p;
    const pNema = diagnose('cachua', ['gd_hoa_qua', 're_u', 'dat_cat_kho_kiem', 'ipm_doc_canh_tan_du']).p;
    log(`SOIL_SHIFT re_u: raucai_acid=${pct(pClub[CLASS_INDEX.sung_re_cai])} vs cachua_sand=${pct(pNema[CLASS_INDEX.tuyen_trung])}`);

    // 5. Bộ 24 ca kiểm thử chẩn đoán đa nhân tố toàn diện (kể cả ca chỉ chọn triệu chứng tối thiểu)
    const cases = [
      ['cachua', ['loang_ung', 'moc_trang_duoi'], 'moc_suong'], // Chỉ triệu chứng tối thiểu (không nhập nhân tố phụ)
      ['cachua', ['gd_hoa_qua', 'kh_lanh_suong', 'dat_ung', 'dd_thua_dam_ure', 'ipm_tan_ram_tuoi_mua', 'loang_ung', 'moc_trang_duoi'], 'moc_suong'],
      ['cachua', ['gd_hoa_qua', 'kh_mua_nong_am', 'dd_thua_dam_ure', 'ipm_tan_ram_tuoi_mua', 'dom_giot_dau_seo_qua'], 'dom_vk_xanthomonas'],
      ['cachua', ['gd_hoa_qua', 'kh_lanh_suong', 'dd_thieu_canxi_bo_mg', 'ipm_tan_ram_tuoi_mua', 'moc_xam_tro'], 'moc_xam_botrytis'],
      ['daudo', ['gd_hoa_qua', 'kh_lanh_suong', 'ipm_doc_canh_tan_du', 'than_bong_trang_hach_den'], 'thoi_hach_sclerotinia'],
      ['cachua', ['gd_than_la', 'kh_nang_mua_dot_ngot', 'dat_chua_ngheo_voi', 'dd_phan_tuoi_kem_huu_co', 'goc_nam_trang'], 'heo_ru_goc'],
      ['cachua', ['gd_hoa_qua', 'kh_mua_nong_am', 'dat_ung', 'ipm_doc_canh_tan_du', 'heo_xanh'], 'heo_xanh_vk'],
      ['cachua', ['gd_hoa_qua', 'kh_nang_gat_kho', 'tuoi_khong_deu', 'dd_thieu_canxi_bo_mg', 'day_qua_tham'], 'thoi_day_qua'],
      ['cachua', ['gd_thu_hoach', 'kh_nang_mua_dot_ngot', 'tuoi_khong_deu', 'dd_thieu_canxi_bo_mg', 'rung_hoa_nut_qua'], 'thieu_bo_nut_qua'],
      ['raula', ['gd_cay_con', 'kh_nang_gat_kho', 'tuoi_khong_deu', 'dd_phan_tuoi_kem_huu_co', 'chay_chop_re_den'], 'ngo_doc_phan_man_phen'],
      ['raucai', ['gd_cay_con', 'kh_lanh_suong', 'dat_ung', 'dd_phan_tuoi_kem_huu_co', 'lo_co_re_con'], 'lo_co_re'],
      ['dualeo', ['gd_than_la', 'kh_lanh_suong', 'ipm_tan_ram_tuoi_mua', 'dom_goc_canh', 'moc_trang_duoi'], 'suong_mai_bau_bi'],
      ['dualeo', ['gd_hoa_qua', 'kh_giao_mua', 'dd_thua_dam_ure', 'phan_trang'], 'phan_trang'],
      ['dualeo', ['gd_hoa_qua', 'kh_nang_gat_kho', 'ipm_lam_dung_hoa_hoc', 'cham_vang_to_nhen'], 'nhen_do'],
      ['ot', ['gd_than_la', 'kh_nang_gat_kho', 'ipm_lam_dung_hoa_hoc', 'vay_bac', 'xoan_la'], 'bo_tri'],
      ['raucai', ['gd_cay_con', 'kh_nang_gat_kho', 'ipm_khong_che_chan_bay', 'lo_li_ti_bo_nhay'], 'bo_nhay'],
      ['raucai', ['gd_than_la', 'kh_mua_nong_am', 'dat_chua_ngheo_voi', 'ipm_doc_canh_tan_du', 're_u'], 'sung_re_cai'],
      ['cachua', ['gd_hoa_qua', 'kh_nang_gat_kho', 'dat_cat_kho_kiem', 'ipm_doc_canh_tan_du', 're_u'], 'tuyen_trung'],
      ['hanhla', ['gd_than_la', 'kh_nang_gat_kho', 'ipm_lam_dung_hoa_hoc', 'sau_duc_ong_than'], 'sau_duc_ong_than'],
      ['hanhla', ['gd_hoa_qua', 'kh_nang_gat_kho', 'dd_thieu_kali_nuoi_qua', 'chay_dau_la'], 'thieu_kali_chay_bia'],
      ['daudo', ['gd_hoa_qua', 'kh_mua_nong_am', 'ipm_khong_che_chan_bay', 'th_cua_so_thu_hoach', 'qua_bi_duc_lo'], 'sau_duc_qua_ruoi'],
      ['cagaileo', ['gd_than_la', 'kh_giao_mua', 'th_luu_goc_tai_sinh', 'an_bieu_bi_mang'], 'bo_rua_28_cham'],
      ['dinhlang', ['gd_hoa_qua', 'kh_mua_nong_am', 'dat_chua_ngheo_voi', 'th_luu_goc_tai_sinh', 'vang_heo_cham_mach_nau'], 'heo_vang_fusarium'],
      ['sa', ['gd_thu_hoach', 'kh_giao_mua', 'ipm_tan_ram_tuoi_mua', 'th_luu_goc_tai_sinh', 'gi_sat'], 'gi_sat'],
    ];
    let ok = 0;
    for (const [crop, sy, want] of cases) {
      const { p, ranked } = diagnose(crop, sy);
      const got = CLASSES[ranked[0]].id;
      if (got === want) ok++;
      log(`${got === want ? 'OK  ' : 'FAIL'} ${crop} [${sy.join(',')}] -> ${got} ${pct(p[ranked[0]])} (want ${want})`);
    }
    log(`SELFTEST_DONE ${ok}/${cases.length}`);
  } catch (e) { log('SELFTEST_ERROR ' + e.stack); }
}
window.addEventListener('error', e => { const o = $('selftest'); o.hidden = false; o.textContent += 'JS_ERROR ' + e.message + ' @' + e.lineno + '\n'; });

init();
