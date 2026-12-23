/* Nhật ký tự động – 14_NHAT_KY (v1.34)
   Việc làm trong add-in gọi logNK(); sửa thẳng trên sheet thì bắt sự kiện của Excel rồi gom lại ghi một dòng.
   Mọi lần ghi xếp hàng ở khung bên, nên hai cửa sổ không ghi đè lên cùng một dòng. */
'use strict';

const NKS = { ds: [], hen: null, dau: 0, thu: 0, loi: '', bat: false };
let nkHang = Promise.resolve();

// ghi thêm dòng: rows = [[sheet / vùng, nội dung, lý do, bản sao], …]
function nkGhi(rows) {
  const ai = S.user.trim() || '(chưa nhập tên)', luc = nowSerial();
  const p = nkHang.then(() => nkGhiThat(rows, ai, luc)); nkHang = p.catch(() => { }); return p;
}
const nkRong = v => v === '' || v == null;
async function nkGhiThat(rows, ai, luc) {
  if (KHOA() && KHOA().on) throw new Error('Kỳ đã chốt và khóa, nhật ký không nhận thêm.');
  await Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.NK), ur = ws.getUsedRange(false);
    ur.load('rowIndex,rowCount'); ws.protection.load('protected,options'); await ctx.sync();
    const v = ws.getRange(`A5:H${Math.max(ur.rowIndex + ur.rowCount, 6)}`); v.load('formulas'); await ctx.sync();
    const f = v.formulas, coCT = i => String(f[i][0]).startsWith('=');
    let n = f.length; while (n > 0 && !coCT(n - 1)) n--;            // n = số dòng của bảng (cột A có công thức STT)
    if (!n) n = f.length;
    let i = n; while (i > 0 && nkRong(f[i - 1][1])) i--;            // i = số dòng đã dùng
    if (n - i < rows.length + 1) {                                  // sắp hết chỗ → thêm 100 dòng, chèn TRƯỚC dòng cuối để vùng in tự giãn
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
    ws.getRange(`B${r}:G${r + rows.length - 1}`).values = rows.map(x => [luc, ai, cat(x[0], 120), cat(x[1], 900), cat(x[2], 300), cat(x[3], 200)]);
    await ctx.sync();
  });
  NKS.loi = '';
}
// Ghi một việc vừa làm trong add-in. Nhật ký hỏng không được làm hỏng việc chính → chỉ báo ở màn Chốt & nhật ký
async function logNK(area, content, reason, file) {
  try {
    if (WIN) NKS.loi = await brCall({ op: 'fn', name: 'logNK', args: [area, content, reason, file], user: S.user }) || '';
    else { await nkXa(); await nkGhi([[area, content, reason, file]]); }
  } catch (e) { console.warn('logNK', e); NKS.loi = e.message || String(e); }
  return NKS.loi;
}
// dòng cuối của vùng nhật ký (bảng tự dài thêm nên không cố định 104)
async function nkCuoi() {
  return Excel.run(async ctx => { const u = ctx.workbook.worksheets.getItem(SH.NK).getUsedRange(false); u.load('rowIndex,rowCount'); await ctx.sync(); return Math.max(u.rowIndex + u.rowCount, 6); });
}

// ---------- mô tả thay đổi ----------
const nkGt = (v, kieu) => { const t = nkRong(v) ? '(trống)' : kieu === 'date' && isNum(v) ? (v % 1 ? fmtDT(v) : fmtD(v)) : kieu === 'pct' && isNum(v) ? fmtP(v) : isNum(v) ? fmtN(v, 4) : String(v); return t.length > 80 ? t.slice(0, 79) + '…' : t; };
// ds = [[tên ô, trước, sau, kiểu], …] → "Địa điểm: A → B; …", bỏ ô không đổi
const nkDoi = ds => ds.filter(([, a, b]) => String(a == null ? '' : a) !== String(b == null ? '' : b)).map(([ten, a, b, k]) => `${ten}: ${nkGt(a, k)} → ${nkGt(b, k)}`).join('; ');

// ---------- sửa thẳng trên sheet ----------
const NK_PHIEU = [SH.CI, SH.DK, SH.KPH, SH.KPB, SH.BLH, SH.BLB, SH.KBQ];      // nhập mới ở đây đã có giờ + người trên chính dòng đó → chỉ ghi khi sửa / xóa
const NK_NGAY = { [SH.TT]: /^B(5|4[67])$/, [SH.BC]: /^C6$/, [SH.CI]: /^N\d/, [SH.UV]: /^K\d/ };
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
  try {
    const dong = await nkMoTa(ds); if (dong.length) await nkGhi(dong); NKS.thu = 0;
  } catch (e) {                                                     // đang gõ dở trong ô thì Excel từ chối → thử lại
    console.warn('nkXa', e); NKS.loi = e.message || String(e);
    if (++NKS.thu <= 10 && !(KHOA() && KHOA().on)) { NKS.ds = ds.concat(NKS.ds); nkHen(15000); } else NKS.thu = 0;
  }
}
async function nkMoTa(ds) {
  const ids = [...new Set(ds.map(x => x.id))];
  const { ten, nhan } = await Excel.run(async ctx => {
    const o = ids.map(id => { const w = ctx.workbook.worksheets.getItemOrNullObject(id); w.load('name'); return w; });
    const a = ctx.workbook.worksheets.getItem(SH.TT).getRange('A1:A66'); a.load('values'); await ctx.sync();
    return { ten: Object.fromEntries(ids.map((id, i) => [id, o[i].isNullObject ? '' : o[i].name])), nhan: a.values.map(v => String(v[0])) };
  });
  const out = [];
  for (const id of ids) {
    const s = ten[id]; if (!LOCK_SHEETS.includes(s) || s === SH.NK) continue;            // chỉ các sheet số liệu của đại hội
    const dau = (CAP_BLOCKS.find(b => b[0] === s) || [0, 1])[1];                         // trên dòng đầu là ô tìm kiếm / tiêu đề
    const L = ds.filter(x => x.id === id && +(/(\d+)$/.exec(x.a) || [0, 1e9])[1] >= dau)
      .filter(x => x.lo || (String(x.v0 == null ? '' : x.v0) !== String(x.v1 == null ? '' : x.v1) && !(NK_PHIEU.includes(s) && nkRong(x.v0))));
    if (!L.length) continue;
    const mo = L.map(x => {
      const r = +(/(\d+)$/.exec(x.a) || [])[1], t = s === SH.TT && /^B\d+$/.test(x.a) && nhan[r - 1] ? `${x.a} ${nhan[r - 1]}` : x.a;
      if (x.lo) return `${t}: sửa hoặc dán nhiều ô cùng lúc`;
      const k = NK_NGAY[s] && NK_NGAY[s].test(x.a) ? 'date' : s === SH.TT && x.a === 'B50' ? 'pct' : '';
      return `${t}: ${nkGt(x.v0, k)} → ${nkGt(x.v1, k)}`;
    });
    out.push([L.length === 1 ? `${s}!${L[0].a}` : `${s} (${L.length} chỗ)`, mo.slice(0, 10).join('; ') + (mo.length > 10 ? `; và ${mo.length - 10} chỗ khác` : ''), 'Sửa trực tiếp trên sheet', '']);
  }
  return out;
}
