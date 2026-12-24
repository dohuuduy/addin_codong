/* Lưu trữ kết quả các kỳ đại hội – sheet 17_LUU_TRU_KY (cộng dồn qua các kỳ, khóa bằng mật khẩu lưu trữ riêng) */
'use strict';
SH.LT = '17_LUU_TRU_KY';
const LT_FIRST = 6;
const LT_HEAD = ['Mã kỳ', 'Tên kỳ', 'Ngày họp', 'Phần', 'STT / Hạng', 'Mã', 'Nội dung / Họ tên', 'Phân loại',
  'Số 1', 'Tỷ lệ 1', 'Số 2', 'Tỷ lệ 2', 'Số 3', 'Tỷ lệ 3', 'Số 4', 'Kết quả', 'Chốt lúc', 'Chốt bởi'];
const LT_COLS = LT_HEAD.length;          // A..R
const LT_LAST = colLetter(LT_COLS - 1);  // R
const LT_LEGEND = 'Cách đọc cột Số/Tỷ lệ theo Phần – TỔNG QUAN: Số 1 = số CĐ dự họp, Số 2 = CP dự họp, Tỷ lệ 1 = tỷ lệ dự họp · HĐQT/BKS: Số 1 = số phiếu bầu, Tỷ lệ 1 = tỷ lệ · ' +
  'TỜ TRÌNH: Số 1/2/3 = CP Đồng ý / Không đồng ý / Không ý kiến (kèm tỷ lệ), Số 4 = mẫu số · DỰ HỌP, CHECK-IN: Số 1 = CP sở hữu, Số 2 = CP dự họp · PHIẾU: Số 1 = CP của phiếu, Kết quả = ý kiến / số phiếu bầu.';
const ltGomSo = L => L.reduce((a, n) => { const z = a[a.length - 1]; if (z && z[1] === n - 1) z[1] = n; else a.push([n, n]); return a; }, []).map(([a, b]) => a === b ? a : b === a + 1 ? a + ', ' + b : a + '–' + b).join(', ');
const LTI = () => sget('dhd_luutru');    // {coMk:true, taoLuc, ky:[ma…]}

async function ltExists() { return (await sheetsExist([SH.LT]))[SH.LT]; }

// Gom các dòng lưu trữ của kỳ đang mở (giá trị tĩnh, không công thức)
async function ltRows(ma, ten, luc, boi, withDuHop) {
  const r = await read({ tt: [SH.TT, 'B4:B18'], h: [SH.KQH, 'A6:K25'], b: [SH.KQB, 'A6:K25'], dk: [SH.DK, `A6:E${R(SH.DK)}`] });
  const T = k => r.tt[k - 4][0], ngay = T(5);
  const row = (phan, stt, mmm, nd, pl, s1, t1, s2, t2, s3, t3, s4, kq) => [ma, ten, ngay, phan, stt, mmm, nd, pl, s1, t1, s2, t2, s3, t3, s4, kq, luc, boi].map(v => v == null ? '' : v);
  const out = [row('TỔNG QUAN', '', '', [T(4), T(17)].filter(Boolean).join(' · '), T(18), T(13), T(12), T(11), '', '', '', '', '')];
  // chỉ lưu phần bầu cử kỳ này thật sự có – ứng viên còn sót từ kỳ trước không tính
  for (const [phan, rows] of [['HĐQT', bauHas('hdqt') ? r.h : []], ['BKS', bauHas('bks') ? r.b : []]])
    rows.filter(v => v[2] !== '').sort((a, b) => num(a[6]) - num(b[6]))
      .forEach(v => out.push(row(phan, v[6], v[1], v[2], v[3], v[4], v[5], '', '', '', '', '', v[9])));
  if (await (sheetsExist([SH.TTR]).then(x => x[SH.TTR]))) {
    const { t, c } = await read({ t: [SH.TTR, 'A6:V35'], c: [SH.TTR, 'R3'] }), cach = ttCach(c[0][0]);      // không ghi cách tính = CP dự họp
    const ghi = v => cach === 1 ? '; mẫu số: CP đã nộp phiếu' : cach === 2 ? `; không nộp phiếu tính là Đồng ý: ${fmtN(v[21], 0)} CP` : '';
    t.filter(v => v[1] !== '').forEach(v => out.push(row('TỜ TRÌNH', v[0], '', v[1], `${v[2]} (${v[4]} ${fmtP(v[3], 0)})${ghi(v)}`, v[7], v[8], v[9], v[10], v[11], v[12], v[6], v[17])));
  }
  if (withDuHop) r.dk.filter(v => v[1] !== '' && num(v[4]) > 0)
    .forEach(v => out.push(row('DỰ HỌP', v[0], v[1], v[2], '', v[3], '', v[4], '', '', '', '', '')));
  if (withDuHop) out.push(...await ltChiTiet(row));
  return out;
}

// Chi tiết để tra cứu theo cổ đông: từng lượt check-in / ủy quyền và ý kiến trên từng tờ phiếu
async function ltChiTiet(row) {
  const ex = await sheetsExist([SH.KBQ]), out = [];
  const P = [['PHIẾU HĐQT', SH.KPH, 'hdqt'], ['PHIẾU BKS', SH.KPB, 'bks'], ['PHIẾU HĐQT LẦN 2', SH.BLH, 'hdqt'], ['PHIẾU BKS LẦN 2', SH.BLB, 'bks']].filter(p => bauHas(p[2]));
  const q = { ci: [SH.CI, `A6:Q${R(SH.CI)}`] };
  if (ex[SH.KBQ]) q.bq = [SH.KBQ, `B${KBQ_FIRST}:AM${R(SH.KBQ)}`];
  P.forEach((p, i) => q['p' + i] = [p[1], `A5:BH${R(p[1])}`]);
  const r = await read(q);
  r.ci.filter(v => v[4] !== '').forEach(v => out.push(row('CHECK-IN', v[0], v[1], v[2], v[5], v[3], '', v[7], '', '', '', '',
    [v[11] && `người dự: ${v[11]}`, v[12] && `giấy ủy quyền: ${v[12]}`, v[13] && `lúc ${fmtDT(v[13])}`, v[14] && `ghi bởi ${v[14]}`, v[15] && v[15] !== 'OK' && v[15], v[16]].filter(Boolean).join(' · '))));
  (r.bq || []).filter(v => v[0] !== '').forEach(v => {
    const g = {}; v.slice(4, 4 + TT_MAX).forEach((c, i) => { if (c !== '') { const k = String(c).toUpperCase(); (g[k] = g[k] || []).push(i + 1); } });
    out.push(row('PHIẾU BIỂU QUYẾT', v[0], v[1], v[2], v[37], v[3], '', '', '', '', '', '',
      [...Object.keys(g).sort().map(k => `${BQ_CODE[k] || k}: tờ trình ${ltGomSo(g[k])}`), v[36]].filter(Boolean).join(' · ')));
  });
  P.forEach((p, i) => { const [h, ...L] = r['p' + i];
    L.filter(v => v[1] !== '').forEach(v => out.push(row(p[0], v[1], v[2], v[3], v[33], v[4], '', v[5], '', '', '', '',
      [...h.slice(7, 27).map((t, j) => t !== '' && num(v[40 + j]) > 0 ? `${t}: ${fmtN(v[40 + j], 2)}` : ''), v[33] === 'HỢP LỆ' ? '' : v[34], v[38]].filter(Boolean).join(' · ')))); });
  return out;
}

async function ltCreate(ctx) {
  const wss = ctx.workbook.worksheets, ws = wss.add(SH.LT);
  const nk = wss.getItemOrNullObject(SH.NK); nk.load('position'); await ctx.sync();
  if (!nk.isNullObject) ws.position = nk.position + 1;
  ws.tabColor = '#C00000';
  ws.getRange('A1').values = [['LƯU TRỮ KẾT QUẢ CÁC KỲ ĐẠI HỘI ĐỒNG CỔ ĐÔNG']];
  ws.getRange('A1').format.font.bold = true; ws.getRange('A1').format.font.size = 14; ws.getRange('A1').format.font.color = '#FFFFFF';
  ws.getRange('A:R').format.font.name = 'Arial'; ws.getRange('A1:R1').format.fill.color = '#17365D'; ws.getRange('A1:R1').format.rowHeight = 28; ws.getRange('A1:R1').format.verticalAlignment = 'Center';
  ws.getRange('A2').values = [['Add-in tự ghi khi CHỐT mỗi kỳ và cộng dồn qua các kỳ. Sheet khóa bằng MẬT KHẨU LƯU TRỮ – muốn sửa: Review → Unprotect Sheet và nhập mật khẩu lưu trữ. Dùng nút lọc ở dòng 5 để xem từng kỳ / phần.']];
  ws.getRange('A3').values = [[LT_LEGEND]];
  ws.getRange('A2:A3').format.font.italic = true; ws.getRange('A2:A3').format.font.color = '#595959';
  const h = ws.getRange(`A5:${LT_LAST}5`);
  h.values = [LT_HEAD]; h.format.font.bold = true; h.format.fill.color = '#1F4E78'; h.format.font.color = '#FFFFFF'; h.format.verticalAlignment = 'Center'; h.format.rowHeight = 32; h.format.wrapText = true; h.format.horizontalAlignment = 'Center';
  const W = [10, 30, 14, 18, 8, 20, 54, 24, 17, 11, 17, 11, 17, 11, 17, 28, 18, 20];
  W.forEach((w, i) => ws.getRange(`${colLetter(i)}:${colLetter(i)}`).format.columnWidth = colPt(w));
  ws.freezePanes.freezeRows(5);
  return ws;
}

/* Ghi kết quả kỳ `ma` vào sheet lưu trữ (thay dòng cũ của cùng mã kỳ nếu chốt lại).
   pw: mật khẩu lưu trữ. Lần đầu tạo sheet thì pw trở thành mật khẩu lưu trữ. */
async function luuTruKy(ma, ten, luc, boi, pw, withDuHop) {
  if (!pw || pw.length < 4) throw new Error('Mật khẩu lưu trữ tối thiểu 4 ký tự.');
  const rows = await ltRows(ma, ten, luc, boi, withDuHop);
  const had = await ltExists();
  let n = 0;
  await Excel.run(async ctx => {
    let ws;
    if (had) {
      ws = ctx.workbook.worksheets.getItem(SH.LT);
      try {  ws.protection.unprotect(pw); await ctx.sync(); } catch (e) { throw new Error('Sai mật khẩu lưu trữ (mật khẩu đã đặt cho sheet 17_LUU_TRU_KY ở kỳ trước).'); }
    } else ws = await ltCreate(ctx);
    const used = ws.getUsedRange(true); used.load('rowCount,rowIndex'); await ctx.sync();
    const lastRow = used.rowIndex + used.rowCount;            // dòng cuối có dữ liệu (1-based)
    let keep = [];
    if (lastRow >= LT_FIRST) {
      const old = ws.getRange(`A${LT_FIRST}:${LT_LAST}${lastRow}`); old.load('values'); await ctx.sync();
      keep = old.values.filter(v => v[0] !== '' && String(v[0]) !== String(ma));
    }
    const all = keep.concat(rows), cuoi = LT_FIRST + all.length - 1; n = rows.length;
    try {                                          // ghi đè trước, dọn dòng thừa sau: lỗi giữa chừng không làm mất kỳ cũ
      const rg = ws.getRange(`A${LT_FIRST}:${LT_LAST}${LT_FIRST + all.length - 1}`);
      const NF = ['@', '@', 'dd/mm/yyyy', '@', 'General', '@', '@', '@', '#,##0', '0.00%', '#,##0', '0.00%', '#,##0', '0.00%', '#,##0', '@', 'dd/mm/yyyy hh:mm', '@'];
      rg.numberFormat = all.map(() => NF);   // đặt định dạng trước để mã kỳ / mã CĐ giữ dạng chữ
      rg.values = all;
      rg.format.verticalAlignment = 'Top';
      await ctx.sync();
      if (lastRow > cuoi) ws.getRange(`A${cuoi + 1}:${LT_LAST}${lastRow}`).clear(Excel.ClearApplyTo.contents);
    } finally {
      ws.protection.protect({ allowAutoFilter: true, allowSort: false, allowFormatColumns: true, allowFormatRows: true }, pw);
      await ctx.sync();
    }
  });
  const i = LTI() || {}; const ky = (i.ky || []).filter(x => String(x) !== String(ma)).concat([ma]);
  await sset({ dhd_luutru: { coMk: true, taoLuc: i.taoLuc || nowSerial(), ky } });
  return { n, moi: !had };
}

async function ltRead() {
  if (!(await ltExists())) return null;
  return Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.LT), u = ws.getUsedRange(true); u.load('rowCount,rowIndex'); await ctx.sync();
    const last = u.rowIndex + u.rowCount; if (last < LT_FIRST) return [];
    const r = ws.getRange(`A${LT_FIRST}:${LT_LAST}${last}`); r.load('values'); await ctx.sync();
    return r.values.filter(v => v[0] !== '');
  });
}
