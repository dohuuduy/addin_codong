/* Thiết lập – các ô nhập của 01_THONG_TIN (danh sách chọn giống Data Validation trong file) */
const OPT = {
  coKhong: ['Chưa xác định', 'Có', 'Không'],
  khlKad: ['Không hợp lệ', 'Không áp dụng'],
  khlHl: ['Không hợp lệ', 'Hợp lệ'],
  danhDau: ['Chưa áp dụng – BKP quyết định', 'Chia đều tổng quyền bầu', 'Không hợp lệ'],
  soSanh: ['Đạt khi tỷ lệ ≥ ngưỡng (dưới ngưỡng phải bầu lại)', 'Đạt khi tỷ lệ > ngưỡng (bằng hoặc dưới ngưỡng phải bầu lại)', 'Không áp dụng'],
  mauSo: ['Tổng số cổ phần có quyền biểu quyết dự họp', 'Tổng số cổ phần biểu quyết của phiếu hợp lệ'],
  bauLai: ['UV trúng cử dưới ngưỡng + toàn bộ UV chưa trúng cử (kể cả bằng phiếu)', 'Chỉ UV trúng cử dưới ngưỡng và UV bằng phiếu'],
  soLe: ['Làm tròn xuống đến hàng đơn vị (bỏ phần lẻ)', 'Không làm tròn (giữ 2 số thập phân)'],
  soChia: ['Chia cho số thành viên cần bầu', 'Chia cho số ứng viên được chọn'],
  nguongBKS: ['Không áp dụng – chỉ bầu lại khi bằng phiếu (LDN Đ148.3)', 'Áp dụng như HĐQT (theo Quy chế)']
};
const SETUP_GROUPS = [
  ['Thông tin đại hội và cổ phần', [[4, 'text'], [5, 'date'], [17, 'text'], [15, 'sel', BAU_OPTS], [6, 'int'], [7, 'int'], [8, 'ro'], [9, 'int'], [10, 'int'], [11, 'ro'], [12, 'rop'], [13, 'ro'], [14, 'ro']]],
  ['Cấu hình bầu cử', [[18, 'text'], [19, 'sel', OPT.coKhong], [20, 'text']]],
  ['Tiêu chí phiếu bầu (theo Quy chế)', [[22, 'ro'], [23, 'sel', OPT.khlKad], [24, 'sel', OPT.khlHl], [25, 'sel', OPT.khlKad], [26, 'sel', OPT.khlKad], [27, 'sel', OPT.khlKad], [28, 'sel', OPT.khlKad], [29, 'sel', OPT.danhDau]]],
  ['Điều kiện trúng cử / chia đều', [[50, 'pct'], [51, 'sel', OPT.soSanh], [52, 'sel', OPT.mauSo], [53, 'sel', OPT.bauLai], [54, 'sel', OPT.soLe], [55, 'sel', OPT.soChia], [56, 'sel', OPT.nguongBKS]]],
  // v1.18: thành phần ký chia 3 nhóm; Đoàn chủ tịch và Ban thư ký bổ sung ở 01_THONG_TIN dòng 58–66 (ensureKyRows)
  ['Thành phần ký biên bản', [], 'h'],
  ['Đoàn chủ tịch (chủ tọa đại hội)', [[36, 'text', 'Chủ tọa – Chủ tịch đoàn'], [59, 'text'], [60, 'text'], [61, 'text'], [62, 'text'], [63, 'text'], [64, 'text']], 'sub'],
  ['Ban thư ký đại hội', [[37, 'text', 'Thư ký – Trưởng ban thư ký'], [65, 'text'], [66, 'text']], 'sub'],
  ['Ban kiểm phiếu', [[38, 'text'], [39, 'text'], [40, 'text'], [41, 'text'], [42, 'text']], 'sub']
];
// ô chỉ dùng khi có bầu cử → ẩn theo lựa chọn ở B15 (9: riêng HĐQT; 10, 56: riêng BKS)
const BAU_O = r => r === 9 ? 'hdqt' : r === 10 || r === 56 ? 'bks' : (r >= 18 && r <= 29) || (r >= 50 && r <= 55) ? 'co' : '';
const KY_ROWS = [['THÀNH PHẦN KÝ BỔ SUNG – ĐOÀN CHỦ TỊCH, BAN THƯ KÝ', '', 'Chủ tọa (B36) là Chủ tịch đoàn; Thư ký (B37) là Trưởng ban thư ký'],
  ...[1, 2, 3, 4, 5, 6].map(i => [`Thành viên Đoàn chủ tịch ${i}`, '', i === 1 ? 'Để trống nếu không có – biến Word {#doan_chu_tich}' : '']),
  ...[1, 2].map(i => [`Thành viên Ban thư ký ${i}`, '', i === 1 ? 'Để trống nếu không có – biến Word {#ban_thu_ky}' : ''])];   // A58:C66

// Thêm khối dòng 58–66 (Đoàn chủ tịch, Ban thư ký) vào 01_THONG_TIN nếu chưa có – chỉ khi các dòng đó đang trống
async function ensureKyRows() {
  if (ensureKyRows.done || S.locked || (KHOA() && KHOA().on)) return false;
  return Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.TT), a = ws.getRange('A58:C66');
    a.load('values,formulas'); ws.protection.load('protected,options'); await ctx.sync();
    if (String(a.values[0][0]).startsWith('THÀNH PHẦN KÝ BỔ SUNG')) { ensureKyRows.done = true; return false; }
    if (a.formulas.some(r => r.some(v => v !== ''))) throw new Error('Dòng 58–66 của 01_THONG_TIN đang có dữ liệu – không thêm được Đoàn chủ tịch / Ban thư ký.');
    const prot = ws.protection.protected, opts = prot ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (prot) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      a.values = KY_ROWS;
      const h = ws.getRange('A58:C58'); h.format.font.bold = true; h.format.fill.color = '#D9E1F2'; h.format.font.color = '#17365D';   // cùng kiểu dòng nhóm của sheet
      keLuoi(ws.getRange('A59:C66'));
      const b = ws.getRange('B59:B66'); b.format.protection.locked = false; b.format.fill.color = '#FFF2CC';
      ws.getRange('C59:C66').format.font.color = '#7F7F7F'; ws.getRange('C59:C66').format.font.italic = true;
      await ctx.sync();
    } finally { if (prot) { ws.protection.protect(opts); await ctx.sync(); } }
    ensureKyRows.done = true;
    await logNK('01_THONG_TIN!A58:C66', 'Thêm khối Đoàn chủ tịch (B59:B64) và Ban thư ký (B65:B66) để ghi thành phần ký biên bản', 'Cập nhật add-in v' + APP_VER);
    return true;
  });
}

// Thêm dòng 15 "Kỳ này có bầu cử?" vào 01_THONG_TIN nếu chưa có (dòng 15 đang trống)
async function ensureBauRow() {
  if (KHOA() && KHOA().on) return false;
  return Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.TT), a = ws.getRange('A15:C15');
    a.load('values'); ws.protection.load('protected,options'); await ctx.sync();
    if (String(a.values[0][0]).startsWith('Kỳ này có bầu')) return false;
    if (a.values[0].some(v => v !== '')) throw new Error('Dòng 15 của 01_THONG_TIN đang có dữ liệu – không thêm được tùy chọn "Kỳ này có bầu cử?".');
    const prot = ws.protection.protected, opts = prot ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (prot) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      a.values = [['Kỳ này có bầu cử HĐQT / BKS?', BAU_OPTS[0], 'Chọn "Không bầu cử" nếu kỳ này chỉ biểu quyết tờ trình – add-in sẽ ẩn các màn hình bầu cử']];
      const b = ws.getRange('B15');
      b.format.protection.locked = false; b.format.fill.color = '#FFF2CC';
      ws.getRange('A15:C15').format.wrapText = true; ws.getRange('A15:C15').format.verticalAlignment = 'Center'; keLuoi(ws.getRange('A15:C15'), true); ws.getRange('A15:C15').format.autofitRows();
      b.dataValidation.rule = { list: { inCellDropDown: true, source: BAU_OPTS.join(',') } };
      await ctx.sync();
    } finally { if (prot) { ws.protection.protect(opts); await ctx.sync(); } }
    return true;
  });
}

// v1.12.1 – một chỗ chọn duy nhất: file nào còn 2 công tắc cũ 01_THONG_TIN!D9 (HĐQT) / D10 (BKS) Có/Không
// (tên BAU_HDQT / BAU_BKS, dùng ở 07/08/09A/09B/00_DASHBOARD… và macro khóa nhóm sheet) thì đổi D9/D10 thành
// công thức tự tính theo B15. Các công thức và macro đọc D9/D10 vẫn chạy, nhưng người dùng chỉ chọn ở B15.
const BAU_D = {
  D9: `=IF(OR($B$15="${BAU_OPTS[3]}",$B$15="${BAU_OPTS[2]}"),"Không","Có")`,
  D10: `=IF(OR($B$15="${BAU_OPTS[3]}",$B$15="${BAU_OPTS[1]}"),"Không","Có")`
};
async function ensureBauLink(giuB15) {      // giuB15: vừa chọn loại kỳ ở B15 (sang kỳ mới) → không lấy theo D9/D10 cũ
  if (ensureBauLink.done || S.locked || (KHOA() && KHOA().on)) return false;
  ensureBauLink.done = true;                                                  // mỗi phiên kiểm tra một lần
  return Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.TT), g = ws.getRange('A15:B15'), d = ws.getRange('D9:D10');
    const nH = ctx.workbook.names.getItemOrNullObject('BAU_HDQT'), nB = ctx.workbook.names.getItemOrNullObject('BAU_BKS');
    g.load('values'); d.load('values,formulas'); nH.load('formula'); nB.load('formula'); ws.protection.load('protected,options');
    await ctx.sync();
    if (!String(g.values[0][0]).startsWith('Kỳ này có bầu')) return false;                       // chưa có ô B15
    const linked = !nH.isNullObject && /\$D\$9$/.test(String(nH.formula)) || !nB.isNullObject && /\$D\$10$/.test(String(nB.formula));
    if (!linked) return false;                                                                    // file không có công tắc cũ
    if (String(d.formulas[0][0]).startsWith('=') && String(d.formulas[1][0]).startsWith('=')) return false;   // đã liên kết
    // B15 còn mặc định "Có – bầu cả hai" mà D9/D10 đã chọn "Không" → lấy theo lựa chọn cũ để không đổi ý người dùng
    const offH = String(d.values[0][0]).startsWith('Kh'), offB = String(d.values[1][0]).startsWith('Kh');
    let b15 = g.values[0][1], note = '';
    if (!giuB15 && (b15 === BAU_OPTS[0] || b15 === '') && (offH || offB)) {
      b15 = offH && offB ? BAU_OPTS[3] : offH ? BAU_OPTS[2] : BAU_OPTS[1];
      note = ` B15 lấy theo lựa chọn cũ ở D9/D10: "${b15}".`;
    }
    const prot = ws.protection.protected, opts = prot ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (prot) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      if (note) ws.getRange('B15').values = [[b15]];
      d.dataValidation.clear();
      d.formulas = [[BAU_D.D9], [BAU_D.D10]];
      d.format.protection.locked = true; d.format.fill.color = '#EDEDED'; d.format.font.color = '#595959';
      ws.getRange('C9:C10').values = [['Nhập số lượng ĐHĐCĐ quyết định bầu. Cột D tự tính theo ô B15 "Kỳ này có bầu cử?" – không nhập ở đây'],
        ['Nhập số lượng ĐHĐCĐ quyết định bầu. Cột D tự tính theo ô B15 "Kỳ này có bầu cử?" – không nhập ở đây']];
      await ctx.sync();
    } finally { if (prot) { ws.protection.protect(opts); await ctx.sync(); } }
    await logNK('01_THONG_TIN!D9:D10', 'D9/D10 (bầu HĐQT/BKS Có/Không) đổi thành công thức tự tính theo B15 – chỉ còn một chỗ chọn.' + note, 'Cập nhật add-in v' + APP_VER);
    return 'Đã thống nhất: D9/D10 ở 01_THONG_TIN nay tự tính theo ô "Kỳ này có bầu cử?" (B15) – chỉ cần chọn ở B15.' + note;
  });
}

page('setup', {
  title: 'Thiết lập đại hội',
  async mount(el) {
    try { if (await ensureBauRow()) msg('Đã thêm tùy chọn "Kỳ này có bầu cử HĐQT / BKS?" vào 01_THONG_TIN (B15). Nhớ Lưu file (Ctrl+S).', 'ok'); }
    catch (e) { console.warn('ensureBauRow', e); msg(e.message, 'warn'); }
    try { const m = await ensureBauLink(); if (m) { msg(m + ' Nhớ Lưu (Ctrl+S).', 'ok'); await loadState(); buildMenu(); buildNav(); } }
    catch (e) { console.warn('ensureBauLink', e); msg('Chưa thống nhất được D9/D10 với B15: ' + e.message, 'warn'); }
    try { if (await ensureKyRows()) msg('Đã thêm mục Đoàn chủ tịch và Ban thư ký vào 01_THONG_TIN (dòng 58–66). Nhớ Lưu file (Ctrl+S).', 'ok'); }
    catch (e) { console.warn('ensureKyRows', e); msg(e.message, 'warn'); }
    el.innerHTML = `<div class="small muted">Ghi vào sheet 01_THONG_TIN. Ô viền cam = đã sửa, chưa lưu.</div>
      <div id="stForm"></div>
      <div class="sticky-actions"><button class="btn primary" id="stSave">LƯU THIẾT LẬP</button><button class="btn auto" id="stGo">Mở sheet</button></div>`;
    $('stSave').onclick = () => busy($('stSave'), 'Đang lưu…', () => this.save());
    $('stGo').onclick = () => go(SH.TT, 'B4');
    await this.load();
  },
  async load(quiet) {
    if (quiet && this.dirty()) return; // đang sửa thì không ghi đè
    const r = await read({ a: [SH.TT, 'A1:C66'], kp: [SH.KPH, `B6:B${R(SH.KPH)}`], kb: [SH.KPB, `B6:B${R(SH.KPB)}`] });
    this.vals = {}; this.nhan = {}; this.nPhieu = r.kp.filter(x => x[0] !== '').length + r.kb.filter(x => x[0] !== '').length;
    let html = this.nPhieu ? `<div class="banner warn" id="stPhieu">Đã nhập ${this.nPhieu} phiếu bầu. Đổi số thành viên cần bầu (B9/B10) hoặc tiêu chí phiếu sẽ làm thay đổi kết quả các phiếu đã nhập.</div>` : '';
    const kyOk = String(r.a[57][0]).startsWith('THÀNH PHẦN KÝ BỔ SUNG');
    for (const [g, fs, lv] of SETUP_GROUPS) {
      if (lv === 'sub') html += `</div><div class="stsub"><h4>${esc(g)}</h4>`;
      else html += `</div><h3>${esc(g)}</h3><div>`;
      for (const f of fs) {
        if (f[0] > 56 && !kyOk) continue;                                   // file chưa có khối dòng 58–66
        const row = f[0], v = r.a[row - 1][1], lab = (f[1] === 'text' && f[2]) || r.a[row - 1][0], hint = r.a[row - 1][2];
        this.vals[row] = v; this.nhan[row] = lab;
        let inp;
        if (f[1] === 'sel') inp = `<select data-r="${row}">${selOpts(f[2], v)}</select>`;
        else if (f[1] === 'date') inp = `<input type="date" data-r="${row}" value="${serialToInputDate(v)}">`;
        else if (f[1] === 'int') inp = `<input type="number" min="0" step="1" data-r="${row}" value="${v === '' ? '' : v}">`;
        else if (f[1] === 'pct') inp = `<input type="number" min="0" max="100" step="0.01" data-r="${row}" value="${v === '' ? '' : +(v * 100).toFixed(4)}"><span class="hint">Nhập theo %, ví dụ 50 = 50%</span>`;
        else if (f[1] === 'ro') inp = `<input readonly tabindex="-1" class="auto-calc" value="${esc(typeof v === 'number' ? fmtN(v, 2) : v)}">`;
        else if (f[1] === 'rop') inp = `<input readonly tabindex="-1" class="auto-calc" value="${esc(fmtP(v))}">`;
        else inp = `<input type="text" data-r="${row}" value="${esc(v)}">`;
        html += `<div class="field" data-f="${row}"><label>${esc(lab)} <span class="muted small">(B${row})</span>${/^ro/.test(f[1]) ? ' <span class="tag-auto" title="Excel tự tính – không sửa ở đây">🔒 tự tính</span>' : ''}</label>${inp}${hint && f[1] !== 'ro' ? `<span class="hint">${esc(hint)}</span>` : ''}</div>`;
      }
    }
    $('stForm').innerHTML = '<div>' + html + '</div>';
    $('stForm').querySelectorAll('[data-r]').forEach(i => i.oninput = i.onchange = () => i.closest('.field').classList.toggle('changed', this.changedVal(i) !== undefined));
    this.types = {}; SETUP_GROUPS.forEach(g => g[1].forEach(f => this.types[f[0]] = f[1]));
    const b15 = $('stForm').querySelector('[data-r="15"]'); if (b15) b15.addEventListener('change', () => this.anBau(bauMode(b15.value)));
    this.anBau(b15 ? bauMode(b15.value) : S.bau);
  },
  // kỳ không bầu cử: bỏ hẳn các ô, nhóm về bầu cử khỏi màn Thiết lập (đổi lựa chọn thì hiện lại ngay)
  anBau(b) {
    if ($('stPhieu')) $('stPhieu').hidden = b === 'none';
    $('stForm').querySelectorAll('.field[data-f]').forEach(d => { const c = BAU_O(+d.dataset.f); d.hidden = !!c && (c === 'co' ? b === 'none' : !(b === 'both' || b === c)); });
    $('stForm').querySelectorAll('h3').forEach(h => { const L = [...(h.nextElementSibling || h).querySelectorAll('.field[data-f]')]; h.hidden = L.length > 0 && L.every(d => d.hidden); });
  },
  // trả về giá trị mới nếu khác giá trị trong sheet, ngược lại undefined
  changedVal(i) {
    const r = +i.dataset.r, t = this.types[r], old = this.vals[r];
    let nv = i.value;
    if (t === 'date') nv = inputToSerial(nv);
    else if (t === 'int') nv = nv === '' ? '' : Number(nv);
    else if (t === 'pct') nv = nv === '' ? '' : Number(nv) / 100;
    if (t === 'date') return (Math.floor(num(old)) === Math.floor(num(nv)) && (old === '') === (nv === '')) ? undefined : nv;
    if (t === 'pct') return Math.abs(num(old) - num(nv)) < 1e-9 && (old === '') === (nv === '') ? undefined : nv;
    return String(old) === String(nv) ? undefined : nv;
  },
  dirty() { return !!document.querySelector('#stForm .field.changed'); },
  async save() {
    if (!requireUser()) return;
    if (S.locked) return requireUnlocked();
    const list = [], names = [], doi = [];
    const bIn = document.querySelector('#stForm [data-r="15"]'), newBau = bIn ? bauMode(bIn.value) : S.bau;
    const has = g => newBau === 'both' || newBau === g;
    for (const i of document.querySelectorAll('#stForm [data-r]')) {
      const nv = this.changedVal(i); if (nv === undefined) continue;
      const r = +i.dataset.r, t = this.types[r];
      if ((t === 'int') && nv !== '' && (!Number.isInteger(nv) || nv < 0)) return msg(`B${r}: phải là số nguyên ≥ 0`, 'err');
      if ((r === 9 && has('hdqt')) || (r === 10 && has('bks'))) { if (nv === '' || nv < 1) return msg(`B${r}: số thành viên cần bầu phải ≥ 1`, 'err'); }
      if (t === 'pct' && nv !== '' && (nv < 0 || nv > 1)) return msg(`B${r}: tỷ lệ phải từ 0 đến 100%`, 'err');
      list.push([SH.TT, `B${r}`, [[nv]]]); names.push(`B${r}`); doi.push([`B${r} ${this.nhan[r]}`, this.vals[r], nv, t]);
    }
    if (names.includes('B15')) for (const [g, r, ten] of [['hdqt', 9, 'HĐQT'], ['bks', 10, 'BKS']]) {      // chuyển sang có bầu cử thì phải có số ghế
      const i = document.querySelector(`#stForm [data-r="${r}"]`); if (has(g) && i && !(num(Number(i.value)) >= 1)) { i.focus(); return msg(`Kỳ này có bầu ${ten}: nhập số thành viên cần bầu (B${r}) rồi lưu.`, 'err'); }
    }
    if (!list.length) return msg('Không có thay đổi.', 'info');
    try {
      await write(list);
      await logNK('01_THONG_TIN ' + names.join(','), 'Sửa thiết lập. ' + nkDoi(doi));
      await this.load();
      if (names.includes('B15')) { await loadState(); buildMenu(); buildNav(); }   // hiện/ẩn các màn bầu cử ngay
      const thieu = [['hdqt', 9], ['bks', 10]].filter(([g, r]) => has(g) && !(num(this.vals[r]) >= 1)).map(x => 'B' + x[1]);
      msg(`Đã lưu ${list.length} ô: ${names.join(', ')}` + (thieu.length ? `. Kỳ này có bầu cử nhưng chưa nhập số thành viên cần bầu (${thieu.join(', ')}) – chưa nhập thì không chốt được.` : ''), thieu.length ? 'warn' : 'ok');
    } catch (e) { fail(e); }
  }
});
