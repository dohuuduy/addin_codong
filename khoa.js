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
  if (WIN) { const nho = () => { for (const k in obj) BR.settings[k] = obj[k]; }; nho(); return brCall({ op: 'sset', obj }).then(r => { nho(); return r; }); }   // nhớ lại lần nữa: brKhoa() gửi trước có thể vừa trả về bản cũ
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
// ma trận ô nhập (true = không khóa) → danh sách vùng A1 gộp theo cột rồi theo dòng
function runsToRanges(props, c0, r0) {
  const out = [], open = {};
  const close = k => { const b = open[k]; out.push(b.r1 === b.r2 && b.c1 === b.c2 ? `${colLetter(b.c1)}${b.r1}` : `${colLetter(b.c1)}${b.r1}:${colLetter(b.c2)}${b.r2}`); delete open[k]; };
  props.forEach((row, i) => {
    const r = r0 + i, seen = {};
    let s = -1;
    for (let j = 0; j <= row.length; j++) {
      const un = j < row.length && row[j];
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
  // Hỏi "khóa hết / mở hết / lẫn lộn" cho cả vùng, lẫn lộn thì chia đôi hỏi tiếp, mọi sheet chung một lượt.
  // Đo trên Excel thật: 22 sheet ~3,5 giây; đọc từng ô (getCellProperties) mất ~13 giây cho MỘT sheet phiếu.
  return Excel.run(async ctx => {
    const L = names.map(n => {
      const ws = ctx.workbook.worksheets.getItem(n), ur = ws.getUsedRange(false); // gồm cả ô trống có định dạng (ô nhập nền vàng)
      ur.load('rowIndex,columnIndex,rowCount,columnCount'); ws.protection.load('protected,options');
      return { n, ws, ur };
    });
    await ctx.sync();
    L.forEach(x => { x.g = Array.from({ length: x.ur.rowCount }, () => Array(x.ur.columnCount).fill(false)); });
    let q = L.map(x => [x, 0, 0, x.ur.rowCount, x.ur.columnCount]);       // [sheet, dòng, cột, số dòng, số cột] tính từ góc vùng đã dùng
    while (q.length) {
      const o = q.map(([x, r, c, h, w]) => { const p = x.ws.getRangeByIndexes(x.ur.rowIndex + r, x.ur.columnIndex + c, h, w).format.protection; p.load('locked'); return p; });
      await ctx.sync();
      const tiep = [];
      q.forEach(([x, r, c, h, w], i) => {
        const k = o[i].locked;
        if (k === true) return;
        if (k === false) { for (let i = r; i < r + h; i++) x.g[i].fill(true, c, c + w); return; }
        if (w > 1) { const m = w >> 1; tiep.push([x, r, c, h, m], [x, r, c + m, h, w - m]); }
        else if (h > 1) { const m = h >> 1; tiep.push([x, r, c, m, w], [x, r + m, c, h - m, w]); }
        else throw new Error(`Không đọc được trạng thái khóa của một ô ở ${x.n}.`);
      });
      q = tiep;
    }
    const map = {}, opts = {};
    L.forEach(x => {
      map[x.n] = runsToRanges(x.g, x.ur.columnIndex, x.ur.rowIndex + 1);
      opts[x.n] = x.ws.protection.protected ? optSach(JSON.parse(JSON.stringify(x.ws.protection.options))) : null;
    });
    return { map, opts };
  });
}

// ---------- khóa / mở khóa ----------
// tùy chọn bảo vệ đọc từ Excel có kèm khóa "@odata.type" – bỏ đi trước khi đưa lại cho protect()
const optSach = o => o ? Object.fromEntries(Object.entries(o).filter(([k]) => !k.startsWith('@'))) : null;
const KHOA_OPT = { allowAutoFilter: true, allowFormatColumns: true, allowFormatRows: true };   // sheet vốn không bảo vệ mà phải khóa
// khóa mọi ô nhập của các sheet (pw rỗng = khóa không mật khẩu)
function khoaSheet(names, info, pw) {
  return Excel.run(async ctx => {
    for (const n of names) {
      const ws = ctx.workbook.worksheets.getItem(n);
      ws.protection.unprotect();
      (info.map[n] || []).forEach(a => ws.getRange(a).format.protection.locked = true);
      if (pw) ws.protection.protect(optSach(info.opts[n]) || KHOA_OPT, pw); else ws.protection.protect(optSach(info.opts[n]) || KHOA_OPT);
    }
    await ctx.sync();
  });
}
// trả từng sheet về như trước khi khóa (sheet thuộc phần đã chốt thì vẫn khóa, không mật khẩu)
async function traSheet(names, info, pw, bo) {      // bo: phần đang được mở (không tính là đang chốt)
  const hong = [];
  for (const n of names) {
    let ok = false;
    for (const p of [pw, ''].filter((x, i, a) => a.indexOf(x) === i)) try {
      await Excel.run(async ctx => {
        const ws = ctx.workbook.worksheets.getItem(n); if (p) ws.protection.unprotect(p); else ws.protection.unprotect(); await ctx.sync();
        const giu = Object.entries(PHANS()).some(([p, x]) => p !== bo && x.sheets.includes(n));
        if (!giu) (info.map[n] || []).forEach(a => ws.getRange(a).format.protection.locked = false);
        if (info.opts[n] || giu) ws.protection.protect(optSach(info.opts[n]) || KHOA_OPT);
        await ctx.sync();
      });
      ok = true; break;
    } catch (x) { console.warn('trả sheet', n, x); }
    if (!ok) hong.push(n);
  }
  return hong;
}
// Thử bỏ rồi đặt lại bảo vệ (không mật khẩu). Sheet nào người dùng tự đặt mật khẩu riêng thì khóa/mở sẽ hỏng giữa chừng → dừng ngay từ đầu
async function thuMo(names, opts) {
  const thu = ns => Excel.run(async ctx => {
    for (const n of ns) { const pr = ctx.workbook.worksheets.getItem(n).protection; pr.unprotect(); pr.protect(optSach(opts[n]) || KHOA_OPT); }
    await ctx.sync();
  });
  const ds = names.filter(n => opts[n]); if (!ds.length) return;
  try { return await thu(ds); } catch (e) { console.warn('thuMo', e); }
  const hong = []; for (const n of ds) try { await thu([n]); } catch (e) { hong.push(n); }
  if (hong.length) throw new Error(`Sheet ${hong.join(', ')} đang có mật khẩu bảo vệ riêng. Vào sheet đó, bấm Review → Unprotect Sheet để gỡ mật khẩu rồi làm lại.`);
}
// Dò ô nhập của mọi sheet, chưa đổi gì. Phần đã chốt: ô nhập đang bị khóa nên lấy theo bản đồ ghi lúc chốt phần đó
async function quetKhoa() {
  await brKhoa();
  const names = await lockSheets(), s = await scanUnlocked(names); await thuMo(names, s.opts);
  for (const x of Object.values(PHANS())) x.sheets.forEach(n => { if (names.includes(n)) { s.map[n] = x.map[n]; s.opts[n] = x.opts[n]; } });
  return { map: s.map, opts: s.opts, sheets: names };
}
// q: kết quả quetKhoa() vừa dò (dò lại mỗi lần chốt: từ lần trước có thể đã thêm sheet, mở rộng số dòng, thêm ô)
async function hardLock(pw, q) {
  if (!pw) throw new Error('Chưa có mật khẩu khóa.');
  await brKhoa(); if (khoaDo()) throw new Error(KHOA_DO);
  const info = q || await quetKhoa(), names = info.sheets, phanCu = sget('dhd_phan') || null, dang = Object.assign({}, info, { on: false, dang: Date.now() });
  // ghi bản đồ ô nhập + dấu "đang khóa dở" trước: bị ngắt ở bất cứ đâu vẫn còn bản đồ để trả ô về (phucHoiKhoa)
  await sset({ dhd_khoa: dang });
  try {
    await khoaSheet(names, info, pw);
    await sset({ dhd_khoa: Object.assign({}, info, { on: true, luc: nowSerial(), boi: S.user }), dhd_phan: null });   // bản đồ chung đã gồm mọi phần
  } catch (e) {
    await sset({ dhd_khoa: Object.assign({}, dang, { dang: 1 }), dhd_phan: phanCu }).catch(() => { });      // 1 = đã dừng hẳn, phục hồi được ngay
    const hong = await traSheet(names, info, pw);
    if (hong.length) throw new Error(`${e.message || e} – chưa trả lại được ${hong.join(', ')}. Bấm Phục hồi với mật khẩu vừa đặt.`);
    await sset({ dhd_khoa: null }).catch(() => { });
    throw e;
  }
}
// Lần chốt trước bị ngắt giữa chừng (đóng cửa sổ, Excel treo): một số sheet có thể đã mang mật khẩu
// (bản trước 1.32 không ghi dấu: B45 = ĐÃ CHỐT mà bản đồ còn on: false cũng là khóa dở)
const khoaDo = () => { const k = KHOA(); return !!k && !k.on && !!k.map && (!!k.dang || !!S.locked); };
// Dấu còn mới: có thể cửa sổ kia đang khóa dở tay → chờ, đừng phục hồi chồng lên. Trả về số giây còn phải chờ
const khoaCho = () => khoaDo() ? Math.max(0, Math.ceil(90 - (Date.now() - (KHOA().dang || 0)) / 1000)) : 0;
const KHOA_DO = 'Lần chốt trước bị dừng giữa chừng – vào "Chốt & nhật ký", nhập mật khẩu đã đặt khi đó và bấm Phục hồi.';
async function phucHoiKhoa(pw) {
  await brKhoa(); if (!KHOA()) return;
  const info = KHOA(), hong = await traSheet(info.sheets || LOCK_SHEETS.filter(n => n in info.map), info, pw);
  if (hong.length) throw new Error(`Chưa mở được ${hong.length} sheet (${hong.slice(0, 3).join(', ')}${hong.length > 3 ? '…' : ''}) – kiểm tra lại mật khẩu đã gõ ở lần chốt bị dừng.`);
  await sset({ dhd_khoa: null });
}

// ---------- chốt từng phần ----------
// Khóa ô nhập của một phần, KHÔNG mật khẩu: chặn sửa nhầm trong lúc đại hội còn diễn ra. Mật khẩu chỉ đặt khi chốt toàn kỳ.
const PHAN = {
  td: { ten: 'Tham dự', sheets: [SH.CD, SH.CI, SH.BC, SH.DK], man: ['checkin', 'codong', 'thamdu'] },
  tt: { ten: 'Biểu quyết tờ trình', sheets: [SH.TTR, SH.KBQ], man: ['totrinh', 'kpbq'] },
  bc: { ten: 'Bầu cử', sheets: [SH.UV, SH.KPH, SH.KPB, SH.BL, SH.BLH, SH.BLB], man: ['ungvien', 'phieu', 'kiemphieu', 'ketqua'] }
};
// {td: {on, map, opts, sheets, luc, boi}, …}. Có mặt ở đây = coi là đã chốt, kể cả khi bị ngắt lúc đang khóa (on: false):
// bản đồ ô nhập được dò TRƯỚC khi khóa nên luôn đúng, chỉ xóa đi sau khi đã trả ô về xong
const PHANS = () => sget('dhd_phan') || {};
const phanChot = p => !!PHANS()[p];
const phanBao = p => `Phần "${PHAN[p].ten}" đã chốt – không được sửa. Muốn sửa: vào "Chốt & nhật ký" → Mở lại phần này.`;
// Ô sắp ghi có thuộc phần đã chốt không (01_THONG_TIN dùng chung: chia theo dòng, xem TT_PHAN)
const TT_PHAN = { bc: [[9, 10], [15, 15], [22, 34], [50, 56]], td: [[6, 7]] };      // B6:B7 = tổng CP, CP quỹ → mẫu số tỷ lệ dự họp
function phanCua(s, a) {
  if (s === SH.TT) {
    const m = /(\d+)(?::[A-Z]*(\d+))?$/.exec(a), r1 = +m[1], r2 = +(m[2] || m[1]);
    return Object.keys(TT_PHAN).find(p => phanChot(p) && TT_PHAN[p].some(([x, y]) => r1 <= y && r2 >= x)) || null;
  }
  return Object.keys(PHAN).find(p => PHAN[p].sheets.includes(s) && phanChot(p)) || null;
}
const phanMan = id => Object.keys(PHAN).find(p => PHAN[p].man.includes(id) && phanChot(p)) || null;
// Ghi hoặc bỏ MỘT phần. Luôn chạy ở khung bên (nơi giữ settings thật) nên hai cửa sổ chốt cùng lúc không ghi đè lên nhau
async function datPhan(p, x) {
  if (WIN) { await brCall({ op: 'fn', name: 'datPhan', args: [p, x] }); return brKhoa(); }
  if (x && !x.on && (PHANS()[p] || dangChotKy() || (KHOA() && (KHOA().on || KHOA().dang)))) throw new Error('Cửa sổ khác đang chốt phần này hoặc chốt cả kỳ – chờ xong rồi xem lại.');
  const o = Object.assign({}, PHANS()); if (x) o[p] = x; else delete o[p];
  return sset({ dhd_phan: Object.keys(o).length ? o : null });
}
// Đang chốt toàn kỳ (từ lúc lưu trữ tới lúc khóa xong): không nhận thêm dữ liệu, nếu không lưu trữ sẽ thiếu. Tự hết hạn sau 3 phút nếu bị ngắt
const dangChotKy = () => { const t = sget('dhd_dangchot'); return !!t && Date.now() - t < 180000; };
const chanChotKy = list => dangChotKy() && list.some(([s, a]) => LOCK_SHEETS.includes(s) && s !== SH.NK && !(s === SH.TT && /^B4[4-7]/.test(a)));
async function khoaPhan(p) {
  await brKhoa();
  if (khoaDo()) throw new Error(KHOA_DO);
  if (phanChot(p) || (KHOA() && KHOA().on)) return;
  const names = (await lockSheets()).filter(n => PHAN[p].sheets.includes(n)), s = await scanUnlocked(names), info = { map: s.map, opts: s.opts, sheets: names }; await thuMo(names, s.opts);
  const dat = x => datPhan(p, x);
  await dat(Object.assign({}, info, { on: false }));
  try { await khoaSheet(names, info, ''); await dat(Object.assign({}, info, { on: true, luc: nowSerial(), boi: S.user })); }
  catch (e) { const hong = await traSheet(names, info, '', p); if (!hong.length) await dat(null).catch(() => { }); throw e; }   // trả chưa hết thì giữ bản đồ, bấm Mở lại để làm tiếp
}
async function moPhan(p) {
  await brKhoa();
  const x = PHANS()[p]; if (!x) return;
  if (khoaDo()) throw new Error(KHOA_DO);
  const hong = await traSheet(x.sheets, x, '', p);          // mở xong hết mới bỏ bản đồ
  if (hong.length) throw new Error(`Không mở được ${hong.join(', ')} – sheet đang có mật khẩu bảo vệ khác?`);
  await datPhan(p, null);
}
// beforeProtect(ctx) chạy khi các sheet đang mở bảo vệ (để xóa / ghi dữ liệu)
async function hardUnlock(pw, beforeProtect) {
  await brKhoa();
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
      for (const n of names) if (info.opts[n]) ctx.workbook.worksheets.getItem(n).protection.protect(optSach(info.opts[n]));
      await ctx.sync();
    }
  });
  await sset({ dhd_khoa: null });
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
   để khi mở ra add-in biết đây là bản lưu trữ, không cho khởi tạo kỳ mới trên đó.
   huy: {bo} – nơi gọi đã thôi chờ (xdHan) thì đặt bo = true: Excel trả lời muộn cũng không tải file, không ghi gì nữa. */
// chỉ gỡ dấu của chính lần tạo bản sao này, không gỡ dấu của lần khác đang chạy
const goDauBanSao = async d => { const b = sget('dhd_banluu'); if (b && d && b.ten === d.ten && b.luc === d.luc) await sset({ dhd_banluu: null }); };
async function taiBanSao(name, info, ai, huy) {
  if (WIN) { const n = await brCall({ op: 'fn', name: 'taiBanSao', args: [name, info, S.user] }); await brPull(); return n; }
  const dau = Object.assign({ ten: name, luc: nowSerial(), ky: (KY() || {}).ma || '', goc: fileName(docUrl()) }, info || {}), con = () => { if (huy && huy.bo) throw new Error('Đã thôi chờ bản sao này'); };
  if (huy) huy.dau = dau;
  await sset({ dhd_banluu: dau });
  let bytes;
  try { con(); bytes = await getFileBytes(); } finally { await goDauBanSao(dau); }
  const dt = await duoiThat(bytes) || (/\.xls\w$/i.exec(name) || ['.xlsx'])[0]; name = name.replace(/\.xls\w$/i, '') + dt;
  con(); saveBlob(new Blob([bytes], { type: MIME_X[dt] }), name);
  const ds = ((KY() || {}).banSao || []).concat([{ ten: name, luc: nowSerial(), boi: ai || S.user || '', size: bytes.length }]).slice(-50);
  await sset({ dhd_ky: Object.assign({}, KY() || {}, { banSao: ds }) });
  return { n: bytes.length, ten: name, macro: dt !== '.xlsx' };
}

async function tomTatKy() {
  const r = await read({ tt: [SH.TT, 'B4:B18'], h: [SH.KQH, 'A6:K25'], b: [SH.KQB, 'A6:K25'] });
  const T = k => r.tt[k - 4][0];
  const tc = rows => rows.filter(v => v[2] !== '' && /^TRÚNG CỬ/i.test(String(v[9]))).sort((a, b) => num(a[6]) - num(b[6])).map(v => v[2]);
  let toTrinh = [], cachTinh = '';
  try {
    const ex = await sheetsExist([SH.TTR]);
    if (S.bau === 'none' || S.bau === 'bks') r.h = [];        // kỳ không bầu: không lấy ứng viên còn sót từ kỳ trước
    if (S.bau === 'none' || S.bau === 'hdqt') r.b = [];
    if (ex[SH.TTR]) cachTinh = TT_CACH[ttCach((await read({ c: [SH.TTR, 'R3'] })).c[0][0])];
    if (ex[SH.TTR]) toTrinh = (await read({ t: [SH.TTR, 'A6:R35'] })).t.filter(v => v[1] !== '').map(v => ({ so: v[0], nd: v[1], dy: v[8], kq: v[17] }));
  } catch (e) { }
  return {
    congTy: T(4), ngayDH: T(5), diaDiem: T(17), nhiemKy: T(18),
    cpDuHop: T(11), tyLe: T(12), soCD: T(13), trungCuHDQT: tc(r.h), trungCuBKS: tc(r.b), toTrinh, cachTinh
  };
}
