/* Cổ đông – 02_CO_DONG: tra cứu, sửa, nhập danh sách bằng cách dán từ Excel */
page('codong', {
  title: 'Danh sách cổ đông',
  async mount(el) {
    el.innerHTML = `
      <div id="cdSum" class="card"></div>
      <input id="cdQ" class="search" placeholder="Tìm: tên (không dấu được) / mã / STT…" autocomplete="off">
      <div class="seg" id="cdF"><button data-f="all" class="on">Tất cả</button><button data-f="td">Đã dự họp</button><button data-f="err">Lỗi / lưu ý</button></div>
      <div id="cdList"></div>
      <div id="cdEdit" class="card" hidden></div>
      <h3>Nhập danh sách từ file chốt quyền</h3>
      <div class="small muted">Chỉ dùng khi CHƯA check-in và CHƯA nhập phiếu (thứ tự dòng 02_CO_DONG gắn với 02B_CHECKIN). Trong Excel chọn 3 cột <b>Mã CĐ | Tên | Số CP</b> (không gồm tiêu đề) → Ctrl+C → dán vào ô dưới.</div>
      <textarea id="cdPaste" placeholder="Dán dữ liệu 3 cột ở đây…"></textarea>
      <div class="row"><button class="btn" id="cdCheck">Kiểm tra dữ liệu dán</button><button class="btn danger" id="cdImport" disabled>Thay toàn bộ danh sách</button></div>
      <div id="cdImpMsg" class="small"></div>`;
    this.filter = 'all';
    $('cdQ').oninput = () => this.render();
    $('cdF').querySelectorAll('button').forEach(b => b.onclick = () => { this.filter = b.dataset.f; $('cdF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); });
    $('cdCheck').onclick = () => this.checkPaste();
    $('cdImport').onclick = () => this.doImport();
    await this.load();
  },
  async load() {
    const r = await read({ d: [SH.CD, 'A5:I619'], s: [SH.CD, 'D3:F3'], ci: [SH.CI, 'E6:O620'], kp: [SH.KPH, 'B6:B305'], kb: [SH.KPB, 'B6:B305'] });
    this.rows = r.d.map((v, i) => ({ row: 5 + i, stt: v[0], ma: String(v[1]), ten: v[2], cp: v[3], td: v[4], kt: v[5], gc: v[6], kt2: v[7] })).filter(x => x.ma || x.ten);
    // ô nhập 02B: E, G, I, J, K, M, N, O (bỏ F, H, L là công thức)
    this.hasCheckin = r.ci.some(v => [0, 2, 4, 5, 6, 8, 9, 10].some(j => v[j] != null && String(v[j]).trim() !== ''));
    this.hasBallot = r.kp.some(v => v[0] !== '') || r.kb.some(v => v[0] !== '');
    const nErr = this.rows.filter(x => String(x.kt).startsWith('LỖI') || String(x.kt2).startsWith('LỖI') || x.kt2 === 'THIẾU MÃ/TÊN').length;
    const nNote = this.rows.filter(x => x.kt2 && x.kt2 !== 'OK').length - this.rows.filter(x => String(x.kt2).startsWith('LỖI') || x.kt2 === 'THIẾU MÃ/TÊN').length;
    $('cdSum').innerHTML = `<div class="kv"><div>Số cổ đông</div><div>${this.rows.length} / 615</div>
      <div>Tổng CP có quyền BQ</div><div>${fmtN(r.s[0][0], 0)}</div><div>CP tham dự</div><div>${fmtN(r.s[0][1], 0)} (${fmtP(r.s[0][2])})</div>
      <div>Dòng có lỗi</div><div>${nErr ? `<span class="chip err">${nErr}</span>` : '<span class="chip ok">0</span>'}</div>
      <div>Dòng cần lưu ý (trùng tên, mã lạ…)</div><div>${nNote ? `<span class="chip warn">${nNote}</span>` : '<span class="chip ok">0</span>'}</div></div>`;
    this.render();
  },
  render() {
    const q = norm($('cdQ').value);
    let L = this.rows;
    if (this.filter === 'td') L = L.filter(x => num(x.td) > 0);
    if (this.filter === 'err') L = L.filter(x => String(x.kt).startsWith('LỖI') || (x.kt2 && x.kt2 !== 'OK'));
    if (q) L = /^\d{1,4}$/.test(q) ? L.filter(x => String(x.stt) === q) : L.filter(x => norm(x.ten + ' ' + x.ma).includes(q));
    const show = L.slice(0, 50);
    $('cdList').innerHTML = (show.map(x => `<div class="item ${num(x.td) > 0 ? 'done' : ''}" data-r="${x.row}">${esc(x.stt)}. ${esc(x.ten)}
      <small>${esc(x.ma)} · ${fmtN(x.cp, 0)} CP${num(x.td) > 0 ? ' · dự họp ' + fmtN(x.td, 0) : ''} ${x.kt && x.kt !== 'OK' ? chip(x.kt) : ''} ${x.kt2 && x.kt2 !== 'OK' ? chip(x.kt2) : ''}</small></div>`).join('')
      || '<i class="muted">Không có dòng nào</i>') + (L.length > 50 ? `<div class="small muted pad">… còn ${L.length - 50} dòng – gõ thêm để lọc</div>` : '');
    $('cdList').querySelectorAll('.item').forEach(d => d.onclick = () => this.edit(+d.dataset.r));
  },
  edit(row) {
    const x = this.rows.find(r => r.row === row); if (!x) return;
    const e = $('cdEdit'); e.hidden = false;
    e.innerHTML = `<b>Sửa dòng ${row} (STT ${esc(x.stt)})</b>
      ${this.hasCheckin || this.hasBallot ? '<div class="banner warn small">Đã có check-in/phiếu: chỉ sửa khi chắc chắn (sai mã/CP sẽ làm lệch kết quả).</div>' : ''}
      <div class="field"><label>Mã cổ đông</label><input id="ceMa" value="${esc(x.ma)}"></div>
      <div class="field"><label>Tên cổ đông / người đại diện</label><input id="ceTen" value="${esc(x.ten)}"></div>
      <div class="field"><label>CP có quyền biểu quyết</label><input id="ceCp" type="number" min="0" step="1" value="${esc(x.cp)}"></div>
      <div class="field"><label>Ghi chú</label><input id="ceGc" value="${esc(x.gc)}"></div>
      <div class="row"><button class="btn primary" id="ceSave">Lưu</button><button class="btn auto" id="ceGo">Xem trong sheet</button><button class="btn auto" id="ceX">Đóng</button></div>`;
    $('ceX').onclick = () => { e.hidden = true; };
    $('ceGo').onclick = () => go(SH.CD, `A${row}:H${row}`);
    $('ceSave').onclick = async () => {
      if (!requireUser() || !requireUnlocked()) return;
      const ma = $('ceMa').value.trim(), ten = $('ceTen').value.trim(), cp = $('ceCp').value === '' ? '' : Number($('ceCp').value);
      if (!ma || !ten) return msg('Nhập đủ mã và tên.', 'err');
      if (cp !== '' && (!Number.isInteger(cp) || cp < 0)) return msg('Số CP phải là số nguyên ≥ 0', 'err');
      if (this.rows.some(r => r.row !== row && r.ma === ma)) return msg('Mã cổ đông bị trùng với dòng khác.', 'err');
      try {
        await write([[SH.CD, `B${row}:D${row}`, [[ma, ten, cp]]], [SH.CD, `G${row}`, [[$('ceGc').value]]]]);
        if (ma !== x.ma || cp !== x.cp) await logNK(`02_CO_DONG dòng ${row}`, `Sửa CĐ ${x.ma} → ${ma}; CP ${x.cp} → ${cp}`, '');
        e.hidden = true; await this.load(); msg('Đã lưu cổ đông dòng ' + row, 'ok');
      } catch (err) { fail(err); }
    };
    e.scrollIntoView({ behavior: 'smooth' });
  },
  parsePaste() {
    const lines = $('cdPaste').value.split(/\r?\n/).map(l => l.replace(/\s+$/, '')).filter(l => l.trim());
    const out = [], errs = [], seen = new Set();
    lines.forEach((l, i) => {
      const c = l.split('\t'); if (c.length < 3) { errs.push(`Dòng ${i + 1}: cần 3 cột (cách nhau bằng Tab)`); return; }
      const ma = c[0].trim(), ten = c[1].trim(), cpS = c[2].replace(/[.,\s]/g, '');
      if (!ma || !ten) errs.push(`Dòng ${i + 1}: thiếu mã/tên`);
      if (!/^\d+$/.test(cpS)) errs.push(`Dòng ${i + 1}: số CP "${c[2]}" không hợp lệ`);
      if (seen.has(ma)) errs.push(`Dòng ${i + 1}: trùng mã ${ma}`); seen.add(ma);
      out.push([ma, ten, Number(cpS)]);
    });
    if (out.length > 615) errs.push(`Có ${out.length} dòng – tối đa 615`);
    return { out, errs };
  },
  checkPaste() {
    const { out, errs } = this.parsePaste();
    const tot = out.reduce((s, r) => s + r[2], 0);
    const block = this.hasCheckin || this.hasBallot;
    $('cdImpMsg').innerHTML = (errs.length ? `<div class="err pad">${errs.slice(0, 10).map(esc).join('<br>')}${errs.length > 10 ? '<br>…' : ''}</div>` :
      `<div class="ok pad">${out.length} cổ đông · tổng ${fmtN(tot, 0)} CP</div>`) +
      (block ? '<div class="err pad">Không thể thay danh sách: đã có dữ liệu check-in hoặc phiếu bầu.</div>' : '');
    $('cdImport').disabled = !!errs.length || !out.length || block;
  },
  async doImport() {
    if (!requireUser() || !requireUnlocked()) return;
    if (!confirm2($('cdImport'), 'Bấm lại để THAY TOÀN BỘ danh sách')) return;
    const { out, errs } = this.parsePaste(); if (errs.length || !out.length) return;
    const data = []; for (let i = 0; i < 615; i++) data.push(out[i] || ['', '', '']);
    const notes = data.map(() => ['']);
    try {
      await write([[SH.CD, 'B5:D619', data], [SH.CD, 'G5:G619', notes]]);
      await logNK('02_CO_DONG', `Nhập danh sách ${out.length} cổ đông qua add-in`, 'Dữ liệu chốt quyền');
      $('cdPaste').value = ''; $('cdImport').disabled = true; $('cdImpMsg').innerHTML = '';
      await this.load(); msg(`Đã nhập ${out.length} cổ đông. Kiểm tra lại 01_THONG_TIN B6/B7 (CP phát hành/quỹ).`, 'ok');
    } catch (e) { fail(e); }
  }
});
