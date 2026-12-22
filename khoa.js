/* Khóa cứng dữ liệu kỳ đã chốt + thông tin kỳ đại hội (lưu trong file qua Office settings) */
'use strict';

// Sheet được khóa bằng mật khẩu khi chốt (00_HUONG_DAN không bảo vệ nên bỏ qua)
const LOCK_SHEETS = [SH.DB, SH.DL, SH.TT, SH.CD, SH.CI, SH.BC, SH.UV, SH.DK, SH.KPH, SH.KPB, SH.KQH, SH.KQB,
  SH.BL, SH.BLH, SH.BLB, SH.KS, SH.BBH, SH.BBB, SH.CB, SH.NK, SH.TTR, SH.KBQ];
// chỉ những sheet thật sự có trong file (15/16 chỉ có khi đã dùng biểu quyết tờ trình)
async function lockSheets() {
  return Excel.run(async ctx => {
    const o = LOCK_SHEETS.map(n => ctx.workbook.worksheets.getItemOrNullObject(n));
    o.forEach(x => x.load('name')); await ctx.sync();
    return LOCK_SHEETS.filter((n, i) => !o[i].isNullObject);
  });
}

// ---------- Office settings (đi theo file .xlsx) ----------
// Ở "cửa sổ lớn" (WIN) settings nằm ở taskpane – đọc từ bộ nhớ đệm BR.settings, ghi qua cầu nối
const sget = k => { if (WIN) return BR.settings[k] == null ? null : BR.settings[k]; try { return Office.context.document.settings.get(k); } catch (e) { return null; } };
function sset(obj) { // {key: value|null}
  if (WIN) { for (const k in obj) BR.settings[k] = obj[k]; return brCall({ op: 'sset', obj }); }
  return new Promise((res, rej) => {
    try {
      const st = Office.context.document.settings;
      for (const k in obj) obj[k] == null ? st.remove(k) : st.set(k, obj[k]);
      st.saveAsync(r => r.status === Office.AsyncResultStatus.Succeeded ? res() : rej(r.error));
    } catch (e) { rej(e); }
  });
}
const KY = () => sget('dhd_ky') || null;          // kỳ hiện tại + lịch sử
const KHOA = () => sget('dhd_khoa') || null;      // trạng thái khóa cứng
const docUrl = () => { if (WIN) return BR.url || ''; try { return Office.context.document.url || ''; } catch (e) { return ''; } };
const fileName = u => String(u || '').split(/[\\/]/).pop();

// ---------- dò ô không khóa (ô nhập liệu) ----------
function parseAddr(a) { // "'05_KP_HDQT'!B6:AM305" → {c1,r1}
  const m = /!?\$?([A-Z]+)\$?(\d+)(?::\$?([A-Z]+)\$?(\d+))?$/.exec(a.split('!').pop());
  return { c1: colIndex(m[1]), r1: +m[2] };
}
// ma trận locked (true/false) → danh sách vùng A1 gộp theo cột rồi theo dòng
function runsToRanges(props, c0, r0) {
  const out = [], open = {};
  const close = k => { const b = open[k]; out.push(b.r1 === b.r2 && b.c1 === b.c2 ? `${colLetter(b.c1)}${b.r1}` : `${colLetter(b.c1)}${b.r1}:${colLetter(b.c2)}${b.r2}`); delete open[k]; };
  props.forEach((row, i) => {
    const r = r0 + i, seen = {};
    let s = -1;
    for (let j = 0; j <= row.length; j++) {
      const un = j < row.length && row[j].format && row[j].format.protection && row[j].format.protection.locked === false;
      if (un && s < 0) s = j;
      if (!un && s >= 0) {
        const k = `${c0 + s}-${c0 + j - 1}`; seen[k] = 1;
        if (open[k] && open[k].r2 === r - 1) open[k].r2 = r; else { if (open[k]) close(k); open[k] = { c1: c0 + s, c2: c0 + j - 1, r1: r, r2: r }; }
        s = -1;
      }
    }
    for (const k in open) if (!seen[k]) close(k);
  });
  for (const k in open) close(k);
  return out;
}
async function scanUnlocked(names) {
  if (WIN) return brCall({ op: 'fn', name: 'scanUnlocked', args: [names] });     // hàng trăm nghìn ô: dò ngay ở taskpane, chỉ gửi kết quả sang
  if (!apiOk('ExcelApi', '1.9')) throw new Error('Excel này quá cũ (cần ExcelApi 1.9 – Microsoft 365 / Excel 2021 trở lên) để khóa cứng dữ liệu.');
  return Excel.run(async ctx => {
    const L = names.map(n => {
      const ws = ctx.workbook.worksheets.getItem(n), ur = ws.getUsedRange(false); // gồm cả ô trống có định dạng (ô nhập nền vàng)
      ur.load('address'); ws.protection.load('protected,options');
      return { n, ws, ur };
    });
    await ctx.sync();
    L.forEach(x => x.cp = x.ur.getCellProperties({ format: { protection: { locked: true } } }));
    await ctx.sync();
    const map = {}, opts = {};
    L.forEach(x => {
      const p = parseAddr(x.ur.address);
      map[x.n] = runsToRanges(x.cp.value, p.c1, p.r1);
      opts[x.n] = x.ws.protection.protected ? JSON.parse(JSON.stringify(x.ws.protection.options)) : null;
    });
    return { map, opts };
  });
}

// ---------- khóa / mở khóa ----------
async function hardLock(pw) {
  if (!pw) throw new Error('Chưa có mật khẩu khóa.');
  const names = await lockSheets();
  // luôn quét lại ô nhập: từ lần chốt trước có thể đã thêm sheet, mở rộng số dòng, thêm ô mới
  const s = await scanUnlocked(names), info = { map: s.map, opts: s.opts, sheets: names };
  // ghi bản đồ ô nhập trước – nếu khóa giữa chừng bị lỗi vẫn mở lại được
  await sset({ dhd_khoa: Object.assign({}, info, { on: false }) });
  try {
    await Excel.run(async ctx => {
      for (const n of names) {
        const ws = ctx.workbook.worksheets.getItem(n);
        ws.protection.unprotect();
        (info.map[n] || []).forEach(a => ws.getRange(a).format.protection.locked = true);
        ws.protection.protect(info.opts[n] || {}, pw);
      }
      await ctx.sync();
    });
  } catch (e) {                                    // hỏng giữa chừng → trả từng sheet về như trước khi khóa
    for (const n of names) for (const p of [pw, '']) try {
      await Excel.run(async ctx => {
        const ws = ctx.workbook.worksheets.getItem(n); ws.protection.unprotect(p); await ctx.sync();
        (info.map[n] || []).forEach(a => ws.getRange(a).format.protection.locked = false);
        if (info.opts[n]) ws.protection.protect(info.opts[n]);
        await ctx.sync();
      });
      break;
    } catch (x) { console.warn('hoàn tác khóa', n, x); }
    throw e;
  }
  await sset({ dhd_khoa: Object.assign({}, info, { on: true, luc: nowSerial(), boi: S.user }) });
}
// beforeProtect(ctx) chạy khi các sheet đang mở bảo vệ (để xóa / ghi dữ liệu)
async function hardUnlock(pw, beforeProtect) {
  const info = KHOA();
  if (!info || !info.on) { // chưa khóa cứng → chỉ chạy thao tác
    if (beforeProtect) await Excel.run(async ctx => { await beforeProtect(ctx); await ctx.sync(); });
    return;
  }
  // thử mật khẩu trên 1 sheet trước
  try {
    await Excel.run(async ctx => { ctx.workbook.worksheets.getItem(SH.TT).protection.unprotect(pw || ''); await ctx.sync(); });
  } catch (e) { throw new Error('Sai mật khẩu khóa kỳ.'); }
  const names = info.sheets || LOCK_SHEETS.filter(n => n in info.map);
  await Excel.run(async ctx => {
    for (const n of names) {
      const ws = ctx.workbook.worksheets.getItem(n);
      ws.protection.unprotect(pw);
      (info.map[n] || []).forEach(a => ws.getRange(a).format.protection.locked = false);
    }
    await ctx.sync();
    try { if (beforeProtect) { await beforeProtect(ctx); await ctx.sync(); } }
    finally {                                      // lỗi giữa chừng vẫn bảo vệ lại các sheet
      for (const n of names) if (info.opts[n]) ctx.workbook.worksheets.getItem(n).protection.protect(info.opts[n]);
      await ctx.sync();
    }
  });
  await sset({ dhd_khoa: Object.assign({}, info, { on: false }) });
}

// ---------- tóm tắt kỳ (lưu vào lịch sử) ----------
// ---------- bản sao file ----------
// Toàn bộ file .xlsx hiện tại (trạng thái đang mở) dạng Uint8Array
function getFileBytes() {
  return new Promise((res, rej) => {
    Office.context.document.getFileAsync(Office.FileType.Compressed, { sliceSize: 4194304 }, r => {
      if (r.status !== Office.AsyncResultStatus.Succeeded) return rej(r.error);
      const f = r.value, parts = [];
      const next = i => f.getSliceAsync(i, s => {
        if (s.status !== Office.AsyncResultStatus.Succeeded) { f.closeAsync(); return rej(s.error); }
        parts.push(s.value.data);
        if (i + 1 < f.sliceCount) return next(i + 1);
        f.closeAsync();
        const n = parts.reduce((a, p) => a + p.length, 0), out = new Uint8Array(n); let o = 0;
        parts.forEach(p => { out.set(p, o); o += p.length; });
        res(out);
      });
      next(0);
    });
  });
}
const tsName = (d = new Date()) => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`;
const kyName = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9-]+/g, '_').replace(/^_|_$/g, '');
// Tên bản sao: DHCD_<mã kỳ>_v<phiên bản>_<NHÃN>_<yyyymmdd_hhmm> + đuôi của file đang mở (.xlsm nếu có macro)
const duoiFile = () => (/\.(xlsm|xlsb)$/i.exec(fileName(docUrl())) || ['.xlsx'])[0].toLowerCase();
function tenBanSao(ma, ver, nhan) { return `DHCD_${kyName(ma) || 'KY'}_v${ver}_${nhan}_${tsName()}${duoiFile()}`; }
// Loại thật của file theo [Content_Types].xml trong gói zip: file có macro mà mang đuôi .xlsx thì Excel không mở được
async function duoiThat(b) {
  try {
    const v = new DataView(b.buffer, b.byteOffset, b.length); let e = b.length - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return null;
    let p = v.getUint32(e + 16, true);
    for (let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--) {
      const nl = v.getUint16(p + 28, true), ten = new TextDecoder().decode(b.subarray(p + 46, p + 46 + nl));
      if (ten === '[Content_Types].xml') {
        const o = v.getUint32(p + 42, true), d = o + 30 + v.getUint16(o + 26, true) + v.getUint16(o + 28, true), z = b.subarray(d, d + v.getUint32(p + 20, true));
        const t = v.getUint16(p + 10, true) === 0 ? new TextDecoder().decode(z) : await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
        return /macroEnabled/i.test(t) ? '.xlsm' : /sheet\.binary/i.test(t) ? '.xlsb' : '.xlsx';
      }
      p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    }
  } catch (e) { console.warn('duoiThat', e); }
  return null;
}
const MIME_X = { '.xlsm': 'application/vnd.ms-excel.sheet.macroEnabled.12', '.xlsb': 'application/vnd.ms-excel.sheet.binary.macroEnabled.12', '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' };

/* Tải bản sao file về máy (thư mục Downloads). Bản sao mang dấu "bản lưu" trong settings
   để khi mở ra add-in biết đây là bản lưu trữ, không cho khởi tạo kỳ mới trên đó. */
async function taiBanSao(name, info) {
  if (WIN) { const n = await brCall({ op: 'fn', name: 'taiBanSao', args: [name, info], user: S.user }); await brPull(); return n; }
  const k = KY() || {};
  await sset({ dhd_banluu: Object.assign({ ten: name, luc: nowSerial(), ky: k.ma || '', goc: fileName(docUrl()) }, info || {}) });
  let bytes;
  try { bytes = await getFileBytes(); } finally { await sset({ dhd_banluu: null }); }
  const dt = await duoiThat(bytes) || (/\.xls\w$/i.exec(name) || ['.xlsx'])[0]; name = name.replace(/\.xls\w$/i, '') + dt;
  saveBlob(new Blob([bytes], { type: MIME_X[dt] }), name);
  const ds = (k.banSao || []).concat([{ ten: name, luc: nowSerial(), boi: S.user || '', size: bytes.length }]).slice(-50);
  await sset({ dhd_ky: Object.assign({}, KY() || {}, { banSao: ds }) });
  return { n: bytes.length, ten: name, macro: dt !== '.xlsx' };
}

async function tomTatKy() {
  const r = await read({ tt: [SH.TT, 'B4:B18'], h: [SH.KQH, 'A6:K25'], b: [SH.KQB, 'A6:K25'] });
  const T = k => r.tt[k - 4][0];
  const tc = rows => rows.filter(v => v[2] !== '' && /^TRÚNG CỬ/i.test(String(v[9]))).sort((a, b) => num(a[6]) - num(b[6])).map(v => v[2]);
  let toTrinh = [];
  try {
    const ex = await sheetsExist([SH.TTR]);
    if (S.bau === 'none' || S.bau === 'bks') r.h = [];        // kỳ không bầu: không lấy ứng viên còn sót từ kỳ trước
    if (S.bau === 'none' || S.bau === 'hdqt') r.b = [];
    if (ex[SH.TTR]) toTrinh = (await read({ t: [SH.TTR, 'A6:R35'] })).t.filter(v => v[1] !== '').map(v => ({ so: v[0], nd: v[1], dy: v[8], kq: v[17] }));
  } catch (e) { }
  return {
    congTy: T(4), ngayDH: T(5), diaDiem: T(17), nhiemKy: T(18),
    cpDuHop: T(11), tyLe: T(12), soCD: T(13), trungCuHDQT: tc(r.h), trungCuBKS: tc(r.b), toTrinh
  };
}
