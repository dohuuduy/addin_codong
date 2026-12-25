/* Kiểm phiếu biểu quyết tờ trình – 16_KP_TO_TRINH (mỗi tờ phiếu 1 dòng) */
const BQ_OPTS = [[1, 'Đồng ý', 'ok'], [2, 'Không đồng ý', 'err'], [3, 'Không ý kiến', 'gray'], ['X', 'Không hợp lệ', 'warn']];
const YK = { '1': ['y1', '✓', 'Đồng ý'], '2': ['y2', '✗', 'Không đồng ý'], '3': ['y3', '○', 'Không ý kiến'], X: ['yx', '⚠', 'Không hợp lệ'], '-': ['yo', '⊘', 'Không tính (lợi ích liên quan)'], _: ['ye', '·', 'Để trống'], '?': ['yx', '?', 'Giá trị lạ'] };
const bqNo = v => { if (isNum(v)) return Math.round(v); const m = String(v || '').match(/\d+/); return m ? Number(m[0]) : null; };
const bqVal = v => v === '' || v == null ? undefined : String(v).toUpperCase() === 'X' ? 'X' : String(v).trim() === '-' ? '-' : +v;
// ý kiến trước → sau của một phiếu, cho nhật ký; cu, moi = 30 ô ý kiến
const bqDoi = (cu, moi) => { const t = v => (YK[String(v == null ? '' : v).trim().toUpperCase() || '_'] || [0, 0, String(v)])[2]; return moi.map((v, i) => t(cu[i]) === t(v) ? '' : `TT${i + 1} ${t(cu[i])} → ${t(v)}`).filter(Boolean).join(', '); };

page('kpbq', {
  title: 'Kiểm phiếu biểu quyết',
  async mount(el) {
    el.innerHTML = `<div id="bqTop"></div>
      <div class="card">
        <div class="row"><div class="field" style="flex:1;margin:0"><label>Số phiếu (BQ-…) hoặc tên cổ đông</label><input id="bqNo" autocomplete="off" placeholder="Quét mã phiếu, hoặc gõ số (2 → BQ-0002), hoặc gõ tên để lọc"></div>
          <button class="btn blue" id="bqFind" style="align-self:flex-end">Mở phiếu</button></div>
        <div id="bqCur"></div>
      </div>
      <div id="bqVua"></div>
      <h3>Danh sách phiếu biểu quyết</h3>
      <div class="seg" id="bqF" style="margin-bottom:6px"><button data-f="all" class="on">Tất cả</button><button data-f="chua">Chưa nhập</button><button data-f="da">Đã nhập</button><button data-f="err">Phiếu lỗi</button></div>
      <div class="yklg">Ý kiến: <span class="yk y1"><i>1</i>✓</span> Đồng ý <span class="yk y2"><i>1</i>✗</span> Không đồng ý <span class="yk y3"><i>1</i>○</span> Không ý kiến <span class="yk yx"><i>1</i>⚠</span> Không hợp lệ <span class="yk yo"><i>1</i>⊘</span> Không tính · số nhỏ = tờ trình</div>
      <div id="bqBulk"></div>
      <div id="bqList"></div>
      <div id="bqXd" style="margin-top:12px"></div>`;
    this.f = 'all'; this.sel = new Set();
    $('bqFind').onclick = () => this.lookup();
    $('bqNo').onkeydown = e => { if (e.key === 'Enter') this.lookup(); };
    $('bqNo').oninput = () => this.renderList();
    $('bqF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('bqF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.renderList(); });
    await this.load();
    $('bqNo').focus();
  },
  async load(quiet) {
    const ex = await sheetsExist([SH.TTR, SH.KBQ]);
    if (!ex[SH.TTR] || !ex[SH.KBQ]) {
      $('bqTop').innerHTML = '<div class="banner warn">Chưa có sheet tờ trình. Vào "Tờ trình & kết quả" để tạo và nhập tờ trình trước.</div><button class="btn blue" id="bqGoTT">Tờ trình & kết quả ›</button>';
      $('bqGoTT').onclick = () => show('totrinh'); this.ready = false; return;
    }
    if (!quiet && !this.upg) { this.upg = !S.locked && !phanChot('tt'); try { const m = await ttUpgrade(); if (m) msg(m, 'ok'); } catch (e) { console.warn('ttUpgrade', e); } }
    const r = await read({ tt: [SH.TTR, 'A6:U35'], top: [SH.TTR, 'C3:I4'], opt: [SH.TTR, 'L4'], ct: [SH.TTR, 'R3'], k: [SH.KBQ, `A${KBQ_FIRST}:AN${R(SH.KBQ)}`], dk: [SH.DK, `A6:F${R(SH.DK)}`] });
    this.ready = true;
    this.trong = r.opt[0][0] || TT_TRONG[0];
    const cach = ttCach(r.ct[0][0]);                     // cột S chỉ có tác dụng với cách "CP dự họp"
    this.tts = r.tt.map((v, i) => ({ n: i + 1, text: v[1], kq: v[17], pct: v[8], cl: cach ? '' : v[18] })).filter(x => x.text !== '');
    // ý nghĩa khi để trống tờ trình t: '' = không được để trống
    this.blankAs = t => t.cl ? t.cl : this.trong === TT_TRONG[0] ? 'Không ý kiến' : this.trong === TT_TRONG[1] ? 'Không hợp lệ' : '';
    this.rows = r.k.map((v, i) => ({ row: KBQ_FIRST + i, v, n: bqNo(v[1]) })).filter(x => x.v[1] !== '' && x.v[1] != null);
    this.dk = r.dk;
    // danh sách phiếu = mọi cổ đông đã đăng ký dự họp (mã HĐ-xxxx ở 04_DANG_KY) + phiếu đã nhập nhưng không khớp 04
    const byN = new Map(this.rows.map(x => [x.n, x]));
    const L = [];
    r.dk.forEach(d => { const m = /^HĐ-(\d+)$/.exec(String(d[5])); if (m) { const n = +m[1], ex = byN.get(n); L.push({ n, ten: d[2], cp: num(d[4]), ex, st: ex ? ex.v[38] : '' }); byN.delete(n); } });
    byN.forEach(ex => L.push({ n: ex.n, ten: ex.v[3], cp: num(ex.v[4]), ex, st: ex.v[38] }));
    L.forEach(x => { x.key = norm(x.ten + ' ' + x.n); x.ykv = x.ex ? this.tts.map(t => x.ex.v[4 + t.n]) : null; x.yk = x.ykv ? x.ykv.map(v => v === '' ? '_' : v).join('') : ''; });
    this.all = L;
    [...this.sel].forEach(n => { if (!L.some(x => x.n === n)) this.sel.delete(n); });
    const st = r.top[0][0], err = num(r.top[0][4]);
    $('bqTop').innerHTML = `<div class="row"><span>${this.tts.length} tờ trình · ${this.rows.length} / ${L.length} phiếu đã nhập${err ? ` · <b style="color:var(--errfg)">${err} lỗi</b>` : ''}</span>
        <span class="auto">${chip(st === 'Đã nhập xong' ? 'ĐÃ NHẬP XONG' : String(st || 'ĐANG KIỂM PHIẾU').toUpperCase())}</span><button class="btn auto" id="bqXong">${st === 'Đã nhập xong' ? 'Trạng thái ›' : 'Kết thúc nhập ›'}</button><button class="btn auto" id="bqSheet">Sheet</button></div>` +
      (S.locked ? '<div class="banner err">ĐÃ CHỐT – không được sửa phiếu.</div>' : '') +
      (!this.tts.length ? '<div class="banner warn">Chưa có tờ trình nào – nhập ở "Tờ trình & kết quả".</div>' : '') +
      (st === 'Đã nhập xong' ? '<div class="banner warn small">Trạng thái đang là "Đã nhập xong" – nhập thêm phiếu sẽ làm thay đổi kết quả.</div>' : '');
    $('bqXong').onclick = async () => { await show('totrinh'); const o = $('ttSt'); if (o) { o.scrollIntoView({ block: 'center' }); o.focus(); } };
    $('bqSheet').onclick = () => go(SH.KBQ, 'B6');
    this.renderList();
    if (this.cur && !quiet) this.lookup(this.cur.n);
    vuaVe('bqVua', this.rows, 36, x => `BQ-${pad4(x.n)} · ${x.v[3]}`, (x, b) => this.xoaPhieu(x, b, 'bqVua'));
    xdVe('bqXd', 'bq', async ok => { if (ok) { this.cur = null; this.sel.clear(); $('bqCur').innerHTML = ''; } await this.load(true); });
  },
  renderList() {
    if (!this.ready) { $('bqList').innerHTML = ''; $('bqBulk').innerHTML = ''; return; }
    let L = this.all;
    if (this.f === 'chua') L = L.filter(x => !x.ex);
    if (this.f === 'da') L = L.filter(x => x.ex);
    if (this.f === 'err') L = L.filter(x => /^LỖI/.test(x.st));
    const q = norm($('bqNo').value), sc = mvScan(q);
    if (sc) L = sc.loai === 'bq' ? L.filter(x => x.n === sc.n) : [];
    else if (q) L = /^\d+$/.test(q) ? L.filter(x => String(x.n).startsWith(String(+q))) : L.filter(x => x.key.includes(q));
    sortTable($('bqList'), {
      id: 'kpbq', rows: L, key: x => x.n, def: ['n', 1], check: this.sel, onCheck: () => this.renderBulk(),
      onRow: x => { $('bqNo').value = x.n; this.lookup(x.n); window.scrollTo(0, 0); },
      cols: [
        { k: 'n', label: 'Số phiếu', n: true, html: x => `<b>BQ-${pad4(x.n)}</b>` },
        { k: 'ten', label: 'Tên cổ đông', sv: x => tenKey(x.ten), html: x => esc(x.ten) },
        { k: 'cp', label: 'CP', n: true, html: x => fmtN(x.cp, 0) },
        { k: 'yk', label: 'Ý kiến từng tờ trình', html: x => this.ykHtml(x) },
        { k: 'st', label: 'Trạng thái', sv: x => x.ex ? x.st : '~', html: x => x.ex ? chip(x.st) : '<span class="muted small">chưa nhập</span>' }
      ]
    });
    this.renderBulk();
  },
  // v1.19: ý kiến từng tờ trình thành huy hiệu màu: số tờ trình + ký hiệu (✓ đồng ý, ✗ không đồng ý, ○ không ý kiến, ⚠ không hợp lệ, ⊘ không tính)
  ykHtml(x) {
    if (!x.ykv) return '<span class="muted small">—</span>';
    return '<div class="yks">' + this.tts.map((t, i) => { const v = String(x.ykv[i] ?? '').trim().toUpperCase(), d = YK[v] || (v === '' ? YK._ : YK['?']);
      return `<span class="yk ${d[0]}" title="Tờ trình số ${t.n}: ${v === '' && this.blankAs(t) ? 'để trống → ' + this.blankAs(t) : d[2]}"><i>${t.n}</i>${d[1]}</span>`; }).join('') + '</div>';
  },
  // thanh ghi hàng loạt cho các phiếu đã tích chọn
  renderBulk() {
    const n = this.sel.size, B = $('bqBulk');
    if (!n || !this.tts.length) { B.innerHTML = ''; return; }
    const exN = [...this.sel].filter(k => this.all.find(x => x.n === k && x.ex)).length;
    B.innerHTML = `<div class="bulkbar"><div class="row"><b>Đã chọn ${n} phiếu</b>${exN ? `<span class="small muted">(${exN} phiếu đã nhập – sẽ ghi đè ý kiến)</span>` : ''}<button class="btn auto" id="bqSelClr">Bỏ chọn</button></div>
      <div class="row" style="margin-top:4px;flex-wrap:wrap"><select id="bqBT" style="flex:1;min-width:150px"><option value="0">Áp cho tất cả tờ trình</option>${this.tts.map(t => `<option value="${t.n}">Chỉ tờ trình số ${t.n}</option>`).join('')}</select></div>
      <div class="row" style="margin-top:4px;flex-wrap:wrap">${BQ_OPTS.map(o => `<button class="btn auto" data-bv="${o[0]}">${o[1]}</button>`).join('')}</div></div>`;
    $('bqSelClr').onclick = () => { this.sel.clear(); this.renderList(); };
    B.querySelectorAll('[data-bv]').forEach(b => b.onclick = () => this.bulk(b.dataset.bv === 'X' ? 'X' : +b.dataset.bv, +$('bqBT').value, b));
  },
  async bulk(val, tn, btn) {
    if (!requireUser() || !requireUnlocked()) return;
    const L = this.all.filter(x => this.sel.has(x.n)), label = BQ_OPTS.find(o => o[0] === val)[1];
    if (!L.length) return;
    if (!confirm2(btn, `Bấm lại: ghi "${label}" cho ${L.length} phiếu`)) return;
    let nay; try { nay = await this.docNay(); } catch (e) { return fail(e); }
    const doiO = L.filter(x => this.lech(nay, x)).length;
    if (doiO) { await this.load(true); return msg(`CHƯA GHI: ${doiO} phiếu đã chọn vừa thay đổi ở nơi khác. Xem lại rồi bấm lần nữa.`, 'warn'); }
    const used = new Set(nay.b.map((v, i) => v[0] === '' || v[0] == null ? 0 : KBQ_FIRST + i)), list = [];
    let free = KBQ_FIRST, nNew = 0;
    for (const x of L) {
      let row = x.ex ? x.ex.row : null;
      if (!row) { while (free <= R(SH.KBQ) && used.has(free)) free++; if (free > R(SH.KBQ)) return msg('Sheet 16_KP_TO_TRINH đã đầy.', 'err'); row = free; used.add(row); nNew++; }
      const vals = []; for (let n = 1; n <= TT_MAX; n++) { const old = x.ex ? x.ex.v[4 + n] : ''; vals.push(old === '' || old == null ? '' : old); }
      this.tts.forEach(t => { if ((!tn || t.n === tn) && String(vals[t.n - 1]).trim() !== '-') vals[t.n - 1] = val; });   // giữ nguyên ô "Không tính" (-)
      list.push([SH.KBQ, `B${row}`, [['BQ-' + pad4(x.n)]]], [SH.KBQ, `F${row}:${TT_LAST_COL}${row}`, [vals]], [SH.KBQ, `AJ${row}:AK${row}`, [[S.user, nowSerial()]]]);
    }
    try {
      msg(`Đang ghi ${L.length} phiếu…`, 'info');
      await write(list);
      const doi = L.map((x, i) => x.ex ? [x.n, bqDoi(x.ex.v.slice(5, 5 + TT_MAX), list[i * 3 + 1][2][0])] : null).filter(x => x && x[1]);      // phiếu cũ bị ghi đè: ghi rõ ý kiến trước → sau
      await logNK('16_KP_TO_TRINH', `Ghi hàng loạt "${label}" ${tn ? 'tờ trình số ' + tn : 'tất cả tờ trình'} cho ${L.length} phiếu: BQ ${ltGomSo(L.map(x => x.n).sort((a, b) => a - b))} (${nNew} phiếu mới)${doi.length ? `. ${doi.length} phiếu đổi ý kiến; ` + doi.map(x => `BQ-${pad4(x[0])}: ${x[1]}`).join('; ') : ''}`);
      this.sel.clear(); await this.load(true);
      const err = this.rows.filter(x => L.some(y => y.n === x.n) && /^LỖI/.test(x.v[38])).length;
      msg(`Đã ghi "${label}" cho ${L.length} phiếu${err ? ` – ${err} phiếu đang LỖI (thiếu ý kiến tờ trình khác?) – lọc "Phiếu lỗi" để xem` : ''}.`, err ? 'warn' : 'ok');
    } catch (e) { fail(e); }
  },
  lookup(nIn) {
    if (!this.ready) return;
    const sc = nIn ? null : mvScan($('bqNo').value); if (!nIn) msg('');
    if (sc && sc.loai !== 'bq') { $('bqNo').select(); return msg(sc.loai === 'cd' ? 'Đây là mã trên THƯ MỜI, không phải phiếu biểu quyết.' : `Đây là PHIẾU BẦU ${sc.loai === 'bks' ? 'BKS' : 'HĐQT'} – nhập ở màn "Kiểm phiếu".`, 'err'); }
    const n = nIn || (sc ? sc.n : bqNo($('bqNo').value));
    if (!(n > 0)) return msg('Nhập số phiếu hoặc bấm chọn trong danh sách.', 'err');
    const code = 'HĐ-' + pad4(n), d = this.dk.find(v => v[5] === code);
    const ex = this.rows.find(x => x.n === n);
    if (!d && !ex) { this.cur = null; $('bqCur').innerHTML = `<div class="banner err">Không có cổ đông số ${n} trong 04_DANG_KY (mã HĐ-${pad4(n)}). Kiểm tra lại số phiếu.</div>`; return; }
    this.cur = { n, ex, sel: {} };
    if (ex) this.tts.forEach(t => { const v = bqVal(ex.v[4 + t.n]); if (v !== undefined) this.cur.sel[t.n] = v; });
    const name = d ? d[2] : ex.v[3], cp = d ? d[4] : ex.v[4];
    $('bqCur').innerHTML = `<div class="banner ${ex ? 'warn' : 'info'}"><b>BQ-${pad4(n)}</b> · ${esc(name)} · <b>${fmtN(cp, 0)}</b> CP${ex ? `<br>Phiếu đã nhập (dòng ${ex.row}) – đang SỬA ${chip(ex.v[38])}` : ''}</div>
      <div class="row small" style="margin:6px 0;flex-wrap:wrap"><span class="muted">Chọn nhanh tất cả:</span>${BQ_OPTS.map(o => `<button class="btn auto" data-all="${o[0]}">${o[1]}</button>`).join('')}<button class="btn auto" id="bqClr">Xóa chọn</button></div>
      <div id="bqTT"></div>
      <div class="field"><label>Ghi chú</label><input id="bqNote" value="${esc(ex ? ex.v[37] : '')}"></div>
      <div class="sticky-actions row"><button class="btn primary" id="bqSave">${ex ? 'Lưu sửa' : 'Lưu phiếu'}</button><button class="btn auto" id="bqClose">Đóng</button>${ex ? '<button class="btn danger auto" id="bqDel">Xóa phiếu</button>' : ''}</div>`;
    this.renderTT();
    $('bqCur').querySelectorAll('[data-all]').forEach(b => b.onclick = () => { const v = b.dataset.all === 'X' ? 'X' : +b.dataset.all; this.tts.forEach(t => { if (this.cur.sel[t.n] !== '-') this.cur.sel[t.n] = v; }); this.renderTT(); });
    $('bqClr').onclick = () => { this.cur.sel = {}; this.renderTT(); };
    $('bqSave').onclick = () => this.save();
    $('bqClose').onclick = () => { this.cur = null; $('bqCur').innerHTML = ''; $('bqNo').value = ''; this.renderList(); };
    if ($('bqDel')) $('bqDel').onclick = () => this.del();
  },
  renderTT() {
    const c = this.cur;
    $('bqTT').innerHTML = this.tts.map(t => { const off = c.sel[t.n] === '-', ba = this.blankAs(t); return `<div class="item${off ? ' bqoff' : ''}"><b>Số ${t.n}.</b> <small>${esc(t.text)}</small>
      ${!off && c.sel[t.n] === undefined && ba ? `<div class="small muted">Không chọn → tính là <b>${esc(ba)}</b></div>` : ''}
      <div class="seg" style="margin-top:4px${off ? ';opacity:.4;pointer-events:none' : ''}">${BQ_OPTS.map(o => `<button data-n="${t.n}" data-v="${o[0]}" class="${c.sel[t.n] === o[0] ? 'on' : ''}">${o[1]}</button>`).join('')}</div>
      <label class="chk small" style="margin-top:4px"><input type="checkbox" data-x="${t.n}" ${off ? 'checked' : ''}> Không tính – cổ đông có lợi ích liên quan (CP bị loại khỏi mẫu số tờ trình này)</label></div>`; }).join('');
    $('bqTT').querySelectorAll('button').forEach(b => b.onclick = () => {
      const v = b.dataset.v === 'X' ? 'X' : +b.dataset.v, n = +b.dataset.n;
      if (c.sel[n] === v) delete c.sel[n]; else c.sel[n] = v;   // bấm lại nút đang chọn = bỏ chọn
      this.renderTT();
    });
    $('bqTT').querySelectorAll('input[data-x]').forEach(x => x.onchange = () => {
      const n = +x.dataset.x; if (x.checked) c.sel[n] = '-'; else delete c.sel[n]; this.renderTT();
    });
  },
  // số phiếu và giờ ghi của mọi dòng, đọc mới từ sheet; lech: phiếu x {n, ex} không còn như lúc màn này tải
  docNay() { return read({ b: [SH.KBQ, `B${KBQ_FIRST}:B${R(SH.KBQ)}`], t: [SH.KBQ, `AK${KBQ_FIRST}:AK${R(SH.KBQ)}`] }); },
  lech(nay, x) { const i = x.ex ? x.ex.row - KBQ_FIRST : 0; return x.ex ? !nay.b[i] || bqNo(nay.b[i][0]) !== x.n || nay.t[i][0] !== x.ex.v[36] : nay.b.some(v => v[0] !== '' && bqNo(v[0]) === x.n); },
  async save() {
    if (!requireUser() || !requireUnlocked()) return;
    const c = this.cur; if (!c) return;
    const miss = this.tts.filter(t => c.sel[t.n] === undefined && !this.blankAs(t)).map(t => t.n);
    if (miss.length) return msg(`Chưa chọn ý kiến cho tờ trình số: ${miss.join(', ')}. Phiếu đánh nhiều ô / tẩy xóa → chọn "Không hợp lệ"; cổ đông có lợi ích liên quan → tích "Không tính".`, 'err');
    if (!this.tts.some(t => c.sel[t.n] !== undefined) && !c.ex) return msg('Phiếu chưa chọn ý kiến nào. Phiếu bỏ trống hết → chọn ý kiến tương ứng hoặc "Không hợp lệ".', 'err');
    let row = c.ex ? c.ex.row : null;
    const vals = []; for (let n = 1; n <= TT_MAX; n++) vals.push(c.sel[n] === undefined ? '' : c.sel[n]);
    try {
      // đọc lại ngay trước khi ghi: cửa sổ kia có thể vừa xóa, sửa phiếu này, hoặc đã dùng dòng đó cho phiếu khác
      const nay = await this.docNay();
      if (this.lech(nay, c)) {
        await this.load(true); c.ex = this.rows.find(x => x.n === c.n) || null; if ($('bqDel')) $('bqDel').hidden = !c.ex;
        return msg(`CHƯA LƯU: phiếu BQ-${pad4(c.n)} vừa ${c.ex ? 'được nhập hoặc sửa' : 'bị xóa'} ở nơi khác. Xem lại, nếu vẫn muốn lưu nội dung đang chọn thì bấm Lưu lần nữa.`, 'warn');
      }
      if (!row) { const tr = nay.b.findIndex(v => v[0] === '' || v[0] == null); if (tr < 0) return msg('Sheet 16_KP_TO_TRINH đã đầy.', 'err'); row = KBQ_FIRST + tr; }
      const cu = c.ex ? (await read({ v: [SH.KBQ, `F${row}:AL${row}`] })).v[0] : null, note = $('bqNote').value;
      await write([
        [SH.KBQ, `B${row}`, [['BQ-' + pad4(c.n)]]],
        [SH.KBQ, `F${row}:${TT_LAST_COL}${row}`, [vals]],
        [SH.KBQ, `AJ${row}:AL${row}`, [[S.user, nowSerial(), $('bqNote').value]]]
      ]);
      if (c.ex) await logNK(`16_KP_TO_TRINH!B${row}`, `Sửa phiếu biểu quyết BQ-${pad4(c.n)}: ${[bqDoi(cu.slice(0, TT_MAX), vals), nkDoi([['Ghi chú', cu[32], note]])].filter(Boolean).join('; ') || 'không đổi nội dung'}`);
      const chk = (await read({ a: [SH.KBQ, `AM${row}`] })).a[0][0];
      msg(`Đã lưu BQ-${pad4(c.n)} (dòng ${row}): ${chk}`, /^LỖI/.test(chk) ? 'err' : 'ok');
      this.cur = null; $('bqCur').innerHTML = ''; $('bqNo').value = '';
      await this.load(true); $('bqNo').focus();
    } catch (e) { fail(e); }
  },
  del() { const c = this.cur; if (c && c.ex) return this.xoaPhieu(c.ex, $('bqDel')); },
  // x: dòng phiếu trong this.rows; đọc lại ngay trước khi xóa để không xóa nhầm phiếu khác vừa ghi vào dòng đó
  async xoaPhieu(x, btn) {
    if (!requireUser() || !requireUnlocked()) return;
    if (!confirm2(btn, `Bấm lại để XÓA BQ-${pad4(x.n)}`)) return;
    const c = x, row = x.row, blank = []; for (let n = 1; n <= TT_MAX; n++) blank.push('');
    try {
      const ca = (await read({ v: [SH.KBQ, `A${row}:AL${row}`] })).v[0], cu = ca.slice(5);
      if (bqNo(ca[1]) !== x.n || ca[36] !== x.v[36]) { await this.load(true); return msg(`Phiếu BQ-${pad4(x.n)} vừa được sửa ở nơi khác – CHƯA xóa. Xem lại rồi làm lại.`, 'warn'); }
      await write([[SH.KBQ, `B${row}`, [['']]], [SH.KBQ, `F${row}:${TT_LAST_COL}${row}`, [blank]], [SH.KBQ, `AJ${row}:AL${row}`, [['', '', '']]]]);
      await logNK(`16_KP_TO_TRINH!B${row}`, `Xóa phiếu biểu quyết BQ-${pad4(c.n)}. ${[bqDoi(cu.slice(0, TT_MAX), blank), nkDoi([['Ghi chú', cu[32], '']])].filter(Boolean).join('; ')}`);
      if (this.cur && this.cur.n === c.n) { this.cur = null; $('bqCur').innerHTML = ''; }      // đang nhập dở phiếu khác thì giữ nguyên
      await this.load(true); msg(`Đã xóa phiếu BQ-${pad4(c.n)}.`, 'ok');
    } catch (e) { fail(e); }
  }
});
