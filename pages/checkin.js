/* Check-in – 02B_CHECKIN (giữ nguyên logic khung check-in trong sheet 98B) */
const HT1 = 'Trực tiếp', HT2 = 'Ủy quyền – CĐ trong danh sách', HT3 = 'Ủy quyền – người ngoài danh sách';
page('checkin', {
  title: 'Check-in đại hội',
  async mount(el) {
    el.innerHTML = `
      <div id="ciSum" class="cisum">Đang tải…</div>
      <input id="ciQ" class="search" placeholder="Quét mã thư mời, hoặc tìm: STT / họ tên (không dấu) / số ĐKSH – CCCD / SĐT / mã CĐ" autocomplete="off">
      <div id="camBox"></div>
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
        <div class="row" style="margin-top:6px"><button id="ciSave" class="btn primary">LƯU CHECK-IN</button><button id="ciIn" class="btn auto" hidden>🖨 In phiếu</button><button id="ciUndo" class="btn danger auto">Hủy check-in</button><button id="ciClose" class="btn auto">Đóng</button></div>
      </div>
      <div class="seg" id="ciF"><button data-f="all" class="on">Tất cả</button><button data-f="chua">Chưa check-in</button><button data-f="da">Đã check-in</button><button data-f="err">Lỗi / cảnh báo</button></div>
      <div class="cilg small"><span><i class="qk sw">✔</i> Chưa check-in</span><span><i class="cis">✔ TT</i> Trực tiếp</span><span><i class="cis uq">✔ UQ</i> UQ cho CĐ</span><span><i class="cis ng">✔ UQ ngoài</i> UQ người ngoài</span><span class="kbh" tabindex="0" title="Phím tắt&#10;Ô tìm: ↑↓ chọn dòng · Enter mở phiếu · Ctrl+Enter check-in trực tiếp ngay&#10;Trong phiếu: 1/2/3 chọn hình thức · Enter lưu · Esc đóng">⌨ Phím tắt</span></div>
      <div class="ciin small"><b>🖨 Phiếu in:</b> <span id="ciInT"></span><label title="Lưu check-in xong là in ngay các phiếu đã tích (phiếu đã in rồi thì bỏ qua)"><input type="checkbox" id="ciInA"> Tự in khi check-in xong</label><span id="ciInS"></span></div>
      <details class="card" id="nqBox" ${NQ.on ? 'open' : ''}><summary><b>📱 Check-in bằng điện thoại</b> <span id="nqChip"></span></summary><div id="nqBody" style="margin-top:8px"></div></details>
      <div id="ciList"></div>
      <div id="ciXd" style="margin-top:12px"></div>`;
    xdVe('ciXd', 'ci', async ok => { if (ok) this.resetForm(); await this.load(); });
    this.cur = null; this.type = null; this.rcd = null;
    $('ciQ').oninput = () => this.renderList();
    this.f = 'all';
    $('ciF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('ciF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.renderList(); });
    $('ciQ').onkeydown = e => this.qKey(e);
    $('ciList').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { e.stopPropagation(); if (b.dataset.act === 'p') return this.inPhieu(+b.dataset.r, b); if (requireUser() && requireUnlocked()) this.quick(+b.dataset.act); } });
    // phím tắt trong phiếu check-in: 1/2/3 chọn hình thức, Enter lưu, Esc đóng
    $('ciCard').addEventListener('keydown', e => {
      const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'checkbox';
      if (e.key === 'Escape') { e.preventDefault(); this.resetForm(); return; }
      if (!typing && /^[123]$/.test(e.key)) { e.preventDefault(); this.setType(e.key); if (e.key === '1') $('ciSave').focus(); return; }
      if (e.key === 'Enter' && t.tagName === 'BUTTON' && t.id !== 'ciSave' && !e.ctrlKey) return;   // Enter trên nút khác: bấm nút đó
      if (e.key === 'Enter' && (!typing || e.ctrlKey || t.id === 'ciNm' || t.id === 'ciId' || t.id === 'ciCp')) { e.preventDefault(); this.save(); }
    });
    $('ciRq2').oninput = () => this.renderCD();
    $('ciRq2').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); const f = $('ciRl2').querySelector('.item'); if (f) { f.click(); $('ciSave').focus(); } } };
    $('ciRq3').oninput = () => this.renderNg();
    $('ciNm').oninput = $('ciId').oninput = () => this.showSel();
    $('ciT').querySelectorAll('button').forEach(b => b.onclick = () => this.setType(b.dataset.t));
    $('ciSave').onclick = () => this.save();
    $('ciUndo').onclick = () => this.undo();
    $('ciIn').onclick = () => this.cur && this.inPhieu(this.cur.row, $('ciIn'));
    // chọn loại phiếu in ở Check-in (nhớ trên máy này)
    const T = inTypes().filter(x => x.id !== 'thumoi'), on = (inLS('ci_loai') || T.map(x => x.id).join()).split(',');
    $('ciInT').innerHTML = T.map(x => `<label><input type="checkbox" data-l="${x.id}" ${on.includes(x.id) ? 'checked' : ''}> ${esc(x.ten.replace(/^Phiếu /, ''))}</label>`).join(' ');
    $('ciInT').onchange = () => inLS('ci_loai', this.inLoai().join() || '-');
    $('ciInA').checked = inLS('ci_tu') === '1'; $('ciInA').onchange = () => inLS('ci_tu', $('ciInA').checked ? '1' : '0');
    this.inCho = this.inCho || 0; this.inTT(); nqVe(); if (typeof camVe === 'function') camVe();
    $('ciClose').onclick = () => this.resetForm();
    await capCheck();
    await this.load();
    setTimeout(() => $('ciQ').focus(), 0);
  },
  async load() {
    const r = await read({ d: [SH.CI, `A6:P${R(SH.CI)}`], x: [SH.CD, `J5:M${R(SH.CD)}`], b: [SH.BC, 'B20:D20'], k: [SH.BC, 'C30'], c: [SH.BC, 'C5:C12'] });
    this.data = r.d.map((v, i) => ({
      row: 6 + i, stt: v[0], ma: String(v[1]), ten: v[2], cp: v[3], e: v[4], ht: v[5], g: v[6], cpTD: v[7],
      rc: String(v[8]), nmN: v[9], idN: String(v[10]), nhan: v[11], gq: v[12], t: v[13], kt: v[15],
      dk: String(r.x[i] ? r.x[i][0] : ''), sdt: String(r.x[i] ? r.x[i][1] : ''), dc: r.x[i] ? r.x[i][2] : '', lk: r.x[i] && String(r.x[i][3]).trim() ? 'x' : ''
    })).filter(x => x.ma);
    // khóa tìm: tên (không dấu), mã CĐ, ĐKSH/CCCD, SĐT, người nhận UQ (tên + CCCD người ngoài)
    this.data.forEach(x => {
      x.key = norm([x.ten, x.ma, x.dk, x.sdt, x.nmN, x.idN, x.nhan].join(' '));
      const ds = [x.ma, x.dk, x.sdt, x.idN].map(s => String(s || '').replace(/\D/g, ''));
      const ph = ds[2]; if (/^84\d{9}$/.test(ph)) ds.push('0' + ph.slice(2)); else if (/^\d{9}$/.test(ph)) ds.push('0' + ph);   // SĐT mất số 0 đầu / dạng 84…
      x.dg = ds.join(' ');
    });
    const m = {};
    this.data.filter(x => x.ht === HT3 && x.nmN).forEach(x => {
      const key = norm(x.idN || x.nmN);
      (m[key] = m[key] || { name: x.nmN, id: x.idN, n: 0, cp: 0 }).n++;
      m[key].cp += num(x.cpTD);
    });
    this.outs = Object.values(m);
    const [n, cp, tl] = r.b[0];
    const nErr = this.data.filter(x => String(x.kt).startsWith('LỖI')).length, nW = this.data.filter(x => String(x.kt).startsWith('CẢNH')).length;
    // số thực tế (như dòng 3 của 02B: CP tham dự > 0) và số báo cáo 02C (chỉ tính CĐ check-in trước "Thời điểm chốt số liệu" C6)
    const lan = num(r.c[0][0]) || 1, tong = num(r.c[7][0]), at = this.data.filter(x => num(x.cpTD) > 0);
    const n2 = at.length, cp2 = at.reduce((s, x) => s + num(x.cpTD), 0), tl2 = tong ? cp2 / tong : 0;
    const chot = r.c[1][0], chotTxt = isNum(chot) && chot > 0 ? (chot < 1 ? fmtDT(chot).slice(-5) : fmtDT(chot)) : (chot ? String(chot) : '');
    const lech = chotTxt && (n2 !== num(n) || Math.round(cp2) !== Math.round(num(cp)));
    // v1.18: 3 thẻ nhỏ + thanh tỷ lệ có vạch ngưỡng (lần 1: > 50%, lần 2: ≥ 33%, lần 3: không phụ thuộc)
    const ng = lan === 1 ? 0.5 : lan === 2 ? 0.33 : 0, k = String(r.k[0][0]), duBC = k.startsWith('ĐỦ');
    const du = lan === 3 || (lan === 1 ? tl2 > 0.5 : tl2 >= 0.33);          // màu thẻ/thanh theo số thực tế
    const pct = Math.min(100, tl2 * 100);
    $('ciSum').innerHTML = `<div class="cik">
        <div class="ck"><b>${n2}</b><span>CĐ dự họp</span></div>
        <div class="ck"><b>${fmtN(cp2, 0)}</b><span>CP dự họp</span></div>
        <div class="ck ${du ? 'ok' : 'warn'}"><b>${fmtP(tl2)}</b><span>tỷ lệ${ng ? (lan === 1 ? ' (cần > 50%)' : ' (cần ≥ 33%)') : ''}</span></div>
      </div>
      <div class="cibar" title="Tỷ lệ CP dự họp / tổng CP có quyền biểu quyết"><i class="${du ? 'ok' : 'warn'}" style="width:${pct.toFixed(1)}%"></i>${ng ? `<u style="left:${ng * 100}%" title="Ngưỡng ${lan === 1 ? '> 50%' : '≥ 33%'}"></u>` : ''}</div>
      <div class="cicond ${duBC ? 'ok' : 'warn'}">${duBC ? '✔' : '⚠'} ${esc(k.replace(/ – tỷ lệ [\d,.]+%$/, ''))}${nErr ? ` <span class="chip err">${nErr} lỗi</span>` : ''}${nW ? ` <span class="chip warn">${nW} cảnh báo</span>` : ''}</div>` +
      (lech ? `<div class="cirep" title="Báo cáo 02C chỉ tính CĐ check-in trước giờ chốt số liệu (02C!C6)">Báo cáo 02C chốt lúc ${esc(chotTxt)}: ${esc(n)} CĐ · ${fmtN(cp, 0)} CP · ${fmtP(tl)}</div>` : '');
    this.renderList();
    if (this.cur) this.pick(this.cur.row, true);
  },
  // ---------- in phiếu ngay tại Check-in ----------
  inLoai() { return [...document.querySelectorAll('#ciInT input:checked')].map(x => x.dataset.l); },
  inTT(t, c) { if (t !== undefined) this.inTxt = [t, c]; const e = $('ciInS'); if (!e) return; const [x, y] = this.inTxt || ['', '']; e.innerHTML = (this.inCho ? `<span class="chip warn">⏳ đang in, còn ${this.inCho} CĐ</span> ` : '') + (x ? `<span class="chip ${y}" style="white-space:normal">${esc(x)}</span>` : ''); },
  async inPhieu(row, btn, tu) {
    const x = this.data.find(d => d.row === row), L = this.inLoai(); if (!x) return;
    if (!L.length) return tu ? null : msg('Chưa chọn loại phiếu – tích ở dòng "Phiếu in" phía trên danh sách.', 'err');
    if (!tu && !requireUser()) return;
    if (!tu) {
      let da = 0; try { const m = await iaRead(), n = pad4(num(x.stt)); da = L.filter(l => m.has(iaKey(IN_LOAI.find(y => y.id === l).ten, { hdqt: 'HĐ-', bks: 'BK-', bq: 'BQ-' }[l] + n))).length; } catch (e) { return fail(e); }
      if (da && !confirm2(btn, `Đã in ${da} phiếu – bấm lại: IN LẠI`)) return;
    }
    this.inCho++; this.inTT();
    // chạy nền theo hàng đợi: người check-in làm tiếp cổ đông khác được ngay
    return inXep(() => inNhanh(x.ma, L, tu)).then(r => {
      this.inCho--;
      const t = [r.xong.length && `đã in ${r.xong.join(', ')}`, r.bo.length && `bỏ qua ${r.bo.join(', ')} (đã in trước đó)`, ...r.loi].filter(Boolean).join(' · ');
      this.inTT(`${x.stt}. ${x.ten}: ${t}`, r.loi.length ? 'err' : 'ok');
      if (r.loi.length) msg(`In phiếu ${x.stt}. ${x.ten}: ${t}`, 'err');
    }, e => { this.inCho--; this.inTT(`${x.stt}. ${x.ten}: ${e.message}`, 'err'); fail(e); });
  },
  // cổ đông theo mã quét: thư mời CD-<mã CĐ>, hoặc phiếu HD-/BK-/BQ-<STT>
  quet(q) { const c = mvScan(q); return c ? (this.data || []).find(x => c.loai === 'cd' ? norm(x.ma) === c.ma : num(x.stt) === c.n) || null : undefined; },
  // điều kiện tìm: 1–4 chữ số = STT; ≥5 chữ số = mã CĐ / ĐKSH (CCCD) / SĐT / CCCD người nhận UQ; chữ = tên không dấu (các từ theo thứ tự bất kỳ)
  matcher(q, sttPrefix) {
    const n = norm(q); if (!n) return null;
    if (/^\d{1,4}$/.test(n)) return sttPrefix ? x => String(x.stt).startsWith(n) : x => String(x.stt) === n;
    let dq = n.replace(/[\s.\-+()]/g, '');
    if (/^\d{5,}$/.test(dq)) { if (/^84\d{9}$/.test(dq)) dq = '0' + dq.slice(2); return x => x.dg.includes(dq); }
    const w = n.split(/\s+/).filter(Boolean);
    return x => w.every(t => x.key.includes(t));
  },
  findCD(q, excludeRow) {
    const f = this.matcher(q); if (!f) return [];
    return this.data.filter(x => x.row !== excludeRow && f(x)).slice(0, 8);
  },
  // danh sách theo bộ lọc + ô tìm (không giới hạn 8 dòng như findCD)
  filtered() {
    let L = this.data || [];
    if (this.f === 'chua') L = L.filter(x => !(num(x.cpTD) > 0));
    if (this.f === 'da') L = L.filter(x => num(x.cpTD) > 0);
    if (this.f === 'err') L = L.filter(x => /^(LỖI|CẢNH)/.test(String(x.kt)));
    const q = norm($('ciQ').value), sc = this.quet(q);
    if (sc !== undefined) return sc ? [sc] : [];       // mã quét: chỉ hiện đúng cổ đông đó, bất kể bộ lọc
    if (/^\d{1,4}$/.test(q)) { const ex = L.filter(x => String(x.stt) === q); if (ex.length) return ex; }   // gõ đúng STT → chỉ hiện cổ đông đó
    const f = this.matcher(q, true);
    return f ? L.filter(f) : L;
  },
  // phím trong ô tìm: ↑↓ chọn dòng, Enter mở, Ctrl+Enter check-in trực tiếp ngay
  qKey(e) {
    const trs = [...document.querySelectorAll('#ciList tbody tr')];
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!trs.length) return;
      this.hi = Math.max(0, Math.min(trs.length - 1, (this.hi == null ? -1 : this.hi) + (e.key === 'ArrowDown' ? 1 : -1)));
      trs.forEach((tr, i) => tr.classList.toggle('hi', i === this.hi)); trs[this.hi].scrollIntoView({ block: 'nearest' });
      return;
    }
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = norm($('ciQ').value), sc = this.quet(q);
    if (sc === null) return msg(`Mã quét ${$('ciQ').value.trim()} không khớp cổ đông nào trong danh sách.`, 'err');
    if (sc) { $('ciQ').value = ''; this.pick(sc.row); if (num(sc.cpTD) > 0) msg(`${sc.stt}. ${sc.ten} ĐÃ check-in trước đó (${sc.ht}).`, 'warn'); return; }
    const exact = /^\d{1,4}$/.test(q) ? this.data.find(x => String(x.stt) === q) : null;
    const row = exact ? exact.row : (this.hi != null && trs[this.hi]) ? +trs[this.hi].dataset.key : trs.length === 1 ? +trs[0].dataset.key : null;
    if (!row) return msg(trs.length ? 'Có nhiều kết quả – dùng ↑↓ để chọn dòng, hoặc gõ thêm.' : 'Không tìm thấy cổ đông.', 'info');
    if (e.ctrlKey) this.quick(row); else this.pick(row);
  },
  // check-in trực tiếp (hình thức 1) chỉ bằng 1 thao tác
  async quick(row) {
    const x = this.data.find(d => d.row === row); if (!x) return;
    if (num(x.cpTD) > 0) { this.pick(row); return msg(`${x.stt}. ${x.ten} đã check-in (${x.ht}) – mở phiếu để sửa.`, 'warn'); }
    this.pick(row); this.setType(1); await this.save();
  },
  renderList() {
    this.hi = $('ciQ').value.trim() ? 0 : null;   // đang tìm: tô sẵn dòng đầu để Enter mở ngay
    sortTable($('ciList'), {
      id: 'checkin', rows: this.filtered(), key: x => x.row, def: ['stt', 1], rowCls: x => (num(x.cpTD) > 0 ? (x.ht === HT1 ? 'ci-tt' : x.ht === HT2 ? 'ci-uq' : 'ci-ng') : 'ci-no') +
        (String(x.kt).startsWith('LỖI') ? ' ci-err' : String(x.kt).startsWith('CẢNH') ? ' ci-warn' : ''),
      onRow: x => { this.pick(x.row); $('ciCard').scrollIntoView({ block: 'start' }); },
      cols: [
        { k: 'stt', label: 'STT', n: true },
        { k: 'ten', label: 'Tên cổ đông', sv: x => tenKey(x.ten), html: x => esc(x.ten) + ' ' + lkIcon(x.lk) },
        { k: 'dk', label: 'ĐKSH', html: x => `<small>${esc(x.dk)}</small>` },
        { k: 'cp', label: 'CP', n: true, html: x => `<span class="cpn">${fmtN(x.cp, 0)}</span>` },
        { k: 'ht', label: 'Check-in', sv: x => x.ht || '~', html: x => (num(x.cpTD) > 0
            ? `<span class="cis${x.ht === HT1 ? '' : x.ht === HT2 ? ' uq' : ' ng'}" title="${esc(x.ht + (x.ht !== HT1 && x.nhan ? ' → ' + x.nhan : ''))}">${x.ht === HT1 ? '✔ TT' : x.ht === HT2 ? '✔ UQ' : '✔ UQ ngoài'}</span> <button class="btn mini" data-act="p" data-r="${x.row}" title="In phiếu cho cổ đông này">🖨</button>`
            : `<button class="qk" data-act="${x.row}" title="Check-in trực tiếp ngay (1 bấm)">✔</button>`) + (/^(LỖI|CẢNH)/.test(String(x.kt)) ? ' ' + chip(x.kt) : '') }
      ]
    });
    if (this.hi != null) { const tr = document.querySelector('#ciList tbody tr'); if (tr) tr.classList.add('hi'); }
  },
  pick(row, keep) {
    const cur = this.cur = this.data.find(x => x.row === row); if (!cur) return;
    $('ciCard').hidden = false;
    $('ciInfo').innerHTML = `<b>${esc(cur.stt)}. ${esc(cur.ten)}</b> <a class="lnk" id="ciDet">Xem chi tiết</a><br>ĐKSH ${cur.dk ? esc(cur.dk) : '—'} · <span class="cpn">${fmtN(cur.cp, 0)}</span> CP ${lkIcon(cur.lk)}<br>
      Trạng thái: ${esc(cur.ht || 'chưa check-in')} ${cur.nhan ? '→ ' + esc(cur.nhan) : ''}<br>${cur.kt ? chip(cur.kt) : ''}`;
    $('ciDet').onclick = () => showCD(cur.row - 1);          // 02B dòng r ↔ 02_CO_DONG dòng r-1
    $('ciIn').hidden = !(num(cur.cpTD) > 0);
    if (keep) return;
    this.goc = this.van([cur.e, '', cur.g, '', cur.rc, cur.nmN, cur.idN]);   // dữ liệu lúc mở phiếu – để biết nơi khác vừa sửa
    this.rcd = null; $('ciNm').value = ''; $('ciId').value = ''; $('ciCp').value = cur.g === '' ? '' : cur.g;
    if (cur.ht === HT2) {
      const t = this.data.find(x => x.ma === cur.rc || String(x.stt) === cur.rc);
      if (t) this.rcd = { ma: t.ma, label: `${t.stt}. ${t.ten}` };
      this.setType(2);
    } else if (cur.ht === HT3) { $('ciNm').value = cur.nmN; $('ciId').value = cur.idN; this.setType(3); }
    else this.setType(1);   // chưa check-in → mặc định Trực tiếp (trường hợp phổ biến nhất)
    if (this.type === 1) setTimeout(() => $('ciSave').focus(), 0);   // Enter = lưu ngay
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
  async save() {   // chặn bấm/Enter 2 lần liên tiếp
    if (this.saving) return; this.saving = true;
    try { await this._save(); } finally { this.saving = false; }
  },
  van: v => [v[0], v[2], v[4], v[5], v[6]].map(x => String(x == null ? '' : x).trim()).join('|'),      // E, G, I, J, K
  async _save() {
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
      // đọc lại dòng ngay trước khi ghi: điện thoại / máy khác vừa check-in thì không ghi đè
      const moi = this.van((await read({ v: [SH.CI, `E${row}:K${row}`] })).v[0]);
      if (moi !== this.goc) {
        await this.load(); this.pick(row);
        return msg(`CHƯA LƯU: ${ten} vừa được check-in ở nơi khác (${this.cur.ht || (this.cur.e !== '' ? 'đã có dữ liệu' : 'đã hủy check-in')}). Xem lại, nếu vẫn muốn sửa thì bấm Lưu lần nữa.`, 'warn');
      }
      const list = [
        [SH.CI, `E${row}`, [[type]]], [SH.CI, `G${row}`, [[G]]], [SH.CI, `I${row}`, [[I]]], [SH.CI, `J${row}:K${row}`, [[J, K]]],
        [SH.CI, `M${row}`, [[M]]]
      ];
      if (!sua) list.push([SH.CI, `N${row}:O${row}`, [[nowSerial(), S.user]]]);
      await write(list);
      if (cur.ht) {                                      // kể cả dòng gõ tay trên sheet chưa có giờ đến
        const truoc = `${cur.ht}${cur.ht !== HT1 && cur.nhan ? ' → ' + cur.nhan : ''}${cur.g !== '' ? ' · ' + fmtN(cur.g, 0) + ' CP' : ''}${cur.gq ? ' · giấy UQ: ' + cur.gq : ''}`;
        const sau = `${[HT1, HT2, HT3][type - 1]}${type === 2 ? ' → ' + this.rcd.label : type === 3 ? ' → ' + J : ''}${G !== '' ? ' · ' + fmtN(G, 0) + ' CP' : ''}${M ? ' · giấy UQ: ' + M : ''}`;
        const cc = String(cur.idN || '') !== K ? ` · CCCD người nhận: ${nkKin(cur.idN, K)}` : '';
        if (truoc !== sau || cc) await logNK(`02B_CHECKIN dòng ${row}`, `Sửa check-in ${ten}: ${truoc === sau ? sau : truoc + ' ⇒ ' + sau}${cc}`, sua ? 'Giữ nguyên giờ check-in ban đầu' : 'Trước đó chưa có giờ đến, ghi giờ hiện tại');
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
    if ($('ciInA').checked && num(saved.cpTD) > 0 && !kt.startsWith('LỖI')) this.inPhieu(row, null, true);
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
      await logNK(`02B_CHECKIN dòng ${row}`, `Hủy check-in ${ten} (trước đó: ${cur.ht || '—'}${cur.ht && cur.ht !== HT1 && cur.nhan ? ' → ' + cur.nhan : ''}${cur.g !== '' ? ' · ' + fmtN(cur.g, 0) + ' CP' : ''}${num(cur.t) > 0 ? ' · đến ' + fmtDT(cur.t) : ''})`, '');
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
