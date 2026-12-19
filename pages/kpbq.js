/* Kiểm phiếu biểu quyết tờ trình – 16_KP_TO_TRINH (mỗi tờ phiếu 1 dòng) */
const BQ_OPTS = [[1, 'Đồng ý', 'ok'], [2, 'Không đồng ý', 'err'], [3, 'Không ý kiến', 'gray'], ['X', 'Không hợp lệ', 'warn']];
const bqNo = v => { if (isNum(v)) return Math.round(v); const m = String(v || '').match(/\d+/); return m ? Number(m[0]) : null; };

page('kpbq', {
  title: 'Kiểm phiếu biểu quyết',
  async mount(el) {
    el.innerHTML = `<div id="bqTop"></div>
      <div class="card">
        <div class="row"><div class="field" style="flex:1;margin:0"><label>Số phiếu biểu quyết (BQ-…)</label><input id="bqNo" data-novn type="number" min="1" step="1" placeholder="VD: 2 → BQ-0002"></div>
          <button class="btn blue" id="bqFind" style="align-self:flex-end">Tìm</button></div>
        <div id="bqCur"></div>
      </div>
      <h3>Phiếu đã nhập</h3>
      <div class="seg" id="bqF" style="margin-bottom:6px"><button data-f="all" class="on">Tất cả</button><button data-f="err">Chỉ phiếu lỗi</button></div>
      <div id="bqList"></div>`;
    this.f = 'all';
    $('bqFind').onclick = () => this.lookup();
    $('bqNo').onkeydown = e => { if (e.key === 'Enter') this.lookup(); };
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
    if (!quiet && !this.upg) { this.upg = true; try { if (await ttUpgrade()) msg('Đã nâng cấp sheet tờ trình: chốt mẫu số lúc biểu quyết, cách tính phiếu để trống, chỉ nhập ý kiến ít (phần còn lại tự tính). Nhớ Lưu (Ctrl+S).', 'ok'); } catch (e) { console.warn('ttUpgrade', e); } }
    const r = await read({ tt: [SH.TTR, 'A6:U35'], top: [SH.TTR, 'C3:I4'], opt: [SH.TTR, 'L4'], k: [SH.KBQ, `A${KBQ_FIRST}:AN${R(SH.KBQ)}`], dk: [SH.DK, `A6:F${R(SH.DK)}`] });
    this.ready = true;
    this.trong = r.opt[0][0] || TT_TRONG[0];
    this.tts = r.tt.map((v, i) => ({ n: i + 1, text: v[1], kq: v[17], pct: v[8], cl: v[18] })).filter(x => x.text !== '');
    // ý nghĩa khi để trống tờ trình t: '' = không được để trống
    this.blankAs = t => t.cl ? t.cl : this.trong === TT_TRONG[0] ? 'Không ý kiến' : this.trong === TT_TRONG[1] ? 'Không hợp lệ' : '';
    this.rows = r.k.map((v, i) => ({ row: KBQ_FIRST + i, v, n: bqNo(v[1]) })).filter(x => x.v[1] !== '' && x.v[1] != null);
    this.dk = r.dk;
    const st = r.top[0][0], err = num(r.top[0][4]);
    $('bqTop').innerHTML = `<div class="row"><span>${this.tts.length} tờ trình · ${this.rows.length} phiếu đã nhập${err ? ` · <b style="color:var(--errfg)">${err} lỗi</b>` : ''}</span>
        <span class="auto">${chip(st === 'Đã nhập xong' ? 'ĐÃ NHẬP XONG' : String(st || 'ĐANG KIỂM PHIẾU').toUpperCase())}</span><button class="btn auto" id="bqSheet">Sheet</button></div>` +
      (S.locked ? '<div class="banner err">ĐÃ CHỐT – không được sửa phiếu.</div>' : '') +
      (!this.tts.length ? '<div class="banner warn">Chưa có tờ trình nào – nhập ở "Tờ trình & kết quả".</div>' : '') +
      (st === 'Đã nhập xong' ? '<div class="banner warn small">Trạng thái đang là "Đã nhập xong" – nhập thêm phiếu sẽ làm thay đổi kết quả.</div>' : '');
    $('bqSheet').onclick = () => go(SH.KBQ, 'B6');
    this.renderList();
    if (this.cur && !quiet) this.lookup(this.cur.n);
  },
  renderList() {
    if (!this.ready) { $('bqList').innerHTML = ''; return; }
    let L = this.rows; if (this.f === 'err') L = L.filter(x => /^LỖI/.test(x.v[38]));
    $('bqList').innerHTML = `<div class="small muted">${L.length} / ${this.rows.length} phiếu</div>` + L.slice().reverse().map(x =>
      `<div class="item" data-n="${x.n}"><b>BQ-${pad4(x.n)}</b> · ${esc(x.v[3])} ${chip(x.v[38])}
        <small>${fmtN(x.v[4], 0)} CP · ${this.tts.map(t => `${t.n}:${esc(x.v[4 + t.n] === '' ? '–' : x.v[4 + t.n])}`).join(' ')} · ${esc(x.v[35])} ${esc(fmtDT(x.v[36]))}</small></div>`).join('');
    $('bqList').querySelectorAll('.item').forEach(d => d.onclick = () => { $('bqNo').value = d.dataset.n; this.lookup(); window.scrollTo(0, 0); });
  },
  lookup(nIn) {
    if (!this.ready) return;
    const n = nIn || +$('bqNo').value;
    if (!(n > 0)) return msg('Nhập số phiếu.', 'err');
    const code = 'HĐ-' + pad4(n), d = this.dk.find(v => v[5] === code);
    const ex = this.rows.find(x => x.n === n);
    if (!d && !ex) { this.cur = null; $('bqCur').innerHTML = `<div class="banner err">Không có cổ đông số ${n} trong 04_DANG_KY (mã HĐ-${pad4(n)}). Kiểm tra lại số phiếu.</div>`; return; }
    this.cur = { n, ex, sel: {} };
    if (ex) this.tts.forEach(t => { const v = ex.v[4 + t.n]; if (v !== '' && v != null) this.cur.sel[t.n] = String(v).toUpperCase() === 'X' ? 'X' : String(v).trim() === '-' ? '-' : +v; });
    const name = d ? d[2] : ex.v[3], cp = d ? d[4] : ex.v[4];
    $('bqCur').innerHTML = `<div class="banner ${ex ? 'warn' : 'info'}"><b>BQ-${pad4(n)}</b> · ${esc(name)} · <b>${fmtN(cp, 0)}</b> CP${ex ? `<br>Phiếu đã nhập (dòng ${ex.row}) – đang SỬA ${chip(ex.v[38])}` : ''}</div>
      <div class="row small" style="margin:6px 0;flex-wrap:wrap"><span class="muted">Chọn nhanh tất cả:</span><button class="btn auto" data-all="1">Đồng ý</button><button class="btn auto" data-all="2">Không đồng ý</button><button class="btn auto" data-all="3">Không ý kiến</button><button class="btn auto" id="bqClr">Xóa chọn</button></div>
      <div id="bqTT"></div>
      <div class="field"><label>Ghi chú</label><input id="bqNote" value="${esc(ex ? ex.v[37] : '')}"></div>
      <div class="sticky-actions row"><button class="btn primary" id="bqSave">${ex ? 'Lưu sửa' : 'Lưu phiếu'}</button>${ex ? '<button class="btn danger auto" id="bqDel">Xóa phiếu</button>' : ''}</div>`;
    this.renderTT();
    $('bqCur').querySelectorAll('[data-all]').forEach(b => b.onclick = () => { const v = +b.dataset.all; this.tts.forEach(t => { if (this.cur.sel[t.n] !== '-') this.cur.sel[t.n] = v; }); this.renderTT(); });
    $('bqClr').onclick = () => { this.cur.sel = {}; this.renderTT(); };
    $('bqSave').onclick = () => this.save();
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
  async save() {
    if (!requireUser() || !requireUnlocked()) return;
    const c = this.cur; if (!c) return;
    const miss = this.tts.filter(t => c.sel[t.n] === undefined && !this.blankAs(t)).map(t => t.n);
    if (miss.length) return msg(`Chưa chọn ý kiến cho tờ trình số: ${miss.join(', ')}. Phiếu đánh nhiều ô / tẩy xóa → chọn "Không hợp lệ"; cổ đông có lợi ích liên quan → tích "Không tính".`, 'err');
    if (!this.tts.some(t => c.sel[t.n] !== undefined) && !c.ex) return msg('Phiếu chưa chọn ý kiến nào. Phiếu bỏ trống hết → chọn ý kiến tương ứng hoặc "Không hợp lệ".', 'err');
    let row = c.ex ? c.ex.row : null;
    if (!row) {
      const used = new Set(this.rows.map(x => x.row));
      for (let r = KBQ_FIRST; r <= R(SH.KBQ); r++) if (!used.has(r)) { row = r; break; }
      if (!row) return msg('Sheet 16_KP_TO_TRINH đã đầy.', 'err');
    }
    const vals = []; for (let n = 1; n <= TT_MAX; n++) vals.push(c.sel[n] === undefined ? '' : c.sel[n]);
    try {
      await write([
        [SH.KBQ, `B${row}`, [['BQ-' + pad4(c.n)]]],
        [SH.KBQ, `F${row}:${TT_LAST_COL}${row}`, [vals]],
        [SH.KBQ, `AJ${row}:AL${row}`, [[S.user, nowSerial(), $('bqNote').value]]]
      ]);
      if (c.ex) await logNK(`16_KP_TO_TRINH!B${row}`, `Sửa phiếu biểu quyết BQ-${pad4(c.n)}`);
      const chk = (await read({ a: [SH.KBQ, `AM${row}`] })).a[0][0];
      msg(`Đã lưu BQ-${pad4(c.n)} (dòng ${row}): ${chk}`, /^LỖI/.test(chk) ? 'err' : 'ok');
      this.cur = null; $('bqCur').innerHTML = ''; $('bqNo').value = '';
      await this.load(true); $('bqNo').focus();
    } catch (e) { fail(e); }
  },
  async del() {
    if (!requireUser() || !requireUnlocked()) return;
    const c = this.cur; if (!c || !c.ex) return;
    if (!confirm2($('bqDel'), 'Bấm lại để xóa phiếu')) return;
    const row = c.ex.row, blank = []; for (let n = 1; n <= TT_MAX; n++) blank.push('');
    try {
      await write([[SH.KBQ, `B${row}`, [['']]], [SH.KBQ, `F${row}:${TT_LAST_COL}${row}`, [blank]], [SH.KBQ, `AJ${row}:AL${row}`, [['', '', '']]]]);
      await logNK(`16_KP_TO_TRINH!B${row}`, `Xóa phiếu biểu quyết BQ-${pad4(c.n)}`);
      this.cur = null; $('bqCur').innerHTML = ''; msg('Đã xóa phiếu.', 'ok'); await this.load(true);
    } catch (e) { fail(e); }
  }
});
