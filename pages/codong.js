/* Cổ đông – 02_CO_DONG: tra cứu, sửa, nhập danh sách bằng cách dán từ Excel
   Cột bổ sung (v1.8): J Số ĐKSH · K Số điện thoại · L Địa chỉ · M Lưu ký ("x" = đã lưu ký) */
const CD_EXT_HEAD = ['Số ĐKSH (CCCD / ID / Passport)', 'Số điện thoại', 'Địa chỉ', 'Lưu ký (x)'];
const lkVal = v => /^(x|1|v|✓|✔|có|co|true|yes|đã|da|đã lưu ký|da luu ky|lk)$/i.test(String(v == null ? '' : v).trim()) ? 'x' : '';
// biểu tượng lưu ký: ô xanh "✔ LK" = đã lưu ký; ô xám viền "LK" gạch = chưa lưu ký
const lkIcon = on => on ? '<span class="lki on" title="Đã lưu ký">✔ LK</span>' : '<span class="lki" title="Chưa lưu ký">LK</span>';
const digits = s => String(s == null ? '' : s).replace(/\D/g, '');

// Thêm 4 cột J:M vào 02_CO_DONG nếu chưa có (cần sheet chưa khóa cứng)
async function cdEnsureCols() {
  if ((KHOA() && KHOA().on) || phanChot('td')) return false;
  return Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.CD), h = ws.getRange('J4:M4');
    h.load('values'); ws.protection.load('protected,options'); await ctx.sync();
    if (String(h.values[0][0]).startsWith('Số ĐKSH')) return false;
    const prot = ws.protection.protected, opts = prot ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (prot) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      h.values = [CD_EXT_HEAD];
      h.format.fill.color = '#1F4E78'; h.format.font.color = '#FFFFFF'; h.format.font.bold = true;
      h.format.wrapText = true; h.format.verticalAlignment = 'Center'; h.format.horizontalAlignment = 'Center';
      const L = R(SH.CD), d = ws.getRange(`J5:M${L}`);
      d.format.protection.locked = false;              // ô nhập – vẫn sửa được khi sheet bảo vệ
      d.format.fill.color = '#FFF2CC'; keLuoi(d);      // cùng màu ô nhập với cột B:D
      ws.getRange(`J5:K${L}`).numberFormat = Array.from({ length: L - 4 }, () => ['@', '@']);   // giữ số 0 đầu CCCD/SĐT
      ws.getRange(`M5:M${L}`).format.horizontalAlignment = 'Center';
      ws.getRange(`M5:M${L}`).dataValidation.rule = { list: { inCellDropDown: true, source: 'x' } };
      [['J', 22], ['K', 15], ['L', 42], ['M', 10]].forEach(([c, w]) => { ws.getRange(c + ':' + c).format.columnWidth = colPt(w); });
      await ctx.sync();
    } finally {
      if (prot) { ws.protection.protect(opts); await ctx.sync(); }   // luôn bảo vệ lại, kể cả khi lỗi giữa chừng
    }
    return true;
  });
}

// ---- Form xem chi tiết cổ đông (chỉ xem; dùng chung cho Danh sách cổ đông và Check-in) ----
function closeModal() { const m = $('cdModal'); if (m) m.remove(); document.removeEventListener('keydown', modalEsc); }
function modalEsc(e) { if (e.key === 'Escape') closeModal(); }
async function showCD(row, onEdit) {
  try {
    const r = await read({ c: [SH.CD, `A${row}:M${row}`], k: [SH.CI, `A${row + 1}:P${row + 1}`] });
    const v = r.c[0], k = r.k[0], lk = lkVal(v[12]);
    const kv = (a, b) => b === '' || b == null ? '' : `<div>${a}</div><div>${b}</div>`;
    const ht = k[5] ? esc(k[5]) + (k[11] ? ' → ' + esc(k[11]) : '') : '<span class="muted">Chưa check-in</span>';
    const chk = [v[5], v[7]].filter(x => x && x !== 'OK').map(chip).join(' ');
    closeModal();
    document.body.insertAdjacentHTML('beforeend', `<div id="cdModal" class="modal"><div class="box">
      <div class="mhd"><b>${esc(v[0])}. ${esc(v[2])}</b><button class="mx" id="cdMx" title="Đóng (Esc)">✕</button></div>
      <div class="kv dt">
        ${kv('Mã cổ đông', esc(v[1]))}
        ${kv('Số ĐKSH (CCCD / ID / Passport)', esc(v[9]) || '<span class="muted">—</span>')}
        ${kv('Số điện thoại', esc(v[10]) || '<span class="muted">—</span>')}
        ${kv('Địa chỉ', esc(v[11]) || '<span class="muted">—</span>')}
        ${kv('Lưu ký', lkIcon(lk) + (lk ? ' Đã lưu ký' : ' <span class="muted">Chưa lưu ký</span>'))}
        ${kv('CP có quyền biểu quyết', '<span class="cpn">' + fmtN(v[3], 0) + '</span>')}
        ${kv('CP dự họp / được đại diện', num(v[4]) > 0 ? '<span class="cpn">' + fmtN(v[4], 0) + '</span>' : '<span class="muted">0</span>')}
        ${kv('Hình thức tham dự', ht)}
        ${kv('Thứ tự tham dự', esc(v[8]))}
        ${kv('Kiểm tra dữ liệu', chk || '<span class="chip ok">OK</span>')}
        ${kv('Ghi chú', esc(v[6]))}
      </div>
      <div class="row" style="margin-top:10px">${onEdit ? '<button class="btn blue" id="cdMe">Sửa thông tin</button>' : ''}<button class="btn auto" id="cdMg">Xem trong sheet</button><button class="btn auto" id="cdMc">Đóng</button></div>
    </div></div>`);
    $('cdMx').onclick = $('cdMc').onclick = closeModal;
    $('cdModal').onclick = e => { if (e.target.id === 'cdModal') closeModal(); };
    $('cdMg').onclick = () => { closeModal(); go(SH.CD, `A${row}:M${row}`); };
    if (onEdit) $('cdMe').onclick = () => { closeModal(); onEdit(row); };
    document.addEventListener('keydown', modalEsc);
  } catch (e) { fail(e); }
}

page('codong', {
  title: 'Danh sách cổ đông',
  async mount(el) {
    el.innerHTML = `
      <div id="cdSum"></div>
      <input id="cdQ" class="search" placeholder="Tìm: tên (không dấu được) / mã CĐ / số ĐKSH / SĐT / STT…" autocomplete="off">
      <div class="seg" id="cdF"><button data-f="all" class="on">Tất cả</button><button data-f="td">Đã dự họp</button><button data-f="lk">Đã lưu ký</button><button data-f="nlk">Chưa lưu ký</button><button data-f="err">Lỗi / lưu ý</button></div>
      <div id="cdCount" class="small muted"></div>
      <div id="cdList"></div>
      <div id="cdEdit" class="card" hidden></div>
      <h3>Cập nhật ĐKSH / SĐT / địa chỉ / lưu ký theo mã cổ đông</h3>
      <div class="small muted">Dùng được cả khi đã check-in. Trong Excel chọn các cột theo đúng thứ tự <b>Mã CĐ | Số ĐKSH | SĐT | Địa chỉ | Lưu ký</b> (có thể chỉ chọn 2–4 cột đầu; cột Lưu ký ghi x / có / 1 nếu đã lưu ký) → Ctrl+C → dán vào ô dưới. Ô để trống sẽ <b>không</b> xóa thông tin cũ.</div>
      <textarea id="cdPaste2" placeholder="Dán dữ liệu ở đây…"></textarea>
      <div class="row"><button class="btn" id="cdCheck2">Kiểm tra</button><button class="btn blue" id="cdUpd2" disabled>Cập nhật thông tin</button></div>
      <div id="cdImpMsg2" class="small"></div>
      <h3>Nhập danh sách từ file chốt quyền</h3>
      <div class="small muted">Chỉ dùng khi CHƯA check-in và CHƯA nhập phiếu (thứ tự dòng 02_CO_DONG gắn với 02B_CHECKIN). Trong Excel chọn các cột <b>Mã CĐ | Tên | Số CP</b>, có thể thêm <b>| Số ĐKSH | SĐT | Địa chỉ | Lưu ký</b> (không gồm tiêu đề) → Ctrl+C → dán vào ô dưới.</div>
      <textarea id="cdPaste" placeholder="Dán dữ liệu 3–7 cột ở đây…"></textarea>
      <div class="row"><button class="btn" id="cdCheck">Kiểm tra dữ liệu dán</button><button class="btn danger" id="cdImport" disabled>Thay toàn bộ danh sách</button></div>
      <div id="cdImpMsg" class="small"></div>`;
    this.filter = 'all';
    $('cdQ').oninput = () => this.render();
    $('cdF').querySelectorAll('button').forEach(b => b.onclick = () => { this.filter = b.dataset.f; $('cdF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); });
    $('cdCheck').onclick = () => this.checkPaste();
    $('cdImport').onclick = () => this.doImport();
    $('cdCheck2').onclick = () => this.checkUpd();
    $('cdUpd2').onclick = () => this.doUpd();
    try { if (await cdEnsureCols()) msg('Đã thêm 4 cột mới vào 02_CO_DONG (J:M): Số ĐKSH, Số điện thoại, Địa chỉ, Lưu ký. Nhớ Lưu file (Ctrl+S).', 'ok'); }
    catch (e) { console.warn('cdEnsureCols', e); msg('Chưa thêm được 4 cột ĐKSH/SĐT/địa chỉ/lưu ký vào 02_CO_DONG: ' + e.message, 'warn'); }
    await capCheck();                                  // danh sách đông hơn sức chứa các sheet phiếu → tự mở rộng
    await this.load();
  },
  async load() {
    const r = await read({ d: [SH.CD, `A5:M${R(SH.CD)}`], s: [SH.CD, 'D3:F3'], ci: [SH.CI, `E6:O${R(SH.CI)}`], kp: [SH.KPH, `B6:B${R(SH.KPH)}`], kb: [SH.KPB, `B6:B${R(SH.KPB)}`] });
    this.rows = r.d.map((v, i) => ({
      row: 5 + i, stt: v[0], ma: String(v[1]), ten: v[2], cp: v[3], td: v[4], kt: v[5], gc: v[6], kt2: v[7],
      dk: String(v[9] == null ? '' : v[9]), sdt: String(v[10] == null ? '' : v[10]), dc: v[11], lk: lkVal(v[12])
    })).filter(x => x.ma || x.ten);
    this.rows.forEach(x => { x.key = norm(x.ten + ' ' + x.ma + ' ' + x.dk + ' ' + x.sdt); x.dg = digits(x.ma) + ' ' + digits(x.dk) + ' ' + digits(x.sdt); });
    // ô nhập 02B: E, G, I, J, K, M, N, O (bỏ F, H, L là công thức)
    this.hasCheckin = r.ci.some(v => [0, 2, 4, 5, 6, 8, 9, 10].some(j => v[j] != null && String(v[j]).trim() !== ''));
    this.hasBallot = r.kp.some(v => v[0] !== '') || r.kb.some(v => v[0] !== '');
    const nErr = this.rows.filter(x => String(x.kt).startsWith('LỖI') || String(x.kt2).startsWith('LỖI') || x.kt2 === 'THIẾU MÃ/TÊN').length;
    const nNote = this.rows.filter(x => x.kt2 && x.kt2 !== 'OK').length - this.rows.filter(x => String(x.kt2).startsWith('LỖI') || x.kt2 === 'THIẾU MÃ/TÊN').length;
    const nLk = this.rows.filter(x => x.lk).length, cpLk = this.rows.filter(x => x.lk).reduce((s, x) => s + num(x.cp), 0);
    // v1.17: tóm tắt gọn 1–2 dòng để dành chỗ cho bảng; bấm chip lỗi / lưu ý để lọc
    $('cdSum').innerHTML = `<div class="sumline">
      <span title="Sức chứa các sheet: ${capOf(SH.CD)} dòng"><b>${this.rows.length}</b> CĐ</span>
      <span title="Tổng CP có quyền biểu quyết"><b>${fmtN(r.s[0][0], 0)}</b> CP BQ</span>
      <span title="CP tham dự / tỷ lệ">Dự <b>${fmtN(r.s[0][1], 0)}</b> (${fmtP(r.s[0][2])})</span>
      <span title="Đã lưu ký: ${fmtN(cpLk, 0)} CP">LK <b>${nLk}</b></span>
      ${nErr ? `<a class="chip err" data-sf="err" title="Dòng có lỗi – bấm để lọc">${nErr} lỗi</a>` : ''}
      ${nNote ? `<a class="chip warn" data-sf="err" title="Dòng cần lưu ý (trùng tên, mã lạ…) – bấm để lọc">${nNote} lưu ý</a>` : ''}
      ${!nErr && !nNote ? '<span class="chip ok">Không lỗi</span>' : ''}</div>`;
    $('cdSum').querySelectorAll('[data-sf]').forEach(a => a.onclick = () => $('cdF').querySelector(`[data-f="${a.dataset.sf}"]`).click());
    this.render();
  },
  match(q) {
    const n = norm(q); if (!n) return this.rows;
    if (/^\d{1,4}$/.test(n)) {             // số ngắn: ưu tiên STT, kèm các dòng có ĐKSH/SĐT chứa dãy số đó
      const a = this.rows.filter(x => String(x.stt) === n);
      return a.concat(this.rows.filter(x => String(x.stt) !== n && n.length >= 3 && x.dg.includes(n)));
    }
    const dq = digits(n);
    if (dq.length >= 5 && dq.length === n.replace(/[\s.\-]/g, '').length) return this.rows.filter(x => x.dg.includes(dq));
    return this.rows.filter(x => x.key.includes(n));
  },
  render() {
    let L = this.match($('cdQ').value);
    if (this.filter === 'td') L = L.filter(x => num(x.td) > 0);
    if (this.filter === 'lk') L = L.filter(x => x.lk);
    if (this.filter === 'nlk') L = L.filter(x => !x.lk);
    if (this.filter === 'err') L = L.filter(x => String(x.kt).startsWith('LỖI') || (x.kt2 && x.kt2 !== 'OK'));
    $('cdCount').textContent = `${L.length} / ${this.rows.length} cổ đông – bấm tiêu đề cột để sắp xếp, bấm vào dòng để xem chi tiết`;
    // bảng gọn: chỉ thông tin cần khi đại hội (ĐKSH, số CP, đã dự họp); chi tiết xem trong form riêng
    sortTable($('cdList'), {
      id: 'codong', rows: L, key: x => x.row, def: ['stt', 1], rowCls: x => num(x.td) > 0 ? 'ok' : '',
      onRow: x => showCD(x.row, r => this.edit(r)),
      cols: [
        { k: 'stt', label: 'STT', n: true },
        { k: 'ten', label: 'Tên cổ đông', sv: x => tenKey(x.ten), html: x => esc(x.ten) + ' ' + lkIcon(x.lk) + (String(x.kt).startsWith('LỖI') ? ' ' + chip(x.kt) : '') },
        { k: 'dk', label: 'ĐKSH', html: x => x.dk ? `<small>${esc(x.dk)}</small>` : '<span class="muted">—</span>' },
        { k: 'cp', label: 'CP', n: true, html: x => `<span class="cpn">${fmtN(x.cp, 0)}</span>` },
        { k: 'td', label: 'Dự họp', n: true, sv: x => num(x.td), html: x => num(x.td) > 0 ? '<span class="cis">✔</span>' : '' }
      ]
    });
  },
  async setLk(row, on, box) {
    if (!requireUser() || !requireUnlocked()) { box.checked = !on; return; }
    const x = this.rows.find(r => r.row === row);
    try {
      await write([[SH.CD, `M${row}`, [[on ? 'x' : '']]]]);
      x.lk = on ? 'x' : '';
      await logNK(`02_CO_DONG!M${row}`, `${on ? 'Đánh dấu' : 'Bỏ'} lưu ký: ${x.ma} – ${x.ten}`, '');
      msg(`${x.ten}: ${on ? 'đã lưu ký ✔' : 'chưa lưu ký'}`, 'ok');
    } catch (e) { box.checked = !on; fail(e); }
  },
  edit(row) {
    const x = this.rows.find(r => r.row === row); if (!x) return;
    const e = $('cdEdit'); e.hidden = false;
    e.innerHTML = `<b>Sửa dòng ${row} (STT ${esc(x.stt)})</b>
      ${this.hasCheckin || this.hasBallot ? '<div class="banner warn small">Đã có check-in/phiếu: chỉ sửa mã/CP khi chắc chắn (sai mã/CP sẽ làm lệch kết quả). ĐKSH, SĐT, địa chỉ, lưu ký sửa thoải mái.</div>' : ''}
      <div class="field"><label>Mã cổ đông</label><input id="ceMa" value="${esc(x.ma)}"></div>
      <div class="field"><label>Tên cổ đông / người đại diện</label><input id="ceTen" value="${esc(x.ten)}"></div>
      <div class="field"><label>CP có quyền biểu quyết</label><input id="ceCp" type="number" min="0" step="1" value="${esc(x.cp)}"></div>
      <div class="field"><label>Số ĐKSH (CCCD / ID / Passport)</label><input id="ceDk" value="${esc(x.dk)}"></div>
      <div class="field"><label>Số điện thoại</label><input id="ceSdt" inputmode="tel" value="${esc(x.sdt)}"></div>
      <div class="field"><label>Lưu ký</label><label class="chk"><input type="checkbox" id="ceLk" ${x.lk ? 'checked' : ''}> Đã lưu ký chứng khoán</label></div>
      <div class="field"><label>Địa chỉ</label><input id="ceDc" value="${esc(x.dc)}"></div>
      <div class="field"><label>Ghi chú</label><input id="ceGc" value="${esc(x.gc)}"></div>
      <div class="row"><button class="btn primary" id="ceSave">Lưu</button><button class="btn auto" id="ceGo">Xem trong sheet</button><button class="btn auto" id="ceX">Đóng</button></div>`;
    $('ceX').onclick = () => { e.hidden = true; };
    $('ceGo').onclick = () => go(SH.CD, `A${row}:M${row}`);
    $('ceSave').onclick = async () => {
      if (!requireUser() || !requireUnlocked()) return;
      const ma = $('ceMa').value.trim(), ten = $('ceTen').value.trim(), cp = $('ceCp').value === '' ? '' : Number($('ceCp').value);
      const dk = $('ceDk').value.trim(), sdt = $('ceSdt').value.trim(), dc = $('ceDc').value.trim(), lk = $('ceLk').checked ? 'x' : '', gc = $('ceGc').value;
      if (!ma || !ten) return msg('Nhập đủ mã và tên.', 'err');
      if (cp !== '' && (!Number.isInteger(cp) || cp < 0)) return msg('Số CP phải là số nguyên ≥ 0', 'err');
      if (this.rows.some(r => r.row !== row && r.ma === ma)) return msg('Mã cổ đông bị trùng với dòng khác.', 'err');
      const dup = dk && this.rows.find(r => r.row !== row && r.dk && digits(r.dk) === digits(dk) && r.dk.toUpperCase() === dk.toUpperCase());
      try {
        await write([[SH.CD, `B${row}:D${row}`, [[ma, ten, cp]]], [SH.CD, `G${row}`, [[gc]]], [SH.CD, `J${row}:M${row}`, [[dk, sdt, dc, lk]]]]);
        const doi = nkDoi([['Mã', x.ma, ma], ['Tên', x.ten, ten], ['CP', x.cp, cp], ['ĐKSH', x.dk, dk, 'kin'], ['SĐT', x.sdt, sdt, 'kin'], ['Địa chỉ', x.dc, dc, 'kin'], ['Lưu ký', x.lk, lk], ['Ghi chú', x.gc, gc]]);
        if (doi) await logNK(`02_CO_DONG dòng ${row}`, `Sửa cổ đông ${x.ma} – ${x.ten}. ${doi}`);
        e.hidden = true; await this.load();
        msg('Đã lưu cổ đông dòng ' + row + (dup ? `\nLưu ý: số ĐKSH trùng với ${dup.stt}. ${dup.ten}` : ''), dup ? 'warn' : 'ok');
      } catch (err) { fail(err); }
    };
    e.scrollIntoView({ behavior: 'smooth' });
  },
  // ---- dán cập nhật thông tin bổ sung theo mã ----
  parseUpd() {
    const lines = $('cdPaste2').value.split(/\r?\n/).filter(l => l.trim());
    const byMa = new Map(this.rows.map(x => [x.ma, x])), out = [], errs = [];
    lines.forEach((l, i) => {
      const c = l.split('\t').map(s => s.trim()); const ma = c[0];
      if (c.length < 2) { errs.push(`Dòng ${i + 1}: cần ít nhất 2 cột (Mã CĐ | Số ĐKSH…)`); return; }
      const x = byMa.get(ma); if (!x) { errs.push(`Dòng ${i + 1}: không có mã ${ma} trong 02_CO_DONG`); return; }
      out.push({ x, dk: c[1] || '', sdt: c[2] || '', dc: c[3] || '', lk: c.length > 4 ? lkVal(c[4]) : null });
    });
    return { out, errs };
  },
  checkUpd() {
    const { out, errs } = this.parseUpd();
    $('cdImpMsg2').innerHTML = (out.length ? `<div class="ok pad">${out.length} cổ đông khớp mã sẽ được cập nhật.</div>` : '') +
      (errs.length ? `<div class="warn pad">${errs.length} dòng bỏ qua:<br>${errs.slice(0, 8).map(esc).join('<br>')}${errs.length > 8 ? '<br>…' : ''}</div>` : '');
    $('cdUpd2').disabled = !out.length;
  },
  async doUpd() {
    if (!requireUser() || !requireUnlocked()) return;
    const { out } = this.parseUpd(); if (!out.length) return;
    // ghi cả khối J:M một lần (giữ giá trị cũ ở ô không có dữ liệu mới)
    const addr = `J5:M${R(SH.CD)}`, cur = (await read({ e: [SH.CD, addr] })).e;
    out.forEach(u => {
      const v = cur[u.x.row - 5];
      if (u.dk) v[0] = u.dk; if (u.sdt) v[1] = u.sdt; if (u.dc) v[2] = u.dc; if (u.lk != null) v[3] = u.lk;
    });
    try {
      await write([[SH.CD, addr, cur]]);
      await logNK('02_CO_DONG!J:M', `Cập nhật ĐKSH/SĐT/địa chỉ/lưu ký cho ${out.length} cổ đông qua add-in`, '');
      $('cdPaste2').value = ''; $('cdUpd2').disabled = true; $('cdImpMsg2').innerHTML = '';
      await this.load(); msg(`Đã cập nhật thông tin cho ${out.length} cổ đông.`, 'ok');
    } catch (e) { fail(e); }
  },
  // ---- nhập toàn bộ danh sách ----
  parsePaste() {
    const lines = $('cdPaste').value.split(/\r?\n/).map(l => l.replace(/\s+$/, '')).filter(l => l.trim());
    const out = [], errs = [], seen = new Set();
    lines.forEach((l, i) => {
      const c = l.split('\t'); if (c.length < 3) { errs.push(`Dòng ${i + 1}: cần ít nhất 3 cột (cách nhau bằng Tab)`); return; }
      const ma = c[0].trim(), ten = c[1].trim(), cpS = c[2].replace(/[.,\s]/g, '');
      if (!ma || !ten) errs.push(`Dòng ${i + 1}: thiếu mã/tên`);
      if (!/^\d+$/.test(cpS)) errs.push(`Dòng ${i + 1}: số CP "${c[2]}" không hợp lệ`);
      if (seen.has(ma)) errs.push(`Dòng ${i + 1}: trùng mã ${ma}`); seen.add(ma);
      out.push([ma, ten, Number(cpS), (c[3] || '').trim(), (c[4] || '').trim(), (c[5] || '').trim(), lkVal(c[6])]);
    });
    return { out, errs };
  },
  checkPaste() {
    const { out, errs } = this.parsePaste();
    const tot = out.reduce((s, r) => s + r[2], 0), nEx = out.filter(r => r[3] || r[4] || r[5] || r[6]).length;
    const block = this.hasCheckin || this.hasBallot;
    $('cdImpMsg').innerHTML = (errs.length ? `<div class="err pad">${errs.slice(0, 10).map(esc).join('<br>')}${errs.length > 10 ? '<br>…' : ''}</div>` :
      `<div class="ok pad">${out.length} cổ đông · tổng ${fmtN(tot, 0)} CP${nEx ? ` · ${nEx} dòng có ĐKSH/SĐT/địa chỉ/lưu ký` : ''}${out.length > capOf(SH.CD) || capShort(out.length).length ? `<br>File hiện chứa ${capOf(SH.CD)} dòng – khi nhập, add-in sẽ tự mở rộng các sheet lên ${capTarget(out.length)} dòng.` : ''}</div>`) +
      (block ? '<div class="err pad">Không thể thay danh sách: đã có dữ liệu check-in hoặc phiếu bầu. Muốn bổ sung ĐKSH/SĐT/địa chỉ/lưu ký thì dùng mục "Cập nhật … theo mã cổ đông" ở trên.</div>' : '');
    $('cdImport').disabled = !!errs.length || !out.length || block;
  },
  async doImport() {
    if (!requireUser() || !requireUnlocked()) return;
    if (!confirm2($('cdImport'), 'Bấm lại để THAY TOÀN BỘ danh sách')) return;
    const { out, errs } = this.parsePaste(); if (errs.length || !out.length) return;
    try {
      if (capShort(out.length).length) { msg(`Đang mở rộng các sheet cho ${out.length} cổ đông…`, 'info'); await ensureCap(out.length); }
      const L = R(SH.CD), n = L - 4;
      const data = [], ext = []; for (let i = 0; i < n; i++) { const o = out[i] || ['', '', '', '', '', '', '']; data.push(o.slice(0, 3)); ext.push(o.slice(3, 7)); }
      const notes = data.map(() => ['']);
      await write([[SH.CD, `B5:D${L}`, data], [SH.CD, `G5:G${L}`, notes], [SH.CD, `J5:M${L}`, ext]]);
      await loadCap(true);
      await logNK('02_CO_DONG', `Nhập danh sách ${out.length} cổ đông qua add-in`, 'Dữ liệu chốt quyền');
      $('cdPaste').value = ''; $('cdImport').disabled = true; $('cdImpMsg').innerHTML = '';
      await this.load(); msg(`Đã nhập ${out.length} cổ đông. Kiểm tra lại 01_THONG_TIN B6/B7 (CP phát hành/quỹ).`, 'ok');
    } catch (e) { fail(e); }
  }
});
