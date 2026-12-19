/* Tạo 2 sheet biểu quyết tờ trình (15_TO_TRINH, 16_KP_TO_TRINH) với công thức – file vẫn tự tính khi không có add-in */
'use strict';
const TT_MAX = 30;            // tối đa 30 tờ trình: 15_TO_TRINH dòng 6–35, 16_KP_TO_TRINH cột F–AI
const KBQ_FIRST = 6;
const kbqLast = () => CAP.last[SH.KBQ] || R(SH.DK);   // 16 có số dòng bằng sức chứa 04_DANG_KY (mở rộng cùng nhau)
const TT_COL = n => colLetter(4 + n);   // tờ trình số n → cột trong 16 (1 → F)
const TT_LAST_COL = TT_COL(TT_MAX);     // AI
const TT_LOAI = { 'Thông thường': [0.5, '>'], 'Đặc biệt': [0.65, '≥'], 'Khác': ['', '≥'] };
const BQ_CODE = { 1: 'Đồng ý', 2: 'Không đồng ý', 3: 'Không ý kiến', X: 'Không hợp lệ', '-': 'Không tính (có lợi ích liên quan)' };

// Danh sách thao tác dựng sheet: {s, a, v|f, nf, fill, bold, italic, color, size, wrap, align, unlock, dv, w}
function ttSpec() {
  const T = SH.TTR, K = SH.KBQ, ops = [], KBQ_LAST = kbqLast(), DL = R(SH.DK);
  const KQ = `'${K}'!`, rows = (a, b, fn) => { const o = []; for (let r = a; r <= b; r++) o.push(fn(r)); return o; };
  const NAVY = '#17365D', HEAD = '#DDEBF7', INP = '#FFF2CC';

  // ===== 15_TO_TRINH =====
  ops.push({ s: T, a: 'A1', v: [['KIỂM PHIẾU BIỂU QUYẾT CÁC TỜ TRÌNH TẠI ĐẠI HỘI']], bold: true, size: 14, color: NAVY });
  ops.push({ s: T, a: 'A2', v: [['Nhập tờ trình ở cột B–F (ô vàng). Kết quả tự tính từ 16_KP_TO_TRINH. Mẫu số = CP có quyền biểu quyết dự họp (01_THONG_TIN!B11) trừ CP của các phiếu đánh dấu "-" = Không tính (cổ đông có lợi ích liên quan) ở 16_KP_TO_TRINH và CP nhập thêm ở cột F (nếu có). Thông thường: TRÊN 50%; Đặc biệt: TỪ 65% (Điều lệ Đ21).']], italic: true, color: '#595959' });
  ops.push({ s: T, a: 'A3:B4', v: [['Trạng thái nhập phiếu', ''], ['Số phiếu thu về theo Ban kiểm phiếu (tờ)', '']], bold: true });
  ops.push({ s: T, a: 'C3:C4', v: [['Đang kiểm phiếu'], ['']], fill: INP, unlock: true });
  ops.push({ s: T, a: 'C3', dv: 'Đang kiểm phiếu,Đã nhập xong' });
  ops.push({ s: T, a: 'D3:D4', v: [['Phiếu đã nhập'], ['Phiếu hợp lệ']] });
  ops.push({ s: T, a: 'E3:E4', f: [[`=COUNTA(${KQ}B${KBQ_FIRST}:B${KBQ_LAST})`], [`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"HỢP LỆ")`]], bold: true });
  ops.push({ s: T, a: 'F3:F4', v: [['Phiếu lỗi'], ['Tờ trình thông qua']] });
  ops.push({ s: T, a: 'G3:G4', f: [[`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"LỖI*")`], [`=COUNTIF(R6:R35,"THÔNG QUA")&" / "&COUNTA(B6:B35)`]], bold: true });
  ops.push({ s: T, a: 'H3:H4', v: [['Kết quả chính thức'], ['Kết luận']] });
  ops.push({ s: T, a: 'I3:I4', f: [['=AND(C3="Đã nhập xong",G3=0,OR(C4="",C4=E3))'], ['=IF(COUNTA(B6:B35)=0,"CHƯA CÓ TỜ TRÌNH",IF(I3,"ĐÃ CÓ KẾT QUẢ CHÍNH THỨC","TẠM TÍNH – chưa nhập xong / còn phiếu lỗi / số tờ chưa khớp"))']], bold: true });
  const H = ['STT', 'Nội dung tờ trình', 'Loại nghị quyết', 'Tỷ lệ thông qua', 'So sánh', 'CP không được BQ – nhập thêm (ngoài phiếu "-")', 'Mẫu số (CP)',
    'Đồng ý (CP)', '%', 'Không đồng ý (CP)', '%', 'Không ý kiến (CP)', '%', 'Không hợp lệ (CP)', '%', 'Không biểu quyết / chưa thu (CP)', '%', 'Kết quả'];
  ops.push({ s: T, a: 'A5:R5', v: [H], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  ops.push({ s: T, a: 'A6:A35', v: rows(6, 35, r => [r - 5]), align: 'Center' });
  ops.push({ s: T, a: 'B6:F35', fill: INP, unlock: true });
  ops.push({ s: T, a: 'B6:B35', wrap: true });
  ops.push({ s: T, a: 'C6:C35', dv: Object.keys(TT_LOAI).join(',') });
  ops.push({ s: T, a: 'E6:E35', dv: '>,≥' });
  ops.push({ s: T, a: 'D6:D35', nf: '0%' });
  const sumX = (r, code) => `SUMIFS(${KQ}$E$${KBQ_FIRST}:$E$${KBQ_LAST},INDEX(${KQ}$F$${KBQ_FIRST}:$${TT_LAST_COL}$${KBQ_LAST},0,$A${r}),"${code}",${KQ}$AM$${KBQ_FIRST}:$AM$${KBQ_LAST},"HỢP LỆ")`;
  const sumIf = (r, code) => `=IF($B${r}="","",${sumX(r, code)})`;
  const pct = (r, c) => `=IF(OR($B${r}="",N($G${r})=0),"",${c}${r}/$G${r})`;
  ops.push({
    s: T, a: 'G6:R35', f: rows(6, 35, r => [
      `=IF($B${r}="","",'01_THONG_TIN'!$B$11-N($F${r})-${sumX(r, '-')})`,   // mẫu số: trừ CP phiếu "-" (lợi ích liên quan)
      sumIf(r, 1), pct(r, 'H'), sumIf(r, 2), pct(r, 'J'), sumIf(r, 3), pct(r, 'L'), sumIf(r, 'X'), pct(r, 'N'),
      `=IF($B${r}="","",$G${r}-$H${r}-$J${r}-$L${r}-$N${r})`, pct(r, 'P'),
      `=IF($B${r}="","",IF(OR($D${r}="",$E${r}=""),"CHƯA ĐẶT TỶ LỆ",IF(IF($E${r}="≥",$H${r}>=$D${r}*$G${r},$H${r}>$D${r}*$G${r}),IF($I$3,"THÔNG QUA","TẠM TÍNH: ĐẠT"),IF($I$3,"KHÔNG THÔNG QUA","TẠM TÍNH: CHƯA ĐẠT"))))`
    ])
  });
  ['F', 'G', 'H', 'J', 'L', 'N', 'P'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '#,##0' }));
  ['I', 'K', 'M', 'O', 'Q'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '0.00%' }));
  ops.push({ s: T, a: 'R6:R35', bold: true });
  ops.push({ s: T, w: { A: 5, B: 48, C: 13, D: 9, E: 7, F: 13, G: 13, H: 13, I: 8, J: 13, K: 8, L: 13, M: 8, N: 13, O: 8, P: 14, Q: 8, R: 22 } });

  // ===== 16_KP_TO_TRINH =====
  ops.push({ s: K, a: 'A1', v: [['NHẬP PHIẾU BIỂU QUYẾT TỜ TRÌNH']], bold: true, size: 14, color: NAVY });
  ops.push({ s: K, a: 'A2', v: [['Mỗi tờ phiếu 1 dòng. Mã phiếu BQ-xxxx (xxxx = STT cổ đông, giống mã HĐ-xxxx ở 04_DANG_KY). Ký hiệu từng tờ trình: 1 = Đồng ý, 2 = Không đồng ý, 3 = Không ý kiến, X = Không hợp lệ (đánh nhiều ô / tẩy xóa...), - = Không tính (cổ đông có lợi ích liên quan – CP bị loại khỏi mẫu số).']], italic: true, color: '#595959' });
  const L4 = [], L5 = [];
  for (let n = 1; n <= TT_MAX; n++) { L4.push(`=IF(INDEX('${T}'!$B$6:$B$35,${n})<>"",1,0)`); L5.push('TT ' + n); }
  ops.push({ s: K, a: 'E4', v: [['Tờ trình có nội dung →']], italic: true });
  ops.push({ s: K, a: `F4:${TT_LAST_COL}4`, f: [L4], color: '#808080', align: 'Center' });
  ops.push({ s: K, a: `A5:E5`, v: [['STT', 'Mã phiếu', 'Mã cổ đông', 'Tên cổ đông / người đại diện', 'CP biểu quyết']], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  ops.push({ s: K, a: `F5:${TT_LAST_COL}5`, v: [L5], bold: true, fill: HEAD, align: 'Center' });
  ops.push({ s: K, a: 'AJ5:AN5', v: [['Người nhập', 'Thời điểm', 'Ghi chú', 'Kiểm tra', 'Dòng 04']], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  const R6 = KBQ_FIRST, RN = KBQ_LAST;   // (biến dùng chung bên dưới)
  ops.push({ s: K, a: `B${R6}:B${RN}`, fill: INP, unlock: true });
  ops.push({ s: K, a: `F${R6}:${TT_LAST_COL}${RN}`, fill: INP, unlock: true, align: 'Center', dv: '1,2,3,X,-' });
  ops.push({ s: K, a: `AJ${R6}:AL${RN}`, fill: INP, unlock: true });
  ops.push({ s: K, a: `AK${R6}:AK${RN}`, nf: 'dd/mm/yyyy hh:mm' });
  ops.push({ s: K, a: `E${R6}:E${RN}`, nf: '#,##0' });
  ops.push({
    s: K, a: `A${R6}:A${RN}`, f: rows(R6, RN, r => [`=IF(B${r}="","",ROW()-5)`])
  });
  ops.push({
    s: K, a: `C${R6}:E${RN}`, f: rows(R6, RN, r => [
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$B$6:$B$${DL},AN${r}))`,
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$C$6:$C$${DL},AN${r}))`,
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$E$6:$E$${DL},AN${r}))`])
  });
  const rg = r => `F${r}:${TT_LAST_COL}${r}`;
  ops.push({
    s: K, a: `AM${R6}:AN${RN}`, f: rows(R6, RN, r => [
      `=IF(B${r}="","",IF(AN${r}="","LỖI: MÃ PHIẾU KHÔNG CÓ TRONG 04_DANG_KY",IF(COUNTIF($AN$${R6}:$AN$${RN},AN${r})>1,"LỖI: TRÙNG PHIẾU",IF(SUMPRODUCT((${rg(r)}<>"")*ISNA(MATCH(UPPER(${rg(r)}&""),{"1","2","3","X","-"},0)))>0,"LỖI: KÝ HIỆU SAI (chỉ 1/2/3/X/-)",IF(SUMPRODUCT(($F$4:$${TT_LAST_COL}$4=1)*(${rg(r)}=""))>0,"LỖI: THIẾU Ý KIẾN","HỢP LỆ")))))`,
      `=IF(B${r}="","",IFERROR(MATCH("HĐ-"&RIGHT("0000"&SUBSTITUTE(UPPER(TRIM(B${r})),"BQ-",""),4),'04_DANG_KY'!$F$6:$F$${DL},0),""))`])
  });
  const wK = { A: 5, B: 10, C: 15, D: 26, E: 12, AJ: 12, AK: 15, AL: 18, AM: 30, AN: 7 };
  for (let n = 1; n <= TT_MAX; n++) wK[TT_COL(n)] = 5;
  ops.push({ s: K, w: wK });
  return ops;
}

// mảng 2 chiều đúng kích thước vùng địa chỉ, toàn giá trị v
function grid(a, v) {
  const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a);
  const rN = (+(m[4] || m[2])) - (+m[2]) + 1, cN = colIndex(m[3] || m[1]) - colIndex(m[1]) + 1;
  return Array.from({ length: rN }, () => Array(cN).fill(v));
}

async function sheetsExist(names) {
  return Excel.run(async ctx => {
    const o = names.map(n => ctx.workbook.worksheets.getItemOrNullObject(n));
    o.forEach(x => x.load('name'));
    await ctx.sync();
    const out = {}; names.forEach((n, i) => out[n] = !o[i].isNullObject); return out;
  });
}

// Tạo 2 sheet (nếu chưa có) và dựng công thức / định dạng / bảo vệ
async function createTTSheets() {
  const ops = ttSpec();
  await Excel.run(async ctx => {
    const wss = ctx.workbook.worksheets, anchor = wss.getItemOrNullObject(SH.BLB);
    anchor.load('position'); await ctx.sync();
    let pos = anchor.isNullObject ? null : anchor.position + 1;
    const W = {};
    for (const n of [SH.TTR, SH.KBQ]) {
      const ws = wss.add(n); if (pos != null) { ws.position = pos++; }
      ws.tabColor = '#7030A0'; W[n] = ws;
    }
    await ctx.sync();
    for (const o of ops) {
      const ws = W[o.s];
      if (o.w) { for (const c in o.w) ws.getRange(`${c}:${c}`).format.columnWidth = o.w[c] * 7; continue; }
      const r = ws.getRange(o.a);
      if (o.v) r.values = o.v;
      if (o.f) r.formulas = o.f;
      if (o.nf) r.numberFormat = grid(o.a, o.nf);
      if (o.fill) r.format.fill.color = o.fill;
      if (o.bold) r.format.font.bold = true;
      if (o.italic) r.format.font.italic = true;
      if (o.color) r.format.font.color = o.color;
      if (o.size) r.format.font.size = o.size;
      if (o.wrap) r.format.wrapText = true;
      if (o.align) r.format.horizontalAlignment = o.align;
      if (o.unlock) r.format.protection.locked = false;
      if (o.dv) r.dataValidation.rule = { list: { inCellDropDown: true, source: o.dv } };
    }
    W[SH.TTR].getRange('A5:R35').format.borders.getItem('InsideHorizontal').style = 'Continuous';
    W[SH.TTR].getRange('A5:R35').format.verticalAlignment = 'Top';
    W[SH.TTR].freezePanes.freezeRows(5);
    W[SH.KBQ].freezePanes.freezeAt(W[SH.KBQ].getRange('A1:E5'));
    for (const n in W) W[n].protection.protect({ allowFormatColumns: true, allowFormatRows: true, allowAutoFilter: true });
    await ctx.sync();
  });
  await loadCap(true);
}

// Nâng cấp file tạo bằng bản cũ (≤ v1.10): thêm ký hiệu "-" = Không tính (cổ đông có lợi ích liên quan).
// Ghi lại: 15!G6:R35 (mẫu số trừ CP phiếu "-"), 16!AM:AN (kiểm tra chấp nhận "-"), danh sách chọn 16!F:AI.
async function ttUpgrade() {
  const ex = await sheetsExist([SH.TTR, SH.KBQ]); if (!ex[SH.TTR] || !ex[SH.KBQ]) return false;
  await loadCap();
  const cur = await Excel.run(async ctx => { const r = ctx.workbook.worksheets.getItem(SH.TTR).getRange('G6'); r.load('formulas'); await ctx.sync(); return String(r.formulas[0][0]); });
  if (cur.includes('"-"')) return false;
  if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on)) return false;
  const want = ttSpec().filter(o => (o.s === SH.TTR && (o.a === 'G6:R35' || o.a === 'A2:A2' || o.a === 'A2' || o.a === 'A5:R5')) ||
    (o.s === SH.KBQ && (o.a === 'A2' || /^AM\d+:AN\d+$/.test(o.a) || (o.dv && /^F\d+:/.test(o.a)))));
  await Excel.run(async ctx => {
    const W = {}, P = {};
    for (const n of [SH.TTR, SH.KBQ]) { W[n] = ctx.workbook.worksheets.getItem(n); W[n].protection.load('protected,options'); }
    await ctx.sync();
    for (const n in W) { P[n] = W[n].protection.protected ? JSON.parse(JSON.stringify(W[n].protection.options)) : null; if (P[n]) W[n].protection.unprotect(''); }
    await ctx.sync();
    try {
      for (const o of want) {
        const r = W[o.s].getRange(o.a);
        if (o.v) r.values = o.v;
        if (o.f) r.formulas = o.f;
        if (o.dv) { r.dataValidation.clear(); r.dataValidation.rule = { list: { inCellDropDown: true, source: o.dv } }; }
      }
      await ctx.sync();
    } finally {
      for (const n in W) if (P[n]) W[n].protection.protect(P[n]);   // luôn bảo vệ lại, kể cả khi lỗi giữa chừng
      await ctx.sync();
    }
  });
  await logNK('15_TO_TRINH, 16_KP_TO_TRINH', 'Nâng cấp: thêm ký hiệu "-" = Không tính (cổ đông có lợi ích liên quan), mẫu số tự trừ CP phiếu "-"', 'Cập nhật add-in v' + APP_VER);
  return true;
}
