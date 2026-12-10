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
  ['Thông tin đại hội và cổ phần', [[4, 'text'], [5, 'date'], [6, 'int'], [7, 'int'], [8, 'ro'], [9, 'int'], [10, 'int'], [11, 'ro'], [12, 'rop'], [13, 'ro'], [14, 'ro']]],
  ['Cấu hình bầu cử', [[17, 'text'], [18, 'text'], [19, 'sel', OPT.coKhong], [20, 'text']]],
  ['Tiêu chí phiếu bầu (theo Quy chế)', [[22, 'ro'], [23, 'sel', OPT.khlKad], [24, 'sel', OPT.khlHl], [25, 'sel', OPT.khlKad], [26, 'sel', OPT.khlKad], [27, 'sel', OPT.khlKad], [28, 'sel', OPT.khlKad], [29, 'sel', OPT.danhDau]]],
  ['Điều kiện trúng cử / chia đều', [[50, 'pct'], [51, 'sel', OPT.soSanh], [52, 'sel', OPT.mauSo], [53, 'sel', OPT.bauLai], [54, 'sel', OPT.soLe], [55, 'sel', OPT.soChia], [56, 'sel', OPT.nguongBKS]]],
  ['Thành phần ký biên bản', [[36, 'text'], [37, 'text'], [38, 'text'], [39, 'text'], [40, 'text'], [41, 'text'], [42, 'text']]]
];

page('setup', {
  title: 'Thiết lập đại hội',
  async mount(el) {
    el.innerHTML = `<div class="small muted">Ghi vào sheet 01_THONG_TIN. Ô viền cam = đã sửa, chưa lưu.</div>
      <div id="stForm"></div>
      <div class="sticky-actions row"><button class="btn primary" id="stSave">LƯU THIẾT LẬP</button><button class="btn auto" id="stGo">Mở sheet</button></div>`;
    $('stSave').onclick = () => this.save();
    $('stGo').onclick = () => go(SH.TT, 'B4');
    await this.load();
  },
  async load(quiet) {
    if (quiet && this.dirty()) return; // đang sửa thì không ghi đè
    const r = await read({ a: [SH.TT, 'A1:C56'], kp: [SH.KPH, 'B6:B305'], kb: [SH.KPB, 'B6:B305'] });
    this.vals = {}; this.nPhieu = r.kp.filter(x => x[0] !== '').length + r.kb.filter(x => x[0] !== '').length;
    let html = this.nPhieu ? `<div class="banner warn">Đã nhập ${this.nPhieu} phiếu bầu. Đổi số thành viên cần bầu (B9/B10) hoặc tiêu chí phiếu sẽ làm thay đổi kết quả các phiếu đã nhập.</div>` : '';
    for (const [g, fs] of SETUP_GROUPS) {
      html += `<h3>${esc(g)}</h3>`;
      for (const f of fs) {
        const row = f[0], v = r.a[row - 1][1], lab = r.a[row - 1][0], hint = r.a[row - 1][2];
        this.vals[row] = v;
        let inp;
        if (f[1] === 'sel') inp = `<select data-r="${row}">${selOpts(f[2], v)}</select>`;
        else if (f[1] === 'date') inp = `<input type="date" data-r="${row}" value="${serialToInputDate(v)}">`;
        else if (f[1] === 'int') inp = `<input type="number" min="0" step="1" data-r="${row}" value="${v === '' ? '' : v}">`;
        else if (f[1] === 'pct') inp = `<input type="number" min="0" max="100" step="0.01" data-r="${row}" value="${v === '' ? '' : +(v * 100).toFixed(4)}"><span class="hint">Nhập theo %, ví dụ 50 = 50%</span>`;
        else if (f[1] === 'ro') inp = `<input readonly value="${esc(typeof v === 'number' ? fmtN(v, 2) : v)}">`;
        else if (f[1] === 'rop') inp = `<input readonly value="${esc(fmtP(v))}">`;
        else inp = `<input type="text" data-r="${row}" value="${esc(v)}">`;
        html += `<div class="field" data-f="${row}"><label>${esc(lab)} <span class="muted small">(B${row})</span></label>${inp}${hint && f[1] !== 'ro' ? `<span class="hint">${esc(hint)}</span>` : ''}</div>`;
      }
    }
    $('stForm').innerHTML = html;
    $('stForm').querySelectorAll('[data-r]').forEach(i => i.oninput = i.onchange = () => i.closest('.field').classList.toggle('changed', this.changedVal(i) !== undefined));
    this.types = {}; SETUP_GROUPS.forEach(g => g[1].forEach(f => this.types[f[0]] = f[1]));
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
    const list = [], names = [];
    for (const i of document.querySelectorAll('#stForm [data-r]')) {
      const nv = this.changedVal(i); if (nv === undefined) continue;
      const r = +i.dataset.r, t = this.types[r];
      if ((t === 'int') && nv !== '' && (!Number.isInteger(nv) || nv < 0)) return msg(`B${r}: phải là số nguyên ≥ 0`, 'err');
      if (r === 9 || r === 10) { if (nv === '' || nv < 1) return msg(`B${r}: số thành viên cần bầu phải ≥ 1`, 'err'); }
      if (t === 'pct' && nv !== '' && (nv < 0 || nv > 1)) return msg(`B${r}: tỷ lệ phải từ 0 đến 100%`, 'err');
      list.push([SH.TT, `B${r}`, [[nv]]]); names.push(`B${r}`);
    }
    if (!list.length) return msg('Không có thay đổi.', 'info');
    try {
      await write(list);
      await logNK('01_THONG_TIN ' + names.join(','), 'Sửa thiết lập qua add-in', '');
      await this.load();
      msg(`Đã lưu ${list.length} ô: ${names.join(', ')}`, 'ok');
    } catch (e) { fail(e); }
  }
});
