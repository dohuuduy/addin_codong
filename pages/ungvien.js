/* Ứng viên – 03_UNG_VIEN: thêm/sửa, sắp xếp ABC tiếng Việt (tên → họ → đệm) */
page('ungvien', {
  title: 'Ứng viên HĐQT / BKS',
  async mount(el) {
    el.innerHTML = `
      <div id="uvWarn"></div>
      <div class="seg" id="uvG"><button data-g="HĐQT" class="on">HĐQT</button><button data-g="BKS">BKS</button></div>
      <div id="uvList"></div>
      <div class="row" style="margin-top:6px"><button class="btn" id="uvAdd">+ Thêm ứng viên</button><button class="btn" id="uvSort">Sắp xếp ABC</button><button class="btn auto" id="uvGo">Sheet</button></div>
      <div id="uvEdit" class="card" hidden></div>`;
    this.g = 'HĐQT';
    $('uvG').querySelectorAll('button').forEach(b => b.onclick = () => { this.g = b.dataset.g; $('uvG').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); $('uvEdit').hidden = true; this.render(); });
    $('uvAdd').onclick = () => this.edit(null);
    $('uvSort').onclick = () => this.sort();
    $('uvGo').onclick = () => go(SH.UV, 'A5');
    await this.load();
  },
  async load() {
    const r = await read({ d: [SH.UV, 'A5:L44'], kp: [SH.KPH, `B6:B${R(SH.KPH)}`], kb: [SH.KPB, `B6:B${R(SH.KPB)}`], ngay: [SH.TT, 'B5'], seats: [SH.TT, 'B9:B10'] });
    this.rows = r.d.map((v, i) => ({ row: 5 + i, stt: v[0], nhom: v[1], ma: v[2], ten: v[3], dv: v[4], gc: v[5], kt: v[8], loai: v[9], ngay: v[10], xn: v[11] }));
    this.used = this.rows.filter(x => x.nhom || x.ma || x.ten);
    this.nBallot = { 'HĐQT': r.kp.filter(x => x[0] !== '').length, 'BKS': r.kb.filter(x => x[0] !== '').length };
    this.ngayHop = r.ngay[0][0]; this.seats = { 'HĐQT': r.seats[0][0], 'BKS': r.seats[1][0] };
    const nb = this.nBallot['HĐQT'] + this.nBallot['BKS'];
    $('uvWarn').innerHTML = nb ? `<div class="banner warn small">Đã nhập ${this.nBallot['HĐQT']} phiếu HĐQT, ${this.nBallot['BKS']} phiếu BKS → KHÔNG được thêm/xóa/đổi nhóm/sắp xếp ứng viên của nhóm đó (cột phiếu sẽ lệch). Vẫn sửa được tên, loại TV, ngày CBTT, xác nhận.</div>` : '';
    this.render();
  },
  render() {
    const L = this.used.filter(x => x.nhom === this.g);
    const other = this.used.filter(x => x.nhom !== 'HĐQT' && x.nhom !== 'BKS');
    $('uvList').innerHTML = `<div class="small muted">${L.length} ứng viên / ${esc(this.seats[this.g])} ghế · thứ tự dưới đây = thứ tự cột trên phiếu kiểm</div>` +
      `<table class="t"><tr><th>#</th><th>Mã</th><th>Họ tên</th><th>${this.g === 'HĐQT' ? 'Loại TV' : 'Tiêu chuẩn'}</th><th>CBTT</th></tr>` +
      L.map((x, i) => `<tr class="click" data-r="${x.row}"><td>${i + 1}</td><td>${esc(x.ma)}</td><td>${esc(x.ten)} ${x.kt && x.kt !== 'OK' ? chip(x.kt) : ''}</td>
        <td>${esc(this.g === 'HĐQT' ? (x.loai || '—') : (x.xn || '—'))}</td><td class="nowrap">${esc(fmtD(x.ngay)) || '<span class="chip warn">thiếu</span>'}</td></tr>`).join('') + '</table>' +
      (other.length ? `<div class="banner err small">${other.length} dòng thiếu/sai nhóm: ${other.map(x => 'dòng ' + x.row).join(', ')}</div>` : '');
    $('uvList').querySelectorAll('tr.click').forEach(t => t.onclick = () => this.edit(+t.dataset.r));
  },
  edit(row) {
    const x = row ? this.rows.find(r => r.row === row) : null;
    if (!x) {
      if (this.nBallot[this.g]) return msg(`Đã có phiếu ${this.g} – không thêm ứng viên được.`, 'err');
      const free = this.rows.find(r => !r.nhom && !r.ma && !r.ten);
      if (!free) return msg('Đã đủ 40 dòng ứng viên.', 'err');
      return this.edit2({ row: free.row, nhom: this.g, ma: '', ten: '', dv: '', gc: '', loai: '', ngay: '', xn: '' }, true);
    }
    this.edit2(x, false);
  },
  edit2(x, isNew) {
    const e = $('uvEdit'); e.hidden = false;
    const lockStruct = !!this.nBallot[x.nhom] && !isNew;
    e.innerHTML = `<b>${isNew ? 'Thêm ứng viên' : 'Sửa ứng viên (dòng ' + x.row + ')'}</b>
      <div class="field"><label>Nhóm bầu cử</label><select id="ueN" ${lockStruct ? 'disabled' : ''}>${selOpts(['HĐQT', 'BKS'], x.nhom)}</select></div>
      <div class="field"><label>Mã ứng viên</label><input id="ueMa" value="${esc(x.ma)}"></div>
      <div class="field"><label>Họ và tên</label><input id="ueTen" value="${esc(x.ten)}"></div>
      <div class="field"><label>Đơn vị / cổ đông đề cử</label><input id="ueDv" value="${esc(x.dv)}"></div>
      <div class="field"><label>Ghi chú</label><input id="ueGc" value="${esc(x.gc)}"></div>
      <div class="field" id="ueLoaiF"><label>Loại thành viên HĐQT</label><select id="ueLoai">${selOpts(['', 'Độc lập', 'Không điều hành', 'Điều hành'], x.loai)}</select><span class="hint">Để kiểm tra cơ cấu ≥ 1/3 không điều hành (Đ26.3)</span></div>
      <div class="field"><label>Ngày công bố thông tin</label><input id="ueNgay" type="date" value="${serialToInputDate(x.ngay)}"><span class="hint">Phải ≥ 10 ngày trước ngày họp ${esc(fmtD(this.ngayHop))} (Đ25.1)</span></div>
      <div class="field" id="ueXnF"><label>Xác nhận đủ tiêu chuẩn (BKS)</label><select id="ueXn">${selOpts(['', 'Đã xác nhận', 'Chưa xác nhận'], x.xn)}</select></div>
      <div class="row"><button class="btn primary" id="ueSave">Lưu</button>${!isNew ? `<button class="btn danger auto" id="ueDel" ${lockStruct ? 'disabled' : ''}>Xóa</button>` : ''}<button class="btn auto" id="ueX">Đóng</button></div>`;
    const tog = () => { const n = $('ueN').value; $('ueLoaiF').hidden = n !== 'HĐQT'; $('ueXnF').hidden = n !== 'BKS'; };
    $('ueN').onchange = tog; tog();
    $('ueX').onclick = () => { e.hidden = true; };
    $('ueSave').onclick = () => this.save(x, isNew);
    if ($('ueDel')) $('ueDel').onclick = () => this.del(x);
    e.scrollIntoView({ behavior: 'smooth' });
  },
  async save(x, isNew) {
    if (!requireUser() || !requireUnlocked()) return;
    const nhom = $('ueN').value, ma = $('ueMa').value.trim(), ten = $('ueTen').value.trim();
    if (!ma || !ten) return msg('Nhập đủ mã và họ tên.', 'err');
    if (this.used.some(r => r.row !== x.row && String(r.ma).toUpperCase() === ma.toUpperCase())) return msg('Mã ứng viên bị trùng.', 'err');
    if (nhom !== x.nhom && (this.nBallot[nhom] || this.nBallot[x.nhom])) return msg('Đã có phiếu – không đổi nhóm được.', 'err');
    const stt = isNew ? (Math.max(0, ...this.used.map(r => num(r.stt))) + 1) : x.stt;
    try {
      await write([
        [SH.UV, `A${x.row}:F${x.row}`, [[stt, nhom, ma, ten, $('ueDv').value, $('ueGc').value]]],
        [SH.UV, `J${x.row}:L${x.row}`, [[nhom === 'HĐQT' ? $('ueLoai').value : '', inputToSerial($('ueNgay').value), nhom === 'BKS' ? $('ueXn').value : '']]]
      ]);
      const doi = isNew ? '' : nkDoi([['Nhóm', x.nhom, nhom], ['Mã', x.ma, ma], ['Họ tên', x.ten, ten], ['Đơn vị đề cử', x.dv, $('ueDv').value], ['Ghi chú', x.gc, $('ueGc').value],
        ['Loại TV', x.loai, nhom === 'HĐQT' ? $('ueLoai').value : ''], ['Ngày CBTT', x.ngay, inputToSerial($('ueNgay').value), 'date'], ['Xác nhận tiêu chuẩn', x.xn, nhom === 'BKS' ? $('ueXn').value : '']]);
      if (isNew) await logNK('03_UNG_VIEN', `Thêm ứng viên ${nhom} ${ma} – ${ten}`);
      else if (doi) await logNK(`03_UNG_VIEN dòng ${x.row}`, `Sửa ứng viên ${x.ma} – ${x.ten}. ${doi}`);
      $('uvEdit').hidden = true; await this.load();
      msg(isNew ? 'Đã thêm ứng viên. Bấm "Sắp xếp ABC" để đưa về đúng thứ tự vần.' : 'Đã lưu ứng viên.', 'ok');
    } catch (e) { fail(e); }
  },
  async del(x) {
    if (!requireUser() || !requireUnlocked()) return;
    if (this.nBallot[x.nhom]) return msg('Đã có phiếu – không xóa được.', 'err');
    if (!confirm2($('ueDel'), 'Bấm lại để xóa')) return;
    // dồn các dòng phía dưới lên để không để trống giữa danh sách
    const all = this.used.filter(r => r.row !== x.row);
    await this.rewrite(all, `Xóa ứng viên ${x.ma} – ${x.ten}`);
  },
  async sort() {
    if (!requireUser() || !requireUnlocked()) return;
    const g = this.g;
    if (this.nBallot[g]) return msg(`Đã có phiếu ${g} – không sắp xếp lại được.`, 'err');
    const col = new Intl.Collator('vi', { sensitivity: 'base' });
    const key = t => { const w = String(t).trim().split(/\s+/); return [w[w.length - 1] || '', w[0] || '', w.slice(1, -1).join(' ')]; };
    const cmp = (a, b) => { const ka = key(a.ten), kb = key(b.ten); for (let i = 0; i < 3; i++) { const c = col.compare(ka[i], kb[i]); if (c) return c; } return 0; };
    const hd = this.used.filter(r => r.nhom === 'HĐQT'), bk = this.used.filter(r => r.nhom === 'BKS'), ot = this.used.filter(r => r.nhom !== 'HĐQT' && r.nhom !== 'BKS');
    if (g === 'HĐQT') hd.sort(cmp); else bk.sort(cmp);
    await this.rewrite([...hd, ...bk, ...ot], `Sắp xếp ABC ứng viên ${g}`);
  },
  async rewrite(list, note) {
    const a = [], b = [];
    for (let i = 0; i < 40; i++) {
      const r = list[i];
      a.push(r ? [i + 1, r.nhom, r.ma, r.ten, r.dv, r.gc] : ['', '', '', '', '', '']);
      b.push(r ? [r.loai, r.ngay, r.xn] : ['', '', '']);
    }
    try {
      await write([[SH.UV, 'A5:F44', a], [SH.UV, 'J5:L44', b]]);
      await logNK('03_UNG_VIEN', note, '');
      $('uvEdit').hidden = true; await this.load(); msg(note + ' – xong.', 'ok');
    } catch (e) { fail(e); }
  }
});
