/* Lưu trữ kết quả các kỳ đại hội – sheet 17_LUU_TRU_KY (cộng dồn qua các kỳ, khóa bằng mật khẩu lưu trữ riêng) */
'use strict';
SH.LT = '17_LUU_TRU_KY';
const LT_FIRST = 6;
const LT_HEAD = ['Mã kỳ', 'Tên kỳ', 'Ngày họp', 'Phần', 'STT / Hạng', 'Mã', 'Nội dung / Họ tên', 'Phân loại',
  'Số 1', 'Tỷ lệ 1', 'Số 2', 'Tỷ lệ 2', 'Số 3', 'Tỷ lệ 3', 'Số 4', 'Kết quả', 'Chốt lúc', 'Chốt bởi'];
const LT_COLS = LT_HEAD.length;          // A..R
const LT_LAST = colLetter(LT_COLS - 1);  // R
const LT_LEGEND = 'Cách đọc cột Số/Tỷ lệ theo Phần – TỔNG QUAN: Số 1 = số CĐ dự họp, Số 2 = CP dự họp, Tỷ lệ 1 = tỷ lệ dự họp · HĐQT/BKS: Số 1 = số phiếu bầu, Tỷ lệ 1 = tỷ lệ · ' +
  'TỜ TRÌNH: Số 1/2/3 = CP Đồng ý / Không đồng ý / Không ý kiến (kèm tỷ lệ), Số 4 = mẫu số · DỰ HỌP: Số 1 = CP sở hữu, Số 2 = CP dự họp.';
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
    const t = (await read({ t: [SH.TTR, 'A6:R35'] })).t;
    t.filter(v => v[1] !== '').forEach(v => out.push(row('TỜ TRÌNH', v[0], '', v[1], `${v[2]} (${v[4]} ${fmtP(v[3], 0)})`, v[7], v[8], v[9], v[10], v[11], v[12], v[6], v[17])));
  }
  if (withDuHop) r.dk.filter(v => v[1] !== '' && num(v[4]) > 0)
    .forEach(v => out.push(row('DỰ HỌP', v[0], v[1], v[2], '', v[3], '', v[4], '', '', '', '', '')));
  return out;
}

async function ltCreate(ctx) {
  const wss = ctx.workbook.worksheets, ws = wss.add(SH.LT);
  const nk = wss.getItemOrNullObject(SH.NK); nk.load('position'); await ctx.sync();
  if (!nk.isNullObject) ws.position = nk.position + 1;
  ws.tabColor = '#C00000';
  ws.getRange('A1').values = [['LƯU TRỮ KẾT QUẢ CÁC KỲ ĐẠI HỘI ĐỒNG CỔ ĐÔNG']];
  ws.getRange('A1').format.font.bold = true; ws.getRange('A1').format.font.size = 14; ws.getRange('A1').format.font.color = '#C00000';
  ws.getRange('A2').values = [['Add-in tự ghi khi CHỐT mỗi kỳ và cộng dồn qua các kỳ. Sheet khóa bằng MẬT KHẨU LƯU TRỮ – muốn sửa: Review → Unprotect Sheet và nhập mật khẩu lưu trữ. Dùng nút lọc ở dòng 5 để xem từng kỳ / phần.']];
  ws.getRange('A3').values = [[LT_LEGEND]];
  ws.getRange('A2:A3').format.font.italic = true; ws.getRange('A2:A3').format.font.color = '#595959';
  const h = ws.getRange(`A5:${LT_LAST}5`);
  h.values = [LT_HEAD]; h.format.font.bold = true; h.format.fill.color = '#F2DCDB'; h.format.wrapText = true; h.format.horizontalAlignment = 'Center';
  const W = [8, 22, 11, 11, 7, 14, 40, 18, 13, 8, 13, 8, 13, 8, 13, 20, 15, 14];
  W.forEach((w, i) => ws.getRange(`${colLetter(i)}:${colLetter(i)}`).format.columnWidth = w * 7);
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
      try { ws.protection.unprotect(pw); await ctx.sync(); } catch (e) { throw new Error('Sai mật khẩu lưu trữ (mật khẩu đã đặt cho sheet 17_LUU_TRU_KY ở kỳ trước).'); }
    } else ws = await ltCreate(ctx);
    const used = ws.getUsedRange(true); used.load('rowCount,rowIndex'); await ctx.sync();
    const lastRow = used.rowIndex + used.rowCount;            // dòng cuối có dữ liệu (1-based)
    let keep = [];
    if (lastRow >= LT_FIRST) {
      const old = ws.getRange(`A${LT_FIRST}:${LT_LAST}${lastRow}`); old.load('values'); await ctx.sync();
      keep = old.values.filter(v => v[0] !== '' && String(v[0]) !== String(ma));
      old.clear(Excel.ClearApplyTo.contents);
    }
    const all = keep.concat(rows); n = rows.length;
    if (all.length) {
      const rg = ws.getRange(`A${LT_FIRST}:${LT_LAST}${LT_FIRST + all.length - 1}`);
      const NF = ['@', '@', 'dd/mm/yyyy', '@', 'General', '@', '@', '@', '#,##0', '0.00%', '#,##0', '0.00%', '#,##0', '0.00%', '#,##0', '@', 'dd/mm/yyyy hh:mm', '@'];
      rg.numberFormat = all.map(() => NF);   // đặt định dạng trước để mã kỳ / mã CĐ giữ dạng chữ
      rg.values = all;
      rg.format.verticalAlignment = 'Top';
    }
    ws.protection.protect({ allowAutoFilter: true, allowSort: false, allowFormatColumns: true, allowFormatRows: true }, pw);
    await ctx.sync();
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
