/* In ấn – thư mời, phiếu bầu HĐQT / BKS, phiếu biểu quyết.
   Mẫu do người dùng chọn: Word (.docx, biến {ten_bien} – docxtemplater) hoặc Excel (một sheet trong file, ô chứa {ten_bien}).
   Mỗi cổ đông một phiếu: Word → 1 file nhiều trang hoặc mỗi cổ đông 1 file (.zip); Excel → sheet IN_TAM, mỗi cổ đông 1 trang in. */
const IN_SHEET = 'IN_TAM';
const IN_LENH = 'IN_LENH';               // sheet ẩn: add-in ghi lệnh in, macro trong ThisWorkbook in IN_TAM rồi ghi lại trạng thái
const IN_UV_MAX = 20, IN_TT_MAX = 30;
const IN_LOAI = [
  { id: 'thumoi', ten: 'Thư mời', word: 'templates/IN_ThuMoi.docx', sheet: 'MAU_THU_MOI', out: 'ThuMoi' },
  { id: 'hdqt', ten: 'Phiếu bầu HĐQT', word: 'templates/IN_PhieuBau_HDQT.docx', sheet: 'MAU_PHIEU_HDQT', out: 'PhieuBau_HDQT', bau: 'hdqt' },
  { id: 'bks', ten: 'Phiếu bầu BKS', word: 'templates/IN_PhieuBau_BKS.docx', sheet: 'MAU_PHIEU_BKS', out: 'PhieuBau_BKS', bau: 'bks' },
  { id: 'bq', ten: 'Phiếu biểu quyết', word: 'templates/IN_PhieuBieuQuyet.docx', sheet: 'MAU_PHIEU_BQ', out: 'PhieuBieuQuyet' }
];
const IN_MODES = {
  word: [['merge', '1 file Word – mỗi cổ đông 1 trang'], ['files', 'Mỗi cổ đông 1 file Word (gói .zip)']],
  excel: [['sheet', `Sheet ${IN_SHEET} – mỗi cổ đông 1 trang (Ctrl+P để in)`]]
};
SH.IA = '18_IN_AN';                       // sổ theo dõi in (add-in tự tạo khi in lần đầu)
const inLS = (k, v) => { try { if (v === undefined) return localStorage.getItem('dhd_in_' + k); localStorage.setItem('dhd_in_' + k, v); } catch (e) { return null; } };

const inMaCD = ma => { const t = norm(ma).toUpperCase().replace(/[^\x21-\x7e]/g, ''); return t ? 'CD-' + t : ''; };
// ---------- thông tin in trên thư mời + giấy ủy quyền (lưu ở 01_THONG_TIN dòng 68–84; bản cũ lưu ẩn ở khóa dhd_thumoi) ----------
// [khóa, nhãn, gợi ý, bắt buộc, theo từng lần họp]; đổi ngày họp ở 01_THONG_TIN thì các mục theo lần họp phải xác nhận lại
const TM_O = [
  ['loai_hop', 'Loại đại hội', 'thường niên hoặc bất thường', 1, 0], ['tru_so', 'Địa chỉ trụ sở chính', '', 1, 0], ['ma_dn', 'Mã số doanh nghiệp', '', 1, 0],
  ['dien_thoai', 'Điện thoại liên hệ', '', 0, 0], ['email', 'Email', '', 0, 0], ['website', 'Website công ty', '', 0, 0],
  ['chu_tich', 'Chủ tịch HĐQT ký thư mời', '', 1, 0], ['nhan_uq', 'Người của HĐQT nhận ủy quyền', 'VD: Ông/Bà … – Chủ tịch HĐQT. Để trống thì không in dòng này', 0, 0],
  ['gio_hop', 'Giờ họp', 'VD: 08 giờ 00', 1, 1], ['gio_don', 'Giờ đón khách', 'VD: 07 giờ 00', 0, 1], ['ngay_chot', 'Ngày chốt danh sách cổ đông', 'Không quá 10 ngày trước ngày gửi thư mời', 1, 1, 'date'],
  ['han_xac_nhan', 'Hạn xác nhận, gửi giấy ủy quyền', 'Chọn cả ngày và giờ', 1, 1, 'datetime-local'], ['ngay_thu', 'Ngày ký thư mời', 'Thư gửi chậm nhất 21 ngày trước ngày họp', 1, 1, 'date'],
  ['duong_dan', 'Đường dẫn xem và tải tài liệu họp', 'Địa chỉ trang có đủ chương trình, tài liệu, phiếu biểu quyết, dự thảo nghị quyết. Nên dưới 100 ký tự để mẫu Excel không bị cắt', 1, 1],
  ['noi_dung_hop', 'Nội dung họp (mỗi ý một dòng, tối đa 6 dòng)', '', 1, 1]
];
// ô chọn bằng lịch: file vẫn lưu chữ như cũ ("05/03/2027", "16 giờ 00 ngày 31/03/2027") để mẫu in không đổi
const tmLich = (s, t) => {               // chữ đã lưu → giá trị cho ô lịch; không đọc được thì ''
  const m = String(s || '').trim().match(t === 'date' ? /^()()(\d{1,2})\/(\d{1,2})\/(\d{4})$/ : /^(\d{1,2})\s*(?:giờ|h|:)\s*(\d{2})?\s*(?:phút)?,?\s*(?:ngày)?\s*(\d{1,2})\/(\d{1,2})\/(\d{4})$/i);
  if (!m) { const n = t === 'date' ? '' : tmLich(s, 'date'); return n && n + 'T00:00'; }      // hạn chỉ có ngày
  const [g, p, d, th, n] = [m[1], m[2], m[3], m[4], m[5]].map(x => +(x || 0)), k = new Date(Date.UTC(n, th - 1, d));
  if (k.getUTCDate() !== d || k.getUTCMonth() !== th - 1 || g > 23 || p > 59) return '';
  return `${n}-${pad2(th)}-${pad2(d)}` + (t === 'date' ? '' : `T${pad2(g)}:${pad2(p)}`);
};
const tmChu = v => { const [d, h] = v.split('T'), a = d.split('-').reverse().join('/'); return h && h !== '00:00' ? `${h.slice(0, 2)} giờ ${h.slice(3, 5)} ngày ${a}` : a; };
const TM_ND = '- Báo cáo của HĐQT, Ban Tổng Giám đốc, Ban kiểm soát;\n- Báo cáo tài chính đã kiểm toán;\n- Kế hoạch sản xuất kinh doanh;\n- Phân phối lợi nhuận, cổ tức; thù lao HĐQT, BKS;\n- Các nội dung khác thuộc thẩm quyền ĐHĐCĐ.';
// Khối ở 01_THONG_TIN: dòng 68 tiêu đề, 69–83 theo thứ tự TM_O, 84 = ngày họp lúc bấm Lưu. Ngày là ngày thật của Excel, còn lại là chữ
const TM_R = 68, TM_CUOI = TM_R + TM_O.length + 1, TM_HEAD = 'THÔNG TIN IN TRÊN THƯ MỜI', TM_CHUA = 'Chưa có ngày họp';
let TMS = null;                          // nội dung khối, đọc lại mỗi lần inData('thumoi'); null = file chưa có khối
const tmO = (s, t) => t ? inputToSerial(tmLich(s, t)) || (s ? "'" + s : '') : String(s || '');         // chữ → giá trị ghi vào ô; chữ không đọc được thành ngày thì có dấu ' để Excel không tự đoán
function tmTu(v, t, k) {                 // giá trị trong ô → chữ in; gõ nhầm trên sheet (năm vô lý, chỉ có giờ, ô lỗi) thì coi như chưa nhập
  if (t && isNum(v)) { if (v < 36526 || v >= 73416) return ''; return tmChu(t === 'date' ? serialToInputDate(v) : serialToInputDT(v)); }
  if (/^gio_/.test(k) && isNum(v)) { if (!(v % 1)) return ''; const p = Math.round(v % 1 * 1440); return `${pad2(Math.floor(p / 60) % 24)} giờ ${pad2(p % 60)}`; }
  const s = String(v == null ? '' : v).replace(/\r/g, '').trim(); return /^#(N\/A|REF!|VALUE!|NAME\?|DIV\/0!|NUM!|NULL!)$/.test(s) ? '' : !t ? s : tmLich(s, t) ? tmChu(tmLich(s, t)) : s.replace(/^'/, '');
}
function tmNhan(rows) {                  // rows = A68:B84
  if (!rows || !String(rows[0][0]).startsWith(TM_HEAD)) return null;
  const o = {}; TM_O.forEach((x, i) => { o[x[0]] = tmTu(rows[i + 1][1], x[5], x[0]); });
  const n = rows[TM_CUOI - TM_R][1]; o.ngay = n === '' || n == null ? null : num(n); return o;
}
const tmCot = o => [...TM_O.map(x => [tmO(o[x[0]], x[5])]), [o.ngay == null ? '' : num(o.ngay) || TM_CHUA]];
// Thêm khối vào 01_THONG_TIN nếu chưa có, chuyển thông tin đang lưu ẩn trong file sang
async function ensureTmRows() {
  if (ensureTmRows.done || S.locked || khoaDo() || dangChotKy() || (KHOA() && KHOA().on)) return false;
  let khac = ''; const cu = sget('dhd_thumoi'), them = await Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.TT), a = ws.getRange(`A${TM_R}:C${TM_CUOI}`);
    a.load('values,formulas'); ws.protection.load('protected,options'); await ctx.sync();
    if (String(a.values[0][0]).startsWith(TM_HEAD)) { const co = tmNhan(a.values); if (cu) khac = nkDoi(TM_O.map(x => [x[1], cu[x[0]] || '', co[x[0]] || ''])); return false; }
    if (a.formulas.some(r => r.some(v => v !== ''))) throw new Error(`Dòng ${TM_R}–${TM_CUOI} của 01_THONG_TIN đang có dữ liệu – chưa thêm được khu thông tin thư mời.`);
    const prot = ws.protection.protected, opts = prot ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (prot) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      const b = ws.getRange(`B${TM_R + 1}:B${TM_CUOI}`), dau = tmCot(Object.assign({ ngay: null }, tmDoc()));
      b.numberFormat = [...TM_O.map(x => [x[5] === 'date' ? 'dd/mm/yyyy' : x[5] ? 'hh" giờ "mm" ngày "dd/mm/yyyy' : '@']), ['dd/mm/yyyy']];      // chữ (@): giữ số 0 đầu, "- …" không bị hiểu là công thức
      await ctx.sync();
      a.values = [[TM_HEAD, '', 'Nhập ở đây hoặc ở màn In thư mời & phiếu của add-in'], ...TM_O.map((x, i) => [x[1] + (x[3] ? ' *' : ''), dau[i][0], x[2]]),
        ['Đã xem lại cho ngày họp', dau[TM_O.length][0], 'Add-in tự ghi khi bấm Lưu ở màn In thư mời & phiếu. Đổi ngày họp thì phải xem lại và bấm Lưu lần nữa']];
      const h = ws.getRange(`A${TM_R}:C${TM_R}`); h.format.font.bold = true; h.format.fill.color = '#D9E1F2'; h.format.font.color = '#17365D';
      const k = ws.getRange(`A${TM_R + 1}:C${TM_CUOI}`); keLuoi(k); ws.getRange(`A${TM_R}:C${TM_CUOI}`).format.font.name = 'Arial'; ws.getRange(`A${TM_R}:C${TM_CUOI}`).format.font.size = 10; k.format.wrapText = true; k.format.verticalAlignment = 'Center';
      b.format.protection.locked = false; b.format.fill.color = '#FFF2CC'; b.format.horizontalAlignment = 'Left';
      const g = ws.getRange(`C${TM_R + 1}:C${TM_CUOI}`); g.format.font.color = '#7F7F7F'; g.format.font.italic = true;
      k.format.autofitRows(); await ctx.sync();
    } finally { if (prot) { ws.protection.protect(opts); await ctx.sync(); } }
    return true;
  });
  ensureTmRows.done = true;
  if (khac) await logNK('01_THONG_TIN', 'Bỏ thông tin thư mời lưu ẩn từ bản cũ, giữ nội dung trên sheet. Khác nhau (ẩn → sheet): ' + khac, 'Cập nhật add-in v' + APP_VER);
  if (cu) await sset({ dhd_thumoi: null });                  // từ đây sheet là nơi lưu duy nhất
  if (them) await logNK(`01_THONG_TIN!A${TM_R}:C${TM_CUOI}`, 'Thêm khu thông tin in trên thư mời' + (cu ? ', chuyển nội dung đã nhập trước đây sang' : ''), 'Cập nhật add-in v' + APP_VER);
  return them;
}
const tmDoc = () => Object.assign({ loai_hop: 'thường niên', noi_dung_hop: TM_ND }, TMS || sget('dhd_thumoi') || {});
const tmNgay = () => { const o = TMS || sget('dhd_thumoi'); return !o || o.ngay == null ? null : Math.floor(num(o.ngay)); };     // null = chưa bấm Lưu lần nào
const tmCu = d5 => { const n = tmNgay(); return n !== null && n !== Math.floor(num(d5)); };      // đã nhập cho ngày họp khác
const tmThieu = d5 => { const o = tmDoc(), cu = tmNgay() === null || tmCu(d5); return TM_O.filter(x => x[3] && (cu && x[4] || !String(o[x[0]] || '').trim())).map(x => x[1]); };
// số dòng nội dung họp khi in (cột in chứa khoảng 52 ký tự)
const tmDong = s => String(s || '').split('\n').reduce((n, x) => n + Math.max(1, Math.ceil(x.length / 52)), 0);
function tmBien(d5) {
  const o = tmDoc(), cu = tmNgay() === null || tmCu(d5), V = {};
  TM_O.forEach(([k, , , bb, ky]) => { const v = cu && ky ? '' : String(o[k] || '').trim(); V[k] = v || (bb ? '....................' : ''); });
  V.loai_hop = V.loai_hop.toLowerCase(); V.loai_hop_hoa = V.loai_hop.toUpperCase();
  V.lien_he = [['Điện thoại', V.dien_thoai], ['Email', V.email], ['Website', V.website]].filter(x => x[1]).map(x => x.join(': ')).join(' · ');
  V.don_khach = V.gio_don ? ` (đón khách từ ${V.gio_don})` : '';
  V.dong_nhan_uq = V.nhan_uq ? '☐ ' + V.nhan_uq : '';
  V.bau_cu = S.bau === 'none' ? '' : ', bầu cử'; V.ds_ung_vien = S.bau === 'none' ? '' : ', danh sách ứng viên';
  return V;
}
// ---------- dữ liệu ----------
async function inData(loai) {
  const q = { tt: [SH.TT, 'A4:B18'], uv: [SH.UV, 'A5:F44'] };
  if (loai === 'thumoi') { q.cd = [SH.CD, `A5:M${R(SH.CD)}`]; q.tm = [SH.TT, `A${TM_R}:B${TM_CUOI}`]; } else q.dk = [SH.DK, `A6:O${R(SH.DK)}`];
  const r = await read(q); if (loai === 'thumoi') TMS = tmNhan(r.tm);
  let hasTTR = null;                    // null = không cần; true/false = có/không đọc được 15_TO_TRINH
  if (loai === 'bq') { try { r.ttr = (await read({ t: [SH.TTR, 'A6:B35'] })).t; hasTTR = true; } catch (e) { r.ttr = []; hasTTR = false; } }
  const T = n => r.tt[n - 4][1];
  const d5 = T(5), dt = isNum(d5) && d5 ? serialToDate(d5) : null;
  const C = {
    cong_ty: T(4), ngay_dh: fmtD(d5), ngay: dt ? pad2(dt.getUTCDate()) : '....', thang: dt ? pad2(dt.getUTCMonth() + 1) : '....', nam: dt ? dt.getUTCFullYear() : '........',
    dia_diem: T(17), nhiem_ky: T(18), so_tv_hdqt: T(9), so_tv_bks: T(10), ngay_in: fmtDT(nowSerial()), nguoi_in: S.user
  };
  if (loai === 'thumoi') Object.assign(C, tmBien(d5));
  const RAW = {};                       // số gốc – ô Excel chỉ chứa đúng {bien} thì ghi số (giữ định dạng số của ô)
  const lists = {};
  if (loai === 'hdqt' || loai === 'bks') {
    const nh = loai === 'hdqt' ? 'HĐQT' : 'BKS';
    const U = r.uv.filter(v => v[1] === nh && String(v[3]).trim()).sort((a, b) => num(a[0]) - num(b[0]));
    lists.ung_vien = U.map((v, i) => ({ stt: i + 1, ho_ten: v[3], ma: v[2] }));
    lists.so_uv = U.length;
    for (let i = 1; i <= IN_UV_MAX; i++) { const u = lists.ung_vien[i - 1]; lists[`uv_${i}_stt`] = u ? u.stt : ''; lists[`uv_${i}_ten`] = u ? u.ho_ten : ''; lists[`uv_${i}_ma`] = u ? u.ma : ''; }
  }
  if (loai === 'bq') {
    const L = (r.ttr || []).filter(v => String(v[1]).trim());
    lists.to_trinh = L.map((v, i) => ({ so: v[0] || i + 1, noi_dung: v[1] }));
    lists.so_to_trinh = L.length;
    for (let i = 1; i <= IN_TT_MAX; i++) { const t = lists.to_trinh[i - 1]; lists[`tt_${i}_so`] = t ? t.so : ''; lists[`tt_${i}_noi_dung`] = t ? t.noi_dung : ''; }
  }
  let recs = [];
  if (loai === 'thumoi') {
    recs = r.cd.map((v, i) => ({ row: 5 + i, v })).filter(x => String(x.v[1]).trim() || String(x.v[2]).trim()).map(({ row, v }) => ({
      key: 'r' + row, stt: num(v[0]) || row - 4, ma: String(v[1]), cd: String(v[1]), ten: v[2], cp: num(v[3]), ci: num(v[4]) > 0,
      V: { ma_quet: inMaCD(v[1]), stt: num(v[0]) || row - 4, ma_cd: String(v[1]), ho_ten: v[2], so_cp: fmtN(v[3], 0), so_dksh: String(v[9] == null ? '' : v[9]), sdt: String(v[10] == null ? '' : v[10]), dia_chi: v[11] || '' },
      R: { so_cp: num(v[3]) }
    }));
  } else {
    const col = loai === 'bks' ? { code: 7, q: 8, thu: 11, seats: 10 } : { code: 5, q: 6, thu: 10, seats: 9 };
    recs = r.dk.map((v, i) => ({ row: 6 + i, v })).filter(x => /^HĐ-\d+$/.test(String(x.v[5]))).map(({ row, v }) => {
      const n = +String(v[5]).slice(3), code = loai === 'bq' ? 'BQ-' + pad4(n) : String(v[col.code]);
      return {
        key: 'r' + row, stt: n, ma: code, cd: String(v[1]), ten: v[2], cp: num(v[4]), thu: loai === 'bq' ? '' : String(v[col.thu]),
        V: { ma_quet: { hdqt: 'HD-', bks: 'BK-', bq: 'BQ-' }[loai] + pad4(n), stt: n, ma_phieu: code, ma_cd: String(v[1]), ho_ten: v[2], so_cp: fmtN(v[4], 0), tong_quyen_bau: loai === 'bq' ? '' : fmtN(v[col.q], 0),
          so_tv_bau: loai === 'bq' ? '' : T(col.seats), hinh_thuc: v[13] || '', nguoi_uq: v[14] || '' },
        R: { so_cp: num(v[4]), tong_quyen_bau: loai === 'bq' ? '' : num(v[col.q]) }
      };
    });
  }
  return { C, lists, recs, hasTTR, d5 };
}
// n0 = số lần phiếu này đã in trước đó
const inRecData = (d, x, n0 = 0) => Object.assign({ qr: x.V.ma_quet, ma_vach: x.V.ma_quet, lan_in: n0 + 1, in_lai: n0 ? `IN LẠI (lần ${n0 + 1})` : '' }, d.C, d.lists, x.V);

// ---------- sổ theo dõi in 18_IN_AN ----------
const IA_HEAD = ['Thời điểm', 'Người in', 'Loại', 'Mã phiếu / Mã CĐ', 'Mã CĐ', 'Họ tên', 'Số bản', 'Cách in', 'Mẫu', 'Lần', 'Ghi chú'], IA_FIRST = 5;
const iaKey = (loai, ma) => loai + '|' + ma;
async function iaRows(ctx) {              // → {ws, last, rows} ; ws = null nếu chưa có sheet
  const ws = ctx.workbook.worksheets.getItemOrNullObject(SH.IA); ws.load('name'); await ctx.sync();
  if (ws.isNullObject) return { ws: null, last: IA_FIRST - 1, rows: [] };
  const u = ws.getUsedRange(true); u.load('rowIndex,rowCount'); await ctx.sync();
  const last = Math.max(IA_FIRST - 1, u.rowIndex + u.rowCount); if (last < IA_FIRST) return { ws, last, rows: [] };
  const g = ws.getRange(`A${IA_FIRST}:K${last}`); g.load('values'); await ctx.sync();
  return { ws, last, rows: g.values.filter(v => String(v[3]) !== '') };
}
const iaCount = rows => { const m = new Map(); rows.forEach(v => { const k = iaKey(v[2], String(v[3])), o = m.get(k) || { n: 0 }; o.n++; o.luc = v[0]; o.cach = v[7]; m.set(k, o); }); return m; };
async function iaRead() { return iaCount((await Excel.run(iaRows)).rows); }
async function iaAdd(L, tplTen, recs, cp, cach, note) {
  await Excel.run(async ctx => {
    let { ws, last, rows } = await iaRows(ctx); const M = iaCount(rows);
    if (!ws) {
      ws = ctx.workbook.worksheets.add(SH.IA); ws.tabColor = '#7F6000';
      ws.getRange('A1').values = [['SỔ THEO DÕI IN THƯ MỜI VÀ PHIẾU']]; ws.getRange('A1').format.font.bold = true; ws.getRange('A1').format.font.size = 14; ws.getRange('A1').format.font.color = '#FFFFFF';
      ws.getRange('A:K').format.font.name = 'Arial'; ws.getRange('A1:K1').format.fill.color = '#17365D'; ws.getRange('A1:K1').format.rowHeight = 28; ws.getRange('A1:K1').format.verticalAlignment = 'Center';
      ws.getRange('A2').values = [['Add-in tự ghi mỗi lần in hoặc xuất phiếu. "Lần" từ 2 trở lên là IN LẠI. "In thẳng" = macro đã gửi ra máy in; "Sheet Excel" / "File Word" = đã tạo phiếu để người dùng tự in.']];
      ws.getRange('A2').format.font.italic = true;
      const h = ws.getRange('A4:K4'); h.values = [IA_HEAD]; h.format.font.bold = true; h.format.fill.color = '#1F4E78'; h.format.font.color = '#FFFFFF'; h.format.wrapText = true; h.format.horizontalAlignment = 'Center'; h.format.verticalAlignment = 'Center'; h.format.rowHeight = 32;
      [18, 20, 20, 14, 20, 34, 9, 15, 46, 8, 36].forEach((w, i) => { ws.getRange(`${colLetter(i)}:${colLetter(i)}`).format.columnWidth = colPt(w); });
      ws.freezePanes.freezeRows(4);
    } else { ws.protection.load('protected'); await ctx.sync(); if (ws.protection.protected) ws.protection.unprotect(); }
    const now = nowSerial(), out = recs.map(x => { const n = ((M.get(iaKey(L.ten, x.ma)) || {}).n || 0) + 1; return [now, S.user || '', L.ten, x.ma, x.cd, x.ten, cp, cach, tplTen, n, [n > 1 ? 'IN LẠI' : '', note || ''].filter(Boolean).join(' – ')]; });
    const g = ws.getRange(`A${last + 1}:K${last + out.length}`);
    g.numberFormat = out.map(() => ['dd/mm/yyyy hh:mm', '@', '@', '@', '@', '@', '0', '@', '@', '0', '@']);
    g.values = out;
    ws.protection.protect({ allowAutoFilter: true, allowFormatColumns: true, allowFormatRows: true });
    await ctx.sync();
  });
}
// kỳ mới: xóa sổ in của kỳ cũ (nếu không, phiếu kỳ mới sẽ bị coi là in lại)
async function iaClear() {
  await Excel.run(async ctx => {
    const { ws, last } = await iaRows(ctx); if (!ws || last < IA_FIRST) return;
    ws.protection.unprotect(); ws.getRange(`A${IA_FIRST}:K${last}`).clear('Contents');
    ws.protection.protect({ allowAutoFilter: true, allowFormatColumns: true, allowFormatRows: true }); await ctx.sync();
  });
}

// ---------- Word ----------
async function inWordBuf(t) { await loadWordLibs(); return t.b64 ? b64ToBuf(t.b64) : await (await fetch(t.file + '?v=' + APP_VER)).arrayBuffer(); }
function inRender(buf, data) {
  const d = new window.docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, nullGetter: () => '' });
  d.render(data); return d.getZip();
}
const inStamp = () => (d => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`)(new Date());
const inFileName = (L, D) => `${L.out}_${pad4(num(D.stt))}_${safeName(D.ho_ten || '').slice(0, 40) || 'co_dong'}`;
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
async function inWord(t, L, datas, mode) {
  const buf = await inWordBuf(t);
  datas = datas.map(D => Object.assign({}, D, D.ma_quet ? { qr: MV_TAG('qr', D.ma_quet), ma_vach: MV_TAG('vach', D.ma_quet) } : {}));   // thẻ → ảnh sau khi trộn
  if (datas.length === 1) {
    const z = mvWord(inRender(buf, datas[0])); const name = inFileName(L, datas[0]) + '.docx';
    saveBlob(z.generate({ type: 'blob', mimeType: DOCX_MIME, compression: 'DEFLATE' }), name); return name;
  }
  if (mode === 'files') {
    const out = new PizZip(), used = new Set();
    datas.forEach(D => { let n = inFileName(L, D); while (used.has(n)) n += '_'; used.add(n); out.file(n + '.docx', mvWord(inRender(buf, D)).generate({ type: 'uint8array', compression: 'DEFLATE' })); });
    const name = `${L.out}_${datas.length}_phieu_${inStamp()}.zip`;
    saveBlob(out.generate({ type: 'blob', mimeType: 'application/zip', compression: 'DEFLATE' }), name); return name;
  }
  // 1 file: ghép phần thân của từng bản đã trộn, ngắt trang giữa các cổ đông; giữ section (khổ giấy, lề) của mẫu
  const first = inRender(buf, datas[0]);
  if (first.file(/^word\/(header|footer)\d*\.xml$/).some(f => f.asText().includes('⟦'))) throw new Error('Mẫu đặt mã QR / mã vạch ở đầu trang hoặc chân trang nên mọi trang sẽ trùng một mã. Chuyển mã vào phần thân của mẫu, hoặc chọn "Mỗi cổ đông 1 file Word".');
  const x0 = first.file('word/document.xml').asText();
  const iB = x0.indexOf('<w:body>') + 8, head = x0.slice(0, iB);
  const split = xml => { const b = xml.slice(xml.indexOf('<w:body>') + 8, xml.lastIndexOf('</w:body>')); const m = /<w:sectPr[\s\S]*?<\/w:sectPr>\s*$/.exec(b); return m ? [b.slice(0, m.index), m[0]] : [b, '']; };
  const [b0, sect] = split(x0), parts = [b0];
  for (let k = 1; k < datas.length; k++) parts.push(split(inRender(buf, datas[k]).file('word/document.xml').asText())[0]);
  first.file('word/document.xml', head + parts.join('<w:p><w:r><w:br w:type="page"/></w:r></w:p>') + sect + '</w:body></w:document>');
  mvWord(first);
  const name = `${L.out}_${datas.length}_phieu_${inStamp()}.docx`;
  saveBlob(first.generate({ type: 'blob', mimeType: DOCX_MIME, compression: 'DEFLATE' }), name); return name;
}

// ---------- Excel ----------
const PAPER = { A4: [595.3, 841.9], A5: [419.5, 595.3], A3: [841.9, 1190.6], Letter: [612, 792], Legal: [612, 1008] };
// Khổ giấy của phiếu biểu quyết, phiếu bầu HĐQT / BKS: chọn ở màn in, mỗi loại nhớ riêng trên máy (kho_bq, kho_hdqt, kho_bks). 'mau' = theo Page Setup của sheet mẫu, giữ nguyên bố cục
const IN_KHO = [['mau', 'Theo sheet mẫu'], ['A4d', 'A4 đứng'], ['A4n', 'A4 ngang'], ['A5d', 'A5 đứng'], ['A5n', 'A5 ngang']];
function inKho(loai) { const k = loai !== 'thumoi' && IN_KHO.slice(1).find(x => x[0] === inLS('kho_' + loai)); return k ? { giay: k[0].slice(0, 2), ngang: k[0][2] === 'n', ten: k[1], le: k[0][1] === '4' ? 34 : 22 } : null; }
const inDo = document.createElement('canvas').getContext('2d');
function inDong(t, W, z, phong, dam) {      // số dòng khi chữ tự xuống dòng trong bề rộng W (điểm)
  inDo.font = `${dam ? 'bold ' : ''}${z}px "${phong}"`; let n = 0;
  t.split('\n').forEach(d => { let x = 0; n++; d.split(' ').forEach(c => { const l = inDo.measureText(c + ' ').width * 1.05; if (x && x + l > W) { n++; x = 0; } x += l; while (x > W) { n++; x -= W; } }); });
  return n;
}
// Dàn một phiếu cho vừa khít trang PW × PH: giãn cột hết bề ngang, tính lại số dòng chữ, lấy tỷ lệ in lớn nhất mà vẫn đủ chiều cao, rồi chia chỗ thừa cho các dòng.
// o: ô có chữ {i,j,h,w,z,phong,dam,wr,nd,co,L}, co = tự thu nhỏ chữ, it = cao ít nhất trên giấy · ma: ô mã {i,j,h,w,cao,rong}, cỡ tối thiểu trên giấy · cw, rh: cỡ cột, dòng của mẫu (0 = đang ẩn, giữ ẩn)
function inCanh(o, ma, cw, rh, PW, PH) {
  const tong = a => a.reduce((x, y) => x + y, 0), bw = tong(cw), H = rh.length, chu = new Set(), nd = new Set(), cot = new Set(), ky = rh.map(() => 0);
  [...o, ...ma].forEach(x => { for (let i = x.i; i < x.i + x.h; i++) if (rh[i]) { chu.add(i); if (x.nd) nd.add(i); } if (x.nd && x.wr) for (let j = x.j; j < x.j + x.w; j++) cot.add(j); });
  for (let i = 0; i < H;) {      // khoảng trống cuối phiếu, hoặc khoảng trống lớn giữa hai dòng chữ, là chỗ ký: ít nhất 1,6 cm trên giấy
    if (chu.has(i)) { i++; continue; }
    const L = []; while (i < H && !chu.has(i)) { if (rh[i]) L.push(i); i++; }
    if (i === H || tong(L.map(k => rh[k])) >= 40) L.forEach(k => { ky[k] = L.length; });
  }
  const rong = (x, c, s) => tong(c.slice(x.j, x.j + x.w)) * PW / s / bw, dong = (x, c, s) => Math.max(1, ...x.L.map(t => inDong(t, rong(x, c, s) - 6, x.z, x.phong, x.dam)));
  const can = (c, s) => {
    const m = rh.map((v, i) => !v || chu.has(i) ? 0 : ky[i] ? Math.max(6, 45 / s / ky[i]) : 6);
    const dat = (x, v) => { const L = []; for (let i = x.i; i < x.i + x.h; i++) if (rh[i]) L.push(i); L.forEach(i => { m[i] = Math.max(m[i], v / L.length); }); };
    o.forEach(x => dat(x, Math.max((x.wr ? dong(x, c, s) : 1) * x.z * 1.3 + (x.nd ? 5 : 2), (x.it || 0) / s))); ma.forEach(x => dat(x, (x.cao || 48) / s)); return m;
  };
  const vua = (m, s) => tong(m) <= PH / s && m.every(v => v <= 400), nc = tong(cw.filter((_, j) => cot.has(j)));      // Excel không cho dòng cao quá 409 điểm
  // ô không tự xuống dòng: bề rộng chữ thật cộng lề ô
  const can1 = o.filter(x => !x.wr && !x.co).map(x => { inDo.font = `${x.dam ? 'bold ' : ''}${x.z}px "${x.phong}"`; return [x, Math.max(...x.L.map(t => Math.max(...t.split('\n').map(d => inDo.measureText(d).width)))) * 1.05 + 6]; });
  let tot = null;
  for (const n of nc && nc < bw ? [1, 1.06, 1.12, 1.18] : [1]) {      // thử nới cột nội dung, lấy ở các cột khác: chỉ dùng khi chữ to hơn hoặc bớt được dòng mà không làm chật ô khác
    const f = nc < bw ? (bw - nc * n) / (bw - nc) : 1, c = cw.map((v, j) => v * (cot.has(j) ? n : f)); if (f < .75) break;
    let s = Math.min(1, PW / bw), m = can(c, s); while (!vua(m, s) && s > .35) { s -= .01; m = can(c, s); }
    if (!vua(m, s)) continue;
    const cao = Math.max(0, ...[...nd].map(i => m[i]));
    if (tot && (s < tot.s - .001 || (s < tot.s + .001 && cao > tot.cao - 1) || o.some(x => x.wr && !x.nd && dong(x, c, s) > dong(x, cw, tot.s1)) || can1.some(([x, r]) => rong(x, c, s) < Math.min(r, rong(x, cw, tot.s1)) - .01) || ma.some(x => x.w && rong(x, c, s) * s < (x.rong || 48)))) continue;
    tot = { s, m, c, cao, s1: tot ? tot.s1 : s };      // s1: tỷ lệ khi chưa nới cột
  }
  if (!tot) throw new Error('nội dung quá dài, không đủ chỗ trên một trang của khổ giấy này.');
  let { s, m, c, cao } = tot;
  { const m2 = m.map((v, i) => nd.has(i) ? cao : v); if (tong(m2) <= PH / s) m = m2; }      // còn chỗ thì các dòng nội dung cao bằng nhau trước đã
  const thieu = m.map((v, i) => nd.has(i) ? 0 : Math.max(0, rh[i] - v)), t = tong(thieu), f = t ? Math.min(1, (PH / s - tong(m)) / t) : 0; m = m.map((v, i) => v + thieu[i] * f);
  const du = PH / s - tong(m); if (nd.size && du > 0) m = m.map((v, i) => nd.has(i) ? v + Math.min(du / nd.size, v * .5) : v);
  return { cw: c.map(v => v * PW / s / bw), rh: m.map(v => Math.min(400, Math.floor(v / .75) * .75)) };      // Excel làm tròn chiều cao dòng theo 0,75 điểm
}
function inFill(f, D, R, miss) {
  const m1 = /^\s*\{([a-z0-9_]+)\}\s*$/i.exec(f);
  if (m1 && R && typeof R[m1[1]] === 'number') return R[m1[1]];
  return f.replace(/\{([a-z0-9_]+)\}/gi, (m, k) => { if (k in D) return D[k] == null ? '' : String(D[k]); miss.add(k); return ''; });
}
// Danh sách vùng gộp ô của khối mẫu [{r,c,h,w}] (theo chỉ số từ 0) – để ảnh mã nằm gọn trong ô gộp
async function inMerges(ctx, blk) {
  if (!apiOk('ExcelApi', '1.13')) return null;             // null = không dò được ô gộp
  try {
    const m = blk.getMergedAreasOrNullObject(); m.areas.load('items/rowIndex,items/columnIndex,items/rowCount,items/columnCount'); await ctx.sync();
    if (m.isNullObject) return [];
    return m.areas.items.map(x => ({ r: x.rowIndex, c: x.columnIndex, h: x.rowCount, w: x.columnCount }));      // địa chỉ chỉ có ô đầu (F1, không phải F1:F5) nên không dùng được
  } catch (e) { console.warn('inMerges', e); return null; }
}
// opt.nen: in từ màn Check-in – không chuyển người dùng sang sheet IN_TAM
// ghi dạng chữ (dấu ' ở đầu) để Excel không đổi mã 15 số thành 2,3E+14, mất số 0 đầu hay đổi ngày
const inChu = v => typeof v === 'string' && v !== '' ? "'" + v : v;
async function inExcel(sheetName, datas, raws, opt = {}) {
  const N = datas.length, miss = new Set(), kho = opt.kho || null; let nho = '';
  await Excel.run(async ctx => {
    const wb = ctx.workbook, src = wb.worksheets.getItem(sheetName);
    const pa = src.pageLayout.getPrintAreaOrNullObject(); pa.load('address');
    const ur = src.getUsedRange(true); ur.load('address');
    src.pageLayout.load('paperSize,orientation,leftMargin,rightMargin,topMargin,bottomMargin');
    await ctx.sync();
    let a = (!pa.isNullObject && pa.address) ? pa.address : ur.address;
    a = String(a).split(',')[0].replace(/^.*!/, '').replace(/\$/g, '');
    const blk = src.getRange(a); blk.load('rowIndex,rowCount,columnIndex,columnCount,formulas' + (kho ? ',text' : ''));
    const hf = kho && apiOk('ExcelApi', '1.9') ? src.pageLayout.headersFooters.defaultForAllPages : null; if (hf) hf.load('leftHeader,centerHeader,rightHeader,leftFooter,centerFooter,rightFooter');
    await ctx.sync();
    const r0 = blk.rowIndex, c0 = blk.columnIndex, h = blk.rowCount, w = blk.columnCount;
    const ph = [];
    blk.formulas.forEach((row, i) => row.forEach((f, j) => { if (typeof f === 'string' && !f.startsWith('=') && /\{[a-z0-9_]+\}/i.test(f)) ph.push([i, j, f]); }));
    if (!ph.length) throw new Error(`Sheet mẫu "${sheetName}" chưa có biến {ten_bien} nào trong vùng in ${a}.`);
    // mẫu có dòng cố định: thiếu chỗ cho tờ trình / ứng viên thì không in (phiếu thiếu nội dung là sai)
    [['tt', num(datas[0].so_to_trinh), 'tờ trình'], ['uv', num(datas[0].so_uv), 'ứng viên']].forEach(([p, n, ten]) => {
      const co = new Set(); ph.forEach(([, , f]) => { for (const m of f.matchAll(new RegExp(`\\{${p}_(\\d+)_(?:noi_dung|ten)\\}`, 'gi'))) co.add(+m[1]); });
      const thieu = Array.from({ length: n }, (_, i) => i + 1).filter(i => !co.has(i));
      if (co.size && thieu.length) throw new Error(`CHƯA IN: sheet mẫu "${sheetName}" chỉ có chỗ cho ${n - thieu.length}/${n} ${ten}. Vào "Quản lý mẫu" → bấm "Tạo lại mẫu Excel" (hoặc thêm dòng {${p}_${thieu[0]}_…} vào mẫu) rồi in lại.`);
    });
    // ô chỉ chứa {qr} / {ma_vach} → chèn ảnh vừa ô (hoặc vùng ô gộp)
    const anh = ph.map(([i, j, f]) => ({ i, j, m: /^\s*\{(qr|ma_vach)\}\s*$/i.exec(f) })).filter(x => x.m);
    const mg = anh.length || kho ? await inMerges(ctx, blk) : null;
    if (anh.length) {
      anh.forEach(x => { const g = mg && mg.find(y => y.r === r0 + x.i && y.c === c0 + x.j); x.h = g ? g.h : 1; x.w = g ? g.w : 1; x.g = src.getRangeByIndexes(r0 + x.i, c0 + x.j, x.h, x.w); x.g.load('left,top,width,height'); });
      blk.load('height'); await ctx.sync();
      anh.forEach(x => { x.p = { l: num(x.g.left), t: num(x.g.top), w: num(x.g.width), h: num(x.g.height) }; const qr = /qr/i.test(x.m[1]);
        if (!mg) { x.p.w = Math.max(x.p.w, qr ? 60 : 140); x.p.h = Math.max(x.p.h, qr ? 60 : 35); }      // không biết ô gộp: giữ cỡ tối thiểu quét được
        if (kho ? false : qr ? Math.min(x.p.w, x.p.h) < 42 : x.p.w < 110) nho = ` Ô {${x.m[1]}} trong sheet mẫu hơi nhỏ, máy quét có thể không đọc được – gộp thêm ô hoặc tăng chiều cao dòng.`; });
    }
    if (kho && !mg) throw new Error('Excel này không cho biết các ô gộp nên không tính được khổ giấy. Chọn "Theo sheet mẫu".');
    const laAnh = new Set(anh.map(x => x.i + ',' + x.j));
    const rh = [], cw = [];
    for (let i = 0; i < h; i++) { const x = src.getRangeByIndexes(r0 + i, 0, 1, 1).format; x.load('rowHeight'); rh.push(x); }
    for (let j = 0; j < w; j++) { const x = src.getRangeByIndexes(0, c0 + j, 1, 1).format; x.load('columnWidth'); cw.push(x); }
    const oc = [];                          // ô có chữ trong mẫu, kèm phông và cỡ chữ: để tính lại bố cục theo khổ giấy
    if (kho) blk.formulas.forEach((row, i) => row.forEach((f, j) => {
      if (f === '' || laAnh.has(i + ',' + j)) return;
      const g = mg.find(y => y.r === r0 + i && y.c === c0 + j);
      const ft = src.getRangeByIndexes(r0 + i, c0 + j, 1, 1).format, fo = ft.font; ft.load('wrapText,shrinkToFit'); fo.load('size,name,bold'); oc.push({ i, j, h: g ? g.h : 1, w: g ? g.w : 1, f: String(String(f).startsWith('=') ? blk.text[i][j] : f), ft, fo });      // ô công thức: đo theo chữ đang hiện
    }));
    const old = wb.worksheets.getItemOrNullObject(IN_SHEET); old.load('name');
    await ctx.sync();
    let CW = cw.map(x => num(x.columnWidth)), RH = rh.map(x => num(x.rowHeight));
    { const an = new Set(); ph.forEach(([i, , f]) => { const m = /\{(tt|uv)_(\d+)_(?:noi_dung|ten)\}/i.exec(f); if (m && !RH[i] && +m[2] <= num(datas[0][m[1].toLowerCase() === 'tt' ? 'so_to_trinh' : 'so_uv'])) an.add(r0 + i + 1); }); if (an.size) throw new Error(`CHƯA IN: sheet mẫu "${sheetName}" đang ẩn dòng ${[...an].join(', ')} có nội dung phải in. Bỏ ẩn các dòng đó rồi in lại.`); }
    const pl = src.pageLayout, P = PAPER[kho ? kho.giay : pl.paperSize] || PAPER.A4, land = kho ? kho.ngang : String(pl.orientation).toLowerCase() === 'landscape';
    // lề theo khổ; riêng lề trên / dưới giữ theo mẫu khi mẫu có Header / Footer (logo) hoặc cố ý chừa rộng
    const giu = (x, v) => num(v) > 60 || (hf && ['left', 'center', 'right'].some(k => typeof hf[k + x] === 'string' && hf[k + x])) ? Math.max(kho.le, num(v)) : kho.le;
    const lt = kho ? giu('Header', pl.topMargin) : num(pl.topMargin), lb = kho ? giu('Footer', pl.bottomMargin) : num(pl.bottomMargin), goi = kho && kho.giay === 'A4' && !kho.ngang ? (num(datas[0].so_to_trinh) ? 'rút gọn nội dung tờ trình hoặc sửa sheet mẫu' : 'sửa sheet mẫu cho gọn hơn') : 'chọn khổ lớn hơn hoặc khổ đứng';
    const PW = (land ? P[1] : P[0]) - (kho ? 2 * kho.le : num(pl.leftMargin) + num(pl.rightMargin)), PH = (land ? P[0] : P[1]) - lt - lb;
    let chu = 99;
    if (kho) {
      const O = oc.map(x => { const nd = /\{(tt|uv)_\d+_/.test(x.f), wr = x.ft.wrapText === true, z = typeof x.fo.size === 'number' && x.fo.size || 12; if (nd) chu = Math.min(chu, z); return { ...x, nd, wr, z, it: /\{uv_\d+_/.test(x.f) ? 14 : 0, phong: typeof x.fo.name === 'string' && x.fo.name || 'Times New Roman', dam: x.fo.bold === true, co: x.ft.shrinkToFit === true, L: [...new Set(datas.map(D => inFill(x.f, D, null, new Set())))] }; });
      let c; try { c = inCanh(O, anh.map(x => ({ i: x.i, j: x.j, h: x.h, w: x.w, ...(/qr/i.test(x.m[1]) ? { cao: 48, rong: 48 } : { cao: 28, rong: 125 }) })), CW, RH, PW * .91, PH * .95); } catch (e) { throw new Error('CHƯA IN: ' + e.message + ' Hãy ' + goi + '.'); }
      CW = c.cw; RH = c.rh;
    }
    let out = null; const moKhoa = async () => { out.protection.load('protected'); await ctx.sync(); if (out.protection.protected) { out.protection.unprotect(''); await ctx.sync(); } };
    if (kho) {      // đặt khổ giấy trên bản chép trước: máy in không có khổ này thì bỏ bản chép, đợt phiếu dựng trước còn nguyên
      out = src.copy('End'); await moKhoa(); let dat = false;
      try {
        const q = out.pageLayout; q.paperSize = kho.giay; q.orientation = land ? 'Landscape' : 'Portrait'; q.centerHorizontally = true; q.leftMargin = q.rightMargin = kho.le; q.topMargin = lt; q.bottomMargin = lb;
        await ctx.sync(); q.load('paperSize,orientation'); await ctx.sync(); dat = String(q.paperSize).toLowerCase() === kho.giay.toLowerCase() && String(q.orientation).toLowerCase() === (land ? 'landscape' : 'portrait');
      } catch (e) { console.warn('inKho', e); }
      if (!dat) { out.delete(); await ctx.sync(); throw new Error(`CHƯA IN: Excel không đặt được khổ ${kho.ten}. Máy in mặc định có thể không có khổ này: đổi máy in mặc định hoặc chọn khổ khác.`); }
    }
    if (!old.isNullObject) { old.delete(); await ctx.sync(); }
    if (kho) { out.name = IN_SHEET; await ctx.sync(); } else { out = src.copy('End'); out.name = IN_SHEET; await moKhoa(); }
    try { out.horizontalPageBreaks.removePageBreaks(); } catch (e) { }
    const sBlk = src.getRange(a);
    if (kho) {
      const c1 = CW.map((v, j) => { const x = out.getRangeByIndexes(0, c0 + j, 1, 1).format; x.columnWidth = v; x.load('columnWidth'); return x; }), r1 = RH.map((v, i) => { const x = out.getRangeByIndexes(r0 + i, 0, 1, 1).format; x.rowHeight = v; x.load('rowHeight'); return x; });
      anh.forEach(x => { x.g = out.getRangeByIndexes(r0 + x.i, c0 + x.j, x.h, x.w); x.g.load('left,top,width,height'); }); await ctx.sync();
      CW = c1.map(x => num(x.columnWidth)); RH = r1.map(x => num(x.rowHeight));      // cỡ thật sau khi Excel làm tròn
      anh.forEach(x => { x.p = { l: num(x.g.left), t: num(x.g.top), w: num(x.g.width), h: num(x.g.height) }; });
    }
    for (let k = 1; k < N; k++) {
      const top = r0 + k * h;
      out.getRangeByIndexes(top, c0, h, w).copyFrom(sBlk, 'All', false, false);
      for (let i = 0; i < h; i++) out.getRangeByIndexes(top + i, 0, 1, 1).format.rowHeight = RH[i];
      out.horizontalPageBreaks.add(out.getRangeByIndexes(top, c0, 1, 1));
      if (k % 40 === 0) await ctx.sync();
    }
    await ctx.sync();
    const o1 = (D, k, i, j, f) => laAnh.has(i + ',' + j) ? '' : inChu(inFill(f, D, raws[k], miss));
    if (blk.formulas.some(x => x.some(f => typeof f === 'string' && f.startsWith('=')))) {      // mẫu có công thức: chỉ ghi ô có biến, để công thức đã chép tự trỏ đúng dòng
      datas.forEach((D, k) => ph.forEach(([i, j, f]) => { out.getRangeByIndexes(r0 + k * h + i, c0 + j, 1, 1).values = [[o1(D, k, i, j, f)]]; }));
    } else {                                                                                    // ghi cả khối một lần: mỗi lần ghi Excel mất 0,2–0,5 giây với file này
      const co = new Set(ph.map(([i, j]) => i + ',' + j));
      for (let k = 0; k < N; k += 40) {
        const M = []; for (let q = k; q < Math.min(N, k + 40); q++) blk.formulas.forEach((row, i) => M.push(row.map((f, j) => co.has(i + ',' + j) ? o1(datas[q], q, i, j, f) : inChu(f))));
        out.getRangeByIndexes(r0 + k * h, c0, M.length, w).values = M; await ctx.sync();
      }
    }
    await ctx.sync();
    // vị trí thật của ô mã ở từng trang: nhân k với chiều cao khối bị lệch dần vì Excel làm tròn chiều cao dòng
    const tren = []; for (let k = 0; k < N && anh.length; k++) tren.push(anh.map(x => { const c = out.getRangeByIndexes(r0 + k * h + x.i, c0 + x.j, 1, 1); c.load('top'); return c; }));
    if (anh.length) await ctx.sync();
    for (let k = 0; k < N && anh.length; k++) {
      anh.forEach((x, ia) => {
        if (!datas[k].ma_quet) return;
        const a = mvAnh(x.m[1].toLowerCase() === 'qr' ? 'qr' : 'vach', datas[k].ma_quet), W = Math.max(8, x.p.w - 2), H = Math.max(8, x.p.h - 2);
        const w = Math.min(W, H * a.ty), hh = w / a.ty, sh = out.shapes.addImage(a.b64);
        sh.lockAspectRatio = false; sh.width = w; sh.height = hh; sh.left = x.p.l + (x.p.w - w) / 2; sh.top = num(tren[k][ia].top) + (x.p.h - hh) / 2;
      });
      if (k % 25 === 24) await ctx.sync();
    }
    await ctx.sync();
    // vùng in + tỷ lệ để mỗi khối phiếu vừa đúng 1 trang (Excel bỏ qua ngắt trang khi dùng "Fit to page"; chừa 9%/5% vì khi in, cột/dòng rộng hơn số đo)
    out.pageLayout.setPrintArea(out.getRangeByIndexes(r0, c0, h * N, w));
    const bw = CW.reduce((s, x) => s + x, 0), bh = RH.reduce((s, x) => s + x, 0);
    const scale = Math.max(10, Math.min(100, Math.floor(Math.min(1, bw ? PW * 0.91 / bw : 1, bh ? PH * 0.95 / bh : 1) * 100)));
    out.pageLayout.zoom = { scale };
    if (kho) {
      if (chu * scale / 100 < 8) nho += ` Chữ nội dung chỉ còn khoảng ${fmtN(Math.round(chu * scale / 10) / 10, 1)} điểm, hơi nhỏ: nên ${goi}.`;
      anh.forEach(x => { const qr = /qr/i.test(x.m[1]), v = Math.min(x.p.w, x.p.h * (qr || !datas[0].ma_quet ? (qr ? 1 : 99) : mvAnh('vach', datas[0].ma_quet).ty)) * scale / 100; if (v < (qr ? 42 : 125)) nho += ` Mã {${x.m[1]}} trên giấy chỉ rộng khoảng ${fmtN(Math.round(v / 2.835) / 10, 1)} cm, máy quét có thể không đọc được: nên gộp thêm ô cho mã trong sheet mẫu hoặc ${goi}.`; });
    }
    if (!opt.nen) { out.activate(); out.getRangeByIndexes(r0, c0, 1, 1).select(); }
    await ctx.sync();
  });
  return { miss: [...miss], nho };
}

// ---------- in thẳng ra máy in (nhờ macro trong file .xlsm) ----------
// Trả {tt, ct}: XONG (ct = máy in) · LECH (ct = số trang thật) · LOI (ct = lý do) · KHONG_MACRO · KHONG_RO
async function inThang(pages, copies, opt = {}) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), t1 = opt.nhan || 8000, t2 = opt.xong || 600000;
  const id = 'L' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  await Excel.run(async ctx => {
    let ws = ctx.workbook.worksheets.getItemOrNullObject(IN_LENH); ws.load('name'); await ctx.sync();
    if (ws.isNullObject) {
      ws = ctx.workbook.worksheets.add(IN_LENH);
      ws.getRange('A1:F1').values = [['Mã lệnh', 'Số bản', 'Số trang', 'Sheet', 'Trạng thái', 'Chi tiết']];
      ws.visibility = 'VeryHidden'; await ctx.sync();
    }
    ws.getRange('A2:F2').values = [[id, copies, pages, IN_SHEET, '', '']];
    await ctx.sync();
  });
  const t0 = Date.now(); let tt = '';
  for (; ;) {
    await wait(opt.nhip || 700);
    try {
      const v = (await read({ l: [IN_LENH, 'A2:F2'] })).l[0];
      if (v[0] !== id) return { tt: 'KHONG_RO', ct: '' };
      tt = String(v[4]);
      if (['XONG', 'LECH', 'LOI'].includes(tt)) return { tt, ct: String(v[5]) };
    } catch (e) { if (Date.now() - t0 > t2) return { tt: 'KHONG_RO', ct: '' }; continue; }   // Excel đang bận in → chờ tiếp
    if (!tt && Date.now() - t0 > t1) {
      // macro không nhận lệnh → hủy lệnh để không in muộn ngoài ý muốn
      await Excel.run(async ctx => { ctx.workbook.worksheets.getItem(IN_LENH).getRange('A2').values = [['']]; await ctx.sync(); });
      return { tt: 'KHONG_MACRO', ct: '' };
    }
    if (Date.now() - t0 > t2) return { tt: 'KHONG_RO', ct: '' };
  }
}

const inLoi = (k, t, n, tay = '') => k.tt === 'XONG' ? ''
  : k.tt === 'LECH' ? `CHƯA IN: sheet ${IN_SHEET} ra ${k.ct} trang trong khi có ${n} phiếu. Chỉnh khổ giấy/lề/vùng in của sheet mẫu "${t.sheet}" rồi in lại.`
  : k.tt === 'LOI' ? `Macro in báo lỗi: ${k.ct}. Kiểm tra máy in trước khi in lại.`
  : k.tt === 'KHONG_MACRO' ? 'CHƯA IN: file này chưa có macro in, hoặc chưa bật macro (Enable Content).' + tay
  : 'Không nhận được kết quả in. Kiểm tra máy in trước khi in lại để tránh in trùng.';
// Mọi lượt in dùng chung sheet IN_TAM → xếp hàng, xong lượt này mới tới lượt kia
let IN_HANG = Promise.resolve();
const inXep = fn => { const p = IN_HANG.then(fn); IN_HANG = p.catch(() => { }); return p; };

// ---------- mẫu ----------
const inTypes = () => IN_LOAI.filter(x => !x.bau || S.bau === 'both' || S.bau === x.bau);
function inTpls(L, sheets) {
  const A = [{ id: 'w0', kind: 'word', ten: 'Mẫu Word mặc định', file: L.word, builtin: 1 }];
  if (sheets.includes(L.sheet)) A.push({ id: 'x0', kind: 'excel', ten: `Mẫu Excel mặc định (sheet ${L.sheet})`, sheet: L.sheet, builtin: 1 });
  (sget('dhd_ptpl') || []).filter(t => t.loai === L.id).forEach(t => A.push(Object.assign({}, t, t.kind === 'excel' && !sheets.includes(t.sheet) ? { missing: 1 } : {})));
  return A;
}
const inSheets = async () => { const n = await Excel.run(async ctx => { const w = ctx.workbook.worksheets; w.load('items/name'); await ctx.sync(); return w.items.map(x => x.name); }); return Array.isArray(n) ? n.map(String) : []; };

// ---------- in nhanh cho một cổ đông (màn Check-in) ----------
// tu = in tự động sau check-in: bỏ qua phiếu đã in. Trả {xong:[], bo:[], loi:[]}
async function inNhanh(cd, loais, tu) {
  const out = { xong: [], bo: [], loi: [] }, sheets = await inSheets(), ia = await iaRead();
  for (const id of loais) {
    const L = IN_LOAI.find(x => x.id === id), A = inTpls(L, sheets).filter(t => t.kind === 'excel' && !t.missing), t = A.find(x => x.id === inLS('tpl_' + id)) || A[0];
    if (!t) { out.loi.push(`${L.ten}: chưa có mẫu Excel – tạo ở "In thư mời & phiếu" → Quản lý mẫu`); continue; }
    try {
      const d = await inData(id), x = d.recs.find(r => r.cd === String(cd));
      if (!x) { out.loi.push(`${L.ten}: cổ đông chưa có mã phiếu ở ${SH.DK}`); continue; }
      const n0 = (ia.get(iaKey(L.ten, x.ma)) || {}).n || 0;
      if (tu && n0) { out.bo.push(x.ma); continue; }
      const { nho } = await inExcel(t.sheet, [inRecData(d, x, n0)], [x.R], { nen: 1, kho: inKho(id) }); if (inKho(id) && nho && !(inNhanh.nho = inNhanh.nho || {})[id]) { inNhanh.nho[id] = 1; out.loi.push(`Lưu ý ${L.ten} (chỉ nhắc một lần):` + nho); }
      const k = await inThang(1, 1);
      if (k.tt === 'XONG' || k.tt === 'KHONG_RO') { try { await iaAdd(L, t.ten + (inKho(id) ? ' · ' + inKho(id).ten : ''), [x], 1, 'In thẳng', k.tt === 'KHONG_RO' ? 'không rõ kết quả' : ''); } catch (e) { console.warn('iaAdd', e); out.loi.push('chưa ghi được sổ ' + SH.IA); } }
      if (k.tt === 'XONG') out.xong.push(x.ma);
      else { out.loi.push(`${x.ma}: ${inLoi(k, t, 1)}`); if (k.tt === 'KHONG_MACRO' || k.tt === 'LOI') break; }
    } catch (e) { console.error(e); out.loi.push(`${L.ten}: ${e.message || e}`); }
  }
  return out;
}

// mẫu Excel mặc định: tạo sheet MAU_… với bố cục đơn giản (người dùng sửa lại hình thức tùy ý)
function inMauSpec(L, d) {
  const B = (a, t, o = {}) => ({ a, t, ...o });
  // phiếu biểu quyết: cột nội dung rộng hơn, cột ý kiến hẹp lại
  const cols = L.id === 'bq' ? [30, 130, 130, 62, 70, 70] : [42, 105, 105, 80, 80, 80], hd = L.id === 'bq' ? ['A1:B1', 'C1:F1', 'C2:F2'] : ['A1:C1', 'D1:F1', 'D2:F2'];
  const head = [B(hd[0], '{cong_ty}', { b: 1, c: 1, s: 1 }), B(hd[1], 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { b: 1, c: 1 }), B(hd[2], 'Độc lập – Tự do – Hạnh phúc', { b: 1, c: 1 })];
  const kv = (r, k, v, o = {}) => [B(`A${r}:B${r}`, k), B(`C${r}:${r >= 7 && r <= 9 ? 'E' : 'F'}${r}`, v, { b: 1, s: 1, ...o })];   // F7:F9 dành cho mã QR
  let cells = [...head, B('F7:F9', '{qr}', { c: 1 })], last = 0, table = null, heights = { 7: 22, 8: 22, 9: 22 };
  if (L.id === 'thumoi') {
    // nửa trên thư mời (dòng 1–30), nửa dưới giấy ủy quyền; cột A:B trái, D:F phải. In vừa 1 trang A4
    const T = (a, t, o = {}) => B(a, t, { z: 9.5, wr: 1, tr: 1, ...o }), G = (a, t, o = {}) => B(a, t, { z: 9.5, c: 1, ...o }), CH = '.'.repeat(90);
    cells = [B('A1:E1', '{cong_ty}', { b: 1, s: 1, z: 11 }), B('A2:E2', 'Trụ sở: {tru_so} · Mã số doanh nghiệp: {ma_dn}', { s: 1, z: 8.5 }), B('A3:E3', '{lien_he}', { s: 1, z: 8.5 }),
      B('A4:E5', 'THƯ MỜI', { b: 1, c: 1, z: 17 }), B('A6:E6', 'HỌP ĐẠI HỘI ĐỒNG CỔ ĐÔNG {loai_hop_hoa} NĂM {nam}', { b: 1, c: 1, z: 11 }), B('F1:F5', '{qr}', { c: 1 }), B('F6', 'Mã check-in', { c: 1, z: 8 }),
      T('A7:F8', 'Kính gửi Quý cổ đông: {ho_ten}', { b: 1, z: 10.5, f: '#EDEDED', tr: 0 }), T('A9:F10', 'Mã cổ đông: {ma_cd} · Số cổ phần sở hữu: {so_cp} · Địa chỉ: {dia_chi}', { f: '#EDEDED', tr: 0 }),
      T('A12:B13', 'Hội đồng quản trị trân trọng kính mời Quý cổ đông tham dự Đại hội đồng cổ đông {loai_hop} năm {nam}:'),
      T('A14:B15', '1. Thời gian: {gio_hop} ngày {ngay_dh}{don_khach}.'), T('A16:B18', '2. Địa điểm: {dia_diem}.'), T('A19:B20', '3. Thành phần: cổ đông có tên trong danh sách chốt ngày {ngay_chot}.'),
      T('A21:B25', '4. Thủ tục: mang CCCD/Hộ chiếu và Thư mời này (nếu có); đại diện tổ chức mang thêm giấy tờ chứng minh là người đại diện, hoặc Giấy ủy quyền. Người được ủy quyền nộp bản chính Giấy ủy quyền (nếu chưa gửi) và xuất trình CCCD/Hộ chiếu.'),
      T('A26:B29', '5. Tài liệu họp (chương trình, tài liệu, phiếu biểu quyết, dự thảo nghị quyết{ds_ung_vien}): xem và tải tại {duong_dan}'),
      T('D12:F12', '6. Nội dung họp (chi tiết theo Chương trình họp đăng kèm):', { b: 1 }), T('D13:F18', '{noi_dung_hop}'), T('D19:F22', '7. Xác nhận: vui lòng xác nhận dự họp hoặc gửi Giấy ủy quyền trước {han_xac_nhan} theo điện thoại, email hoặc địa chỉ trụ sở nêu trên. Sau hạn này vẫn được đăng ký và nộp giấy tại Đại hội.'),
      G('D23:F23', 'Ngày {ngay_thu}', { i: 1 }), G('D24:F24', 'TM. HỘI ĐỒNG QUẢN TRỊ', { b: 1 }), G('D25:F25', 'CHỦ TỊCH', { b: 1 }), G('D29:F29', '{chu_tich}', { b: 1 }),
      B('A30:F30', '✂ Cắt theo đường này khi gửi Giấy ủy quyền', { i: 1, c: 1, z: 7.5, cat: 1 }),
      G('A31:B31', 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', { b: 1 }), G('A32:B32', 'Độc lập – Tự do – Hạnh phúc', { b: 1 }), G('A33:B34', 'GIẤY ỦY QUYỀN', { b: 1, z: 15 }), G('A35:B35', 'Dự họp Đại hội đồng cổ đông {loai_hop} năm {nam}', { i: 1 }), G('A36:B36', 'Kính gửi: {cong_ty}', { s: 1 }),
      T('A37:B37', 'I. BÊN ỦY QUYỀN (CỔ ĐÔNG)', { b: 1 }), T('A38:B40', 'Họ tên / Tổ chức: {ho_ten}'), T('A41:B41', 'Mã cổ đông: {ma_cd}'), T('A42:B42', 'Số CCCD/Hộ chiếu/ĐKDN: {so_dksh}'), B('A43:B43', 'Người đại diện (nếu là tổ chức): ' + CH.slice(0, 40), { z: 9.5 }), T('A44:B44', 'Số cổ phần sở hữu: {so_cp} cổ phần'),
      T('A45:B45', 'II. BÊN ĐƯỢC ỦY QUYỀN (mỗi người nhận một giấy)', { b: 1 }), B('A46:B46', '{dong_nhan_uq}', { z: 9.5, s: 1 }),
      ...[['☐ Người khác – Họ tên / Tổ chức: ', 38], ['Số CCCD/Hộ chiếu/ĐKDN: ', 52], ['Ngày cấp, nơi cấp: ', 64], ['Địa chỉ: ', 78], ['Điện thoại: ', 72]].map(([t, n], i) => B(`A${47 + i}:B${47 + i}`, t + CH.slice(0, n), { z: 9.5 })),
      T('D31:F31', 'III. NỘI DUNG ỦY QUYỀN', { b: 1, tr: 0 }), T('D32:F32', '1. Số cổ phần được ủy quyền:', { b: 1 }), T('D33:F33', '☐ Toàn bộ {so_cp} cổ phần'), B('D34:F34', '☐ Một phần: ' + CH.slice(0, 50) + ' cổ phần', { z: 9.5 }),
      T('D35:F40', '2. Phạm vi: thay mặt cổ đông dự họp, phát biểu, biểu quyết{bau_cu} tất cả nội dung thuộc chương trình họp Đại hội đồng cổ đông {loai_hop} năm {nam} của {cong_ty} theo số cổ phần nêu trên. Chỉ ủy quyền lại khi cổ đông đồng ý bằng văn bản.'),
      T('D41:F43', '3. Thời hạn: từ ngày ký đến khi Đại hội ngày {ngay_dh} bế mạc, gồm cả thời gian hoãn theo Điều lệ; không dùng cho cuộc họp triệu tập lần sau.'), T('D44:F45', '4. Trách nhiệm: hai bên chịu trách nhiệm về việc ủy quyền này và cam kết tuân thủ pháp luật, Điều lệ, Quy chế của Đại hội.'),
      G('D46:F46', '................, ngày ...... tháng ...... năm {nam}'), G('D47', 'BÊN ĐƯỢC ỦY QUYỀN', { b: 1, z: 9 }), G('E47:F47', 'BÊN ỦY QUYỀN', { b: 1, z: 9 }), G('D48', '(Ký, ghi rõ họ tên)', { i: 1, z: 8 }), G('E48:F48', '(Ký, ghi rõ họ tên)', { i: 1, z: 8 })];
    last = 56; heights = {}; for (let i = 1; i <= last; i++) heights[i] = i >= 46 && i <= 51 ? 16 : i === 31 ? 20 : 12.8;
    return { cells, last, table, heights, cols: [100, 136, 14, 120, 56, 64], le: 28 };
  } else {
    const bq = L.id === 'bq', ten = L.id === 'hdqt' ? 'HỘI ĐỒNG QUẢN TRỊ' : 'BAN KIỂM SOÁT';
    cells.push(B('A4:F4', bq ? 'PHIẾU BIỂU QUYẾT' : `PHIẾU BẦU CỬ THÀNH VIÊN ${ten}`, { b: 1, c: 1, z: 15 }),
      B('A5:F5', bq ? 'ĐẠI HỘI ĐỒNG CỔ ĐÔNG THƯỜNG NIÊN NĂM {nam}' : 'NHIỆM KỲ {nhiem_ky}', { b: 1, c: 1 }),
      B('A6:C6', '{in_lai}', { b: 1, z: 11 }), B('D6:F6', 'Mã phiếu: {ma_phieu}', { b: 1, r: 1, z: 13 }),
      ...kv(7, 'Cổ đông / Người đại diện:', '{ho_ten}'), ...kv(8, 'Mã cổ đông:', '{ma_cd}'), ...kv(9, 'Số CP có quyền biểu quyết:', '{so_cp}', { n: 1 }));
    let r = 10;
    if (!bq) { cells.push(...kv(10, 'Số thành viên cần bầu:', '{so_tv_bau}'), ...kv(11, 'Tổng số quyền bầu:', '{tong_quyen_bau}', { n: 1 })); r = 12; }
    if (bq && !d.lists.so_to_trinh) throw new Error(`Chưa có tờ trình nào trong ${SH.TTR} – nhập ở "Tờ trình & kết quả" trước, vì số dòng của phiếu lấy theo số tờ trình.`);
    const n = bq ? Math.min(IN_TT_MAX, d.lists.so_to_trinh) : Math.min(IN_UV_MAX, Math.max(5, d.lists.so_uv || 0, num(d.C[L.id === 'hdqt' ? 'so_tv_hdqt' : 'so_tv_bks']) + 2));
    const h0 = r + 1;
    if (bq) cells.push(B(`A${h0}`, 'Số', { b: 1, c: 1, f: 1 }), B(`B${h0}:C${h0}`, 'Nội dung biểu quyết', { b: 1, c: 1, f: 1 }), B(`D${h0}`, 'Đồng ý', { b: 1, c: 1, f: 1, wr: 1 }), B(`E${h0}`, 'Không đồng ý', { b: 1, c: 1, f: 1, wr: 1 }), B(`F${h0}`, 'Không ý kiến', { b: 1, c: 1, f: 1, wr: 1 }));
    else cells.push(B(`A${h0}`, 'STT', { b: 1, c: 1, f: 1 }), B(`B${h0}:D${h0}`, 'Họ và tên ứng viên', { b: 1, c: 1, f: 1 }), B(`E${h0}:F${h0}`, 'Số phiếu bầu', { b: 1, c: 1, f: 1 }));
    for (let i = 1; i <= n; i++) {
      const rr = h0 + i; heights[rr] = bq ? Math.min(400, Math.max(24, Math.ceil(String((d.lists.to_trinh[i - 1] || {}).noi_dung || '').length / 46) * 16 + 6)) : 22;
      if (bq) cells.push(B(`A${rr}`, `{tt_${i}_so}`, { c: 1 }), B(`B${rr}:C${rr}`, `{tt_${i}_noi_dung}`, { wr: 1 }), B(`D${rr}`, ''), B(`E${rr}`, ''), B(`F${rr}`, ''));
      else cells.push(B(`A${rr}`, `{uv_${i}_stt}`, { c: 1 }), B(`B${rr}:D${rr}`, `{uv_${i}_ten}`, { s: 1 }), B(`E${rr}:F${rr}`, ''));
    }
    table = `A${h0}:F${h0 + n}`; heights[h0] = bq ? 36 : 20;
    const g = h0 + n + 2;
    cells.push(B(`A${g}:F${g}`, bq ? 'Hướng dẫn: đánh dấu (X) vào MỘT ô ý kiến cho mỗi nội dung. Phiếu tẩy xóa hoặc không có chữ ký là không hợp lệ.' : 'Hướng dẫn: ghi số phiếu bầu cho từng ứng viên; tổng số phiếu bầu không vượt quá tổng số quyền bầu. Phiếu tẩy xóa, sửa chữa, không có chữ ký là không hợp lệ.', { wr: 1, i: 1, z: 11 }),
      B(`D${g + 2}:F${g + 2}`, 'CỔ ĐÔNG / NGƯỜI ĐẠI DIỆN', { b: 1, c: 1 }), B(`D${g + 3}:F${g + 3}`, '(Ký, ghi rõ họ tên)', { i: 1, c: 1 }));
    heights[g] = 32; last = g + 8;
  }
  return { cells, last, table, heights, cols };
}
// Tạo (hoặc tạo lại) sheet mẫu. Mẫu cũ không bị xóa: đổi tên thành …_CU, _CU2… Trả tên sheet cũ hoặc ''
async function inMakeExcelTpl(L, d, sheets) {
  const { cells, last, table, heights, cols, le = 40 } = inMauSpec(L, d); let cu = '';
  await Excel.run(async ctx => {
    const ex = ctx.workbook.worksheets.getItemOrNullObject(L.sheet); ex.load('name'); await ctx.sync();
    if (!ex.isNullObject) {
      cu = L.sheet + '_CU'; for (let i = 2; sheets.includes(cu); i++) cu = `${L.sheet}_CU${i}`;
      ex.name = cu; await ctx.sync();
    }
    const ws = ctx.workbook.worksheets.add(L.sheet);
    const all = ws.getRange(`A1:F${last}`);
    all.format.font.name = 'Times New Roman'; all.format.font.size = 12; all.format.verticalAlignment = 'Center';
    cols.forEach((wd, j) => { ws.getRangeByIndexes(0, j, 1, 1).format.columnWidth = wd; });
    for (let i = 1; i <= last; i++) ws.getRange(`A${i}`).format.rowHeight = heights[i] || 18;
    const M = Array.from({ length: last }, () => Array(6).fill('')); cells.forEach(x => { const m = /^([A-Z]+)(\d+)/.exec(x.a); M[m[2] - 1][colIndex(m[1])] = x.t; });
    all.values = M;                                          // ghi chữ một lần rồi mới gộp ô
    cells.forEach(x => {
      const g = ws.getRange(x.a); if (x.a.includes(':')) g.merge(false);
      g.format.font.name = 'Times New Roman'; g.format.font.size = 12; g.format.verticalAlignment = 'Center';   // gộp ô làm mất định dạng đã đặt
      if (x.b) g.format.font.bold = true; if (x.i) g.format.font.italic = true; if (x.z) g.format.font.size = x.z;
      g.format.horizontalAlignment = x.c ? 'Center' : x.r ? 'Right' : 'Left';
      if (x.wr) g.format.wrapText = true; if (x.s) g.format.shrinkToFit = true; if (x.n) g.numberFormat = [['#,##0']];
      if (x.f) g.format.fill.color = typeof x.f === 'string' ? x.f : '#D9E2F3'; if (x.tr) g.format.verticalAlignment = 'Top';
      if (x.cat) { const b = g.format.borders.getItem('EdgeBottom'); b.style = 'Dash'; b.color = '#7F7F7F'; }
    });
    if (table) { const t = ws.getRange(table); ['EdgeTop', 'EdgeBottom', 'EdgeLeft', 'EdgeRight', 'InsideVertical', 'InsideHorizontal'].forEach(e => { const b = t.format.borders.getItem(e); b.style = 'Continuous'; b.color = '#000000'; }); }
    ws.pageLayout.setPrintArea(`A1:F${last}`);
    ws.pageLayout.orientation = 'Portrait'; ws.pageLayout.paperSize = 'A4'; ws.pageLayout.centerHorizontally = true;
    ws.pageLayout.leftMargin = le; ws.pageLayout.rightMargin = le; ws.pageLayout.topMargin = le; ws.pageLayout.bottomMargin = le;
    ws.activate();
    await ctx.sync();
  });
  return cu;
}
function parseA1A(a) {
  const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a); const ci = s => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
  const c1 = ci(m[1]), r1 = +m[2], c2 = m[3] ? ci(m[3]) : c1, r2 = m[4] ? +m[4] : r1; return { w: c2 - c1 + 1, h: r2 - r1 + 1 };
}

const IN_GIAI = { ds_ung_vien: 'Chữ ", danh sách ứng viên" khi kỳ này có bầu cử', bau_cu: 'Chữ ", bầu cử" khi kỳ này có bầu cử', dong_nhan_uq: 'Dòng ☐ người của HĐQT nhận ủy quyền', qr: 'Ảnh mã QR để quét', ma_vach: 'Ảnh mã vạch Code128 để quét', in_lai: 'Chữ "IN LẠI (lần …)" khi phiếu được in từ lần 2; lần đầu để trống' };
// ---------- màn hình ----------
page('inan', {
  title: 'In thư mời & phiếu',
  async mount(el) {
    el.innerHTML = `
      <div class="card intop">
        <div class="seg" id="inLoai"></div>
        <div class="row" style="margin-top:8px;align-items:flex-end">
          <div class="field" style="flex:2;margin:0"><label>Mẫu in</label><select id="inTpl"></select></div>
          <div class="field" style="flex:2;margin:0"><label>Cách xuất</label><select id="inMode"></select></div>
        </div>
        <div class="field" id="inKhoO" style="margin:8px 0 0" hidden><label id="inKhoT">Khổ giấy</label><select id="inKho">${IN_KHO.map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
        <div class="row inrg" id="inDirRow" style="margin:8px 0 0"><label class="small"><input type="checkbox" id="inDir" style="width:16px;height:16px;min-height:0;padding:0;vertical-align:middle"> <b>In thẳng ra máy in</b></label><span class="small">Số bản</span><input id="inCp" type="number" min="1" max="20" value="1"></div>
        <div class="small muted" id="inHint" style="margin-top:4px"></div>
      </div>
      <details class="card" id="inTm" hidden><summary><b>Thông tin in trên thư mời</b> <span id="inTmS"></span></summary><div id="inTmB"></div></details>
      <input id="inQ" class="search" placeholder="Tìm: STT / họ tên (không dấu) / mã" autocomplete="off">
      <div class="seg" id="inF" style="margin-bottom:6px"></div>
      <div class="row inrg"><span class="small">Chọn STT từ</span><input id="inA" type="number" min="1"><span class="small">đến</span><input id="inB" type="number" min="1">
        <button class="btn auto mini" id="inRg">Chọn khoảng</button><button class="btn auto mini" id="inAll">Chọn tất cả đang lọc</button><button class="btn auto mini" id="inNone">Bỏ chọn</button></div>
      <div id="inList"></div>
      <div class="sticky-actions"><button class="btn primary" id="inGo">🖨 IN PHIẾU ĐÃ CHỌN</button><button class="btn auto" id="inSo" title="Mở sheet ${SH.IA}: ai in, lúc nào, in lại mấy lần">Sổ in</button></div>
      <details class="card" id="inMgr"><summary><b>Quản lý mẫu & danh sách biến</b></summary><div id="inMgrBody"></div></details>`;
    this.sel = new Set(); this.f = 'all';
    this.loai = inLS('loai') || 'thumoi';
    $('inQ').oninput = () => this.renderList();
    $('inRg').onclick = () => { const a = num($('inA').value), b = num($('inB').value) || a; if (!a) return msg('Nhập STT bắt đầu.', 'err'); this.shown().filter(x => x.stt >= Math.min(a, b) && x.stt <= Math.max(a, b)).forEach(x => this.sel.add(x.key)); this.renderList(); };
    $('inAll').onclick = () => { this.shown().forEach(x => this.sel.add(x.key)); this.renderList(); };
    $('inNone').onclick = () => { this.sel.clear(); this.renderList(); };
    $('inSo').onclick = () => this.sheets.includes(SH.IA) ? go(SH.IA, 'A5') : msg(`Chưa in phiếu nào – sổ ${SH.IA} được tạo khi in lần đầu.`, 'info');
    $('inGo').onclick = () => this.print(this.d.recs.filter(x => this.sel.has(x.key)), $('inGo'));
    $('inList').addEventListener('click', e => { const b = e.target.closest('[data-act="p"]'); if (!b) return; e.stopPropagation(); const x = this.d.recs.find(r => r.key === b.dataset.k); if (x) this.print([x], b); });
    $('inTpl').onchange = () => { inLS('tpl_' + this.loai, $('inTpl').value); this.renderMode(); this.renderMgr(); };
    $('inMode').onchange = () => { const t = this.tpl(); if (t) inLS('mode_' + t.kind, $('inMode').value); this.renderHint(); };
    $('inKho').onchange = () => { inLS('kho_' + this.L().id, $('inKho').value); this.renderHint(); };
    $('inDir').checked = inLS('thang') === '1';
    $('inDir').onchange = () => { inLS('thang', $('inDir').checked ? '1' : '0'); this.renderHint(); };
    $('inMgr').addEventListener('toggle', () => { if ($('inMgr').open) this.renderMgr(); });
    await this.load();
  },
  L() { return IN_LOAI.find(x => x.id === this.loai) || IN_LOAI[0]; },
  types() { return inTypes(); },
  daIn(x) { return (this.ia.get(iaKey(this.L().ten, x.ma)) || {}).n || 0; },
  async load(quiet) {
    if (quiet && this.tmSua) return;                  // đang gõ thông tin thư mời thì không vẽ lại
    if (!this.types().some(x => x.id === this.loai)) this.loai = 'thumoi';
    $('inLoai').innerHTML = this.types().map(x => `<button data-l="${x.id}" class="${x.id === this.loai ? 'on' : ''}">${esc(x.ten)}</button>`).join('');
    $('inLoai').querySelectorAll('button').forEach(b => b.onclick = async () => { if (this.tmSua && !confirm2(b, 'Bấm lại: bỏ phần chưa Lưu')) return; this.loai = b.dataset.l; inLS('loai', this.loai); this.sel.clear(); this.f = 'all'; await this.load(); });
    const L = this.L();
    if (L.id === 'thumoi') try { if (await ensureTmRows()) msg(`Đã thêm khu thông tin thư mời vào 01_THONG_TIN (dòng ${TM_R}–${TM_CUOI}). Nhớ Lưu file (Ctrl+S).`, 'ok'); }
      catch (e) { console.warn('ensureTmRows', e); if (!this.tmBao) msg(e.message, 'warn'); this.tmBao = true; }
    const ff = L.id === 'thumoi' ? [['all', 'Tất cả'], ['chua', 'Chưa check-in'], ['da', 'Đã check-in']] : L.id === 'bq' ? [['all', 'Tất cả']] : [['all', 'Tất cả'], ['chua', 'Chưa thu phiếu'], ['da', 'Đã thu phiếu']];
    ff.push(['cin', 'Chưa in'], ['din', 'Đã in']);
    $('inF').innerHTML = ff.map(([k, t]) => `<button data-f="${k}" class="${k === this.f ? 'on' : ''}">${t}</button>`).join('');
    $('inF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('inF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.renderList(); });
    try {
      const [d, sh, ia] = await Promise.all([inData(L.id), inSheets(), iaRead()]);
      this.d = d; this.sheets = sh; this.ia = ia;
    } catch (e) { this.d = { C: {}, lists: {}, recs: [] }; this.sheets = []; this.ia = new Map(); fail(e); }
    this.renderTm(); this.renderTpl(); this.renderList();
    if ($('inMgr').open) this.renderMgr();
  },
  renderTm() {
    const la = this.L().id === 'thumoi', b = $('inTm'); b.hidden = !la; this.tmSua = false; this.tmDung = ''; if (!la) return;
    const o = tmDoc(), d5 = this.d.d5, thieu = tmThieu(d5), nd = tmDong(o.noi_dung_hop);
    $('inTmS').innerHTML = thieu.length ? `<span class="chip warn">còn ${thieu.length} mục cần nhập hoặc xác nhận</span>` : '<span class="chip ok">đủ</span>';
    if (thieu.length) b.open = true;
    $('inTmB').innerHTML = (tmCu(d5) ? '<div class="banner warn small">Ngày họp đã đổi so với lần nhập trước. Kiểm tra lại giờ, ngày chốt danh sách, hạn xác nhận, nội dung họp rồi bấm Lưu.</div>' : '')
      + '<div class="small muted">Tên công ty, ngày họp, địa điểm lấy từ Thiết lập đại hội. Các mục dưới đây nhập một lần, ' + (TMS ? `lưu ở sheet 01_THONG_TIN dòng ${TM_R}–${TM_CUOI}; sửa ở đây hoặc trên sheet đều được.` : 'lưu trong file.') + '</div>'
      + TM_O.map(([k, ten, goi, bb, , t]) => `<div class="field"><label>${esc(ten)}${bb ? ' *' : ''}</label>${k === 'noi_dung_hop' ? `<textarea rows="6" data-tm="${k}">${esc(o[k] || '')}</textarea>${nd > 6 ? `<span class="hint" style="color:var(--errfg)">Đang dài khoảng ${nd} dòng khi in. Nên rút còn 6 dòng để vừa 1 trang.</span>` : ''}` : `${t ? this.oLich(k, t, o[k]) : `<input data-tm="${k}" value="${esc(o[k] || '')}">`}${goi ? `<span class="hint">${esc(goi)}</span>` : ''}`}</div>`).join('')
      + '<div class="row"><button class="btn blue" id="inTmL">Lưu thông tin thư mời</button>' + (TMS ? '<button class="btn auto" id="inTmX">Xem trong sheet</button>' : '') + '</div>';
    $('inTmB').oninput = e => { this.tmSua = true; const i = e && e.target, x = i && i.parentNode.querySelector('[data-xem]'); if (x) x.textContent = i.value ? 'Sẽ in: ' + tmChu(i.value) : ''; };
    this.tmGoc = { form: {}, luu: o }; $('inTmB').querySelectorAll('[data-tm]').forEach(i => { this.tmGoc.form[i.dataset.tm] = i.value; });      // để lúc Lưu biết mục nào vừa đổi trên form
    if ($('inTmX')) $('inTmX').onclick = () => go(SH.TT, `B${TM_R + 1}`);
    $('inTmL').onclick = () => busy($('inTmL'), 'Đang lưu…', () => this.saveTm());
  },
  oLich(k, t, cu) {
    const v = tmLich(cu, t), la = cu && !v;             // chữ cũ không đọc được thành ngày: hiện ra, giữ lại nếu chưa chọn ngày mới
    return `<input type="${t}" min="2000-01-01${t === 'date' ? '' : 'T00:00'}" max="2100-12-31${t === 'date' ? '' : 'T23:59'}" data-tm="${k}" value="${v}"${la ? ` data-cu="${esc(cu)}"` : ''}><span class="hint" data-xem>${la ? 'Đang lưu: ' + esc(cu) : v ? 'Sẽ in: ' + esc(tmChu(v)) : ''}</span>`;
  },
  async saveTm() {
    if (!requireUser() || !requireUnlocked()) return;
    const o = [...$('inTmB').querySelectorAll('[data-tm]')], ten = k => TM_O.find(x => x[0] === k)[1], goc = this.tmGoc;
    const sai = o.find(i => /^date/.test(i.type) && !i.validity.valid);
    if (sai) { sai.focus(); return msg(`Mục "${ten(sai.dataset.tm)}" chưa đúng: chọn đủ ngày${sai.type === 'date' ? '' : ' và giờ'}.`, 'err'); }
    try {
      // đọc lại nơi lưu ngay trước khi ghi, chỉ ghi mục vừa đổi trên form: không đè lên chỗ vừa sửa trên sheet hoặc ở cửa sổ kia
      const doc = async () => { TMS = tmNhan((await read({ t: [SH.TT, `A${TM_R}:B${TM_CUOI}`] })).t); return !!TMS; };
      let sheet = await doc();
      if (!sheet) { ensureTmRows.done = false; try { await ensureTmRows(); } catch (e) { console.warn('ensureTmRows', e); } sheet = await doc(); }
      const cu = tmDoc(), moi = Object.assign({}, cu, { ngay: num(this.d.d5) }), dung = [], sua = [];
      o.forEach(i => {
        const k = i.dataset.tm; if (i.value === goc.form[k]) return;
        const v = i.value.replace(/\r/g, '').trim(); moi[k] = /^date/.test(i.type) ? (v ? tmChu(v) : i.dataset.cu || '') : v; sua.push(k);
        if ((cu[k] || '') !== (goc.luu[k] || '') && (cu[k] || '') !== moi[k]) dung.push(`${ten(k)}: "${cu[k] || '(trống)'}"`);
      });
      const dau = dung.join('; ');
      if (dau && this.tmDung !== dau) { this.tmDung = dau; return msg(`Vừa được sửa ở nơi khác – ${dau}. Bấm Lưu lần nữa để lấy nội dung trên form này, hoặc mở lại màn này để giữ nội dung đó.`, 'warn'); }
      this.tmDung = '';
      if (sheet) await write([...TM_O.map((x, i) => [x, i]).filter(([x]) => sua.includes(x[0])).map(([x, i]) => [SH.TT, `B${TM_R + 1 + i}`, [[tmO(moi[x[0]], x[5])]]]), [SH.TT, `B${TM_CUOI}`, [[moi.ngay || TM_CHUA]]]]);
      else await sset({ dhd_thumoi: moi });                  // dòng 68–84 đang bị dùng việc khác thì vẫn lưu ẩn như trước
      this.tmSua = false;
      const doi = nkDoi(TM_O.map(([k, t]) => [t, cu[k] || '', moi[k] || '']));
      if (doi) await logNK(sheet ? `01_THONG_TIN!B${TM_R + 1}:B${TM_CUOI}` : 'Thông tin thư mời', 'Sửa thông tin in trên thư mời. ' + doi);
      await this.load(); const thieu = tmThieu(this.d.d5); if (!thieu.length) $('inTm').open = false;
      msg(thieu.length ? `Đã lưu. Còn thiếu: ${thieu.join(', ')}.` : 'Đã lưu thông tin thư mời. Nhớ Lưu (Ctrl+S).', thieu.length ? 'warn' : 'ok');
    } catch (e) { fail(e); }
  },
  tpls() { return inTpls(this.L(), this.sheets); },
  tpl() { const A = this.tpls(); return A.find(t => t.id === $('inTpl').value) || A[0]; },
  renderTpl() {
    const A = this.tpls(), cur = inLS('tpl_' + this.loai);
    $('inTpl').innerHTML = A.map(t => `<option value="${esc(t.id)}" ${t.id === cur ? 'selected' : ''}>${t.kind === 'word' ? '📄 Word' : '📊 Excel'} – ${esc(t.ten)}${t.missing ? ' (thiếu sheet!)' : ''}</option>`).join('');
    if (!A.some(t => t.id === cur)) $('inTpl').value = A[0].id;
    this.renderMode();
  },
  renderMode() {
    const t = this.tpl(), M = IN_MODES[t.kind], cur = inLS('mode_' + t.kind);
    $('inMode').innerHTML = M.map(([k, v]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
    this.renderHint();
  },
  renderHint() {
    const t = this.tpl(), m = $('inMode').value, L = this.L();
    let h = t.kind === 'word'
      ? (m === 'files' ? 'Mỗi cổ đông thành một file .docx riêng, gói chung trong một file .zip (giải nén rồi in).' : 'Một file .docx, mỗi cổ đông một trang – mở bằng Word rồi in một lần.')
      : `Add-in dựng sheet <b>${IN_SHEET}</b> từ sheet mẫu <b>${esc(t.sheet)}</b>: mỗi cổ đông một khối = một trang in (có ngắt trang).${$('inDir').checked ? '' : ' Xong bấm <b>Ctrl+P</b>.'} Logo/ảnh nên đặt ở Header của trang (Page Layout → Header) để lặp trên mọi trang.`;
    if (L.id === 'bq' && this.d.hasTTR === false) h = `<span style="color:var(--errfg)">Không đọc được sheet ${SH.TTR} – phiếu biểu quyết sẽ không có nội dung. Tạo/nhập ở "Tờ trình & kết quả" trước.</span><br>` + h;
    else if (L.id === 'bq' && this.d.hasTTR) h = (this.d.lists.so_to_trinh ? `Phiếu gồm <b>${this.d.lists.so_to_trinh} tờ trình</b> (lấy từ ${SH.TTR}).<br>` : `<span style="color:var(--errfg)">${SH.TTR} chưa có tờ trình nào (cột B trống) – nhập ở "Tờ trình & kết quả" trước.</span><br>`) + h;
    const kho = inKho(L.id); $('inKhoO').hidden = L.id === 'thumoi'; $('inKhoT').textContent = 'Khổ giấy ' + L.ten.replace('P', 'p'); $('inKho').value = (IN_KHO.find(x => x[0] === inLS('kho_' + L.id)) || IN_KHO[0])[0]; $('inKho').disabled = t.kind !== 'excel';
    if (L.id !== 'thumoi' && t.kind !== 'excel') h += '<br>Chọn khổ giấy chỉ dùng với mẫu Excel. Mẫu Word: đổi khổ trong chính file mẫu.';
    else if (kho) h += `<br><b>Khổ ${kho.ten}:</b> cột, dòng và cỡ chữ tự dàn cho vừa trang, sheet mẫu không đổi. Nhớ đặt đúng giấy ${kho.giay} vào khay.`;
    $('inDirRow').style.display = t.kind === 'excel' ? '' : 'none'; $('inCp').disabled = !$('inDir').checked;
    if (t.kind === 'excel' && $('inDir').checked) h += '<br><b>In thẳng:</b> dựng xong là in ra máy in mặc định của Windows, không hỏi lại. File phải có macro in và đã bật macro (Enable Content).';
    $('inHint').innerHTML = h;
  },
  shown() {
    let L = this.d.recs;
    if (this.loai === 'thumoi') { if (this.f === 'chua') L = L.filter(x => !x.ci); if (this.f === 'da') L = L.filter(x => x.ci); }
    else { if (this.f === 'chua') L = L.filter(x => x.thu !== 'Đã thu'); if (this.f === 'da') L = L.filter(x => x.thu === 'Đã thu'); }
    if (this.f === 'cin') L = L.filter(x => !this.daIn(x)); if (this.f === 'din') L = L.filter(x => this.daIn(x));
    const q = norm($('inQ').value), sc = mvScan(q);
    if (sc) return L.filter(x => norm(x.V.ma_quet) === q || (sc.n && this.loai !== 'thumoi' && x.stt === sc.n));
    if (q) L = L.filter(x => String(x.stt) === q || norm(x.ten + ' ' + x.ma).includes(q));
    return L;
  },
  renderList() {
    const L = this.L();
    if (!this.d.recs.length) {
      $('inList').innerHTML = `<div class="banner warn small">${L.id === 'thumoi' ? 'Danh sách cổ đông (02_CO_DONG) đang trống.' : 'Chưa có cổ đông nào check-in nên chưa có mã phiếu (04_DANG_KY). Phiếu được cấp mã khi check-in.'}</div>`;
      $('inGo').textContent = '🖨 IN PHIẾU ĐÃ CHỌN'; return;
    }
    sortTable($('inList'), {
      id: 'inan_' + L.id, rows: this.shown(), key: x => x.key, def: ['stt', 1], check: this.sel, onCheck: () => this.count(),
      cols: [
        { k: 'stt', label: L.id === 'thumoi' ? 'STT' : 'Số', n: true },
        { k: 'ma', label: L.id === 'thumoi' ? 'Mã CĐ' : 'Mã phiếu', html: x => `<b>${esc(x.ma)}</b>` },
        { k: 'ten', label: 'Họ tên', sv: x => tenKey(x.ten), html: x => esc(x.ten) + (L.id === 'thumoi' && x.ci ? ' <span class="chip ok">đã check-in</span>' : '') + (x.thu === 'Đã thu' ? ' <span class="chip ok">đã thu</span>' : '') },
        { k: 'cp', label: 'CP', n: true, html: x => fmtN(x.cp, 0) },
        { k: 'p', label: 'In', sv: x => this.daIn(x), html: x => { const i = this.ia.get(iaKey(L.ten, x.ma)); return i ? `<span class="chip ${i.n > 1 ? 'warn' : 'ok'}" title="Lần gần nhất ${esc(fmtDT(i.luc))} – ${esc(i.cach)}">đã in${i.n > 1 ? ' ×' + i.n : ''}</span> ` : ''; } },
        { k: 'p2', label: '', sv: () => 0, html: x => `<button class="btn mini" data-act="p" data-k="${esc(x.key)}" title="In riêng phiếu này">🖨</button>` }
      ]
    });
    this.count();
  },
  count() { const n = this.d.recs.filter(x => this.sel.has(x.key)).length; $('inGo').textContent = n ? `🖨 IN ${n} PHIẾU ĐÃ CHỌN` : '🖨 IN PHIẾU ĐÃ CHỌN'; $('inGo').disabled = !n; },
  async print(recs, btn) {
    if (!recs.length) return msg('Chưa chọn phiếu nào – tích ô ở đầu dòng, hoặc bấm 🖨 ở một dòng để in riêng.', 'err');
    const t = this.tpl(), L = this.L(), mode = $('inMode').value;
    if (t.missing) return msg(`Không thấy sheet mẫu "${t.sheet}" trong file.`, 'err');
    if (L.id !== 'thumoi' && L.id !== 'bq' && !this.d.lists.so_uv) msg(`Chưa có ứng viên ${L.id === 'hdqt' ? 'HĐQT' : 'BKS'} ở 03_UNG_VIEN – phiếu sẽ để trống danh sách ứng viên.`, 'warn');
    const thang = t.kind === 'excel' && $('inDir').checked, cp = Math.min(20, Math.max(1, Math.floor(num($('inCp').value)) || 1));
    const thieu = L.id === 'thumoi' ? tmThieu(this.d.d5) : [];
    if (thieu.length && btn && !this.boQua) { this.boQua = true; setTimeout(() => this.boQua = false, 15000); $('inTm').open = true; return msg(`Thư mời còn thiếu: ${thieu.join(', ')}. Nhập ở "Thông tin in trên thư mời", hoặc bấm in lần nữa để in với chỗ trống điền tay.`, 'warn'); }
    const lai = recs.filter(x => this.daIn(x)).length, dong = thang && recs.length * cp > 10;
    if ((lai || dong) && btn && !confirm2(btn, lai ? (recs.length === 1 ? 'Bấm lại: IN LẠI' : `${lai} phiếu đã in – bấm lại để IN LẠI${dong ? ` (${recs.length * cp} tờ)` : ''}`) : `Bấm lại để in ${recs.length * cp} tờ`)) return;
    await busy(btn, recs.length > 1 ? `Đang tạo ${recs.length} phiếu…` : 'Đang tạo…', () => inXep(async () => {
      try {
        const datas = recs.map(x => inRecData(this.d, x, this.daIn(x)));
        const kho = t.kind === 'excel' ? inKho(L.id) : null; let done, nho0 = '';
        if (t.kind === 'word') {
          const name = await inWord(t, L, datas, mode);
          done = `Đã tạo ${name} (${recs.length} phiếu) – xem thư mục Tải về (Downloads), mở ra rồi in.`;
        } else {
          const { miss, nho } = await inExcel(t.sheet, datas, recs.map(x => x.R), { kho }); nho0 = nho;
          done = `Đã dựng sheet ${IN_SHEET}: ${recs.length} phiếu, mỗi phiếu một trang. Bấm Ctrl+P để in.` + (miss.length ? ` Biến không có dữ liệu (đã để trống): ${miss.map(k => '{' + k + '}').join(', ')}.` : '');
        }
        let loi = '', ghi = true, note = '';
        if (thang) {
          btn.innerHTML = '⏳ Đang gửi ra máy in…';
          const k = await inThang(recs.length, cp), tay = ` Phiếu đã dựng ở sheet ${IN_SHEET}, có thể bấm Ctrl+P để in tay.`;
          loi = inLoi(k, t, recs.length, tay);
          if (!loi) done = `Đã gửi ${recs.length} phiếu${cp > 1 ? ` × ${cp} bản` : ''} ra máy in: ${k.ct}.`;
          ghi = k.tt === 'XONG' || k.tt === 'KHONG_RO'; if (k.tt === 'KHONG_RO') note = 'không rõ kết quả';
        }
        let so = '';
        if (ghi) {
          try { await iaAdd(L, t.ten + (kho ? ' · ' + kho.ten : ''), recs, cp, thang ? 'In thẳng' : t.kind === 'word' ? 'File Word' : 'Sheet Excel', note); [this.ia, this.sheets] = await Promise.all([iaRead(), inSheets()]); }
          catch (e) { console.warn('iaAdd', e); so = ` Chưa ghi được sổ ${SH.IA}: ${e.message}`; }
          if ($('inList')) this.renderList();
        }
        if (loi) return msg(loi + so, 'err');
        msg(done + nho0 + so, so || nho0 ? 'warn' : 'ok');
      } catch (e) { this.tplErr(e); }
    }));
  },
  tplErr(e) {
    const er = e && e.properties && e.properties.errors;
    if (er && er.length) return msg('Mẫu Word có lỗi:\n– ' + er.slice(0, 8).map(x => (x.properties && x.properties.explanation) || x.message).join('\n– '), 'err');
    fail(e);
  },
  // ----- quản lý mẫu -----
  renderMgr() {
    const L = this.L(), A = this.tpls(), d = this.d, s0 = d.recs[0];
    const sample = s0 ? inRecData(d, s0) : Object.assign({}, d.C, d.lists);
    const isL = (k, v) => Array.isArray(v);
    const vars = Object.keys(sample).filter(k => !/^(uv|tt)_\d+_/.test(k) || /^(uv|tt)_[12]_/.test(k));
    const excelSheets = this.sheets.filter(n => !/^\d{2}/.test(n) && n !== IN_SHEET && n !== IN_LENH);
    $('inMgrBody').innerHTML = `
      <h4>Mẫu của "${esc(L.ten)}"</h4>
      ${A.map(t => `<div class="item row"><span>${t.kind === 'word' ? '📄' : '📊'} <b>${esc(t.ten)}</b> ${t.builtin ? '<span class="chip">có sẵn</span>' : ''}${t.missing ? ' <span class="chip err">thiếu sheet</span>' : ''}</span>
        ${t.kind === 'word' ? `<button class="btn auto mini" data-tdl="${esc(t.id)}">Tải mẫu về để sửa</button>` : `<button class="btn auto mini" data-tgo="${esc(t.sheet)}">Mở sheet</button>`}
        ${t.builtin ? '' : `<button class="btn danger auto mini" data-tdel="${esc(t.id)}">Xóa</button>`}</div>`).join('')}
      <div class="row" style="margin:6px 0;align-items:center"><button class="btn blue auto" id="inMk">${this.sheets.includes(L.sheet) ? 'Tạo lại mẫu Excel' : 'Tạo mẫu Excel'}</button><span class="small muted" style="flex:1">Sheet ${esc(L.sheet)}, có sẵn mã QR${L.id === 'bq' ? `, đủ ${d.lists.so_to_trinh || 0} tờ trình hiện có. Thêm/bớt tờ trình thì tạo lại` : L.bau ? `, đủ ${d.lists.so_uv || 0} ứng viên hiện có` : ''}.${this.sheets.includes(L.sheet) ? ` Mẫu đang dùng được giữ lại dưới tên ${esc(L.sheet)}_CU.` : ''}</span></div>
      <div class="row" style="margin-top:8px;align-items:flex-end">
        <div class="field" style="flex:2;margin:0"><label>Thêm mẫu Word (.docx)</label><input type="file" id="inWf" accept=".docx"></div>
        <div class="field" style="flex:2;margin:0"><label>Tên mẫu</label><input id="inWn" placeholder="VD: Thư mời có logo"></div>
        <button class="btn blue auto" id="inWadd">Lưu mẫu Word</button></div>
      <div class="row" style="margin-top:8px;align-items:flex-end">
        <div class="field" style="flex:2;margin:0"><label>Dùng một sheet làm mẫu Excel</label><select id="inXs">${excelSheets.map(n => `<option>${esc(n)}</option>`).join('')}</select></div>
        <div class="field" style="flex:2;margin:0"><label>Tên mẫu</label><input id="inXn" placeholder="VD: Phiếu bầu khổ A5"></div>
        <button class="btn blue auto" id="inXadd">Thêm mẫu Excel</button></div>
      <div class="small muted" style="margin-top:4px">Mẫu Excel: gõ biến vào ô (VD <code>Kính gửi: {ho_ten}</code>); ô chỉ chứa đúng một biến số như <code>{so_cp}</code> sẽ nhận số (giữ định dạng số của ô). Ô chỉ chứa <code>{qr}</code> hoặc <code>{ma_vach}</code> sẽ thành ảnh mã vừa khít ô – gộp vài ô để mã to hơn (QR nên ≥ 2 cm, mã vạch nên rộng ≥ 5 cm). Vùng in (Print Area) của sheet = khung một phiếu.</div>
      <h4 style="margin-top:12px">Danh sách biến <span class="small muted">– bấm để chép</span></h4>
      <table class="t invars">${vars.map(k => `<tr><td><code class="cp" data-cp="${isL(k, sample[k]) ? `{#${k}}…{/${k}}` : `{${k}}`}">${isL(k, sample[k]) ? `{#${k}}…{/${k}}` : `{${k}}`}</code></td><td class="small">${isL(k, sample[k]) ? `Word – lặp dòng bảng: ${esc(Object.keys(sample[k][0] || {}).map(x => '{' + x + '}').join(' '))} · ${sample[k].length} dòng` : IN_GIAI[k] ? IN_GIAI[k] + (sample.ma_quet ? ` (<code>${esc(sample.ma_quet)}</code>)` : '') : esc(String(sample[k] == null ? '' : sample[k]).slice(0, 70))}</td></tr>`).join('')}
      ${L.id === 'hdqt' || L.id === 'bks' ? `<tr><td colspan="2" class="small muted">Excel: dùng <code>{uv_1_stt}</code> <code>{uv_1_ten}</code> <code>{uv_1_ma}</code> … đến <code>{uv_${IN_UV_MAX}_ten}</code> – dòng thừa tự để trống.</td></tr>` : ''}
      ${L.id === 'bq' ? `<tr><td colspan="2" class="small muted">Excel: dùng <code>{tt_1_so}</code> <code>{tt_1_noi_dung}</code> … đến <code>{tt_${IN_TT_MAX}_noi_dung}</code>.</td></tr>` : ''}</table>`;
    const B = $('inMgrBody');
    B.querySelectorAll('[data-tdl]').forEach(b => b.onclick = async () => { const t = A.find(x => x.id === b.dataset.tdl); try { const buf = await inWordBuf(t); saveBlob(new Blob([buf]), t.b64 ? (t.file || safeName(t.ten) + '.docx') : t.file.split('/').pop()); msg('Đã tải mẫu về – sửa trong Word (giữ nguyên các {biến}) rồi thêm lại ở đây.', 'ok'); } catch (e) { fail(e); } });
    B.querySelectorAll('[data-tgo]').forEach(b => b.onclick = () => go(b.dataset.tgo, 'A1'));
    B.querySelectorAll('[data-tdel]').forEach(b => b.onclick = async () => {
      if (!confirm2(b, 'Bấm lại để xóa')) return;
      const C = (sget('dhd_ptpl') || []).filter(t => t.id !== b.dataset.tdel);
      try { await sset({ dhd_ptpl: C }); this.renderTpl(); this.renderMgr(); msg('Đã xóa mẫu (sheet Excel, nếu có, vẫn giữ nguyên). Nhớ Lưu (Ctrl+S).', 'ok'); } catch (e) { fail(e); }
    });
    $('inMk').onclick = () => { if (this.sheets.includes(L.sheet) && !confirm2($('inMk'), 'Bấm lại để tạo lại')) return; return busy($('inMk'), 'Đang tạo…', async () => {
      try { this.d = await inData(L.id); this.sheets = await inSheets(); const cu = await inMakeExcelTpl(L, this.d, this.sheets); await this.load(); $('inTpl').value = 'x0'; inLS('tpl_' + this.loai, 'x0'); this.renderMode(); msg(`Đã tạo sheet ${L.sheet}${cu ? ` (mẫu cũ: ${cu})` : ''} – sửa hình thức tùy ý (giữ nguyên các {biến}), nhớ Lưu (Ctrl+S).`, 'ok'); } catch (e) { fail(e); }
    }); };
    $('inWadd').onclick = () => busy($('inWadd'), 'Đang lưu…', () => this.addWord());
    $('inXadd').onclick = () => busy($('inXadd'), 'Đang lưu…', () => this.addExcel());
    B.querySelectorAll('code.cp').forEach(c => c.onclick = () => inCopy(c.dataset.cp));
  },
  async addWord() {
    const f = $('inWf').files[0], L = this.L();
    if (!f) return msg('Chọn file mẫu .docx.', 'err');
    if (!/\.docx$/i.test(f.name)) return msg('Chỉ nhận file .docx (Word 2007 trở lên).', 'err');
    if (f.size > 1024 * 1024) return msg('File mẫu quá lớn (> 1 MB). Bỏ bớt hình ảnh rồi thử lại.', 'err');
    try {
      const b64 = bufToB64(await f.arrayBuffer());
      const C = sget('dhd_ptpl') || [], W = sget('dhd_tpl') || [];
      const total = [...C, ...W].reduce((s, t) => s + (t.b64 ? t.b64.length : 0), 0) + b64.length;
      if (total > 1.6 * 1024 * 1024) return msg('Tổng dung lượng mẫu Word lưu trong file vượt giới hạn (~1,2 MB). Xóa bớt mẫu cũ.', 'err');
      await loadWordLibs(); new window.docxtemplater(new PizZip(b64ToBuf(b64)), { paragraphLoop: true, linebreaks: true });
      const ten = $('inWn').value.trim() || f.name.replace(/\.docx$/i, '');
      const id = 'w' + Date.now().toString(36);
      C.push({ id, loai: L.id, kind: 'word', ten, file: f.name, b64, luc: nowSerial() });
      await sset({ dhd_ptpl: C });
      inLS('tpl_' + this.loai, id); this.renderTpl(); this.renderMgr();
      msg(`Đã lưu mẫu Word "${ten}" vào file và chọn làm mẫu in. Bấm Lưu (Ctrl+S) để giữ lại.`, 'ok');
    } catch (e) { this.tplErr(e); }
  },
  async addExcel() {
    const sh = $('inXs').value, L = this.L();
    if (!sh) return msg('Chọn sheet làm mẫu.', 'err');
    try {
      const C = sget('dhd_ptpl') || [], ten = $('inXn').value.trim() || sh, id = 'x' + Date.now().toString(36);
      C.push({ id, loai: L.id, kind: 'excel', ten, sheet: sh, luc: nowSerial() });
      await sset({ dhd_ptpl: C });
      inLS('tpl_' + this.loai, id); this.renderTpl(); this.renderMgr();
      msg(`Đã thêm mẫu Excel "${ten}" (sheet ${sh}) và chọn làm mẫu in. Nhớ Lưu (Ctrl+S).`, 'ok');
    } catch (e) { fail(e); }
  }
});
function inCopy(t) {
  const done = () => msg(`Đã chép ${t} – dán vào mẫu (Ctrl+V).`, 'ok');
  try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(done, () => inCopy2(t, done)); } catch (e) { }
  inCopy2(t, done);
}
function inCopy2(t, done) { const a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { msg('Không chép được – chọn và chép tay: ' + t, 'warn'); } a.remove(); }
