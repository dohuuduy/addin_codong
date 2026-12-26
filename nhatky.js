/* Nhật ký tự động – 14_NHAT_KY (v1.34)
   Việc làm trong add-in gọi logNK(); sửa thẳng trên sheet thì bắt sự kiện của Excel rồi gom lại ghi một dòng.
   Mọi lần ghi xếp hàng ở khung bên, nên hai cửa sổ không ghi đè lên cùng một dòng. */
'use strict';

// ds: ô vừa sửa trên sheet, đang gom · cho: dòng chờ ghi vào sheet (ghi hỏng thì còn nguyên, tự ghi lại) · moi: dòng phiếu / check-in vừa gõ mới trên sheet · xoa: dòng vừa bị xóa trên sheet (gõ lại thì phải ghi)
const NKS = { ds: [], hen: null, dau: 0, thu: 0, loi: '', bat: false, cho: [], hen2: null, lan: 0, moi: new Map(), xoa: new Set() };
let nkHang = Promise.resolve();

// ghi thêm dòng: rows = [[sheet / vùng, nội dung, lý do, bản sao], …]
function nkGhi(rows, ai) {
  const ten = String(ai || S.user || '').trim() || '(chưa nhập tên)', luc = nowSerial();
  rows.forEach(x => nkTach(x[1]).forEach((t, i) => NKS.cho.push([luc, ten, x[0], t, i ? '' : x[2], i ? '' : x[3]])));
  return nkDay();
}
// nội dung dài → nhiều dòng liền nhau, không cắt bỏ
function nkTach(t) {
  t = String(t == null ? '' : t); const out = [];
  while (t.length > 900) { let c = t.lastIndexOf('; ', 880); if (c < 300) c = 880; else c += 1; out.push(t.slice(0, c).trim()); t = t.slice(c).trim(); }
  out.push(t); return out.map((x, i) => i ? '(tiếp) ' + x : x);
}
// ghi hết hàng chờ; du = số dòng trống tối thiểu phải còn sau đó
function nkDay(du) {
  const p = nkHang.then(async () => {
    const L = NKS.cho.slice(); if (!L.length && !du) return;
    clearTimeout(NKS.hen2);
    try { await nkGhiThat(L, du || 0); NKS.cho = NKS.cho.filter(x => !L.includes(x)); NKS.loi = ''; NKS.lan = 0; }
    catch (e) {
      NKS.loi = e.message || String(e); L.forEach(x => { x.thu = true; });
      if (NKS.cho.length && !(KHOA() && KHOA().on)) NKS.hen2 = setTimeout(() => nkDay().catch(() => { }), Math.min(120, 5 * ++NKS.lan) * 1000);   // đang khóa thì chờ tới lần ghi sau khi mở chốt
      throw e;
    }
  });
  nkHang = p.catch(() => { }); return p;
}
const nkRong = v => v === '' || v == null;
async function nkGhiThat(rows, du) {
  if (KHOA() && KHOA().on) throw new Error('Kỳ đã chốt và khóa, nhật ký không nhận thêm.');
  await Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.NK), ur = ws.getUsedRange(false);
    ur.load('rowIndex,rowCount'); ws.protection.load('protected,options'); await ctx.sync();
    const v = ws.getRange(`A5:H${Math.max(ur.rowIndex + ur.rowCount, 6)}`); v.load('formulas'); await ctx.sync();
    const f = v.formulas, coCT = i => String(f[i][0]).startsWith('=');
    // lần trước báo lỗi nhưng Excel có thể đã nhận dòng đó rồi → không ghi lần nữa
    rows = rows.filter(x => !x.thu || !f.some(o => isNum(o[1]) && Math.abs(o[1] - x[0]) < 1e-8 && String(o[2]) === x[1] && String(o[4]) === x[3]));
    let n = f.length; while (n > 0 && !coCT(n - 1)) n--;            // n = số dòng của bảng (cột A có công thức STT)
    if (!n) n = f.length;
    let i = n; while (i > 0 && f[i - 1].slice(1).every(nkRong)) i--;   // i = số dòng đã dùng (dòng ghi tay thiếu giờ cũng tính)
    if (n - i < rows.length + Math.max(1, du)) {                    // sắp hết chỗ → thêm 100 dòng, chèn TRƯỚC dòng cuối để vùng in tự giãn
      const L = 4 + n, k = Math.max(100, rows.length + 20), opt = ws.protection.protected ? optSach(JSON.parse(JSON.stringify(ws.protection.options))) : null;
      if (opt) { ws.protection.unprotect(''); await ctx.sync(); }
      try {
        ws.getRange(`${L}:${L + k - 1}`).insert('Down'); await ctx.sync();
        const m = ws.getRange(`A${L - 1}`); m.load('formulasR1C1'); await ctx.sync();
        ws.getRange(`A${L}:A${L + k - 1}`).formulasR1C1 = Array.from({ length: k }, () => [m.formulasR1C1[0][0]]);
        if (i === n) {                                              // bảng đã đầy hẳn: kéo dòng cuối lên cho liền mạch
          ws.getRange(`B${L}:H${L}`).values = [f[n - 1].slice(1)];
          ws.getRange(`B${L + k}:H${L + k}`).values = [Array(7).fill('')];
        }
        await ctx.sync();
      } finally { if (opt) { ws.protection.protect(opt); await ctx.sync(); } }
    }
    const r = 5 + i, cat = (t, d) => { t = String(t == null ? '' : t); return t.length > d ? t.slice(0, d - 1) + '…' : t; };
    if (rows.length) ws.getRange(`B${r}:G${r + rows.length - 1}`).values = rows.map(x => [x[0], x[1], cat(x[2], 120), x[3], cat(x[4], 300), cat(x[5], 200)]);
    await ctx.sync();
  });
}
// Ghi một việc vừa làm trong add-in. Nhật ký hỏng không được làm hỏng việc chính: dòng nằm lại hàng chờ, tự ghi lại, và báo ở màn Chốt & nhật ký
async function logNK(area, content, reason, file, ai) {
  try {
    if (WIN) NKS.loi = await brCall({ op: 'fn', name: 'logNK', args: [area, content, reason, file, S.user] }) || '';
    else { await nkXa(); await nkGhi([[area, content, reason, file]], ai); }
  } catch (e) { console.warn('logNK', e); NKS.loi = e.message || String(e); }
  return NKS.loi;
}
// Ghi nốt mọi thứ đang chờ rồi cho biết tình trạng. bo: bỏ phần chưa ghi (vừa xóa dữ liệu kỳ cũ) · du: chừa sẵn số dòng trống
async function nkTinhTrang(bo, du) {
  if (WIN) return brCall({ op: 'fn', name: 'nkTinhTrang', args: [!!bo, du || 0] });
  if (bo) { clearTimeout(NKS.hen); NKS.ds = []; NKS.dau = 0; NKS.cho = []; NKS.moi.clear(); NKS.xoa.clear(); NKS.loi = ''; }
  else { await nkXa(); await nkDay(du).catch(e => console.warn('nkTinhTrang', e)); }
  return { loi: NKS.loi, cho: NKS.cho.length + NKS.ds.length, bat: NKS.bat };
}
// dòng cuối của vùng nhật ký (bảng tự dài thêm nên không cố định 104)
async function nkCuoi() {
  return Excel.run(async ctx => { const u = ctx.workbook.worksheets.getItem(SH.NK).getUsedRange(false); u.load('rowIndex,rowCount'); await ctx.sync(); return Math.max(u.rowIndex + u.rowCount, 6); });
}

// ---------- mô tả thay đổi ----------
const nkGt = (v, kieu) => { const t = nkRong(v) ? '(trống)' : kieu === 'date' && isNum(v) ? (v % 1 ? fmtDT(v) : fmtD(v)) : kieu === 'pct' && isNum(v) ? fmtP(v) : isNum(v) ? fmtN(v, 4) : String(v); return t.length > 2000 ? t.slice(0, 1999) + '…' : t; };
// số giấy tờ, SĐT, địa chỉ: chỉ ghi là có đổi, không chép số vào nhật ký (nhật ký được in và lưu lâu dài)
const nkKin = (a, b) => nkRong(a) ? 'đã nhập' : nkRong(b) ? 'đã xóa' : 'đã đổi';
const nkCap = (ten, a, b, k) => k === 'kin' ? `${ten}: ${nkKin(a, b)}` : `${ten}: ${nkGt(a, k)} → ${nkGt(b, k)}`;
// ds = [[tên ô, trước, sau, kiểu], …] → "Địa điểm: A → B; …", bỏ ô không đổi
const nkDoi = ds => ds.filter(([, a, b]) => String(a == null ? '' : a) !== String(b == null ? '' : b)).map(x => nkCap(...x)).join('; ');

// ---------- sửa thẳng trên sheet ----------
const NK_PHIEU = [SH.CI, SH.DK, SH.KPH, SH.KPB, SH.BLH, SH.BLB, SH.KBQ];      // nhập mới ở đây đã có giờ + người trên chính dòng đó → chỉ ghi khi sửa / xóa
const NK_KHOA = s => s === SH.CI ? 'E' : 'B';                    // ô cho biết dòng đó đã check-in / đã có phiếu
const NK_KIN = { [SH.CD]: /^[JKL]\d/, [SH.CI]: /^K\d/ };         // CCCD, SĐT, địa chỉ
const NK_NGAY = { [SH.TT]: /^B(5|4[67]|79|8[014])$/, [SH.BC]: /^C6$/, [SH.CI]: /^N\d/, [SH.UV]: /^K\d/ };
async function nkTheoDoi() {
  if (WIN || NKS.bat || !apiOk('ExcelApi', '1.14')) return;       // cần triggerSource (1.14) để không ghi trùng việc do add-in làm
  await Excel.run(async ctx => {
    const nk = ctx.workbook.worksheets.getItemOrNullObject(SH.NK); await ctx.sync(); if (nk.isNullObject) return;
    ctx.workbook.worksheets.onChanged.add(nkSua); await ctx.sync(); NKS.bat = true;
  });
}
async function nkSua(ev) {
  if (!ev || ev.source === 'Remote' || ev.triggerSource === 'ThisLocalAddin' || ev.changeType !== 'RangeEdited') return;   // Remote: máy kia tự ghi
  const d = ev.details, cu = NKS.ds.find(x => x.id === ev.worksheetId && x.a === ev.address);
  if (cu) { if (d) cu.v1 = d.valueAfter; else cu.lo = true; }
  else NKS.ds.push({ id: ev.worksheetId, a: ev.address, lo: !d, v0: d && d.valueBefore, v1: d && d.valueAfter });
  if (!NKS.dau) NKS.dau = Date.now();
  // gom tới khi ngừng tay 15 giây, tối đa 1 phút: ghi ngay sau từng ô thì chen vào lúc đang gõ
  nkHen(Math.max(0, Math.min(15000, 60000 - (Date.now() - NKS.dau))));
}
function nkHen(ms) { clearTimeout(NKS.hen); NKS.hen = setTimeout(nkXa, ms); }
async function nkXa() {
  if (WIN || !NKS.ds.length) return;
  clearTimeout(NKS.hen); const ds = NKS.ds; NKS.ds = []; NKS.dau = 0;
  let dong;
  try { dong = await nkMoTa(ds); NKS.thu = 0; }
  catch (e) {                                                       // đang gõ dở trong ô thì Excel từ chối → thử lại
    console.warn('nkXa', e); NKS.loi = e.message || String(e);
    NKS.ds = ds.concat(NKS.ds); return nkHen(Math.min(120, 15 * ++NKS.thu) * 1000);
  }
  if (dong.length) await nkGhi(dong).catch(e => console.warn('nkXa', e));      // hỏng thì đã nằm trong hàng chờ
}
// Ô trống được điền trên sheet phiếu / check-in: dòng đã có từ trước → là sửa, phải ghi; dòng vừa gõ mới → bỏ qua (dòng đó đã có giờ, người)
async function nkDienThem(ds, ten) {
  const con = new Set(), hoi = [], luc = Date.now(), dong = x => /^([A-Z]+)(\d+)$/.exec(x.a);
  NKS.moi.forEach((t, k) => { if (luc - t > 300000) NKS.moi.delete(k); });
  ds.forEach(x => {                                                 // xóa ô số phiếu / hình thức (hoặc cả vùng) rồi gõ lại = đổi phiếu, không phải phiếu mới
    const s = ten[x.id]; if (!NK_PHIEU.includes(s)) return;
    if (x.lo) { const m = /^[A-Z]*(\d+)(?::[A-Z]*(\d+))?$/.exec(x.a); if (m) for (let r = +m[1]; r <= Math.min(+(m[2] || m[1]), +m[1] + 5000); r++) NKS.xoa.add(s + '!' + r); return; }
    const m = dong(x); if (m && m[1] === NK_KHOA(s) && !nkRong(x.v0) && nkRong(x.v1)) NKS.xoa.add(s + '!' + m[2]);
  });
  const L = ds.filter(x => NK_PHIEU.includes(ten[x.id]) && !x.lo && nkRong(x.v0) && !nkRong(x.v1) && dong(x));
  L.forEach(x => { const m = dong(x), s = ten[x.id], k = s + '!' + m[2]; if (m[1] === NK_KHOA(s) && !NKS.xoa.has(k)) NKS.moi.set(k, luc); });
  L.forEach(x => { const m = dong(x), s = ten[x.id], k = s + '!' + m[2]; if (NKS.xoa.has(k)) con.add(x); else if (NKS.moi.has(k)) NKS.moi.set(k, luc); else hoi.push([x, s, NK_KHOA(s) + m[2]]); });
  if (hoi.length) await Excel.run(async ctx => {
    const o = hoi.map(([, s, a]) => { const r = ctx.workbook.worksheets.getItem(s).getRange(a); r.load('values'); return r; }); await ctx.sync();
    hoi.forEach(([x], i) => { if (!nkRong(o[i].values[0][0])) con.add(x); });
  });
  return con;
}
async function nkMoTa(ds) {
  const ids = [...new Set(ds.map(x => x.id))];
  const { ten, nhan } = await Excel.run(async ctx => {
    const o = ids.map(id => { const w = ctx.workbook.worksheets.getItemOrNullObject(id); w.load('name'); return w; });
    const a = ctx.workbook.worksheets.getItem(SH.TT).getRange('A1:A84'); a.load('values'); await ctx.sync();
    return { ten: Object.fromEntries(ids.map((id, i) => [id, o[i].isNullObject ? '' : o[i].name])), nhan: a.values.map(v => String(v[0])) };
  });
  const out = [], dien = await nkDienThem(ds, ten);
  for (const id of ids) {
    const s = ten[id]; if (!LOCK_SHEETS.includes(s) || s === SH.NK) continue;            // chỉ các sheet số liệu của đại hội
    const dau = (CAP_BLOCKS.find(b => b[0] === s) || [0, 1])[1];                         // trên dòng đầu là ô tìm kiếm / tiêu đề
    const L = ds.filter(x => x.id === id && +(/(\d+)$/.exec(x.a) || [0, 1e9])[1] >= dau)
      .filter(x => x.lo || (String(x.v0 == null ? '' : x.v0) !== String(x.v1 == null ? '' : x.v1) && !(NK_PHIEU.includes(s) && nkRong(x.v0) && !dien.has(x))));
    if (!L.length) continue;
    const mo = L.map(x => {
      const r = +(/(\d+)$/.exec(x.a) || [])[1], t = s === SH.TT && /^B\d+$/.test(x.a) && nhan[r - 1] ? `${x.a} ${nhan[r - 1]}` : x.a;
      if (x.lo) return `${t}: sửa hoặc dán nhiều ô cùng lúc`;
      const k = NK_NGAY[s] && NK_NGAY[s].test(x.a) ? 'date' : s === SH.TT && x.a === 'B50' ? 'pct' : '';
      return nkCap(t, x.v0, x.v1, NK_KIN[s] && NK_KIN[s].test(x.a) ? 'kin' : k);
    });
    out.push([L.length === 1 ? `${s}!${L[0].a}` : `${s} (${L.length} chỗ)`, mo.join('; '), 'Sửa trực tiếp trên sheet', '']);
  }
  return out;
}
