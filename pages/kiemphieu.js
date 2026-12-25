/* Kiểm phiếu – nhập từng tờ phiếu vào 05_KP_HDQT / 06_KP_BKS / 09A_KP_BL_HDQT / 09B_KP_BL_BKS
   Ô nhập mỗi dòng: B (số phiếu), H:AA (số phiếu bầu hoặc x), AD:AG (lỗi hình thức), AK:AM (người nhập, thời điểm, ghi chú).
   Kết luận (AH) và lý do (AI) do công thức trong sheet tính – add-in chỉ đọc lại. */
const KP_MODES = {
  hdqt: { label: 'HĐQT', sheet: SH.KPH, pre: 'HĐ-', dkCode: 5, dkRight: 6, seats: ['tt', 9], status: [SH.TT, 'B31'], count: [SH.TT, 'B33'], opts: ['Đang kiểm phiếu', 'Đã nhập xong'] },
  bks: { label: 'BKS', sheet: SH.KPB, pre: 'BK-', dkCode: 7, dkRight: 8, seats: ['tt', 10], status: [SH.TT, 'B32'], count: [SH.TT, 'B34'], opts: ['Đang kiểm phiếu', 'Đã nhập xong'] },
  blh: { label: 'Bầu lại HĐQT', sheet: SH.BLH, pre: 'HĐ-', dkCode: 5, mul: ['bl', 0], seats: ['bl', 0], status: [SH.BL, 'B6'], denom: [SH.BL, 'D6'], opts: ['Chưa bầu lại', 'Đang kiểm phiếu', 'Đã nhập xong'] },
  blb: { label: 'Bầu lại BKS', sheet: SH.BLB, pre: 'BK-', dkCode: 7, mul: ['bl', 1], seats: ['bl', 1], status: [SH.BL, 'B28'], denom: [SH.BL, 'D28'], opts: ['Chưa bầu lại', 'Đang kiểm phiếu', 'Đã nhập xong'] }
};
const MARKS = ['x', 'v', '✓', '√'];
const parseBallotNo = v => { if (isNum(v)) return Math.round(v); const m = String(v || '').match(/\d+/); return m ? Number(m[0]) : null; };
const cleanNum = s => String(s == null ? '' : s).replace(/[.\s,]/g, '');

page('kiemphieu', {
  title: 'Kiểm phiếu',
  async mount(el, arg) {
    const ok = Object.keys(KP_MODES).filter(k => bauHas(k === 'hdqt' || k === 'blh' ? 'hdqt' : 'bks'));   // theo "Kỳ này có bầu"
    this.mode = ok.includes(arg) ? arg : (ok.includes(this.mode) ? this.mode : ok[0]);
    el.innerHTML = `
      <div class="seg" id="kpM">${ok.map(k => `<button data-m="${k}">${KP_MODES[k].label}</button>`).join('')}</div>
      <div id="kpTop" class="small"></div>
      <div class="card" id="kpForm">
        <div class="row"><input id="kpNo" class="big" placeholder="Quét mã phiếu, hoặc gõ số phiếu → Enter (gõ tên để lọc)" autocomplete="off"><button class="btn auto" id="kpFind">Tìm</button></div>
        <div id="kpInfo" class="small muted" style="margin:4px 0">Gõ số phiếu (ví dụ 12 = ${'HĐ-0012'}) rồi Enter.</div>
        <div id="kpBody" hidden>
          <div class="seg" id="kpWay"><button data-w="num">Ghi số phiếu bầu</button><button data-w="x">Chỉ đánh dấu (x)</button></div>
          <div id="kpCands"></div>
          <div id="kpSum" class="pad gray small" style="margin:6px 0"></div>
          <div class="flags" id="kpFlags"></div>
          <div class="field"><label>Ghi chú Ban kiểm phiếu</label><input id="kpNote"></div>
          <div class="sticky-actions row"><button class="btn primary" id="kpSave">LƯU PHIẾU (Ctrl+Enter)</button><button class="btn danger auto" id="kpDel" hidden>Xóa</button><button class="btn auto" id="kpClr">Làm mới</button></div>
        </div>
      </div>
      <div id="kpRes"></div>
      <div id="kpVua"></div>
      <h3>Danh sách phiếu bầu</h3>
      <div class="seg" id="kpLF"><button data-f="all" class="on">Tất cả</button><button data-f="chua">Chưa nhập</button><button data-f="da">Đã nhập</button><button data-f="pb">Lỗi / chờ BKP</button><button data-f="khl">Không hợp lệ</button></div>
      <div id="kpList"></div>
      <h3>Kết thúc nhập phiếu</h3>
      <div class="card" id="kpEnd"></div>
      <div id="kpXd" style="margin-top:12px"></div>`;
    $('kpM').querySelectorAll('button').forEach(b => b.onclick = () => { this.mode = b.dataset.m; this.resetForm(); this.load(); syncSheet(); });
    $('kpNo').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.lookup(); } };
    $('kpFind').onclick = () => this.lookup();
    $('kpNo').oninput = () => this.renderList();
    $('kpWay').querySelectorAll('button').forEach(b => b.onclick = () => this.setWay(b.dataset.w));
    $('kpSave').onclick = () => this.save();
    $('kpDel').onclick = () => this.del();
    $('kpClr').onclick = () => this.resetForm();
    $('kpForm').addEventListener('keydown', e => { if (e.key === 'Enter' && e.ctrlKey) { e.preventDefault(); this.save(); } });
    this.lf = 'all';
    $('kpLF').querySelectorAll('button').forEach(b => b.onclick = () => { this.lf = b.dataset.f; $('kpLF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.renderList(); });
    await this.load();
    setTimeout(() => $('kpNo').focus(), 0);
  },
  M() { return KP_MODES[this.mode]; },
  async load() {
    const M = this.M();
    $('kpM').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === this.mode));
    const spec = {
      a3: [M.sheet, 'A3'], head: [M.sheet, 'H3:AA5'], fl: [M.sheet, 'AD5:AG5'], rows: [M.sheet, `A6:AM${R(M.sheet)}`],
      dk: [SH.DK, `A6:O${R(SH.DK)}`], tt: [SH.TT, 'B9:B56'], bl: [SH.BL, 'B5:D6'], bl2: [SH.BL, 'B27:D28'], st: M.status
    };
    if (M.count) spec.cnt = M.count;
    if (M.denom) spec.den = M.denom;
    const r = await read(spec);
    this.r = r;
    this.T = n => r.tt[n - 9][0];
    this.blSeats = [num(r.bl[0][0]), num(r.bl2[0][0])];
    this.cands = [];
    for (let i = 0; i < 20; i++) if (r.head[1][i] !== '' && r.head[1][i] != null) this.cands.push({ i, code: r.head[1][i], name: r.head[2][i], tot: r.head[0][i] });
    this.flagNames = r.fl[0];
    this.rows = r.rows.map((v, i) => ({ row: 6 + i, v, n: parseBallotNo(v[1]), raw: v[1] })).filter(x => x.raw !== '' && x.raw != null);
    this.seats = M.seats[0] === 'tt' ? num(this.T(M.seats[1])) : this.blSeats[M.seats[1]];
    // dòng trên cùng
    const st = r.st[0][0];
    $('kpTop').innerHTML = `<div class="pad info">${esc(r.a3[0][0])}</div>` +
      `<div class="row" style="margin-top:4px"><span>${this.cands.length} ứng viên · ${this.seats} ghế</span><span class="auto">${chip(st === 'Đã nhập xong' ? 'ĐÃ NHẬP XONG' : String(st).toUpperCase())}</span><button class="btn auto" id="kpGo">Sheet</button></div>` +
      (S.locked ? '<div class="banner err">ĐÃ CHỐT – không được sửa phiếu.</div>' : '') +
      (M.mul && this.seats === 0 ? '<div class="banner gray">Hiện không có ghế phải bầu lại (09_BAU_LAI).</div>' : '') +
      (st === 'Đã nhập xong' ? '<div class="banner warn small">Trạng thái đang là "Đã nhập xong" – nếu nhập thêm phiếu, kết quả sẽ thay đổi.</div>' : '');
    $('kpGo').onclick = () => go(M.sheet, 'B6');
    this.renderList(); this.renderEnd();
    if (this.cur) this.renderSum();
    vuaVe('kpVua', this.rows, 37, x => `${M.pre}${pad4(x.n)} · ${x.v[3]}`, (x, b) => this.xoaPhieu(x, b));
    xdVe('kpXd', this.mode, async ok => { if (ok) this.resetForm(); await this.load(); });
  },
  renderList() {
    const M = this.M(), re = new RegExp('^' + M.pre + '(\\d+)$'), byN = new Map(this.rows.map(x => [x.n, x])), all = [];
    // danh sách = mọi phiếu phát ra (mã ở 04_DANG_KY) + phiếu đã nhập không khớp 04
    this.r.dk.forEach(d => { const m = re.exec(String(d[M.dkCode])); if (m) { const n = +m[1], ex = byN.get(n); all.push({ n, ten: d[2], cp: num(d[4]), ex, st: ex ? ex.v[33] : '', nhap: ex ? ex.v[36] : '', luc: ex ? ex.v[37] : '' }); byN.delete(n); } });
    byN.forEach(ex => all.push({ n: ex.n, ten: ex.v[3], cp: '', ex, st: ex.v[33], nhap: ex.v[36], luc: ex.v[37] }));
    let L = all;
    if (this.lf === 'chua') L = L.filter(x => !x.ex);
    if (this.lf === 'da') L = L.filter(x => x.ex);
    if (this.lf === 'pb') L = L.filter(x => /^(LỖI|CHỜ)/.test(x.st));
    if (this.lf === 'khl') L = L.filter(x => x.st === 'KHÔNG HỢP LỆ');
    const q = norm($('kpNo').value), sc = mvScan(q);
    if (sc) L = sc.loai === (M.pre === 'HĐ-' ? 'hdqt' : 'bks') ? L.filter(x => x.n === sc.n) : [];
    else if (q) L = /^\d+$/.test(q) ? L.filter(x => String(x.n).startsWith(String(+q))) : L.filter(x => norm(x.ten).includes(q));
    sortTable($('kpList'), {
      id: 'kiemphieu', rows: L, key: x => x.n, def: ['n', 1],
      onRow: x => { $('kpNo').value = x.n; this.lookup(); window.scrollTo(0, 0); },
      cols: [
        { k: 'n', label: 'Số phiếu', n: true, html: x => `<b>${esc(M.pre + pad4(x.n))}</b>` },
        { k: 'ten', label: 'Tên cổ đông', sv: x => tenKey(x.ten), html: x => esc(x.ten) + (x.ex && x.ex.v[38] ? `<br><small class="muted">${esc(x.ex.v[38])}</small>` : '') },
        { k: 'cp', label: 'CP', n: true, html: x => fmtN(x.cp, 0) },
        { k: 'st', label: 'Kết luận', sv: x => x.ex ? x.st : '~', html: x => x.ex ? chip(x.st) : '<span class="muted small">chưa nhập</span>' },
        { k: 'luc', label: 'Nhập lúc', n: true, html: x => x.ex ? `<small>${esc(x.nhap)} ${esc(fmtDT(x.luc))}</small>` : '' }
      ]
    });
  },
  renderEnd() {
    const M = this.M(), r = this.r;
    $('kpEnd').innerHTML = `
      <div class="field"><label>Trạng thái nhập phiếu ${esc(M.label)} <span class="muted small">(${M.status[0]}!${M.status[1]})</span></label><select id="kpSt">${selOpts(M.opts, r.st[0][0])}</select>
        <span class="hint">Chọn "Đã nhập xong" khi đã nhập hết phiếu thu về – kết quả mới được xác định.</span></div>
      ${M.count ? `<div class="field"><label>Số tờ phiếu thu về theo Ban kiểm phiếu đếm <span class="muted small">(${M.count[1]})</span></label><input id="kpCnt" type="number" min="0" step="1" value="${esc(r.cnt[0][0])}"><span class="hint">Đã nhập ${this.rows.length} tờ trong add-in.</span></div>` : ''}
      ${M.denom ? `<div class="field"><label>CP biểu quyết tham gia bầu lại (mẫu số, để trống = CP dự họp) <span class="muted small">(${M.denom[1]})</span></label><input id="kpDen" type="number" min="1" step="1" value="${esc(r.den[0][0])}"></div>` : ''}
      <button class="btn blue" id="kpEndSave">Lưu trạng thái</button>
      <h3>Tổng phiếu hợp lệ theo ứng viên</h3>
      <table class="t">${this.cands.map(c => `<tr><td>${esc(c.name)} <small class="muted">${esc(c.code)}</small></td><td class="n">${fmtN(c.tot)}</td></tr>`).join('')}</table>`;
    $('kpEndSave').onclick = () => this.saveEnd();
  },
  async saveEnd() {
    if (!requireUser() || !requireUnlocked()) return;
    const M = this.M(), list = [], st = $('kpSt').value;
    list.push([M.status[0], M.status[1], [[st]]]);
    if (M.count) { const c = $('kpCnt').value; if (c !== '' && (!Number.isInteger(+c) || +c < 0)) return msg('Số tờ phải là số nguyên ≥ 0', 'err'); list.push([M.count[0], M.count[1], [[c === '' ? '' : +c]]]); }
    if (M.denom) { const d = $('kpDen').value; if (d !== '' && !(+d > 0)) return msg('Mẫu số phải > 0', 'err'); list.push([M.denom[0], M.denom[1], [[d === '' ? '' : +d]]]); }
    if (st === 'Đã nhập xong') {
      const bad = this.rows.filter(x => /^(LỖI|CHỜ)/.test(x.v[33])).length;
      if (bad) return msg(`Còn ${bad} phiếu LỖI NHẬP / CHỜ BKP – xử lý trước khi chọn "Đã nhập xong".`, 'err');
    }
    try {
      const q = {}; list.forEach((x, i) => { q['o' + i] = [x[0], x[1]]; }); const cu = await read(q);      // giá trị ngay trước khi ghi
      await write(list);
      const doi = nkDoi(list.map((x, i) => [i === 0 ? 'Trạng thái nhập phiếu' : M.count ? 'Số tờ Ban kiểm phiếu đếm' : 'Mẫu số bầu lại', cu['o' + i][0][0], x[2][0][0]]));
      if (doi) await logNK(list.map(x => `${x[0]}!${x[1]}`).join(', '), `${M.label}. ${doi}`, `Đã nhập ${this.rows.length} tờ`);
      await this.load(); msg('Đã lưu trạng thái nhập phiếu ' + M.label, 'ok');
    } catch (e) { fail(e); }
  },
  // ---------- tìm phiếu ----------
  async lookup() {
    const sc = mvScan($('kpNo').value); msg('');
    if (sc && (sc.loai === 'cd' || sc.loai === 'bq')) { $('kpNo').select(); return msg(sc.loai === 'cd' ? 'Đây là mã trên THƯ MỜI, không phải mã phiếu bầu.' : 'Đây là PHIẾU BIỂU QUYẾT – nhập ở màn "Kiểm phiếu biểu quyết".', 'err'); }
    if (sc && sc.loai !== (this.M().pre === 'HĐ-' ? 'hdqt' : 'bks')) {      // quét phiếu của cuộc bầu kia → chuyển đúng thẻ rồi mở
      const m = { hdqt: 'bks', bks: 'hdqt', blh: 'blb', blb: 'blh' }[this.mode];
      if (!bauHas(sc.loai)) return msg(`Kỳ này không bầu ${sc.loai === 'bks' ? 'BKS' : 'HĐQT'}.`, 'err');
      const v = $('kpNo').value; this.resetForm(); this.mode = m; await this.load(); syncSheet(); $('kpNo').value = v;
      msg(`Đã chuyển sang ${this.M().label} theo mã phiếu vừa quét.`, 'info');
    }
    const M = this.M(), n = sc ? sc.n : parseBallotNo($('kpNo').value);
    $('kpRes').innerHTML = '';
    if (!n) return msg('Nhập số phiếu.', 'err');
    const code = M.pre + pad4(n);
    const di = this.r.dk.findIndex(v => v[M.dkCode] === code);
    if (di < 0) { this.cur = null; $('kpBody').hidden = true; $('kpInfo').innerHTML = `<span class="chip err">Không có phiếu ${esc(code)} trong 04_DANG_KY</span> – kiểm tra lại số phiếu / cổ đông đã check-in chưa.`; return; }
    const d = this.r.dk[di];
    const right = M.mul ? num(d[4]) * this.blSeats[M.mul[1]] : num(d[M.dkRight]);
    const ex = this.rows.find(x => x.n === n);
    this.cur = { n, code, ma: d[1], ten: d[2], cp: d[4], right, row: ex ? ex.row : null, luc: ex ? ex.v[37] : null };
    $('kpInfo').innerHTML = `<b>${esc(code)}</b> · ${esc(d[2])} <small>(${esc(d[1])})</small><br>CP dự họp ${fmtN(d[4], 0)} · <b>Tổng quyền bầu ${fmtN(right)}</b>` +
      (ex ? `<br><span class="chip warn">Phiếu đã nhập ở dòng ${ex.row} – đang SỬA</span> ${chip(ex.v[33])}` : '');
    $('kpBody').hidden = false; $('kpDel').hidden = !ex;
    // đổ dữ liệu
    const votes = ex ? ex.v.slice(7, 27) : new Array(20).fill('');
    const hasMark = votes.some(x => MARKS.includes(String(x).trim()));
    const hasNum = votes.some(x => isNum(x));
    this.way = hasMark && !hasNum ? 'x' : 'num';
    this.vals = votes.map(x => x === '' || x == null ? '' : (isNum(x) ? x : String(x).trim()));
    $('kpFlags').innerHTML = this.flagNames.map((f, i) => `<label><input type="checkbox" data-fl="${i}" ${ex && String(ex.v[29 + i]).trim().toLowerCase() === 'x' ? 'checked' : ''}> ${esc(f)}</label>`).join('');
    $('kpFlags').querySelectorAll('input').forEach(c => c.onchange = () => this.renderSum());
    $('kpNote').value = ex ? ex.v[38] : '';
    if (hasMark && hasNum) msg('Phiếu này đang vừa ghi số vừa đánh dấu – sửa lại cho đúng một cách.', 'warn');
    this.setWay(this.way, true);
  },
  setWay(w, keep) {
    this.way = w;
    $('kpWay').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.w === w));
    if (!keep) this.vals = this.vals.map(v => (w === 'x' ? (v !== '' && v !== 0 ? 'x' : '') : ''));
    const C = $('kpCands');
    C.innerHTML = this.cands.map(c => {
      const v = this.vals[c.i];
      return `<div class="cand"><div class="nm">${esc(c.name)} <small>${esc(c.code)}</small></div>` +
        (w === 'x' ? `<button class="mk ${v !== '' ? 'on' : ''}" data-i="${c.i}">${v !== '' ? '✔ x' : '—'}</button>`
          : `<input data-i="${c.i}" data-vn="0" inputmode="numeric" value="${v === '' ? '' : esc(isNum(v) ? fmtN(v) : v)}" placeholder="0">`) + '</div>';
    }).join('') || '<div class="banner err">Chưa có ứng viên cho cuộc bầu này.</div>';
    if (w === 'x') C.querySelectorAll('.mk').forEach(b => b.onclick = () => { const i = +b.dataset.i; this.vals[i] = this.vals[i] === '' ? 'x' : ''; b.classList.toggle('on'); b.textContent = this.vals[i] ? '✔ x' : '—'; this.renderSum(); });
    else {
      const ins = [...C.querySelectorAll('input')];
      ins.forEach((inp, k) => {
        inp.oninput = () => { const t = inp.value.trim(); this.vals[+inp.dataset.i] = t === '' ? '' : (/^[\d.\s,]+$/.test(t) ? Number(cleanNum(t)) : t); this.renderSum(); };
        inp.onkeydown = e => { if (e.key === 'Enter' && !e.ctrlKey) { e.preventDefault(); if (ins[k + 1]) ins[k + 1].focus(); else $('kpSave').focus(); } };
        inp.onfocus = () => inp.select();
      });
      setTimeout(() => ins[0] && ins[0].focus(), 0);
    }
    this.renderSum();
  },
  renderSum() {
    if (!this.cur) return;
    const T = this.T, right = this.cur.right, w = this.way;
    const active = this.cands.map(c => this.vals[c.i]);
    const nSel = active.filter(v => v !== '' && v !== 0).length;
    const notes = [];
    let line;
    if (w === 'num') {
      const bad = active.filter(v => v !== '' && !(isNum(v) && Number.isInteger(v) && v >= 0));
      const sum = active.reduce((s, v) => s + (isNum(v) ? v : 0), 0);
      line = `Tổng ghi: <b>${fmtN(sum)}</b> / quyền ${fmtN(right)} · còn lại <b>${fmtN(right - sum)}</b>`;
      if (bad.length) notes.push(['err', 'Có ô không phải số nguyên ≥ 0 – sửa trước khi lưu']);
      if (sum > right) notes.push(['err', 'Vượt tổng quyền bầu → KHÔNG HỢP LỆ (LDN Đ148.3)']);
    } else {
      const div = T(55) === 'Chia cho số thành viên cần bầu' ? Math.max(this.seats, nSel) : nSel;
      const each = div ? right / div : 0;
      const eachR = String(T(54)).startsWith('Không') ? Math.round(each * 100) / 100 : Math.floor(each);
      line = `Đánh dấu ${nSel} ứng viên · mỗi người ≈ <b>${fmtN(eachR)}</b> phiếu (chia ${div || 0})`;
      if (String(T(29)).startsWith('Chưa')) notes.push(['warn', 'Quy tắc phiếu chỉ đánh dấu "Chưa áp dụng" → phiếu sẽ CHỜ BKP (01_THONG_TIN!B29)']);
      if (T(29) === 'Không hợp lệ') notes.push(['err', 'Quy chế: phiếu chỉ đánh dấu → KHÔNG HỢP LỆ (01_THONG_TIN!B29)']);
    }
    if (nSel > this.seats && T(23) === 'Không hợp lệ') notes.push(['err', `Chọn ${nSel} UV > ${this.seats} ghế → KHÔNG HỢP LỆ (B23)`]);
    if (nSel === 0 && T(24) === 'Không hợp lệ') notes.push(['err', 'Không bầu cho ứng viên nào → KHÔNG HỢP LỆ (B24)']);
    $('kpFlags').querySelectorAll('input:checked').forEach(c => { if (T(25 + +c.dataset.fl) === 'Không hợp lệ') notes.push(['err', `${this.flagNames[+c.dataset.fl]} → KHÔNG HỢP LỆ`]); });
    $('kpSum').innerHTML = line + notes.map(n => `<div class="chip ${n[0]}" style="margin-top:3px;white-space:normal">${esc(n[1])}</div>`).join('');
  },
  // các ô nhập của một phiếu trước → sau, cho nhật ký; v = cả dòng cũ
  doiPhieu(v, vals, flags, note) {
    const ten = i => { const c = this.cands.find(x => x.i === i); return c ? c.name : 'cột ' + colLetter(8 + i); };
    return nkDoi([...vals.map((x, i) => [ten(i), v[7 + i], x]), ...flags.map((x, i) => [this.flagNames[i], v[29 + i], x]), ['Ghi chú', v[38], note]]);
  },
  // ---------- lưu / xóa ----------
  async save() {
    const M = this.M(), cur = this.cur;
    if (!cur) return msg('Nhập số phiếu và Enter trước.', 'err');
    if (!requireUser() || !requireUnlocked()) return;
    if (M.mul && this.seats === 0) return msg('Không có ghế phải bầu lại – không nhập phiếu bầu lại.', 'err');
    const vals = new Array(20).fill('');
    for (const c of this.cands) {
      const v = this.vals[c.i];
      if (this.way === 'num') {
        if (v === '' || v == null) continue;
        if (!(isNum(v) && Number.isInteger(v) && v >= 0)) return msg(`Ứng viên ${c.name}: "${v}" không phải số nguyên ≥ 0`, 'err');
        vals[c.i] = v;
      } else vals[c.i] = v ? 'x' : '';
    }
    const flags = [0, 1, 2, 3].map(i => $('kpFlags').querySelector(`[data-fl="${i}"]`).checked ? 'x' : '');
    let row = cur.row; const isNew = !row;
    try {
      // đọc lại ngay trước khi ghi: cửa sổ kia có thể vừa xóa, sửa phiếu này, hoặc đã dùng dòng đó cho phiếu khác
      const nay = await read(Object.assign({ b: [M.sheet, `B6:B${R(M.sheet)}`] }, isNew ? {} : { v: [M.sheet, `A${row}:AM${row}`] }));
      const vt = nay.b.findIndex(x => parseBallotNo(x[0]) === cur.n), cu = isNew ? null : nay.v[0], note = $('kpNote').value;
      if ((vt < 0 ? null : 6 + vt) !== cur.row || (cu && cu[37] !== cur.luc)) {
        await this.load(); const ex = this.rows.find(x => x.n === cur.n);
        cur.row = ex ? ex.row : null; cur.luc = ex ? ex.v[37] : null; $('kpDel').hidden = !ex;
        return msg(`CHƯA LƯU: phiếu ${cur.code} vừa ${ex ? 'được nhập hoặc sửa' : 'bị xóa'} ở nơi khác. Xem lại, nếu vẫn muốn lưu nội dung đang nhập thì bấm Lưu lần nữa.`, 'warn');
      }
      if (isNew) {
        const tr = nay.b.findIndex(x => x[0] === '' || x[0] == null); if (tr < 0) return msg(`Sheet đã đủ ${R(M.sheet) - 5} phiếu.`, 'err');
        row = 6 + tr;
      }
      const list = [
        [M.sheet, `B${row}`, [[cur.n]]],
        [M.sheet, `H${row}:AA${row}`, [vals]],
        [M.sheet, `AD${row}:AG${row}`, [flags]],
        [M.sheet, `AK${row}:AM${row}`, [[S.user, nowSerial(), $('kpNote').value]]]
      ];
      if (isNew) list.push([M.sheet, `G${row}`, [['']]]);
      await write(list);
      const back = await read({ r: [M.sheet, `AH${row}:AJ${row}`] });
      const [kl, ly] = back.r[0];
      if (!isNew) await logNK(`${M.sheet} dòng ${row}`, `Sửa phiếu ${cur.code} (${cur.ten}): ${this.doiPhieu(cu, vals, flags, note) || 'không đổi nội dung'}; kết luận: ${cu[33] || '—'} → ${kl}`);
      $('kpRes').innerHTML = `<div class="banner ${cls(kl)}">${esc(cur.code)} · ${esc(cur.ten)}<br>${esc(ly || kl)}</div>`;
      this.resetForm(true);
      await this.load();
    } catch (e) { fail(e); }
  },
  del() { const c = this.cur, x = c && c.row && this.rows.find(y => y.row === c.row && y.n === c.n); if (x) return this.xoaPhieu(x, $('kpDel')); },
  // x: dòng phiếu trong this.rows; đọc lại ngay trước khi xóa để không xóa nhầm phiếu khác vừa ghi vào dòng đó
  async xoaPhieu(x, btn) {
    const M = this.M(), row = x.row, cur = { code: M.pre + pad4(x.n), ten: x.v[3] };
    if (!requireUser() || !requireUnlocked()) return;
    if (!confirm2(btn, `Bấm lại để XÓA ${cur.code}`)) return;
    try {
      const cu = (await read({ v: [M.sheet, `A${row}:AM${row}`] })).v[0];
      if (parseBallotNo(cu[1]) !== x.n || cu[37] !== x.v[37]) { await this.load(); return msg(`Phiếu ${cur.code} vừa được sửa ở nơi khác – CHƯA xóa. Xem lại rồi làm lại.`, 'warn'); }
      await write([
        [M.sheet, `B${row}`, [['']]], [M.sheet, `G${row}:AA${row}`, [new Array(21).fill('')]],
        [M.sheet, `AD${row}:AG${row}`, [['', '', '', '']]], [M.sheet, `AK${row}:AM${row}`, [['', '', '']]]
      ]);
      await logNK(`${M.sheet} dòng ${row}`, `Xóa phiếu ${cur.code} (${cur.ten}), kết luận ${cu[33] || '—'}. ${this.doiPhieu(cu, new Array(20).fill(''), ['', '', '', ''], '')}${cu[6] !== '' ? `; Cách bầu: ${cu[6]} → (trống)` : ''}`);
      $('kpRes').innerHTML = `<div class="banner warn">Đã xóa phiếu ${esc(cur.code)}</div>`;
      if (this.cur && this.cur.n === x.n) this.resetForm(true);      // đang nhập dở phiếu khác thì giữ nguyên
      await this.load();
    } catch (e) { fail(e); }
  },
  resetForm(keepRes) {
    this.cur = null; this.vals = new Array(20).fill('');
    if ($('kpNo')) {
      $('kpNo').value = ''; $('kpBody').hidden = true; $('kpInfo').innerHTML = 'Gõ số phiếu rồi Enter.';
      if (!keepRes) $('kpRes').innerHTML = '';
      if (this.r) this.renderList();
      setTimeout(() => $('kpNo').focus(), 0);
    }
  }
});
