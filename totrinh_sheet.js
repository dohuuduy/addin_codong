/* Tạo 2 sheet biểu quyết tờ trình (15_TO_TRINH, 16_KP_TO_TRINH) với công thức – file vẫn tự tính khi không có add-in */
'use strict';
const TT_MAX = 30;            // tối đa 30 tờ trình: 15_TO_TRINH dòng 6–35, 16_KP_TO_TRINH cột F–AI
const KBQ_FIRST = 6;
const kbqLast = () => CAP.last[SH.KBQ] || R(SH.DK);   // 16 có số dòng bằng sức chứa 04_DANG_KY (mở rộng cùng nhau)
const TT_COL = n => colLetter(4 + n);   // tờ trình số n → cột trong 16 (1 → F)
const TT_LAST_COL = TT_COL(TT_MAX);     // AI
const TT_LOAI = { 'Thông thường': [0.5, '>'], 'Đặc biệt': [0.65, '≥'], 'Khác': ['', '≥'] };
const BQ_CODE = { 1: 'Đồng ý', 2: 'Không đồng ý', 3: 'Không ý kiến', X: 'Không hợp lệ', '-': 'Không tính (có lợi ích liên quan)' };
// v1.13 – tùy chọn ở 15_TO_TRINH!L3:L4 và cột S:U
const TT_CHOT = ['Có', 'Không'];                                                           // L3: chốt mẫu số lúc biểu quyết (B8)
const TT_TRONG = ['Tính là Không ý kiến', 'Tính là Không hợp lệ', 'Không cho phép – báo lỗi'];  // L4: phiếu để trống 1 tờ trình (B9)
const TT_CONLAI = ['Đồng ý', 'Không đồng ý', 'Không ý kiến'];                                  // cột S: phần còn lại tính là (B10)
const TT_MARK = 'Chốt mẫu số lúc biểu quyết';                                                // nhãn K3 – dấu hiệu đã nâng cấp v1.13

// Danh sách thao tác dựng sheet: {s, a, v|f, nf, fill, bold, italic, color, size, wrap, align, unlock, dv, w, input}
// input: true = ô người dùng đã nhập – không ghi đè khi nâng cấp file cũ
function ttSpec() {
  const T = SH.TTR, K = SH.KBQ, ops = [], KBQ_LAST = kbqLast(), DL = R(SH.DK);
  const KQ = `'${K}'!`, TQ = `'${T}'!`, rows = (a, b, fn) => { const o = []; for (let r = a; r <= b; r++) o.push(fn(r)); return o; };
  const NAVY = '#17365D', HEAD = '#DDEBF7', INP = '#FFF2CC';

  // ===== 15_TO_TRINH =====
  ops.push({ s: T, a: 'A1', v: [['KIỂM PHIẾU BIỂU QUYẾT CÁC TỜ TRÌNH TẠI ĐẠI HỘI']], bold: true, size: 14, color: NAVY });
  ops.push({ s: T, a: 'A2', v: [['Nhập tờ trình ở cột B–F, S (ô vàng). Kết quả tự tính từ 16_KP_TO_TRINH. Mẫu số = CP dự họp (01_THONG_TIN!B11, hoặc số đã chốt ở cột T khi L3 = Có) trừ CP phiếu "-" (cổ đông có lợi ích liên quan) và CP nhập thêm ở cột F. Cột S: chỉ nhập phiếu thuộc các ý kiến ít – phần còn lại tự tính vào ý kiến đã chọn. Thông thường: TRÊN 50%; Đặc biệt: TỪ 65% (Điều lệ Đ21).']], italic: true, color: '#595959' });
  ops.push({ s: T, a: 'A3:B4', v: [['Trạng thái nhập phiếu', ''], ['Số phiếu thu về theo Ban kiểm phiếu (tờ)', '']], bold: true });
  ops.push({ s: T, a: 'C3:C4', v: [['Đang kiểm phiếu'], ['']], fill: INP, unlock: true, input: true });
  ops.push({ s: T, a: 'C3', dv: 'Đang kiểm phiếu,Đã nhập xong' });
  ops.push({ s: T, a: 'D3:D4', v: [['Phiếu đã nhập'], ['Phiếu hợp lệ']] });
  ops.push({ s: T, a: 'E3:E4', f: [[`=COUNTA(${KQ}B${KBQ_FIRST}:B${KBQ_LAST})`], [`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"HỢP LỆ")`]], bold: true });
  ops.push({ s: T, a: 'F3:F4', v: [['Phiếu lỗi'], ['Tờ trình thông qua']] });
  ops.push({ s: T, a: 'G3:G4', f: [[`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"LỖI*")`], [`=COUNTIF(R6:R35,"THÔNG QUA")&" / "&COUNTA(B6:B35)`]], bold: true });
  ops.push({ s: T, a: 'H3:H4', v: [['Kết quả chính thức'], ['Kết luận']] });
  ops.push({ s: T, a: 'I3:I4', f: [['=AND(C3="Đã nhập xong",G3=0,OR(C4="",C4=E3))'], ['=IF(COUNTA(B6:B35)=0,"CHƯA CÓ TỜ TRÌNH",IF(I3,"ĐÃ CÓ KẾT QUẢ CHÍNH THỨC","TẠM TÍNH – chưa nhập xong / còn phiếu lỗi / số tờ chưa khớp"))']], bold: true });
  // tùy chọn B8 / B9
  ops.push({ s: T, a: 'K3:K4', v: [[TT_MARK + ' (người đến sau không tính vào mẫu số)'], ['Phiếu để trống một tờ trình']], bold: true });
  ops.push({ s: T, a: 'L3:L4', v: [[TT_CHOT[0]], [TT_TRONG[0]]], fill: INP, unlock: true, input: 'new' });
  ops.push({ s: T, a: 'L3', dv: TT_CHOT.join(',') });
  ops.push({ s: T, a: 'L4', dv: TT_TRONG.join(',') });
  const H = ['STT', 'Nội dung tờ trình', 'Loại nghị quyết', 'Tỷ lệ thông qua', 'So sánh', 'CP không được BQ – nhập thêm (ngoài phiếu "-")', 'Mẫu số (CP)',
    'Đồng ý (CP)', '%', 'Không đồng ý (CP)', '%', 'Không ý kiến (CP)', '%', 'Không hợp lệ (CP)', '%', 'Không biểu quyết / chưa thu (CP)', '%', 'Kết quả',
    'Phần còn lại tính là (chỉ nhập ý kiến ít)', 'Mẫu số đã chốt (CP)', 'Thời điểm chốt mẫu số'];
  ops.push({ s: T, a: 'A5:U5', v: [H], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  ops.push({ s: T, a: 'A6:A35', v: rows(6, 35, r => [r - 5]), align: 'Center' });
  ops.push({ s: T, a: 'B6:F35', fill: INP, unlock: true });
  ops.push({ s: T, a: 'S6:U35', fill: INP, unlock: true });
  ops.push({ s: T, a: 'B6:B35', wrap: true });
  ops.push({ s: T, a: 'C6:C35', dv: Object.keys(TT_LOAI).join(',') });
  ops.push({ s: T, a: 'E6:E35', dv: '>,≥' });
  ops.push({ s: T, a: 'S6:S35', dv: TT_CONLAI.join(',') });
  ops.push({ s: T, a: 'D6:D35', nf: '0%' });
  ops.push({ s: T, a: 'U6:U35', nf: 'dd/mm/yyyy hh:mm' });
  const sumX = (r, code) => `SUMIFS(${KQ}$E$${KBQ_FIRST}:$E$${KBQ_LAST},INDEX(${KQ}$F$${KBQ_FIRST}:$${TT_LAST_COL}$${KBQ_LAST},0,$A${r}),"${code}",${KQ}$AM$${KBQ_FIRST}:$AM$${KBQ_LAST},"HỢP LỆ")`;
  const pct = (r, c) => `=IF(OR($B${r}="",N($G${r})=0),"",${c}${r}/$G${r})`;
  const blank = (r, i) => `IF(AND($S${r}="",$L$4="${TT_TRONG[i]}"),${sumX(r, '')},0)`;   // phiếu để trống tờ trình này (B9)
  ops.push({
    s: T, a: 'G6:R35', f: rows(6, 35, r => [
      // mẫu số: số đã chốt (B8) hoặc CP dự họp hiện tại, trừ CP nhập tay cột F và CP phiếu "-"
      `=IF($B${r}="","",IF(AND($L$3="${TT_CHOT[0]}",N($T${r})>0),$T${r},'01_THONG_TIN'!$B$11)-N($F${r})-${sumX(r, '-')})`,
      // B10: ý kiến chọn ở cột S = mẫu số trừ các ý kiến khác (gồm cả phiếu để trống / không nộp)
      `=IF($B${r}="","",IF($S${r}="${TT_CONLAI[0]}",$G${r}-${sumX(r, 2)}-${sumX(r, 3)}-${sumX(r, 'X')},${sumX(r, 1)}))`, pct(r, 'H'),
      `=IF($B${r}="","",IF($S${r}="${TT_CONLAI[1]}",$G${r}-${sumX(r, 1)}-${sumX(r, 3)}-${sumX(r, 'X')},${sumX(r, 2)}))`, pct(r, 'J'),
      `=IF($B${r}="","",IF($S${r}="${TT_CONLAI[2]}",$G${r}-${sumX(r, 1)}-${sumX(r, 2)}-${sumX(r, 'X')},${sumX(r, 3)}+${blank(r, 0)}))`, pct(r, 'L'),
      `=IF($B${r}="","",${sumX(r, 'X')}+${blank(r, 1)})`, pct(r, 'N'),
      `=IF($B${r}="","",$G${r}-$H${r}-$J${r}-$L${r}-$N${r})`, pct(r, 'P'),
      `=IF($B${r}="","",IF(OR($D${r}="",$E${r}=""),"CHƯA ĐẶT TỶ LỆ",IF(IF($E${r}="≥",$H${r}>=$D${r}*$G${r},$H${r}>$D${r}*$G${r}),IF($I$3,"THÔNG QUA","TẠM TÍNH: ĐẠT"),IF($I$3,"KHÔNG THÔNG QUA","TẠM TÍNH: CHƯA ĐẠT"))))`
    ])
  });
  ['F', 'G', 'H', 'J', 'L', 'N', 'P', 'T'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '#,##0' }));
  ['I', 'K', 'M', 'O', 'Q'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '0.00%' }));
  ops.push({ s: T, a: 'R6:R35', bold: true });
  ops.push({ s: T, w: { A: 5, B: 48, C: 13, D: 9, E: 7, F: 13, G: 13, H: 13, I: 8, J: 13, K: 8, L: 13, M: 8, N: 13, O: 8, P: 14, Q: 8, R: 22, S: 16, T: 14, U: 15 } });

  // ===== 16_KP_TO_TRINH =====
  ops.push({ s: K, a: 'A1', v: [['NHẬP PHIẾU BIỂU QUYẾT TỜ TRÌNH']], bold: true, size: 14, color: NAVY });
  ops.push({ s: K, a: 'A2', v: [['Mỗi tờ phiếu 1 dòng. Mã phiếu BQ-xxxx (xxxx = STT cổ đông, giống mã HĐ-xxxx ở 04_DANG_KY). Ký hiệu: 1 = Đồng ý, 2 = Không đồng ý, 3 = Không ý kiến, X = Không hợp lệ (đánh nhiều ô / tẩy xóa...), - = Không tính (cổ đông có lợi ích liên quan). Để trống: tính theo 15_TO_TRINH!L4, hoặc vào "phần còn lại" (cột S) nếu tờ trình đó có chọn.']], italic: true, color: '#595959' });
  const L3 = [], L4 = [], L5 = [];
  for (let n = 1; n <= TT_MAX; n++) {
    L3.push(`=IF(AND(${TQ}$L$4="${TT_TRONG[2]}",INDEX(${TQ}$S$6:$S$35,${n})=""),1,0)`);
    L4.push(`=IF(INDEX(${TQ}$B$6:$B$35,${n})<>"",1,0)`); L5.push('TT ' + n);
  }
  ops.push({ s: K, a: 'E3', v: [['Bắt buộc ghi ý kiến →']], italic: true });
  ops.push({ s: K, a: `F3:${TT_LAST_COL}3`, f: [L3], color: '#808080', align: 'Center' });
  ops.push({ s: K, a: 'E4', v: [['Tờ trình có nội dung →']], italic: true });
  ops.push({ s: K, a: `F4:${TT_LAST_COL}4`, f: [L4], color: '#808080', align: 'Center' });
  ops.push({ s: K, a: `A5:E5`, v: [['STT', 'Mã phiếu', 'Mã cổ đông', 'Tên cổ đông / người đại diện', 'CP biểu quyết']], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  ops.push({ s: K, a: `F5:${TT_LAST_COL}5`, v: [L5], bold: true, fill: HEAD, align: 'Center' });
  ops.push({ s: K, a: 'AJ5:AN5', v: [['Người nhập', 'Thời điểm', 'Ghi chú', 'Kiểm tra', 'Dòng 04']], bold: true, fill: HEAD, wrap: true, align: 'Center' });
  const R6 = KBQ_FIRST, RN = KBQ_LAST;
  ops.push({ s: K, a: `B${R6}:B${RN}`, fill: INP, unlock: true });
  ops.push({ s: K, a: `F${R6}:${TT_LAST_COL}${RN}`, fill: INP, unlock: true, align: 'Center', dv: '1,2,3,X,-' });
  ops.push({ s: K, a: `AJ${R6}:AL${RN}`, fill: INP, unlock: true });
  ops.push({ s: K, a: `AK${R6}:AK${RN}`, nf: 'dd/mm/yyyy hh:mm' });
  ops.push({ s: K, a: `E${R6}:E${RN}`, nf: '#,##0' });
  ops.push({ s: K, a: `A${R6}:A${RN}`, f: rows(R6, RN, r => [`=IF(B${r}="","",ROW()-5)`]) });
  ops.push({
    s: K, a: `C${R6}:E${RN}`, f: rows(R6, RN, r => [
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$B$6:$B$${DL},AN${r}))`,
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$C$6:$C$${DL},AN${r}))`,
      `=IF(AN${r}="","",INDEX('04_DANG_KY'!$E$6:$E$${DL},AN${r}))`])
  });
  const rg = r => `F${r}:${TT_LAST_COL}${r}`;
  ops.push({
    s: K, a: `AM${R6}:AN${RN}`, f: rows(R6, RN, r => [
      `=IF(B${r}="","",IF(AN${r}="","LỖI: MÃ PHIẾU KHÔNG CÓ TRONG 04_DANG_KY",IF(COUNTIF($AN$${R6}:$AN$${RN},AN${r})>1,"LỖI: TRÙNG PHIẾU",IF(SUMPRODUCT((${rg(r)}<>"")*ISNA(MATCH(UPPER(${rg(r)}&""),{"1","2","3","X","-"},0)))>0,"LỖI: KÝ HIỆU SAI (chỉ 1/2/3/X/-)",IF(SUMPRODUCT(($F$4:$${TT_LAST_COL}$4=1)*($F$3:$${TT_LAST_COL}$3=1)*(${rg(r)}=""))>0,"LỖI: THIẾU Ý KIẾN","HỢP LỆ")))))`,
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

// áp danh sách thao tác lên các sheet W[tên]; upgrade = true: bỏ qua ô người dùng đã nhập, xóa danh sách chọn cũ trước khi đặt
function ttApply(W, ops, upgrade) {
  for (const o of ops) {
    const ws = W[o.s];
    if (o.w) { for (const c in o.w) ws.getRange(`${c}:${c}`).format.columnWidth = o.w[c] * 7; continue; }
    const r = ws.getRange(o.a);
    if (o.v && !(upgrade && o.input === true)) r.values = o.v;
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
    if (o.dv) { if (upgrade) r.dataValidation.clear(); r.dataValidation.rule = { list: { inCellDropDown: true, source: o.dv } }; }
  }
  W[SH.TTR].getRange('A5:U35').format.borders.getItem('InsideHorizontal').style = 'Continuous';
  W[SH.TTR].getRange('A5:U35').format.verticalAlignment = 'Top';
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
    ttApply(W, ops, false);
    W[SH.TTR].freezePanes.freezeRows(5);
    W[SH.KBQ].freezePanes.freezeAt(W[SH.KBQ].getRange('A1:E5'));
    for (const n in W) W[n].protection.protect({ allowFormatColumns: true, allowFormatRows: true, allowAutoFilter: true });
    await ctx.sync();
  });
  await loadCap(true);
}

// Nâng cấp file tạo bằng bản cũ (≤ v1.12): ký hiệu "-" (v1.11) + chốt mẫu số, phiếu để trống, phần còn lại (v1.13).
// Dựng lại toàn bộ công thức / định dạng theo ttSpec(), KHÔNG ghi đè ô người dùng đã nhập (tờ trình, phiếu, trạng thái C3:C4).
async function ttUpgrade() {
  const ex = await sheetsExist([SH.TTR, SH.KBQ]); if (!ex[SH.TTR] || !ex[SH.KBQ]) return false;
  await loadCap();
  const cur = await Excel.run(async ctx => { const r = ctx.workbook.worksheets.getItem(SH.TTR).getRange('K3'); r.load('values'); await ctx.sync(); return String(r.values[0][0]); });
  if (cur.startsWith(TT_MARK)) return false;
  if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on)) return false;
  const ops = ttSpec();
  await Excel.run(async ctx => {
    const W = {}, P = {};
    for (const n of [SH.TTR, SH.KBQ]) { W[n] = ctx.workbook.worksheets.getItem(n); W[n].protection.load('protected,options'); }
    await ctx.sync();
    for (const n in W) { P[n] = W[n].protection.protected ? JSON.parse(JSON.stringify(W[n].protection.options)) : null; if (P[n]) W[n].protection.unprotect(''); }
    await ctx.sync();
    try {
      ttApply(W, ops, true);
      await ctx.sync();
    } finally {
      for (const n in W) if (P[n]) W[n].protection.protect(P[n]);   // luôn bảo vệ lại, kể cả khi lỗi giữa chừng
      await ctx.sync();
    }
  });
  await logNK('15_TO_TRINH, 16_KP_TO_TRINH', 'Nâng cấp sheet tờ trình: chốt mẫu số lúc biểu quyết (L3), phiếu để trống (L4), phần còn lại (cột S), ký hiệu "-"', 'Cập nhật add-in v' + APP_VER);
  return true;
}
