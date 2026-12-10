/* Chốt kết quả (01_THONG_TIN B44:B47) và nhật ký (14_NHAT_KY) */
page('chot', {
  title: 'Chốt & nhật ký',
  async mount(el) {
    el.innerHTML = `
      <div id="chSt"></div>
      <h3>Điều kiện chốt</h3><div id="chDk"></div>
      <div class="field"><label>Đã lưu bản sao file trước khi chốt (B44)</label><select id="chSave"><option>Chưa</option><option>Đã lưu</option></select>
        <span class="hint">Excel: File → Save a Copy, đặt tên kèm ngày giờ (ví dụ DHD_2027-04-04_1130.xlsx).</span></div>
      <div class="field"><label>Tên file bản sao (ghi vào nhật ký)</label><input id="chFile"></div>
      <div class="row"><button class="btn primary" id="chLock">CHỐT KẾT QUẢ</button><button class="btn danger auto" id="chUnlock">Mở chốt</button></div>
      <div class="field" id="chWhyF" hidden><label>Lý do mở chốt (bắt buộc)</label><input id="chWhy"></div>
      <h3>Nhật ký (14_NHAT_KY)</h3>
      <div class="card">
        <div class="field"><label>Sheet / vùng</label><input id="nkD"></div>
        <div class="field"><label>Nội dung thay đổi</label><input id="nkE"></div>
        <div class="field"><label>Lý do / căn cứ</label><input id="nkF"></div>
        <div class="field"><label>Bản sao file đã lưu</label><input id="nkG"></div>
        <div class="field"><label>Xác nhận</label><input id="nkH"></div>
        <button class="btn blue" id="nkAdd">Ghi nhật ký</button>
      </div>
      <div id="nkList"></div>`;
    $('chLock').onclick = () => this.lock();
    $('chUnlock').onclick = () => this.unlock();
    $('nkAdd').onclick = () => this.addLog();
    await this.load();
  },
  async load(quiet) {
    const r = await read({
      tt: [SH.TT, 'B44:B47'], qh: [SH.KQH, 'Q24'], jh: [SH.KQH, 'J6:J25'], qb: [SH.KQB, 'Q24'], jb: [SH.KQB, 'J6:J25'],
      ks: [SH.KS, 'A3:F3'], nk: [SH.NK, 'A5:H104']
    });
    const [b44, b45, b46, b47] = r.tt.map(v => v[0]);
    if (!quiet) $('chSave').value = b44 === 'Đã lưu' ? 'Đã lưu' : 'Chưa';
    $('chSt').innerHTML = `<div class="banner ${b45 === 'ĐÃ CHỐT' ? 'err' : 'ok'}">${esc(b45 || 'CHƯA CHỐT')}${b46 ? ' · ' + esc(b46) : ''}${b47 ? ' · ' + esc(fmtDT(b47)) : ''}</div>`;
    const choH = r.jh.filter(v => String(v[0]).startsWith('CHỜ')).length, choB = r.jb.filter(v => String(v[0]).startsWith('CHỜ')).length;
    this.cond = [
      ['Đã lưu bản sao file (B44)', () => $('chSave').value === 'Đã lưu'],
      ['Kết quả HĐQT đủ điều kiện xác định (07!Q24)', () => r.qh[0][0] === true],
      ['Kết quả BKS đủ điều kiện xác định (08!Q24)', () => r.qb[0][0] === true],
      [`Không còn ứng viên "CHỜ…" (HĐQT ${choH}, BKS ${choB})`, () => choH + choB === 0]
    ];
    this.ksBad = r.ks[0][5] === 'KHÔNG HỢP LỆ';
    this.renderCond();
    $('chSave').onchange = () => this.renderCond();
    $('chLock').disabled = b45 === 'ĐÃ CHỐT'; $('chUnlock').disabled = b45 !== 'ĐÃ CHỐT';
    const L = r.nk.map((v, i) => ({ row: 5 + i, v })).filter(x => x.v[1] !== '');
    this.nkFree = r.nk.findIndex(v => v[1] === '' || v[1] == null);
    $('nkList').innerHTML = `<div class="small muted">${L.length} / 100 dòng</div>` + L.slice().reverse().map(x =>
      `<div class="item"><b>${esc(fmtDT(x.v[1]))}</b> · ${esc(x.v[2])} · <i>${esc(x.v[3])}</i><small>${esc(x.v[4])}${x.v[5] ? ' – ' + esc(x.v[5]) : ''}${x.v[6] ? ' · file: ' + esc(x.v[6]) : ''}${x.v[7] ? ' · ' + esc(x.v[7]) : ''}</small></div>`).join('');
  },
  renderCond() {
    $('chDk').innerHTML = this.cond.map(c => `<div>${c[1]() ? '<span class="chip ok">✔</span>' : '<span class="chip err">✘</span>'} ${esc(c[0])}</div>`).join('') +
      (this.ksBad ? '<div class="banner err small" style="margin-top:4px">13_KIEM_SOAT còn mục KHÔNG HỢP LỆ – nên xử lý trước khi chốt.</div>' : '');
  },
  async lock() {
    if (!requireUser()) return;
    const miss = this.cond.filter(c => !c[1]());
    if (miss.length) return msg('Chưa đủ điều kiện chốt:\n– ' + miss.map(c => c[0]).join('\n– '), 'err');
    if (!confirm2($('chLock'), 'Bấm lại để CHỐT')) return;
    try {
      await write([[SH.TT, 'B44:B47', [['Đã lưu'], ['ĐÃ CHỐT'], [S.user], [nowSerial()]]]]);
      await logNK('01_THONG_TIN!B45', 'CHỐT KẾT QUẢ BẦU CỬ', '', $('chFile').value);
      await refresh(false); msg('Đã chốt kết quả. Ô nhập phiếu bị chặn.', 'ok');
    } catch (e) { fail(e); }
  },
  async unlock() {
    if (!requireUser()) return;
    $('chWhyF').hidden = false;
    const why = $('chWhy').value.trim();
    if (!why) { $('chWhy').focus(); return msg('Nhập lý do mở chốt.', 'err'); }
    if (!confirm2($('chUnlock'), 'Bấm lại để MỞ CHỐT')) return;
    try {
      await write([[SH.TT, 'B45:B47', [['CHƯA CHỐT'], [''], ['']]]]);
      await logNK('01_THONG_TIN!B45', 'MỞ CHỐT KẾT QUẢ', why);
      $('chWhy').value = ''; $('chWhyF').hidden = true;
      await refresh(false); msg('Đã mở chốt – nhớ ghi rõ nội dung sửa vào nhật ký và chốt lại.', 'warn');
    } catch (e) { fail(e); }
  },
  async addLog() {
    if (!requireUser()) return;
    if (!$('nkE').value.trim()) return msg('Nhập nội dung thay đổi.', 'err');
    if (this.nkFree < 0) return msg('Nhật ký đã đầy 100 dòng.', 'err');
    const row = 5 + this.nkFree;
    try {
      await write([[SH.NK, `B${row}:H${row}`, [[nowSerial(), S.user, $('nkD').value, $('nkE').value, $('nkF').value, $('nkG').value, $('nkH').value]]]]);
      ['nkD', 'nkE', 'nkF', 'nkG', 'nkH'].forEach(id => $(id).value = '');
      await this.load(true); msg('Đã ghi nhật ký dòng ' + row, 'ok');
    } catch (e) { fail(e); }
  }
});
