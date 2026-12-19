/* Check-in – 02B_CHECKIN (giữ nguyên logic khung check-in trong sheet 98B) */
const HT1 = 'Trực tiếp', HT2 = 'Ủy quyền – CĐ trong danh sách', HT3 = 'Ủy quyền – người ngoài danh sách';
page('checkin', {
  title: 'Check-in đại hội',
  async mount(el) {
    el.innerHTML = `
      <div id="ciSum" class="card info">Đang tải…</div>
      <input id="ciQ" class="search" placeholder="Tìm cổ đông: tên (không dấu được) / mã / số ĐKSH / SĐT / STT…" autocomplete="off">
      <div id="ciCard" class="card" hidden>
        <div id="ciInfo"></div>
        <div class="seg" id="ciT"><button data-t="1">1 · Trực tiếp</button><button data-t="2">2 · UQ cho CĐ</button><button data-t="3">3 · UQ người ngoài</button></div>
        <div id="ciF2" hidden><input id="ciRq2" placeholder="CĐ nhận UQ: tên / mã CĐ / STT…" autocomplete="off"><div id="ciRl2"></div></div>
        <div id="ciF3" hidden>
          <input id="ciRq3" placeholder="Tìm người ngoài đã nhập: tên / CCCD… (hoặc nhập mới bên dưới)" autocomplete="off"><div id="ciRl3"></div>
          <input id="ciNm" placeholder="Họ tên người nhận UQ (ngoài danh sách)" style="margin-top:4px">
          <input id="ciId" placeholder="CCCD / Hộ chiếu" style="margin-top:4px">
        </div>
        <div id="ciSel" class="pad gray" style="margin:6px 0"></div>
        <label id="ciGqL" hidden><input type="checkbox" id="ciGq" checked> Đã nhận giấy ủy quyền</label>
        <div class="field" id="ciCpF" hidden><label>CP ủy quyền (chỉ nhập nếu ủy quyền một phần)</label><input id="ciCp" type="number" min="1" step="1"></div>
        <div class="row" style="margin-top:6px"><button id="ciSave" class="btn primary">LƯU CHECK-IN</button><button id="ciUndo" class="btn danger auto">Hủy check-in</button><button id="ciClose" class="btn auto">Đóng</button></div>
      </div>
      <div class="seg" id="ciF"><button data-f="all" class="on">Tất cả</button><button data-f="chua">Chưa check-in</button><button data-f="da">Đã check-in</button><button data-f="err">Lỗi / cảnh báo</button></div>
      <div id="ciList"></div>`;
    this.cur = null; this.type = null; this.rcd = null;
    $('ciQ').oninput = () => this.renderList();
    this.f = 'all';
    $('ciF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('ciF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.renderList(); });
    $('ciQ').onkeydown = e => { if (e.key === 'Enter') { const L = this.filtered(); if (L.length === 1) this.pick(L[0].row); } };
    $('ciRq2').oninput = () => this.renderCD();
    $('ciRq3').oninput = () => this.renderNg();
    $('ciNm').oninput = $('ciId').oninput = () => this.showSel();
    $('ciT').querySelectorAll('button').forEach(b => b.onclick = () => this.setType(b.dataset.t));
    $('ciSave').onclick = () => this.save();
    $('ciUndo').onclick = () => this.undo();
    $('ciClose').onclick = () => this.resetForm();
    await capCheck();
    await this.load();
    setTimeout(() => $('ciQ').focus(), 0);
  },
  async load() {
    const r = await read({ d: [SH.CI, `A6:P${R(SH.CI)}`], x: [SH.CD, `J5:M${R(SH.CD)}`], b: [SH.BC, 'B20:D20'], k: [SH.BC, 'C30'] });
    this.data = r.d.map((v, i) => ({
      row: 6 + i, stt: v[0], ma: String(v[1]), ten: v[2], cp: v[3], e: v[4], ht: v[5], g: v[6], cpTD: v[7],
      rc: String(v[8]), nmN: v[9], idN: String(v[10]), nhan: v[11], gq: v[12], t: v[13], kt: v[15],
      dk: String(r.x[i] ? r.x[i][0] : ''), sdt: String(r.x[i] ? r.x[i][1] : ''), dc: r.x[i] ? r.x[i][2] : '', lk: r.x[i] && String(r.x[i][3]).trim() ? 'x' : ''
    })).filter(x => x.ma);
    this.data.forEach(x => { x.key = norm(x.ten + ' ' + x.ma + ' ' + x.dk + ' ' + x.sdt); x.dg = [x.ma, x.dk, x.sdt].map(s => s.replace(/\D/g, '')).join(' '); });
    const m = {};
    this.data.filter(x => x.ht === HT3 && x.nmN).forEach(x => {
      const key = norm(x.idN || x.nmN);
      (m[key] = m[key] || { name: x.nmN, id: x.idN, n: 0, cp: 0 }).n++;
      m[key].cp += num(x.cpTD);
    });
    this.outs = Object.values(m);
    const [n, cp, tl] = r.b[0];
    const nErr = this.data.filter(x => String(x.kt).startsWith('LỖI')).length, nW = this.data.filter(x => String(x.kt).startsWith('CẢNH')).length;
    $('ciSum').innerHTML = `<b>${esc(n)}</b> CĐ · <b>${fmtN(cp, 0)}</b> CP · <b>${fmtP(tl)}</b><br>${esc(r.k[0][0])}` +
      (nErr || nW ? `<br>${nErr ? `<span class="chip err">${nErr} lỗi</span> ` : ''}${nW ? `<span class="chip warn">${nW} cảnh báo</span>` : ''}` : '');
    this.renderList();
    if (this.cur) this.pick(this.cur.row, true);
  },
  findCD(q, excludeRow) {
    const n = norm(q); if (!n) return [];
    if (/^\d{1,4}$/.test(n)) return this.data.filter(x => String(x.stt) === n && x.row !== excludeRow);
    const dq = n.replace(/[\s.\-]/g, '');
    if (/^\d{5,}$/.test(dq)) return this.data.filter(x => x.dg.includes(dq) && x.row !== excludeRow).slice(0, 8);
    return this.data.filter(x => x.row !== excludeRow && x.key.includes(n)).slice(0, 8);
  },
  // danh sách theo bộ lọc + ô tìm (không giới hạn 8 dòng như findCD)
  filtered() {
    let L = this.data || [];
    if (this.f === 'chua') L = L.filter(x => !(num(x.cpTD) > 0));
    if (this.f === 'da') L = L.filter(x => num(x.cpTD) > 0);
    if (this.f === 'err') L = L.filter(x => /^(LỖI|CẢNH)/.test(String(x.kt)));
    const n = norm($('ciQ').value);
    if (!n) return L;
    if (/^\d{1,4}$/.test(n)) return L.filter(x => String(x.stt).startsWith(n));
    const dq = n.replace(/[\s.\-]/g, '');
    if (/^\d{5,}$/.test(dq)) return L.filter(x => x.dg.includes(dq));
    return L.filter(x => x.key.includes(n));
  },
  renderList() {
    sortTable($('ciList'), {
      id: 'checkin', rows: this.filtered(), key: x => x.row, def: ['stt', 1], rowCls: x => num(x.cpTD) > 0 ? 'ok' : '',
      onRow: x => { this.pick(x.row); $('ciCard').scrollIntoView({ block: 'start' }); },
      cols: [
        { k: 'stt', label: 'STT', n: true },
        { k: 'ten', label: 'Tên cổ đông', sv: x => tenKey(x.ten), html: x => esc(x.ten) + ' ' + lkIcon(x.lk) },
        { k: 'dk', label: 'ĐKSH', html: x => `<small>${esc(x.dk)}</small>` },
        { k: 'cp', label: 'CP', n: true, html: x => `<span class="cpn">${fmtN(x.cp, 0)}</span>` },
        { k: 'ht', label: 'Check-in', sv: x => x.ht || '~', html: x => (num(x.cpTD) > 0 ? '✔ ' + esc(x.ht) + (x.ht !== HT1 && x.nhan ? ' → ' + esc(x.nhan) : '') : '<span class="muted small">chưa</span>') + (/^(LỖI|CẢNH)/.test(String(x.kt)) ? ' ' + chip(x.kt) : '') }
      ]
    });
  },
  pick(row, keep) {
    const cur = this.cur = this.data.find(x => x.row === row); if (!cur) return;
    $('ciCard').hidden = false;
    $('ciInfo').innerHTML = `<b>${esc(cur.stt)}. ${esc(cur.ten)}</b> <a class="lnk" id="ciDet">Xem chi tiết</a><br>ĐKSH ${cur.dk ? esc(cur.dk) : '—'} · <span class="cpn">${fmtN(cur.cp, 0)}</span> CP ${lkIcon(cur.lk)}<br>
      Trạng thái: ${esc(cur.ht || 'chưa check-in')} ${cur.nhan ? '→ ' + esc(cur.nhan) : ''}<br>${cur.kt ? chip(cur.kt) : ''}`;
    $('ciDet').onclick = () => showCD(cur.row - 1);          // 02B dòng r ↔ 02_CO_DONG dòng r-1
    if (keep) return;
    this.rcd = null; $('ciNm').value = ''; $('ciId').value = ''; $('ciCp').value = cur.g === '' ? '' : cur.g;
    if (cur.ht === HT2) {
      const t = this.data.find(x => x.ma === cur.rc || String(x.stt) === cur.rc);
      if (t) this.rcd = { ma: t.ma, label: `${t.stt}. ${t.ten}` };
      this.setType(2);
    } else if (cur.ht === HT3) { $('ciNm').value = cur.nmN; $('ciId').value = cur.idN; this.setType(3); }
    else this.setType(cur.ht === HT1 ? 1 : null);
    msg('');
  },
  setType(t) {
    this.type = t ? +t : null; const type = this.type;
    $('ciT').querySelectorAll('button').forEach(b => b.classList.toggle('on', +b.dataset.t === type));
    $('ciF2').hidden = type !== 2; $('ciF3').hidden = type !== 3; $('ciGqL').hidden = !(type >= 2); $('ciCpF').hidden = !(type >= 2);
    $('ciRl2').innerHTML = ''; $('ciRl3').innerHTML = ''; $('ciRq2').value = ''; $('ciRq3').value = '';
    if (type === 2) setTimeout(() => $('ciRq2').focus(), 0);
    if (type === 3) setTimeout(() => ($('ciNm').value ? $('ciId') : $('ciRq3')).focus(), 0);
    this.showSel();
  },
  renderCD() {
    const q = $('ciRq2').value;
    $('ciRl2').innerHTML = !q.trim() ? '' : this.findCD(q, this.cur && this.cur.row).slice(0, 6).map(x =>
      `<div class="item" data-ma="${esc(x.ma)}"><span class="tag cd">CĐ</span>${esc(x.stt)}. ${esc(x.ten)}
       <small>${esc(x.ma)} ${num(x.cpTD) > 0 ? '✔ đã check-in' : '⚠ chưa check-in'}</small></div>`).join('') || '<i class="muted">Không tìm thấy</i>';
    $('ciRl2').querySelectorAll('.item').forEach(el => el.onclick = () => {
      const t = this.data.find(x => x.ma === el.dataset.ma);
      this.rcd = { ma: t.ma, label: `${t.stt}. ${t.ten}` };
      $('ciRq2').value = ''; $('ciRl2').innerHTML = ''; this.showSel();
    });
  },
  renderNg() {
    const n = norm($('ciRq3').value);
    $('ciRl3').innerHTML = !n ? '' : this.outs.filter(o => norm(o.name + ' ' + o.id).includes(n)).slice(0, 6).map(o =>
      `<div class="item" data-name="${esc(o.name)}" data-id="${esc(o.id)}"><span class="tag ng">Ngoài DS</span>${esc(o.name)}
       <small>CCCD ${esc(o.id || '—')} · đang nhận ${o.n} UQ (${fmtN(o.cp, 0)} CP)</small></div>`).join('') || '<i class="muted">Chưa có người này – nhập mới bên dưới</i>';
    $('ciRl3').querySelectorAll('.item').forEach(el => el.onclick = () => {
      $('ciNm').value = el.dataset.name; $('ciId').value = el.dataset.id;
      $('ciRq3').value = ''; $('ciRl3').innerHTML = ''; this.showSel();
    });
  },
  showSel() {
    const t = this.type;
    $('ciSel').innerHTML = t === 2 ? (this.rcd ? `Người nhận: <b>${esc(this.rcd.label)}</b> <span class="tag cd">CĐ</span>` : '<i>Chưa chọn cổ đông nhận ủy quyền</i>')
      : t === 3 ? ($('ciNm').value ? `Người nhận: <b>${esc($('ciNm').value)}</b> ${$('ciId').value ? '– ' + esc($('ciId').value) : ''} <span class="tag ng">Ngoài DS</span>` : '<i>Nhập họ tên + CCCD người nhận</i>')
      : t === 1 ? 'Cổ đông tự dự họp' : '<i>Chọn hình thức 1 / 2 / 3</i>';
  },
  async save() {
    const cur = this.cur, type = this.type;
    if (!cur || !type) return msg('Chọn hình thức 1 / 2 / 3', 'err');
    if (!requireUser() || !requireUnlocked()) return;
    let I = '', J = '', K = '';
    if (type === 2) { if (!this.rcd) return msg('Tìm và chọn cổ đông nhận ủy quyền', 'err'); I = this.rcd.ma; }
    if (type === 3) { J = $('ciNm').value.trim(); K = $('ciId').value.trim(); if (!J) return msg('Nhập họ tên người nhận ủy quyền', 'err'); }
    let G = '';
    if (type >= 2 && $('ciCp').value !== '') {
      G = Number($('ciCp').value);
      if (!Number.isInteger(G) || G <= 0 || G > num(cur.cp)) return msg('CP ủy quyền phải > 0 và ≤ CP sở hữu', 'err');
    }
    const row = cur.row, ten = `${cur.stt}. ${cur.ten}`;
    const sua = !!cur.ht && num(cur.t) > 0;              // đã check-in trước đó → giữ nguyên giờ đến (báo cáo khai mạc 02C lọc theo giờ này)
    const M = type >= 2 ? ($('ciGq').checked ? 'Đã nhận' : 'Chưa nhận') : '';
    try {
      const list = [
        [SH.CI, `E${row}`, [[type]]], [SH.CI, `G${row}`, [[G]]], [SH.CI, `I${row}`, [[I]]], [SH.CI, `J${row}:K${row}`, [[J, K]]],
        [SH.CI, `M${row}`, [[M]]]
      ];
      if (!sua) list.push([SH.CI, `N${row}:O${row}`, [[nowSerial(), S.user]]]);
      await write(list);
      if (sua) {
        const truoc = `${cur.ht}${cur.ht !== HT1 && cur.nhan ? ' → ' + cur.nhan : ''}${cur.g !== '' ? ' · ' + fmtN(cur.g, 0) + ' CP' : ''}${cur.gq ? ' · giấy UQ: ' + cur.gq : ''}`;
        const sau = `${[HT1, HT2, HT3][type - 1]}${type === 2 ? ' → ' + this.rcd.label : type === 3 ? ' → ' + J : ''}${G !== '' ? ' · ' + fmtN(G, 0) + ' CP' : ''}${M ? ' · giấy UQ: ' + M : ''}`;
        if (truoc !== sau) await logNK(`02B_CHECKIN dòng ${row}`, `Sửa check-in ${ten}: ${truoc} ⇒ ${sau}`, 'Giữ nguyên giờ check-in ban đầu');
      }
      const chk = await read({ v: [SH.CI, `F${row}:P${row}`] });
      if (type === 3 && chk.v[0][4] !== J) throw new Error('Họ tên chưa được ghi vào sheet');
    } catch (e) { return fail(e); }
    await this.load();
    const saved = this.data.find(x => x.row === row) || {};
    const kt = String(saved.kt || '');
    this.resetForm();
    msg(`Đã lưu: ${ten} – ${saved.ht || ''}${saved.nhan && saved.ht !== HT1 ? ' → ' + saved.nhan : ''} · ${kt}`,
      kt.startsWith('LỖI') ? 'err' : kt.startsWith('CẢNH') ? 'warn' : 'ok');
  },
  async undo() {
    const cur = this.cur; if (!cur) return;
    if (!requireUser() || !requireUnlocked()) return;
    // Đã có phiếu bầu / phiếu biểu quyết đã nhập → hủy check-in sẽ làm phiếu thành "LỖI NHẬP"
    try {
      const ex = await sheetsExist([SH.KBQ]);
      const r = await read(Object.assign({ dk: [SH.DK, `B6:L${R(SH.DK)}`] }, ex[SH.KBQ] ? { bq: [SH.KBQ, `B${KBQ_FIRST}:B${R(SH.KBQ)}`] } : {}));
      const d = r.dk.find(v => String(v[0]) === cur.ma), co = [];
      if (d && d[9] === 'Đã thu') co.push('phiếu bầu HĐQT');
      if (d && d[10] === 'Đã thu') co.push('phiếu bầu BKS');
      if (r.bq && r.bq.some(v => v[0] !== '' && bqNo(v[0]) === num(cur.stt))) co.push('phiếu biểu quyết tờ trình');
      if (co.length) return msg(`Không hủy được: ${cur.ten} đã có ${co.join(', ')} được nhập. Xóa phiếu ở màn Kiểm phiếu trước (nếu phiếu thật sự không hợp lệ), rồi mới hủy check-in.`, 'err');
    } catch (e) { return fail(e); }
    if (!confirm2($('ciUndo'), 'Bấm lại để hủy')) return;
    const row = cur.row, ten = `${cur.stt}. ${cur.ten}`;
    try {
      await write([[SH.CI, `E${row}`, [['']]], [SH.CI, `G${row}`, [['']]], [SH.CI, `I${row}:K${row}`, [['', '', '']]], [SH.CI, `M${row}:O${row}`, [['', '', '']]]]);
      await logNK(`02B_CHECKIN dòng ${row}`, `Hủy check-in ${ten} (trước đó: ${cur.ht || '—'})`, '');
    } catch (e) { return fail(e); }
    await this.load(); this.resetForm(); msg('Đã hủy check-in: ' + ten, 'warn');
  },
  resetForm() {
    this.cur = null; this.type = null; this.rcd = null;
    ['ciQ', 'ciRq2', 'ciRq3', 'ciNm', 'ciId', 'ciCp'].forEach(id => $(id).value = '');
    ['ciRl2', 'ciRl3', 'ciSel'].forEach(id => $(id).innerHTML = '');
    if (this.data) this.renderList();
    $('ciGq').checked = true;
    $('ciT').querySelectorAll('button').forEach(b => b.classList.remove('on'));
    $('ciF2').hidden = $('ciF3').hidden = $('ciGqL').hidden = $('ciCpF').hidden = true; $('ciCard').hidden = true;
    setTimeout(() => $('ciQ').focus(), 0);
  }
});
