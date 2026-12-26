/* DHD Election Control – lõi dùng chung (đọc/ghi Excel, điều hướng, tiện ích) */
'use strict';

const APP_VER = '1.37.0';
{ const f = document.getElementById('ftr'); if (f) f.textContent = 'DHD Election Control v' + APP_VER; }

// Tên sheet trong file DHD_Kiem_Soat_Bau_Cu_HDQT_BKS
const SH = {
  DB: '00_DASHBOARD', HD: '00_HUONG_DAN', DL: '00_DIEU_LE', TT: '01_THONG_TIN',
  CD: '02_CO_DONG', CI: '02B_CHECKIN', BC: '02C_BC_THAM_DU', UV: '03_UNG_VIEN',
  DK: '04_DANG_KY', KPH: '05_KP_HDQT', KPB: '06_KP_BKS', KQH: '07_KQ_HDQT', KQB: '08_KQ_BKS',
  BL: '09_BAU_LAI', BLH: '09A_KP_BL_HDQT', BLB: '09B_KP_BL_BKS', KS: '13_KIEM_SOAT',
  BBH: '10_BB_HDQT', BBB: '11_BB_BKS', CB: '12_CONG_BO', NK: '14_NHAT_KY',
  TTR: '15_TO_TRINH', KBQ: '16_KP_TO_TRINH'   // do add-in tạo khi dùng chức năng biểu quyết tờ trình
};
// Sheet có ô nhập liệu – khi thay đổi thì tải lại màn hình đang mở
const WATCH = [SH.TT, SH.CD, SH.CI, SH.BC, SH.UV, SH.KPH, SH.KPB, SH.BL, SH.BLH, SH.BLB, SH.NK];

const S = { user: '', locked: false, page: null, pageObj: null, ready: false };

// ---------------- tiện ích ----------------
const $ = id => document.getElementById(id);
const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const norm = t => String(t == null ? '' : t).normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/đ/gi, 'd').toLowerCase().trim();
const isNum = v => typeof v === 'number' && !isNaN(v);
const num = v => isNum(v) ? v : (v === '' || v == null ? 0 : (Number(v) || 0));
// Số kiểu Việt Nam: 1.234.567,89 (tự làm, không phụ thuộc ngôn ngữ của máy/Excel)
function vnFmt(v, d = 0) {
  const n = Number(v), neg = n < 0;
  let [i, f = ''] = (d > 0 ? Math.abs(n).toFixed(d).replace(/\.?0+$/, '') : String(Math.round(Math.abs(n)))).split('.');
  return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f ? ',' + f : '');
}
const fmtN = (v, d = 2) => (v === '' || v == null || (typeof v !== 'number' && isNaN(Number(v)))) ? (v == null ? '' : String(v)) : vnFmt(v, d);

// ---- Ô nhập số: hiển thị 1.234.567,5 khi gõ; code đọc .value vẫn nhận "1234567.5" ----
const NV = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
const VN_RX = /^\s*-?[\d.\s]*(,\d*)?\s*$/;
function vnLive(s, d) {
  const neg = /^\s*-/.test(s), t = s.replace(/[^\d,]/g, ''), k = t.indexOf(',');
  let i = (k < 0 ? t : t.slice(0, k)).replace(/^0+(?=\d)/, '');
  const f = k < 0 || !d ? null : t.slice(k + 1).replace(/,/g, '').slice(0, d);
  return (neg ? '-' : '') + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (f == null ? '' : ',' + f);
}
function vnInput(el) {
  el.dataset.vnok = 1;
  const st = el.getAttribute('step') || '';
  const d = el.dataset.vn ? +el.dataset.vn : (st.includes('.') ? st.split('.')[1].length : 0);
  const raw = NV.get.call(el);
  if (el.type === 'number') { el.type = 'text'; el.inputMode = d ? 'decimal' : 'numeric'; }
  el.classList.add('numvn');
  Object.defineProperty(el, 'value', {
    configurable: true,
    get() { const s = NV.get.call(el); return VN_RX.test(s) ? s.replace(/[.\s]/g, '').replace(',', '.').replace(/\.$/, '') : s; },
    set(v) {
      if (v === '' || v == null) return NV.set.call(el, '');
      const ok = typeof v === 'number' || /^\s*-?\d+(\.\d+)?\s*$/.test(String(v));
      NV.set.call(el, ok ? vnFmt(v, d) : String(v));
    }
  });
  if (raw !== '' && !el.dataset.vn && !isNaN(Number(raw))) el.value = Number(raw);
  el.addEventListener('keydown', e => {            // phím "." trên bàn phím số → dấu thập phân ","
    if (d && (e.key === '.' || e.key === 'Decimal') && !NV.get.call(el).includes(',')) {
      e.preventDefault(); el.setRangeText(',', el.selectionStart, el.selectionEnd, 'end'); el.dispatchEvent(new Event('input'));
    }
  });
  el.addEventListener('input', () => {
    const s = NV.get.call(el); if (!/^[-\d.,\s]*$/.test(s)) return;   // ô cho phép chữ (vd "x") thì để nguyên
    const keep = d ? /[\d,-]/ : /[\d-]/, pos = el.selectionStart;
    let k = 0; for (let j = 0; j < pos; j++) if (keep.test(s[j])) k++;
    const t = vnLive(s, d); if (t === s) return;
    NV.set.call(el, t);
    let p = 0; for (let c = 0; p < t.length && c < k; p++) if (keep.test(t[p])) c++;
    el.setSelectionRange(p, p);
  });
}
function vnScan() { document.querySelectorAll('input[type=number]:not([data-vnok]):not([data-novn]), input[data-vn]:not([data-vnok])').forEach(vnInput); }
new MutationObserver(vnScan).observe(document.documentElement, { childList: true, subtree: true });
const fmtP = (v, d = 2) => (v === '' || v == null || isNaN(Number(v))) ? '' : (Number(v) * 100).toFixed(d).replace('.', ',') + '%';
const pad2 = n => String(n).padStart(2, '0');
const pad4 = n => String(n).padStart(4, '0');
function serialToDate(s) { return new Date(Math.round((s - 25569) * 86400000)); } // dùng getUTC*
function fmtD(s) { if (!isNum(s) || !s) return s ? String(s) : ''; const d = serialToDate(s); return `${pad2(d.getUTCDate())}/${pad2(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; }
function fmtDT(s) { if (!isNum(s) || !s) return s ? String(s) : ''; const d = serialToDate(s); return `${fmtD(s)} ${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; }
function nowSerial() { const d = new Date(); return 25569 + (d.getTime() - d.getTimezoneOffset() * 60000) / 86400000; }
function serialToInputDate(s) { if (!isNum(s) || !s) return ''; const d = serialToDate(s); return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`; }
function serialToInputDT(s) { if (!isNum(s) || !s) return ''; const d = serialToDate(s); return `${serialToInputDate(s)}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`; }
function inputToSerial(v) { // 'yyyy-mm-dd' hoặc 'yyyy-mm-ddThh:mm'
  if (!v) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/.exec(v); if (!m) return '';
  return Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0)) / 86400000 + 25569;
}
function colLetter(n) { let s = ''; n++; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; } // 0 → A
function colIndex(l) { let n = 0; for (const c of l.toUpperCase()) n = n * 26 + (c.charCodeAt(0) - 64); return n - 1; } // A → 0

// Phân loại màu theo chữ trạng thái trong file
function cls(t) {
  const s = String(t || '').toUpperCase();
  if (!s) return 'gray';
  if (/^(LỖI|KHÔNG HỢP LỆ|KHÔNG TRÚNG|KHÔNG ĐỦ|CÓ LỖI|KHÔNG THÔNG QUA)/.test(s)) return 'err';
  if (/^(CẢNH BÁO|CHỜ|BẰNG PHIẾU|DƯỚI NGƯỠNG|CẦN|CÓ PHIẾU CHỜ|TẠM TÍNH|CHƯA ĐẶT)/.test(s)) return 'warn';
  if (/^(HỢP LỆ|TRÚNG CỬ|OK|ĐỦ|ĐÃ|THÔNG QUA)/.test(s)) return 'ok';
  return 'gray';
}
const chip = t => t === '' || t == null ? '' : `<span class="chip ${cls(t)}">${esc(t)}</span>`;

// ---------------- thông báo ----------------
let msgTimer = null;
function msg(t, c) {
  const m = $('msg'); clearTimeout(msgTimer);
  m.className = c || ''; m.textContent = t || '';
  if (t && (c === 'ok' || c === 'info')) msgTimer = setTimeout(() => { m.textContent = ''; m.className = ''; }, 7000);
  toast(t, c);
}
// v1.19: thông báo nổi phía trên thanh bước – chỉ hiện khi dòng thông báo #msg đang khuất (đã cuộn xuống)
let toastTimer = null;
function toast(t, c) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.onclick = () => el.classList.remove('on'); document.body.appendChild(el); }
  clearTimeout(toastTimer);
  const m = $('msg'), r = m.getBoundingClientRect(), hdr = (document.getElementById('hdr') || m).getBoundingClientRect().bottom;
  if (!t || (r.top >= hdr && r.bottom <= innerHeight)) { el.classList.remove('on'); return; }   // #msg đang thấy → không cần
  el.className = (c || 'info') + ' on'; el.textContent = ({ ok: '✔ ', err: '✖ ', warn: '⚠ ' }[c] || '') + t;
  toastTimer = setTimeout(() => el.classList.remove('on'), c === 'err' ? 9000 : c === 'warn' ? 7000 : 4000);
}
// v1.19: nút đang chạy lệnh – khóa nút, đổi chữ, trả lại khi xong
async function busy(btn, text, fn) {
  if (!btn || btn.classList.contains('busy')) return fn();
  const old = btn.innerHTML; btn.classList.add('busy'); btn.disabled = true; btn.innerHTML = '⏳ ' + (text || 'Đang xử lý…');
  try { return await fn(); } finally { btn.classList.remove('busy'); btn.disabled = false; btn.innerHTML = old; }
}
function fail(e) {
  console.error(e);
  let t = e && e.message ? e.message : String(e);
  if (/ItemNotFound|không tìm thấy|does not exist/i.test(t)) t += '\n→ File đang mở có đúng là file bầu cử DHD (có đủ các sheet 01_THONG_TIN, 02B_CHECKIN, 05_KP_HDQT…) không?';
  msg('Lỗi: ' + t, 'err');
}
// Nút bấm 2 lần để xác nhận (confirm() bị chặn trong khung add-in)
function confirm2(btn, text) {
  if (btn.dataset.armed === '1') { btn.dataset.armed = ''; btn.textContent = btn.dataset.label; btn.classList.remove('armed'); return true; }
  btn.dataset.label = btn.textContent; btn.dataset.armed = '1'; btn.textContent = text || 'Bấm lần nữa để xác nhận';
  btn.classList.add('armed');
  setTimeout(() => { if (btn.dataset.armed === '1') { btn.dataset.armed = ''; btn.textContent = btn.dataset.label; btn.classList.remove('armed'); } }, 4000);
  return false;
}

// ---------------- Excel ----------------
// read({k: [sheet, 'A1:B2'], ...}) → {k: values2D}
async function read(spec) {
  return Excel.run(async ctx => {
    const rs = {};
    for (const k in spec) { const [s, a] = spec[k]; rs[k] = ctx.workbook.worksheets.getItem(s).getRange(a); rs[k].load('values'); }
    await ctx.sync();
    const out = {}; for (const k in rs) out[k] = rs[k].values; return out;
  });
}
// write([[sheet, 'A1:B1', [[v1, v2]]], ...]) – một lần sync
// Ghi giá trị vào các ô nhập. Chốt an toàn (v1.17): không bao giờ ghi đè lên ô tự tính (ô đang có công thức)
// truoc = [sheet, vùng, f]: đọc vùng đó cùng lượt, ngay trước khi ghi; f(values) trả chuỗi lý do thì không ghi gì
async function write(list, truoc) {
  await brKhoa();
  if (chanChotKy(list)) throw new Error('Đang chốt kỳ – chờ chốt xong, chưa ghi được.');
  if (xdKhoa(list)) throw new Error('Đang xóa số liệu của phần này – chờ xong rồi làm lại, chưa ghi được.');
  const pk = list.map(x => phanCua(x[0], x[1])).find(Boolean); if (pk) throw new Error(phanBao(pk));
  return Excel.run(async ctx => {
    const rs = list.map(([s, a]) => { const r = ctx.workbook.worksheets.getItem(s).getRange(a); r.load('formulas,address'); return r; });
    const kt = truoc ? ctx.workbook.worksheets.getItem(truoc[0]).getRange(truoc[1]) : null; if (kt) kt.load('values');
    await ctx.sync();
    const bad = [];
    rs.forEach((r, k) => {
      const v = list[k][2];
      r.formulas.forEach((row, i) => row.forEach((f, j) => {
        const nv = v[i] && v[i][j];
        if (typeof f === 'string' && f.startsWith('=') && !(typeof nv === 'string' && nv.startsWith('='))) bad.push(`${list[k][0]}!${list[k][1]}`);
      }));
    });
    if (bad.length) throw new Error(`Không ghi: ${[...new Set(bad)].join(', ')} là ô tự tính (có công thức) – chỉ được sửa ô nhập.`);
    const ly = kt ? truoc[2](kt.values) : ''; if (ly) throw new Error(ly);
    // ghi nhiều ô nhưng Excel chỉ tính lại MỘT lần (nếu không, mỗi ô ghi là một lần tính lại cả file ~0,4 giây)
    if (list.length > 1 && apiOk('ExcelApi', '1.6')) ctx.workbook.application.suspendApiCalculationUntilNextSync();
    rs.forEach((r, k) => { r.values = list[k][2]; });
    await ctx.sync();
  });
}
async function go(sheet, addr) {
  try {
    await Excel.run(async ctx => {
      const ws = ctx.workbook.worksheets.getItem(sheet); ws.activate();
      if (addr) ws.getRange(addr).select();
      await ctx.sync();
    });
  } catch (e) { fail(e); }
}
// ---- Sức chứa động: số dòng các sheet theo danh sách cổ đông từng năm ----
// Mỗi vùng: [sheet, dòng đầu, dòng cuối mặc định]. Dòng cuối thật được dò theo công thức ở cột A.
const CAP_BLOCKS = [['02_CO_DONG', 5, 619], ['02B_CHECKIN', 6, 620], ['04_DANG_KY', 6, 305], ['05_KP_HDQT', 6, 305], ['06_KP_BKS', 6, 305],
  ['09A_KP_BL_HDQT', 6, 305], ['09B_KP_BL_BKS', 6, 305], ['16_KP_TO_TRINH', 6, 305]];
const CAP = { last: {}, n: 0, done: false };
const R = s => CAP.last[s] || (CAP_BLOCKS.find(b => b[0] === s) || [0, 0, 305])[2];   // dòng cuối của vùng dữ liệu
const capOf = s => { const b = CAP_BLOCKS.find(x => x[0] === s); return R(s) - b[1] + 1; };
const capTarget = n => Math.ceil((n + 20) / 50) * 50;                                       // dư ≥ 20 dòng, làm tròn 50
async function loadCap(force) {
  if (CAP.done && !force) return CAP;
  await Excel.run(async ctx => {
    const L = CAP_BLOCKS.map(([s]) => { const ws = ctx.workbook.worksheets.getItemOrNullObject(s); return { s, ws }; });
    await ctx.sync();
    // vùng đã dùng gồm cả định dạng (dòng công thức trả "" vẫn được tính); quét tối đa 20.000 dòng
    L.forEach(x => { if (!x.ws.isNullObject) { x.ur = x.ws.getUsedRange(false); x.ur.load('rowIndex,rowCount'); } });
    await ctx.sync();
    L.forEach(x => {
      if (!x.ur) return;
      const b = CAP_BLOCKS.find(y => y[0] === x.s), end = Math.min(x.ur.rowIndex + x.ur.rowCount, 20000);
      x.a = x.ws.getRange(`A${b[1]}:A${Math.max(end, b[2], b[1])}`); x.a.load('formulas');
    });
    await ctx.sync();
    L.forEach(x => {
      if (!x.a) return;
      const b = CAP_BLOCKS.find(y => y[0] === x.s); let last = b[1] - 1;
      (x.a.formulas || []).forEach((v, i) => { if (String(v[0]).startsWith('=')) last = b[1] + i; });
      CAP.last[x.s] = last >= b[1] ? last : b[2];          // không dò được công thức → dùng số dòng mặc định
    });
    const b2 = ctx.workbook.worksheets.getItem('02_CO_DONG').getRange(`B5:B${R('02_CO_DONG')}`); b2.load('values'); await ctx.sync();
    CAP.n = b2.values.filter(v => String(v[0]).trim() !== '').length;
  });
  CAP.done = true;
  return CAP;
}
// các vùng còn thiếu chỗ so với số dòng cần (need = số cổ đông hoặc số dòng sắp nhập)
const capShort = need => CAP_BLOCKS.filter(b => CAP.last[b[0]] && capOf(b[0]) < need).map(b => b[0]);
// Mở rộng: chèn dòng ngay TRƯỚC dòng cuối của mỗi vùng → mọi công thức tham chiếu cả vùng (ở mọi sheet) tự giãn theo;
// sau đó chép công thức của dòng mẫu (dòng ngay trên vùng chèn) xuống các dòng mới. Định dạng, ô mở khóa, danh sách chọn đi theo dòng trên.
// Dòng cuối bị đẩy xuống nên dữ liệu nhập ở đó được đưa về dòng cũ: STT = số dòng, đổi dòng là đổi mã phiếu của người đó.
async function ensureCap(need) {
  await loadCap(true);
  const target = capTarget(need), todo = CAP_BLOCKS.filter(b => CAP.last[b[0]] && capOf(b[0]) < target);
  if (!todo.length) return 0;
  if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on) || Object.keys(PHANS()).length > 0) throw new Error('Dữ liệu (hoặc một phần) đang chốt – mở chốt trước khi mở rộng sức chứa.');
  await Excel.run(async ctx => {
    const J = todo.map(([s, first]) => {
      const ws = ctx.workbook.worksheets.getItem(s), last = R(s), k = target - (last - first + 1);
      ws.protection.load('protected,options'); const ur = ws.getUsedRange(false); ur.load('columnIndex,columnCount');
      const loc = apiOk('ExcelApi', '1.9') ? ws.autoFilter : null; if (loc) loc.load('isDataFiltered');
      return { s, ws, first, last, k, ur, loc };
    });
    await ctx.sync();
    J.forEach(j => { j.opt = j.ws.protection.protected ? JSON.parse(JSON.stringify(j.ws.protection.options)) : null; if (j.opt) j.ws.protection.unprotect(''); });
    await ctx.sync();
    try {
      // đang lọc thì Excel chèn dòng không đủ chỗ quanh dòng ẩn → bỏ điều kiện lọc trước (nút lọc còn nguyên)
      J.forEach(j => { if (j.loc && j.loc.isDataFiltered) j.loc.clearCriteria(); j.nc = j.ur.columnIndex + j.ur.columnCount; j.goc = j.ws.getRange(`A${j.last}:${colLetter(j.nc - 1)}${j.last}`); j.goc.load('formulasR1C1'); });
      await ctx.sync();
      J.forEach(j => { j.goc = j.goc.formulasR1C1[0].slice(); });
      // chèn TRƯỚC dòng cuối của mọi vùng trong cùng một lần, rồi mới chép công thức (giữ khớp 02 ↔ 02B dòng+1)
      J.forEach(j => j.ws.getRange(`${j.last}:${j.last + j.k - 1}`).insert(Excel.InsertShiftDirection.down));
      await ctx.sync();
      J.forEach(j => { j.tpl = j.ws.getRange(`A${j.last - 1}:${colLetter(j.nc - 1)}${j.last - 1}`); j.tpl.load('formulasR1C1,numberFormat'); j.cuoi = j.ws.getRange(`A${j.last + j.k}:${colLetter(j.nc - 1)}${j.last + j.k}`); j.cuoi.load('formulasR1C1'); });
      await ctx.sync();
      const hong = J.filter(j => j.goc.some((v, c) => !String(v).startsWith('=') && v !== j.cuoi.formulasR1C1[0][c])).map(j => j.s);
      if (hong.length) throw new Error(`Dòng cuối của ${hong.join(', ')} không nằm đúng chỗ sau khi chèn. Hãy đóng file KHÔNG LƯU, mở lại, bỏ lọc và ẩn dòng rồi thử lại.`);
      J.forEach(j => j.tpl.formulasR1C1[0].forEach((f, c) => {
        if (!String(f).startsWith('=')) return;
        const col = colLetter(c), r = j.ws.getRange(`${col}${j.last}:${col}${j.last + j.k - 1}`), cot = v => Array.from({ length: j.k }, () => [v]);
        const chu = j.tpl.numberFormat[0][c] === '@';              // ô định dạng chữ (mã HĐ-, BK- ở 04): ghi thẳng thì Excel lưu công thức thành chữ
        if (chu) r.numberFormat = cot('General');
        r.formulasR1C1 = cot(f);
        if (chu) r.numberFormat = cot('@');
      }));
      J.forEach(j => j.cuoi.formulasR1C1[0].forEach((v, c) => {
        if (v === '' || String(j.tpl.formulasR1C1[0][c]).startsWith('=')) return;      // chỉ cột nhập liệu
        const col = colLetter(c), cu = j.ws.getRange(col + (j.last + j.k));
        j.ws.getRange(col + j.last).copyFrom(cu, 'Values');                             // chép giá trị: giữ số 0 đầu của CCCD, SĐT
        cu.clear('Contents');
      }));
      await ctx.sync();
    } finally {
      J.forEach(j => { if (j.opt) j.ws.protection.protect(j.opt); });   // luôn bảo vệ lại, kể cả khi lỗi giữa chừng
      await ctx.sync();
    }
  });
  await loadCap(true);
  await logNK(todo.map(b => b[0]).join(', '),`Mở rộng sức chứa lên ${target} dòng (danh sách ${need} cổ đông)`, 'Tự động theo danh sách cổ đông');
  return target;
}
// Gọi khi mở Tổng quan / Danh sách cổ đông / Check-in: danh sách đông hơn sức chứa → tự mở rộng (chỉ thêm dòng, không đổi dữ liệu)
async function capCheck() {
  try {
    await loadCap();
    const sh = capShort(CAP.n); if (!sh.length) return false;
    if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on) || Object.keys(PHANS()).length > 0) { msg(`Danh sách có ${CAP.n} cổ đông nhưng ${sh.join(', ')} chỉ chứa ${Math.min(...sh.map(capOf))} dòng – mở chốt để add-in mở rộng.`, 'warn'); return false; }
    msg(`Đang mở rộng ${sh.length} sheet cho ${CAP.n} cổ đông…`, 'info');
    const t = await ensureCap(CAP.n);
    msg(`Đã mở rộng sức chứa các sheet lên ${t} dòng (danh sách ${CAP.n} cổ đông; trước đó ${sh.join(', ')} không đủ chỗ). Nhớ Lưu file (Ctrl+S).`, 'ok');
    return true;
  } catch (e) { console.warn('capCheck', e); msg('Chưa mở rộng được sức chứa: ' + e.message, 'warn'); return false; }
}
// ---- Kỳ này có bầu cử? (01_THONG_TIN!B15) – quyết định hiện/ẩn các màn bầu cử ----
const BAU_OPTS = ['Có – bầu HĐQT và BKS', 'Chỉ bầu HĐQT', 'Chỉ bầu BKS', 'Không bầu cử'];
const bauMode = v => { v = String(v == null ? '' : v); return v.startsWith('Không') ? 'none' : v.startsWith('Chỉ bầu HĐQT') ? 'hdqt' : v.startsWith('Chỉ bầu BKS') ? 'bks' : 'both'; };
const BAU_PAGES = ['ungvien', 'phieu', 'kiemphieu', 'ketqua', 'bienban'];
const pageOn = id => !(S.bau === 'none' && BAU_PAGES.includes(id));
const bauHas = g => !S.bau || S.bau === 'both' || S.bau === g;          // g: 'hdqt' | 'bks'
async function loadState() {
  await brKhoa();
  try { await loadCap(); } catch (e) { console.warn('loadCap', e); }
  const r = await read({ st: [SH.TT, 'B45'], a2: [SH.TT, 'A2'], ten: [SH.TT, 'B4'], bau: [SH.TT, 'A15:B15'] });
  S.bau = String(r.bau[0][0]).startsWith('Kỳ này có bầu') ? bauMode(r.bau[0][1]) : 'both';
  S.locked = r.st[0][0] === 'ĐÃ CHỐT';
  ribbonBau();
  const b = $('lockBadge'); b.hidden = false;
  const ky = typeof KY === 'function' ? KY() : null, kh = typeof KHOA === 'function' ? KHOA() : null;
  b.className = 'chip ' + (S.locked ? 'err' : 'ok');
  b.textContent = (ky && ky.ma ? 'Kỳ ' + ky.ma + ' · ' : '') + (S.locked ? 'ĐÃ CHỐT' : ky && ky.trangThai === 'CHO_KY_MOI' ? 'Chờ tạo kỳ mới' : Object.keys(PHANS()).length > 0 ? 'Đã chốt một phần' : 'Đang nhập') + (kh && kh.on ? ' 🔒' : '');
  const bl = typeof sget === 'function' ? sget('dhd_banluu') : null;
  if (bl) { b.className = 'chip warn'; b.textContent = '💾 BẢN LƯU ' + (bl.ky || '') + (bl.phienBan ? ' v' + bl.phienBan : ''); }
  b.title = r.a2[0][0];
  S.company = r.ten[0][0];
}
function requireUser() {
  if (S.user.trim()) return true;
  msg('Nhập tên "Người thao tác" trước khi ghi (nút 👤 trên thanh tiêu đề).', 'err');
  openUserBar(); return false;
}
// Người thao tác + cỡ chữ + theo sheet: gom vào nút 👤 trên thanh tiêu đề; chỉ tự mở khi chưa có tên
function setUserUI() {
  const n = S.user.trim(), w = n.split(/\s+/);
  $('userName').textContent = n ? (w.length > 1 ? w[w.length - 1] : n) : 'Nhập tên';
  $('userBtn').classList.toggle('need', !n);
  $('userBtn').title = n ? `Người thao tác: ${n} – bấm để đổi tên, cỡ chữ, theo sheet` : 'Chưa nhập người thao tác – bấm để nhập';
}
function openUserBar(on = true) {
  $('userBar').hidden = !on;
  if (on) setTimeout(() => { $('user').focus(); $('user').select(); }, 0);
}
function requireUnlocked() {
  const pk = phanMan(S.page); if (pk && !S.locked) { msg(phanBao(pk), 'err'); return false; }
  if (!S.locked) return true;
  msg('Kết quả ĐÃ CHỐT (01_THONG_TIN!B45) – không được sửa dữ liệu. Muốn sửa: vào "Chốt & nhật ký" → Mở chốt.', 'err');
  return false;
}

// ---------------- điều hướng ----------------
const PAGES = {};
const MENU = [
  ['Chuẩn bị', ['home', 'setup', 'codong', 'ungvien', 'inan']],
  ['Ngày Đại hội', ['checkin', 'thamdu', 'phieu']],
  ['Bầu cử', ['kiemphieu', 'ketqua']],
  ['Biểu quyết tờ trình', ['totrinh', 'kpbq']],
  ['Kết thúc', ['kiemsoat', 'bienban', 'word', 'chot', 'ky', 'luutru']]
];
function page(id, def) { PAGES[id] = def; }
function buildMenu() {
  S.bauVe = S.bau;                              // menu đang vẽ theo lựa chọn bầu cử nào (xem refresh)
  $('menu').innerHTML = MENU.map(([g, ids]) => { const L = ids.filter(id => PAGES[id] && pageOn(id)); return L.length ? `<h4>${esc(g)}</h4>` +
    L.map(id => `<a data-p="${id}" class="${id === S.page ? 'on' : ''}">${esc(PAGES[id].title)}</a>`).join('') : ''; }).join('') +
    (S.bau === 'none' ? '<div class="small muted" style="padding:6px 8px">Kỳ này không bầu cử – các màn bầu cử đã ẩn (đổi ở Thiết lập đại hội, B15).</div>' : '');
  if (WIN) $('menu').insertAdjacentHTML('afterbegin', `<div class="brand">DHD Election Control<small>Kiểm soát Đại hội đồng cổ đông</small></div>`);
  $('menu').querySelectorAll('a').forEach(a => a.onclick = () => { if (!WIN) $('menu').hidden = true; show(a.dataset.p); });
}
// Thứ tự các bước (theo menu) để đi Trước/Sau; lịch sử để Quay lại
const ORDER = () => MENU.flatMap(([, ids]) => ids).filter(id => PAGES[id] && pageOn(id));
// bước còn hiện gần nhất phía sau một bước đã ẩn
const buocKe = id => { const L = MENU.flatMap(([, ids]) => ids); return L.slice(L.indexOf(id) + 1).find(x => PAGES[x] && pageOn(x)) || 'home'; };
const groupOf = id => (MENU.find(([, ids]) => ids.includes(id)) || [''])[0];
const HIST = [];
function back() {
  while (HIST.length && !pageOn(HIST[HIST.length - 1][0])) HIST.pop();      // vừa đổi sang kỳ không bầu cử
  if (!HIST.length) return;
  const [id, arg] = HIST.pop(); show(id, arg, true);
}
function buildNav() {
  const o = ORDER(), i = o.indexOf(S.page);
  const prev = i > 0 ? o[i - 1] : null, next = i >= 0 && i < o.length - 1 ? o[i + 1] : null;
  const lbl = id => esc(PAGES[id].title);
  $('backBtn').disabled = !HIST.length;
  $('backBtn').title = HIST.length ? `Quay lại: ${PAGES[HIST[HIST.length - 1][0]].title} (Alt+←)` : 'Chưa có màn hình trước';
  $('homeBtn').disabled = S.page === 'home';
  // v1.17: bỏ dải "Bước x/n" phía trên để dành chỗ cho danh sách – thông tin bước nằm ở tiêu đề (rê chuột) và nút giữa cuối trang
  const step = `${groupOf(S.page)} · Bước ${i + 1}/${o.length}`;
  $('crumb').innerHTML = '';
  $('ttl').title = `${PAGES[S.page].title} – ${step}`;
  // v1.18: thanh bước cố định ở chân trang – luôn hiện, gọn 1 dòng; thanh mảnh phía trên cho biết tiến độ quy trình
  $('pager').innerHTML =
    `<i class="pgbar" style="width:${o.length ? ((i + 1) / o.length * 100).toFixed(1) : 0}%"></i>` +
    (prev ? `<button class="pgb" data-go="${prev}" title="Bước trước: ${lbl(prev)} (Alt+PageUp)">‹ <span>${lbl(prev)}</span></button>` : '<span></span>') +
    `<button class="pgc" data-menu="1" title="${esc(step)} – bấm để mở danh sách chức năng"><span class="g">${esc(groupOf(S.page))}</span><b>${i + 1}/${o.length}</b></button>` +
    (next ? `<button class="pgb nx" data-go="${next}" title="Bước sau: ${lbl(next)} (Alt+PageDown)"><span>${lbl(next)}</span> ›</button>` : '<span></span>');
  document.querySelectorAll('#pager [data-go]').forEach(b => b.onclick = () => b.dataset.go && show(b.dataset.go));
  $('pager').querySelector('[data-menu]').onclick = e => { e.stopPropagation(); $('menu').hidden = false; window.scrollTo(0, 0); };
}
async function show(id, arg, isBack) {
  if (!PAGES[id]) id = 'home';
  if (!isBack && S.page && (S.page !== id || arg !== S.arg)) {
    HIST.push([S.page, S.arg]); if (HIST.length > 30) HIST.shift();
  }
  if (typeof camTat === 'function') camTat();   // rời màn Check-in: tắt camera ngay, không đợi lượt quét đang xử lý
  const v = $('view'); v.innerHTML = ''; msg('');
  if (WIN) { try { await brPull(); } catch (e) { fail(e); } }
  try { await loadState(); } catch (e) { fail(e); }
  let boQua = '';
  if (!pageOn(id)) { boQua = PAGES[id].title; id = buocKe(id); arg = undefined; }   // kỳ không bầu cử: bỏ qua, đi thẳng tới bước kế
  S.page = id; S.arg = arg; S.pageObj = PAGES[id];
  $('ttl').textContent = PAGES[id].title;
  $('menu').hidden = !WIN;                 // cửa sổ lớn: menu luôn hiện bên trái
  buildMenu(); buildNav();
  if (boQua) msg(`Kỳ này không bầu cử – đã bỏ qua bước "${boQua}".`, 'info');
  try { await PAGES[id].mount(v, arg); } catch (e) { fail(e); }
  window.scrollTo(0, 0);
  syncSheet();
}

// ---------- Cỡ chữ (phóng to/thu nhỏ toàn bộ khung) ----------
const ZOOMS = [0.9, 1, 1.1, 1.2, 1.35, 1.5, 1.7];
function lsGet(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
function applyZoom(z) {
  z = Math.min(ZOOMS[ZOOMS.length - 1], Math.max(ZOOMS[0], +z || 1));
  document.body.style.zoom = z; lsSet('dhd_zoom', z);
  if ($('zVal')) $('zVal').textContent = Math.round(z * 100) + '%';
}
function stepZoom(d) {
  const cur = +lsGet('dhd_zoom', 1); let i = ZOOMS.findIndex(x => x >= cur - 0.001); if (i < 0) i = 1;
  applyZoom(ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, i + d))]);
}

// ---------- Tự chuyển sang sheet tương ứng với màn hình ----------
const PAGE_SHEET = {
  home: () => SH.DB, setup: () => SH.TT, codong: () => SH.CD, ungvien: () => SH.UV, checkin: () => SH.CI, thamdu: () => SH.BC,
  phieu: () => SH.DK, kiemphieu: p => (typeof KP_MODES !== 'undefined' && KP_MODES[p.mode] ? KP_MODES[p.mode].sheet : SH.KPH),
  ketqua: p => (p.g === 'bks' ? SH.KQB : SH.KQH), kiemsoat: () => SH.KS, bienban: () => SH.BBH, chot: () => SH.NK,
  totrinh: () => SH.TTR, kpbq: () => SH.KBQ, luutru: () => SH.LT
};
const autoSheetOn = () => lsGet('dhd_autosheet', '1') === '1';
async function syncSheet() {
  if (!autoSheetOn() || !S.page || !PAGE_SHEET[S.page]) return;
  const name = PAGE_SHEET[S.page](S.pageObj || {});
  if (!name) return;
  try {
    await Excel.run(async ctx => {
      const ws = ctx.workbook.worksheets.getItemOrNullObject(name); ws.load('isNullObject');
      const act = ctx.workbook.worksheets.getActiveWorksheet(); act.load('name');
      await ctx.sync();
      if (!ws.isNullObject && act.name !== name) { ws.activate(); await ctx.sync(); }
    });
  } catch (e) { console.warn('syncSheet', e); }   // không làm phiền người dùng nếu không chuyển được
}
async function refresh(quiet) {
  if (!S.pageObj) return;
  try {
    await loadState();
    if (S.bauVe !== S.bau) {                    // vừa đổi "Kỳ này có bầu cử" (cả khi chọn ngay trên sheet) → vẽ lại menu, thanh bước
      if (!pageOn(S.page)) return show(S.page, undefined, true);
      buildMenu(); buildNav();
    }
    if (S.pageObj.load) await S.pageObj.load(quiet);
  } catch (e) { if (!quiet) fail(e); }
}
let chgTimer = null;
function onSheetChanged() { clearTimeout(chgTimer); chgTimer = setTimeout(() => refresh(true), 600); if (!WIN) brNotifyChanged(); }

// Tạo nhanh các phần tử
function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
function selOpts(list, cur) {
  const has = list.includes(cur);
  return (has || cur === '' || cur == null ? '' : `<option selected>${esc(cur)}</option>`) +
    list.map(o => `<option${o === cur ? ' selected' : ''}>${esc(o)}</option>`).join('');
}

// ---------------- khởi động ----------------
Office.onReady(async () => {
  // mạng chậm: Office báo sẵn sàng khi các file phía sau còn đang tải, chạy sớm thì cửa sổ trắng
  if (document.readyState === 'loading') await new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true }));
  if (WIN) { try { await brInitWin(); } catch (e) { fail(e); } document.title = 'DHD Election Control – cửa sổ lớn'; }
  $('winBtn').title = WIN ? 'Đóng cửa sổ lớn (quay về taskpane)' : 'Mở cửa sổ lớn – giao diện dạng phần mềm';
  $('winBtn').textContent = WIN ? '✕' : '⧉';
  $('winBtn').onclick = () => WIN ? brCloseWin() : brOpenWin();
  try { S.user = localStorage.getItem('dhd_user') || ''; } catch (e) { }
  $('user').value = S.user;
  $('user').oninput = () => { S.user = $('user').value; try { localStorage.setItem('dhd_user', S.user); } catch (e) { } setUserUI(); };
  $('user').onkeydown = e => { if (e.key === 'Enter' && S.user.trim()) { e.preventDefault(); openUserBar(false); } };
  $('userOk').onclick = () => { if (!S.user.trim()) return msg('Nhập tên người thao tác.', 'err'); openUserBar(false); };
  $('userBtn').onclick = e => { e.stopPropagation(); openUserBar($('userBar').hidden); };
  setUserUI(); if (!S.user.trim()) openUserBar();
  $('menuBtn').onclick = e => { e.stopPropagation(); $('menu').hidden = !$('menu').hidden; };
  $('backBtn').onclick = back;
  $('homeBtn').onclick = () => show('home');
  // bấm ra ngoài thì đóng menu
  document.addEventListener('click', e => { if (!WIN && !$('menu').hidden && !$('menu').contains(e.target)) $('menu').hidden = true; });
  // phím tắt: Alt+← quay lại, Alt+Home trang chủ, Alt+PageUp/PageDown bước trước/sau, Esc đóng menu
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { $('menu').hidden = true; return; }
    if (!e.altKey) return;
    const o = ORDER(), i = o.indexOf(S.page);
    if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
    else if (e.key === 'Home') { e.preventDefault(); show('home'); }
    else if (e.key === 'PageUp' && i > 0) { e.preventDefault(); show(o[i - 1]); }
    else if (e.key === 'PageDown' && i >= 0 && i < o.length - 1) { e.preventDefault(); show(o[i + 1]); }
  });
  $('reloadBtn').onclick = () => refresh(false).then(() => msg('Đã tải lại dữ liệu.', 'info'));
  applyZoom(lsGet('dhd_zoom', 1));
  $('zIn').onclick = () => stepZoom(1); $('zOut').onclick = () => stepZoom(-1);
  $('autoSh').checked = autoSheetOn();
  $('autoSh').onchange = () => { lsSet('dhd_autosheet', $('autoSh').checked ? '1' : '0'); if ($('autoSh').checked) syncSheet(); };
  theRibbon().catch(e => console.warn('theRibbon', e));
  if (!WIN) await pbKiemTra();   // có bản mới thì cập nhật xong mới được đọc/ghi sheet
  if (!WIN) try {
    await Excel.run(async ctx => {
      for (const s of WATCH) { try { ctx.workbook.worksheets.getItem(s).onChanged.add(onSheetChanged); } catch (e) { } }
      await ctx.sync();
    });
  } catch (e) { console.warn('Không gắn được sự kiện thay đổi sheet', e); }
  S.ready = true;
  const p = new URLSearchParams(location.search).get('p');
  show(S.goPage ? S.goPage[0] : (p || 'home'), S.goPage ? S.goPage[1] : undefined);
  if (!WIN) nkTheoDoi().catch(e => console.warn('nkTheoDoi', e));
  if (!WIN) nqTuNhan().catch(e => console.warn('nqTuNhan', e));
});

// ---------- Nút trên ribbon (v1.15): manifest dùng "shared runtime" – nút gọi hàm trong chính khung này ----------
// go_<tên> → mở khung (nếu đang ẩn) rồi chuyển tới màn tương ứng. Manifest cũ (không shared runtime) thì đoạn này không chạy.
const RIBBON_GO = {
  go_home: ['home'], go_setup: ['setup'], go_codong: ['codong'], go_checkin: ['checkin'], go_thamdu: ['thamdu'],
  go_kph: ['kiemphieu', 'hdqt'], go_kpb: ['kiemphieu', 'bks'], go_ketqua: ['ketqua'],
  go_totrinh: ['totrinh'], go_kpbq: ['kpbq'], go_kiemsoat: ['kiemsoat'], go_word: ['word'], go_chot: ['chot']
};
if (!WIN) try {
  if (typeof Office !== 'undefined' && Office.actions && Office.actions.associate) {
    Object.keys(RIBBON_GO).forEach(fn => Office.actions.associate(fn, async ev => {
      try { if (Office.addin && Office.addin.showAsTaskpane) await Office.addin.showAsTaskpane(); } catch (e) { console.warn('showAsTaskpane', e); }
      const [pg, arg] = RIBBON_GO[fn];
      try { if (S.ready) await show(pg, arg); else S.goPage = [pg, arg]; } catch (e) { console.warn('ribbon', e); }
      if (ev && ev.completed) ev.completed();
    }));
  }
} catch (e) { console.warn('Office.actions', e); }

// ---------- Thẻ ĐHĐCĐ chỉ hiện ở file đại hội (v1.33) ----------
// Thẻ khai trong manifest hiện ở MỌI file đang mở nên đã ẩn (OverriddenByRibbonApi). Ở đây tạo thẻ riêng cho file có 01_THONG_TIN.
// Excel cũ không có RibbonApi 1.2 thì vẫn dùng thẻ trong manifest như trước.
const RIBBON_THE = [
  ['Đại hội', [['home', 'Bảng điều khiển', 'Mở khung add-in: tổng quan và toàn bộ chức năng'], ['setup', 'Thiết lập', 'Thông tin đại hội, kỳ này có bầu cử, quy tắc phiếu'], ['codong', 'Cổ đông', 'Danh sách cổ đông: ĐKSH, SĐT, lưu ký'], ['checkin', 'Check-in', 'Check-in và ủy quyền dự họp'], ['thamdu', 'Tham dự', 'Báo cáo tình hình cổ đông tham dự']]],
  ['Bầu cử', [['kph', 'Phiếu HĐQT', 'Nhập phiếu bầu Hội đồng quản trị'], ['kpb', 'Phiếu BKS', 'Nhập phiếu bầu Ban kiểm soát'], ['ketqua', 'Kết quả', 'Kết quả bầu cử và bầu lại']]],
  ['Tờ trình', [['totrinh', 'Tờ trình', 'Danh sách tờ trình, cách tính, kết quả biểu quyết'], ['kpbq', 'Biểu quyết', 'Nhập phiếu biểu quyết tờ trình']]],
  ['Kết thúc', [['kiemsoat', 'Kiểm soát', 'Đối chiếu điều kiện, phiếu bầu, tờ trình'], ['word', 'Biên bản', 'Xuất biên bản ra Word'], ['chot', 'Chốt', 'Chốt kết quả và nhật ký thao tác']]]
];
async function theRibbon() {
  if (WIN || !Office.context.requirements.isSetSupported('RibbonApi', '1.2')) return;
  if (!await Excel.run(async ctx => { const s = ctx.workbook.worksheets.getItemOrNullObject(SH.TT); await ctx.sync(); return !s.isNullObject; })) return;
  // thẻ chỉ có khi add-in chạy cùng file, nên file đại hội luôn tự mở khung (ghi vào file ở lần Lưu tới)
  if (!sget('Office.AutoShowTaskpaneWithDocument')) await sset({ 'Office.AutoShowTaskpaneWithDocument': true });
  const goc = location.href.replace(/[^/]*$/, '').replace(/[?#].*$/, ''), hinh = k => [16, 32, 80].map(size => ({ size, sourceLocation: `${goc}${k === 'checkin' ? 'icon' : k}-${size}.png` }));
  try {
    await Office.ribbon.requestCreateControls({
      actions: Object.keys(RIBBON_GO).map(id => ({ id, type: 'ExecuteFunction', functionName: id })),
      tabs: [{ id: 'DHD.The', label: 'ĐHĐCĐ', visible: true, groups: RIBBON_THE.map(([label, nut], i) => ({
        id: 'DHD.TheG' + (i + 1), label, icon: hinh('home'),
        controls: nut.map(([k, ten, y]) => ({ type: 'Button', id: 'DHD.The_' + k, actionId: 'go_' + k, enabled: true, label: ten, superTip: { title: ten, description: y }, icon: hinh(k) }))
      })) }]
    });
  } catch (e) { console.warn('theRibbon', e); }      // khung vừa nạp lại (F5, cập nhật): thẻ đã có sẵn, Excel không cho tạo lần hai
  await Office.ribbon.requestUpdate({ tabs: [{ id: 'DHD.The', visible: true }] });
  RB.co = true; ribbonBau();
}
// Kỳ không bầu cử (hoặc chỉ bầu một nhóm): làm mờ nút bầu cử tương ứng trên thẻ ĐHĐCĐ
const RB = { co: false, bau: '' };
function ribbonBau() {
  if (WIN || !RB.co || !S.bau || RB.bau === S.bau) return;
  RB.bau = S.bau;
  const mo = { kph: bauHas('hdqt'), kpb: bauHas('bks'), ketqua: S.bau !== 'none' };
  Office.ribbon.requestUpdate({ tabs: [{ id: 'DHD.The', groups: [{ id: 'DHD.TheG2', controls: Object.keys(mo).map(k => ({ id: 'DHD.The_' + k, enabled: mo[k] })) }] }] })
    .catch(e => { RB.bau = ''; console.warn('ribbonBau', e); });
}

// ===== Bảng danh sách sắp xếp được (v1.14) – dùng ở Check-in, Kiểm phiếu, Kiểm phiếu biểu quyết =====
// o = { id, cols: [{k, label, n (số), html(row) }], rows, key: row => khóa, def: [k, 1|-1], onRow(row), check: Set | null, onCheck(), limit }
const SORT_ST = {};
// khóa sắp xếp theo TÊN kiểu Việt Nam: tên (chữ cuối) → họ đệm; tổ chức (Công ty, Quỹ, Ngân hàng…) xếp theo cả tên
const tenKey = s => { const t = String(s || '').trim().replace(/\s+/g, ' '); if (!t || /^(công ty|cty|ctcp|tổng công ty|quỹ|ngân hàng|tập đoàn|hợp tác xã|doanh nghiệp|chi nhánh)/i.test(t)) return t; const p = t.split(' '); return p.length > 1 ? p[p.length - 1] + ' ' + p.slice(0, -1).join(' ') : t; };
function sortState(id, def) {
  if (!SORT_ST[id]) { try { SORT_ST[id] = JSON.parse(localStorage.getItem('dhd_sort_' + id)) || def; } catch (e) { SORT_ST[id] = def; } }
  return SORT_ST[id];
}
function sortRows(rows, cols, st) {
  const c = cols.find(x => x.k === st[0]) || cols[0], d = st[1] || 1;
  const val = r => { const v = typeof c.sv === 'function' ? c.sv(r) : r[c.k]; return v == null ? '' : v; };
  return rows.slice().sort((a, b) => {
    const x = val(a), y = val(b);
    if (x === '' && y !== '') return 1; if (y === '' && x !== '') return -1;   // ô trống luôn ở cuối
    if (c.n || (typeof x === 'number' && typeof y === 'number')) return (num(x) - num(y)) * d;
    return String(x).localeCompare(String(y), 'vi', { numeric: true, sensitivity: 'base' }) * d;
  });
}
function sortTable(host, o) {
  const st = sortState(o.id, o.def || [o.cols[0].k, 1]);
  const all = sortRows(o.rows, o.cols, st), lim = o.shown || o.limit || 300, L = all.slice(0, lim);
  const ck = o.check, allOn = ck && L.length && L.every(r => ck.has(o.key(r)));
  host.innerHTML = `<div class="stwrap"><table class="t st"><thead><tr>${ck ? `<th class="ckc"><input type="checkbox" data-all ${allOn ? 'checked' : ''} title="Chọn tất cả dòng đang hiện"></th>` : ''}` +
    o.cols.map(c => `<th data-k="${c.k}" class="${c.n ? 'n ' : ''}srt${st[0] === c.k ? ' on' : ''}" title="Bấm để sắp xếp">${esc(c.label)}${st[0] === c.k ? (st[1] > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') +
    `</tr></thead><tbody>${L.map(r => { const k = o.key(r); return `<tr class="click${ck && ck.has(k) ? ' sel' : ''}${o.rowCls ? ' ' + o.rowCls(r) : ''}" data-key="${esc(k)}">${ck ? `<td class="ckc"><input type="checkbox" data-ck="${esc(k)}" ${ck.has(k) ? 'checked' : ''}></td>` : ''}` +
      o.cols.map(c => `<td${c.n ? ' class="n"' : ''}>${c.html ? c.html(r) : esc(r[c.k] == null ? '' : r[c.k])}</td>`).join('') + '</tr>'; }).join('')}</tbody></table></div>` +
    `<div class="small muted row" style="margin-top:2px"><span>${all.length > lim ? `Hiện ${lim} / ${all.length} dòng` : `${all.length} dòng`}${ck && ck.size ? ` · <b>đã chọn ${ck.size}</b>` : ''}</span>${all.length > lim ? '<button class="btn auto mini" data-more title="Cuộn xuống cuối danh sách cũng tự hiện thêm">Hiện thêm</button>' : ''}</div>`;
  const map = new Map(all.map(r => [String(o.key(r)), r]));
  host.querySelectorAll('th.srt').forEach(th => th.onclick = () => {
    const k = th.dataset.k; SORT_ST[o.id] = st[0] === k ? [k, -st[1]] : [k, 1];
    try { localStorage.setItem('dhd_sort_' + o.id, JSON.stringify(SORT_ST[o.id])); } catch (e) { }
    sortTable(host, o);
  });
  host.querySelectorAll('tbody tr').forEach(tr => tr.onclick = e => { if (e.target.closest('.ckc,[data-act]')) return; const r = map.get(tr.dataset.key); if (r && o.onRow) o.onRow(r); });
  if (ck) {
    const done = () => { sortTable(host, o); if (o.onCheck) o.onCheck(); };
    host.querySelectorAll('input[data-ck]').forEach(c => c.onchange = () => { const r = map.get(c.dataset.ck), k = o.key(r); if (c.checked) ck.add(k); else ck.delete(k); done(); });
    const a = host.querySelector('input[data-all]'); if (a) a.onchange = () => { L.forEach(r => a.checked ? ck.add(o.key(r)) : ck.delete(o.key(r))); done(); };
  }
  // v1.19: cuộn gần hết danh sách → tự hiện thêm 300 dòng (giữ nguyên vị trí cuộn); nút "Hiện thêm" còn để dự phòng
  const more = () => { const w0 = host.querySelector('.stwrap'), top = w0 ? w0.scrollTop : 0; o.shown = lim + 300; sortTable(host, o); const w1 = host.querySelector('.stwrap'); if (w1) w1.scrollTop = top; };
  const m = host.querySelector('[data-more]'); if (m) m.onclick = more;
  if (all.length > lim) {
    const w = host.querySelector('.stwrap'), sen = document.createElement('div'); sen.className = 'st-sen'; sen.style.height = '1px';
    w.appendChild(sen);
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting) && host.contains(sen)) { io.disconnect(); more(); } },
      { root: w.scrollHeight > w.clientHeight + 4 ? w : null, rootMargin: '0px 0px 240px 0px' });
    io.observe(sen);
  }
}