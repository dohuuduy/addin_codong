/* Tạo 2 sheet biểu quyết tờ trình (15_TO_TRINH, 16_KP_TO_TRINH) với công thức – file vẫn tự tính khi không có add-in */
'use strict';
const TT_MAX = 30;            // tối đa 30 tờ trình: 15_TO_TRINH dòng 6–35, 16_KP_TO_TRINH cột F–AI
const KBQ_FIRST = 6;
const kbqLast = () => CAP.last[SH.KBQ] || R(SH.DK);   // 16 có số dòng bằng sức chứa 04_DANG_KY (mở rộng cùng nhau)
const TT_COL = n => colLetter(4 + n);   // tờ trình số n → cột trong 16 (1 → F)
const TT_LAST_COL = TT_COL(TT_MAX);     // AI
const TT_LOAI = { 'Thông thường': [0.5, '>'], 'Đặc biệt': [0.65, '≥'], 'Khác': ['', '≥'] };
// Nhóm phải từ 65% (Điều lệ Đ21.1, Đ17, Đ55; LDN Đ148.1). Chỉ NHẮC theo tên tờ trình, không tự đổi loại – người dùng quyết.
const TT_65 = [
  [/(phát hành|chào bán).*(cổ phần|cổ phiếu)|loại cổ phần|tổng số cổ phần|(tăng|giảm) vốn|cổ tức bằng cổ phiếu|cổ phiếu thưởng/, 'loại cổ phần, tổng số cổ phần từng loại'],
  [/ngành,? nghề|lĩnh vực kinh doanh/, 'thay đổi ngành, nghề, lĩnh vực kinh doanh'],
  [/(cơ cấu|mô hình) (tổ chức|quản lý|quản trị)/, 'thay đổi cơ cấu tổ chức quản lý'],
  [/dự án|đầu tư|(bán|chuyển nhượng|thanh lý).*tài sản/, 'dự án đầu tư hoặc bán tài sản – nếu giá trị từ 35% tổng tài sản'],
  [/sáp nhập|hợp nhất (công ty|doanh nghiệp|với)|chia,? tách|(chia|tách) (công ty|doanh nghiệp)|chuyển đổi (công ty|doanh nghiệp|loại hình)|tổ chức lại|giải thể/, 'tổ chức lại, giải thể công ty'],
  [/gia hạn.*hoạt động/, 'gia hạn hoạt động công ty (Đ55)'],
  [/cổ phần ưu đãi/, 'quyền của cổ phần ưu đãi (Đ17; thay đổi bất lợi còn cần 75% cổ đông ưu đãi)'],
  [/(sửa|bổ sung|thay thế).*điều lệ|điều lệ.*(sửa|bổ sung)/, 'sửa Điều lệ – chỉ khi nội dung sửa chạm một mục thuộc nhóm 65%', true]
];
// → các mục 65% mà tên tờ trình có thể thuộc về; chac = true: bỏ mục chỉ cần xem lại nội dung (sửa Điều lệ)
const ttGoi65 = (ten, chac) => { const s = String(ten || '').normalize('NFC').toLowerCase(); return TT_65.filter(x => x[0].test(s) && !(chac && x[2])).map(x => x[1]); };
const BQ_CODE = { 1: 'Đồng ý', 2: 'Không đồng ý', 3: 'Không ý kiến', X: 'Không hợp lệ', '-': 'Không tính (có lợi ích liên quan)' };
// v1.13 – tùy chọn ở 15_TO_TRINH!L3:L4 và cột S:U
const TT_CHOT = ['Có', 'Không'];                                                           // L3: chốt mẫu số lúc biểu quyết (B8)
const TT_TRONG = ['Tính là Không ý kiến', 'Tính là Không hợp lệ', 'Không cho phép – báo lỗi'];  // L4: phiếu để trống 1 tờ trình (B9)
const TT_CONLAI = ['Đồng ý', 'Không đồng ý', 'Không ý kiến'];                                  // cột S: phần còn lại tính là (B10)
// v1.35 – R3: cách tính tỷ lệ, người dùng chọn theo Quy chế của kỳ. Trống = cách 0 (như trước v1.35)
const TT_CACH = ['CP dự họp', 'CP đã nộp phiếu', 'CP dự họp (không nộp = Đồng ý)'], TT_CACH_NHAN = 'Cách tính tỷ lệ';
const ttCach = v => Math.max(0, TT_CACH.indexOf(String(v == null ? '' : v)));
const TT_CACH_GT = [
  'Phiếu không nộp vẫn nằm trong mẫu số nhưng không thuộc ý kiến nào. Khác chữ "và biểu quyết" của Luật Doanh nghiệp Điều 148: khi có phiếu không nộp, có thể biến đạt thành không đạt.',
  'Mẫu số chỉ gồm phiếu đã nộp, kể cả phiếu để trống và phiếu không hợp lệ. Gần nhất với chữ "tham dự và biểu quyết" của Luật Doanh nghiệp Điều 148 và Điều lệ Điều 21. Luật không nói rõ phiếu trống, phiếu không hợp lệ có vào mẫu số không.',
  'Cổ phần không nộp phiếu được cộng vào Đồng ý.'];
const TT_CACH_CB = 'Cách này không khớp Luật Doanh nghiệp Điều 148 và Điều lệ Điều 21, có thể biến không đạt thành đạt. Quy chế có ghi cũng không thay được Luật và Điều lệ; phải hỏi luật sư trước khi dùng. Cổ đông có lợi ích liên quan mà không nộp phiếu: nhập CP của họ vào ô trừ thêm của tờ trình, nếu không sẽ bị tính là Đồng ý.';
const TT_MARK = 'Chốt mẫu số lúc biểu quyết';                                               // nhãn K3 – dấu hiệu đã nâng cấp v1.13

// Danh sách thao tác dựng sheet: {s, a, v|f, nf, fill, bold, italic, color, size, wrap, align, unlock, dv, w, input}
// input: true = ô người dùng đã nhập – không ghi đè khi nâng cấp file cũ
function ttSpec() {
  const T = SH.TTR, K = SH.KBQ, ops = [], KBQ_LAST = kbqLast(), DL = R(SH.DK);
  const KQ = `'${K}'!`, TQ = `'${T}'!`, rows = (a, b, fn) => { const o = []; for (let r = a; r <= b; r++) o.push(fn(r)); return o; };
  const CB = `$R$3="${TT_CACH[1]}"`, CC = `$R$3="${TT_CACH[2]}"`, CA = `AND($R$3<>"${TT_CACH[1]}",$R$3<>"${TT_CACH[2]}")`;   // cách tính: đã nộp phiếu / không nộp = Đồng ý / CP dự họp
  const NAVY = '#17365D', HEAD = '#1F4E78', INP = '#FFF2CC';   // cùng kiểu với các sheet khác của file

  // ===== 15_TO_TRINH =====
  ops.push({ s: T, a: 'A1:U35', font: 'Arial', size: 10 });
  ops.push({ s: T, a: 'V1:V35', font: 'Arial', size: 10, c: 1 });
  ops.push({ s: T, a: 'A1:U1', fill: NAVY, h: 28 });
  ops.push({ s: T, a: 'V1', fill: NAVY, c: 1 });
  ops.push({ s: T, a: 'A1', v: [['KIỂM PHIẾU BIỂU QUYẾT CÁC TỜ TRÌNH TẠI ĐẠI HỘI']], bold: true, size: 14, color: '#FFFFFF' });
  ops.push({ s: T, a: 'A2', v: [['Nhập tờ trình ở cột B–F, S (ô vàng). Kết quả tự tính từ 16_KP_TO_TRINH. Mẫu số theo cách chọn ở R3: CP dự họp (01_THONG_TIN!B11, hoặc số đã chốt ở cột T khi L3 = Có) trừ CP nhập thêm ở cột F, hoặc chỉ CP đã nộp phiếu; luôn trừ CP phiếu "-" (cổ đông có lợi ích liên quan). Cột S (chỉ dùng với cách "CP dự họp"): chỉ nhập phiếu thuộc các ý kiến ít – phần còn lại tự tính vào ý kiến đã chọn. Thông thường: TRÊN 50%; Đặc biệt: TỪ 65% (Điều lệ Đ21).']], italic: true, color: '#595959', c: 1 });
  ops.push({ s: T, a: 'A3:B4', v: [['Trạng thái nhập phiếu', ''], ['Số phiếu thu về theo Ban kiểm phiếu (tờ)', '']], bold: true });
  ops.push({ s: T, a: 'C3:C4', v: [['Đang kiểm phiếu'], ['']], fill: INP, unlock: true, input: true });
  ops.push({ s: T, a: 'C3', dv: 'Đang kiểm phiếu,Đã nhập xong' });
  ops.push({ s: T, a: 'D3:D4', v: [['Phiếu đã nhập'], ['Phiếu hợp lệ']] });
  ops.push({ s: T, a: 'E3:E4', f: [[`=COUNTA(${KQ}B${KBQ_FIRST}:B${KBQ_LAST})`], [`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"HỢP LỆ")`]], bold: true });
  ops.push({ s: T, a: 'F3:F4', v: [['Phiếu lỗi'], ['Tờ trình thông qua']] });
  ops.push({ s: T, a: 'G3:G4', f: [[`=COUNTIF(${KQ}AM${KBQ_FIRST}:AM${KBQ_LAST},"LỖI*")`], [`=COUNTIF(R6:R35,"THÔNG QUA")&" / "&COUNTA(B6:B35)`]], bold: true });
  ops.push({ s: T, a: 'H3:H4', v: [['Kết quả chính thức'], ['Kết luận']] });
  ops.push({ s: T, a: 'I3:I4', f: [[`=AND(C3="Đã nhập xong",G3=0,OR(AND(C4="",${CA}),AND(C4<>"",C4=E3)))`], ['=IF(COUNTA(B6:B35)=0,"CHƯA CÓ TỜ TRÌNH",IF(I3,"ĐÃ CÓ KẾT QUẢ CHÍNH THỨC","TẠM TÍNH – chưa nhập xong / còn phiếu lỗi / số tờ chưa nhập hoặc chưa khớp"))']], bold: true, c: 1 });
  // tùy chọn B8 / B9
  ops.push({ s: T, a: 'K3:K4', v: [[TT_MARK + ' (người đến sau không tính vào mẫu số)'], ['Phiếu để trống một tờ trình']], bold: true, align: 'Right' });
  // nhãn đầy đủ quá dài so với cột: chỉ hiển thị rút gọn, giá trị ô giữ nguyên
  ops.push({ s: T, a: 'K3', nf: ';;;"Chốt mẫu số"' });
  ops.push({ s: T, a: 'K4', nf: ';;;"Phiếu để trống"' });
  ops.push({ s: T, a: 'A4', h: 44 });
  ops.push({ s: T, a: 'L3:L4', v: [[TT_CHOT[0]], [TT_TRONG[0]]], fill: INP, wrap: true, bold: true, unlock: true, input: 'new' });
  ops.push({ s: T, a: 'L3', dv: TT_CHOT.join(',') });
  ops.push({ s: T, a: 'L4', dv: TT_TRONG.join(',') });
  ops.push({ s: T, a: 'Q3', v: [[TT_CACH_NHAN]], bold: true, align: 'Right', c: 1 });
  ops.push({ s: T, a: 'R3', v: [[TT_CACH[0]]], fill: INP, wrap: true, bold: true, unlock: true, input: true, dv: TT_CACH.join(','), c: 1 });
  const H = ['STT', 'Nội dung tờ trình', 'Loại nghị quyết', 'Tỷ lệ thông qua', 'So sánh', 'CP không được BQ – nhập thêm (ngoài phiếu "-")', 'Mẫu số (CP)',
    'Đồng ý (CP)', '%', 'Không đồng ý (CP)', '%', 'Không ý kiến (CP)', '%', 'Không hợp lệ (CP)', '%', 'Không nộp phiếu / chưa thu (CP)', '%', 'Kết quả',
    'Phần còn lại tính là (chỉ nhập ý kiến ít)', 'Mẫu số đã chốt (CP)', 'Thời điểm chốt mẫu số', 'Không nộp, tính là Đồng ý (CP)'];
  ops.push({ s: T, a: 'A5:V5', v: [H], bold: true, fill: HEAD, color: '#FFFFFF', wrap: true, align: 'Center', h: 54, c: 1 });
  ops.push({ s: T, a: 'A6:A35', v: rows(6, 35, r => [r - 5]), align: 'Center' });
  ops.push({ s: T, a: 'B6:F35', fill: INP, unlock: true });
  ops.push({ s: T, a: 'C6:F35', align: 'Center' });
  ops.push({ s: T, a: 'S6:U35', fill: INP, unlock: true });
  ops.push({ s: T, a: 'R6:U35', align: 'Center' });
  ops.push({ s: T, a: 'B6:B35', wrap: true });
  ops.push({ s: T, a: 'C6:C35', dv: Object.keys(TT_LOAI).join(',') });
  ops.push({ s: T, a: 'E6:E35', dv: '>,≥' });
  ops.push({ s: T, a: 'S6:S35', dv: TT_CONLAI.join(',') });
  ops.push({ s: T, a: 'D6:D35', nf: '0%' });
  ops.push({ s: T, a: 'U6:U35', nf: 'dd/mm/yyyy hh:mm' });
  const sumX = (r, code) => `SUMIFS(${KQ}$E$${KBQ_FIRST}:$E$${KBQ_LAST},INDEX(${KQ}$F$${KBQ_FIRST}:$${TT_LAST_COL}$${KBQ_LAST},0,$A${r}),"${code}",${KQ}$AM$${KBQ_FIRST}:$AM$${KBQ_LAST},"HỢP LỆ")`;
  const pct = (r, c) => `=IF(OR($B${r}="",N($G${r})=0),"",${c}${r}/$G${r})`;
  const blank = (r, i) => `IF(AND(OR($S${r}="",NOT(${CA})),$L$4="${TT_TRONG[i]}"),${sumX(r, '')},0)`;   // phiếu để trống tờ trình này (B9); cột S chỉ dùng với cách CP dự họp
  const NOP = `SUMIFS(${KQ}$E$${KBQ_FIRST}:$E$${KBQ_LAST},${KQ}$AM$${KBQ_FIRST}:$AM$${KBQ_LAST},"HỢP LỆ")`;   // CP của mọi phiếu đã nộp hợp lệ về hình thức (gồm phiếu trống, X, "-")
  const conLai = (r, i) => `AND($S${r}="${TT_CONLAI[i]}",${CA})`;
  ops.push({
    s: T, a: 'G6:R35', c: 1, f: rows(6, 35, r => [
      // mẫu số: cách "đã nộp phiếu" = CP phiếu đã nộp; hai cách kia = số đã chốt (B8) hoặc CP dự họp hiện tại, trừ CP nhập tay cột F. Luôn trừ CP phiếu "-"
      `=IF($B${r}="","",IF(${CB},${NOP},IF(AND($L$3="${TT_CHOT[0]}",N($T${r})>0),$T${r},'01_THONG_TIN'!$B$11)-N($F${r}))-${sumX(r, '-')})`,
      // B10: ý kiến chọn ở cột S = mẫu số trừ các ý kiến khác (gồm cả phiếu để trống / không nộp); cột V = CP không nộp tính là Đồng ý
      `=IF($B${r}="","",IF(${conLai(r, 0)},$G${r}-${sumX(r, 2)}-${sumX(r, 3)}-${sumX(r, 'X')},${sumX(r, 1)}+N($V${r})))`, pct(r, 'H'),
      `=IF($B${r}="","",IF(${conLai(r, 1)},$G${r}-${sumX(r, 1)}-${sumX(r, 3)}-${sumX(r, 'X')},${sumX(r, 2)}))`, pct(r, 'J'),
      `=IF($B${r}="","",IF(${conLai(r, 2)},$G${r}-${sumX(r, 1)}-${sumX(r, 2)}-${sumX(r, 'X')},${sumX(r, 3)}+${blank(r, 0)}))`, pct(r, 'L'),
      `=IF($B${r}="","",${sumX(r, 'X')}+${blank(r, 1)})`, pct(r, 'N'),
      `=IF($B${r}="","",IF(${CB},'01_THONG_TIN'!$B$11-${NOP},$G${r}-$H${r}-$J${r}-$L${r}-$N${r}))`, `=IF(OR($B${r}="",${CB},N($G${r})=0),"",$P${r}/$G${r})`,
      `=IF($B${r}="","",IF(OR($D${r}="",$E${r}=""),"CHƯA ĐẶT TỶ LỆ",IF(AND($S${r}<>"",NOT(${CA})),"CHƯA TÍNH ĐƯỢC: BỎ PHẦN CÒN LẠI (CỘT S)",IF(OR($G${r}<=0,AND(${CC},$G${r}-N($V${r})<=0)),"CHƯA TÍNH ĐƯỢC: KHÔNG CÓ PHIẾU",IF(AND(${CC},NOT($I$3)),"TẠM TÍNH: CHỜ ĐỦ PHIẾU",IF(IF($E${r}="≥",$H${r}>=$D${r}*$G${r},$H${r}>$D${r}*$G${r}),IF($I$3,"THÔNG QUA","TẠM TÍNH: ĐẠT"),IF($I$3,"KHÔNG THÔNG QUA","TẠM TÍNH: CHƯA ĐẠT")))))))`
    ])
  });
  ops.push({ s: T, a: 'V6:V35', c: 1, align: 'Center', nf: '#,##0', f: rows(6, 35, r => [`=IF(OR($B${r}="",NOT(${CC})),"",$G${r}-(${NOP}-${sumX(r, '-')}))`]) });
  ['F', 'G', 'H', 'J', 'L', 'N', 'P', 'T'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '#,##0' }));
  ['I', 'K', 'M', 'O', 'Q'].forEach(c => ops.push({ s: T, a: `${c}6:${c}35`, nf: '0.00%' }));
  ops.push({ s: T, a: 'R6:R35', bold: true });
  ops.push({ s: T, w: { A: 6, B: 52, C: 16, D: 15, E: 11, F: 18, G: 14, H: 18, I: 16, J: 16, K: 16, L: 22, M: 10, N: 14, O: 10, P: 16, Q: 10, R: 25, S: 20, T: 15, U: 18 } });
  ops.push({ s: T, w: { V: 16 }, c: 1 });

  // ===== 16_KP_TO_TRINH =====
  ops.push({ s: K, a: `A1:AN${KBQ_LAST}`, font: 'Arial', size: 10 });
  ops.push({ s: K, a: 'A1:AN1', fill: NAVY, h: 28 });
  ops.push({ s: K, a: 'A1', v: [['NHẬP PHIẾU BIỂU QUYẾT TỜ TRÌNH']], bold: true, size: 14, color: '#FFFFFF' });
  ops.push({ s: K, a: 'A2', v: [['Mỗi tờ phiếu 1 dòng. Mã phiếu BQ-xxxx (xxxx = STT cổ đông, giống mã HĐ-xxxx ở 04_DANG_KY). Ký hiệu: 1 = Đồng ý, 2 = Không đồng ý, 3 = Không ý kiến, X = Không hợp lệ (đánh nhiều ô / tẩy xóa...), - = Không tính (cổ đông có lợi ích liên quan). Để trống: tính theo 15_TO_TRINH!L4, hoặc vào "phần còn lại" (cột S) nếu tờ trình đó có chọn.']], italic: true, color: '#595959' });
  const L3 = [], L4 = [], L5 = [];
  for (let n = 1; n <= TT_MAX; n++) {
    L3.push(`=IF(AND(${TQ}$L$4="${TT_TRONG[2]}",OR(INDEX(${TQ}$S$6:$S$35,${n})="",NOT(${CA.replace(/\$R\$3/g, () => TQ + '$R$3')}))),1,0)`);
    L4.push(`=IF(INDEX(${TQ}$B$6:$B$35,${n})<>"",1,0)`); L5.push('TT ' + n);
  }
  ops.push({ s: K, a: 'E3', v: [['Bắt buộc ghi ý kiến →']], italic: true, align: 'Right' });
  ops.push({ s: K, a: `F3:${TT_LAST_COL}3`, f: [L3], color: '#808080', align: 'Center', c: 1 });
  ops.push({ s: K, a: 'E4', v: [['Tờ trình có nội dung →']], italic: true, align: 'Right' });
  ops.push({ s: K, a: `F4:${TT_LAST_COL}4`, f: [L4], color: '#808080', align: 'Center' });
  ops.push({ s: K, a: `A5:E5`, v: [['STT', 'Mã phiếu', 'Mã cổ đông', 'Tên cổ đông / người đại diện', 'CP biểu quyết']], bold: true, fill: HEAD, color: '#FFFFFF', wrap: true, align: 'Center', h: 32 });
  ops.push({ s: K, a: `F5:${TT_LAST_COL}5`, v: [L5], bold: true, fill: HEAD, color: '#FFFFFF', align: 'Center' });
  ops.push({ s: K, a: 'AJ5:AN5', v: [['Người nhập', 'Thời điểm', 'Ghi chú', 'Kiểm tra', 'Dòng 04']], bold: true, fill: HEAD, color: '#FFFFFF', wrap: true, align: 'Center' });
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
  ops.push({ s: K, a: `A${R6}:B${RN}`, align: 'Center' });
  ops.push({ s: K, a: `AK${R6}:AK${RN}`, align: 'Center' });
  ops.push({ s: K, a: `AN${R6}:AN${RN}`, align: 'Center', color: '#A6A6A6' });
  const wK = { A: 6, B: 12, C: 20, D: 36, E: 16, AJ: 20, AK: 17, AL: 26, AM: 32, AN: 9 };
  for (let n = 1; n <= TT_MAX; n++) wK[TT_COL(n)] = 6;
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
    if (o.w) { for (const c in o.w) ws.getRange(`${c}:${c}`).format.columnWidth = colPt(o.w[c]); continue; }
    const r = ws.getRange(o.a);
    if (o.v && !(upgrade && o.input === true && o.a !== 'R3')) r.values = o.v;
    if (o.f) r.formulas = o.f;
    if (o.font) r.format.font.name = o.font;
    if (o.h) r.format.rowHeight = o.h;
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
  if (upgrade === 'cach') { [W[SH.TTR].getRange('V5:V35'), W[SH.TTR].getRange('Q3:R3')].forEach(x => { keLuoi(x); x.format.verticalAlignment = 'Center'; }); return; }
  const L = kbqLast();
  for (const [n, a] of [[SH.TTR, 'A5:V35'], [SH.TTR, 'A3:L4'], [SH.TTR, 'Q3:R3'], [SH.KBQ, `A5:AN${L}`]]) keLuoi(W[n].getRange(a));
  W[SH.TTR].getRange('A3:V35').format.verticalAlignment = 'Center';
  W[SH.KBQ].getRange('A1:AN5').format.verticalAlignment = 'Center';
  if (!upgrade) { const m = W[SH.TTR].getRange('I4:J4'); m.merge(); m.format.wrapText = true; m.format.horizontalAlignment = 'Left'; }
}

// độ rộng cột theo số ký tự như trong Excel → điểm (đơn vị của Office.js)
function colPt(w) { return w * 5.25 + 3.75; }
function keLuoi(r, motDong) {
  for (const e of ['EdgeTop', 'EdgeBottom', 'EdgeLeft', 'EdgeRight', 'InsideVertical', ...(motDong ? [] : ['InsideHorizontal'])]) {
    const b = r.format.borders.getItem(e); b.style = 'Continuous'; b.color = '#BFBFBF';
  }
}
// tô màu theo kết quả – chỉ để dễ nhìn, lỗi thì bỏ qua (sheet vẫn dùng được)
async function ttMau() {
  const DO = ['#FFC7CE', '#9C0006'], XANH = ['#C6EFCE', '#006100'], VANG = ['#FFEB9C', '#9C6500'], XAM = ['#D9D9D9', '#404040'];
  try {
    await Excel.run(async ctx => {
      const T = ctx.workbook.worksheets.getItem(SH.TTR), K = ctx.workbook.worksheets.getItem(SH.KBQ), L = kbqLast();
      const chu = (r, t, m) => { const c = r.conditionalFormats.add('ContainsText'); c.textComparison.format.fill.color = m[0]; c.textComparison.format.font.color = m[1]; c.textComparison.rule = { operator: 'BeginsWith', text: t }; };
      const kq = T.getRange('R6:R35'), kt = K.getRange(`AM${KBQ_FIRST}:AM${L}`), v = K.getRange(`F${KBQ_FIRST}:${TT_LAST_COL}${L}`);
      chu(kq, 'KHÔNG', DO); chu(kq, 'THÔNG QUA', XANH); chu(kq, 'TẠM TÍNH', VANG); chu(kq, 'CHƯA', DO);
      chu(kt, 'LỖI', DO); chu(kt, 'HỢP LỆ', XANH);
      const x = v.conditionalFormats.add('Custom'); x.custom.rule.formula = '=F$4=0'; x.custom.format.fill.color = '#EDEDED';   // cột chưa có tờ trình
      for (const [k, m] of [['=2', DO], ['=3', VANG], ['="X"', XAM], ['="-"', ['#DDEBF7', '#1F4F7F']]]) {
        const c = v.conditionalFormats.add('CellValue'); c.cellValue.format.fill.color = m[0]; c.cellValue.format.font.color = m[1]; c.cellValue.rule = { formula1: k, operator: 'EqualTo' };
      }
      T.showGridlines = false; K.showGridlines = false;
      await ctx.sync();
    });
  } catch (e) { console.warn('ttMau', e); }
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
    await ctx.sync();
  });
  await ttMau();
  await Excel.run(async ctx => {
    for (const n of [SH.TTR, SH.KBQ]) ctx.workbook.worksheets.getItem(n).protection.protect({ allowFormatColumns: true, allowFormatRows: true, allowAutoFilter: true });
    await ctx.sync();
  });
  await loadCap(true);
}

// Nâng cấp file tạo bằng bản cũ (≤ v1.12): ký hiệu "-" (v1.11) + chốt mẫu số, phiếu để trống, phần còn lại (v1.13).
// Dựng lại toàn bộ công thức / định dạng theo ttSpec(), KHÔNG ghi đè ô người dùng đã nhập (tờ trình, phiếu, trạng thái C3:C4).
async function ttUpgrade() {
  const ex = await sheetsExist([SH.TTR, SH.KBQ]); if (!ex[SH.TTR] || !ex[SH.KBQ]) return false;
  await loadCap();
  const cur = (await read({ v: [SH.TTR, 'K3:R3'] })).v[0], co113 = String(cur[0]).startsWith(TT_MARK);
  if (co113 && cur[6] === TT_CACH_NHAN) return false;
  if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on) || phanChot('tt')) return false;
  // file đã có L3:L4 (v1.13+): chỉ thêm phần cách tính, không đụng lựa chọn và định dạng đang có
  const ops = co113 ? ttSpec().filter(o => o.c) : ttSpec();
  await Excel.run(async ctx => {
    const W = {}, P = {};
    for (const n of [SH.TTR, SH.KBQ]) { W[n] = ctx.workbook.worksheets.getItem(n); W[n].protection.load('protected,options'); }
    await ctx.sync();
    for (const n in W) { P[n] = W[n].protection.protected ? JSON.parse(JSON.stringify(W[n].protection.options)) : null; if (P[n]) W[n].protection.unprotect(''); }
    await ctx.sync();
    try {
      ttApply(W, ops, co113 ? 'cach' : true);
      await ctx.sync();
    } finally {
      for (const n in W) if (P[n]) W[n].protection.protect(P[n]);   // luôn bảo vệ lại, kể cả khi lỗi giữa chừng
      await ctx.sync();
    }
  });
  await logNK('15_TO_TRINH, 16_KP_TO_TRINH', 'Nâng cấp sheet tờ trình: ' + (co113 ? '' : 'chốt mẫu số lúc biểu quyết (L3), phiếu để trống (L4), phần còn lại (cột S), ký hiệu "-", ') + `thêm ô chọn cách tính tỷ lệ (R3), đang để "${TT_CACH[0]}" như trước`, 'Cập nhật add-in v' + APP_VER);
  return co113 ? 'Đã thêm ô chọn "Cách tính tỷ lệ" ở Tờ trình & kết quả. Đang để như trước nên kết quả không đổi. Nhớ Lưu (Ctrl+S).' : 'Đã nâng cấp sheet tờ trình: chốt mẫu số lúc biểu quyết, cách tính tỷ lệ, cách tính phiếu để trống, chỉ nhập ý kiến ít (phần còn lại tự tính). Nhớ Lưu (Ctrl+S).';
}
