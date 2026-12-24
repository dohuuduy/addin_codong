/* Chốt kết quả (01_THONG_TIN B44:B47) và nhật ký (14_NHAT_KY) */
page('chot', {
  title: 'Chốt & nhật ký',
  async mount(el) {
    el.innerHTML = `
      <div id="chSt"></div>
      <h3>1. Chốt từng phần</h3>
      <div class="small muted" id="chPhGt">Phần nào xong thì chốt phần đó để không ai sửa nhầm, các phần khác vẫn nhập bình thường. Chưa cần mật khẩu, mở lại được.</div>
      <div id="chPhan"></div>
      <h3>2. Chốt toàn kỳ</h3><div id="chDk"></div>
      <div class="card small" id="chBs"></div>
      <div class="card" id="chLockF">
        <div class="field"><label>Mã kỳ đại hội</label><input id="chKyMa" placeholder="VD: 2027"></div>
        <div class="field"><label>Tên kỳ</label><input id="chKyTen" placeholder="VD: ĐHĐCĐ thường niên năm 2027"></div>
        <div class="field"><label>Mật khẩu khóa dữ liệu (tối thiểu 4 ký tự)</label><input id="chPw" type="password" autocomplete="new-password"></div>
        <div class="field"><label>Nhập lại mật khẩu</label><input id="chPw2" type="password" autocomplete="new-password"></div>
        <div class="hint small">Khi chốt, mọi ô nhập liệu của các sheet bị <b>khóa bằng mật khẩu</b> – kể cả gõ trực tiếp trên sheet. Hãy ghi mật khẩu vào nơi an toàn: <b>mất mật khẩu thì không mở được</b>.</div>
        <hr>
        <b class="small">Lưu trữ kết quả kỳ vào sheet 17_LUU_TRU_KY</b>
        <div class="field"><label id="chLtLbl">Mật khẩu lưu trữ</label><input id="chLtPw" type="password" autocomplete="new-password"><span class="hint" id="chLtHint"></span></div>
        <label class="small"><input type="checkbox" id="chLtDh" checked> Lưu cả danh sách dự họp, chi tiết check-in và từng phiếu (để tra cứu theo cổ đông)</label>
      </div>
      <div class="row"><button class="btn primary" id="chLock">CHỐT KẾT QUẢ & KHÓA</button><button class="btn danger auto" id="chUnlock">Mở chốt</button></div>
      <div id="chBuoc"></div>
      <div class="card" id="chWhyF" hidden><div class="small" id="chDoGt" hidden></div>
        <div class="field"><label>Mật khẩu khóa kỳ</label><input id="chUpw" type="password" autocomplete="off"></div>
        <div class="field"><label>Lý do mở chốt (tự ghi vào nhật ký)</label><input id="chWhy"></div>
      </div>
      <h3>Nhật ký (14_NHAT_KY)</h3>
      <div class="small muted">Add-in tự ghi: ai, lúc nào, sửa gì, giá trị trước và sau – kể cả khi sửa thẳng trên sheet. Không cần nhập gì thêm.</div>
      <div id="nkLoi"></div>
      <div id="nkList" style="margin-top:6px"></div>
      <details class="small" style="margin-top:6px"><summary>Thêm ghi chú (nếu cần)</summary>
        <div class="row" style="margin-top:4px"><input id="nkE" placeholder="VD: Đoàn chủ tịch thống nhất kiểm lại phiếu số 12"><button class="btn auto" id="nkAdd">Ghi</button></div></details>`;
    $('chLock').onclick = () => this.lock();       // tự chặn bấm chồng (this.dangChot)
    $('chUnlock').onclick = () => this.unlock();
    $('nkAdd').onclick = () => this.addLog();
    $('chKyMa').oninput = () => this.renderBs();
    await this.load();
  },
  async load(quiet) {
    const nt = quiet ? null : await nkTinhTrang().catch(() => null);      // các ô vừa sửa trên sheet còn đang gom → ghi luôn để thấy ngay
    const nkN = await nkCuoi(), r = await read({
      tt: [SH.TT, 'B44:B47'], qh: [SH.KQH, 'Q6:Q37'], jh: [SH.KQH, 'J6:J25'], qb: [SH.KQB, 'Q6:Q37'], jb: [SH.KQB, 'J6:J25'],
      ks: [SH.KS, 'A3:F3'], nk: [SH.NK, `A5:H${nkN}`]
    });
    const [b44, b45, b46, b47] = r.tt.map(v => v[0]);
    $('chSt').innerHTML = `<div class="banner ${b45 === 'ĐÃ CHỐT' ? 'err' : 'ok'}">${esc(b45 || 'CHƯA CHỐT')}${b46 ? ' · ' + esc(b46) : ''}${b47 ? ' · ' + esc(fmtDT(b47)) : ''}</div>`;
    // Điều kiện chốt theo "Kỳ này có bầu cử" (01_THONG_TIN!B15) + tờ trình (nếu có)
    const H = bauHas('hdqt') && S.bau !== 'none', B = bauHas('bks') && S.bau !== 'none';
    const choH = H ? r.jh.filter(v => String(v[0]).startsWith('CHỜ')).length : 0, choB = B ? r.jb.filter(v => String(v[0]).startsWith('CHỜ')).length : 0;
    // mỗi điều kiện: [tên, đạt?, còn thiếu gì, màn cần tới, tham số, ô cần tới]
    // c[6] = phần (tt / bc) mà điều kiện thuộc về
    this.cond = []; this.nhac = []; this.coTT = false;
    const Q = (q, n) => q[n - 6][0];
    if (H) this.cond.push(['Kết quả HĐQT đủ điều kiện xác định (07!Q24)', () => Q(r.qh, 24) === true, Q(r.qh, 37), 'kiemphieu', 'hdqt', '', 'bc']);
    if (B) this.cond.push(['Kết quả BKS đủ điều kiện xác định (08!Q24)', () => Q(r.qb, 24) === true, Q(r.qb, 37), 'kiemphieu', 'bks', '', 'bc']);
    if (H || B) this.cond.push([`Không còn ứng viên "CHỜ…" (${[H ? 'HĐQT ' + choH : '', B ? 'BKS ' + choB : ''].filter(Boolean).join(', ')})`, () => choH + choB === 0, 'còn ứng viên chờ bầu lại hoặc chờ Ban kiểm phiếu', 'ketqua', choH ? 'hdqt' : 'bks', '', 'bc']);
    // 07/08!Q24 không xét số ghế → phải chặn ở đây, nếu không sẽ chốt được kỳ bầu 0 ghế
    for (const [co, q, ten, o9] of [[H, r.qh, 'HĐQT', 9], [B, r.qb, 'BKS', 10]]) if (co) {
      if (!(num(Q(q, 6)) >= 1)) this.cond.push([`Đã nhập số thành viên ${ten} cần bầu`, () => false, `ô B${o9} ở Thiết lập đại hội đang trống hoặc bằng 0`, 'setup', undefined, `#stForm [data-r="${o9}"]`, 'bc']);
      else if (String(Q(q, 37)).startsWith('THIẾU')) this.nhac.push(`Bầu ${ten}: ${Q(q, 37)}. Vẫn chốt được, nhưng nên có quyết định của Ban kiểm phiếu / Đoàn chủ tịch trước.`);
    }
    for (const [co, q, ten] of [[H, r.qh, 'HĐQT'], [B, r.qb, 'BKS']]) if (!co && num(Q(q, 9)) > 0) this.nhac.push(`Kỳ này không bầu ${ten} nhưng sheet kiểm phiếu còn ${num(Q(q, 9))} phiếu bầu cũ. Số phiếu này không vào kết quả và lưu trữ, sẽ được xóa khi sang kỳ mới. Nếu thật ra có bầu ${ten} thì đổi ở Thiết lập đại hội (B15) trước khi chốt.`);
    const ex = await sheetsExist([SH.TTR]);
    if (ex[SH.TTR]) {
      const t = await read({ i: [SH.TTR, 'C3:I4'], n: [SH.TTR, 'B6:B35'], l: [SH.TTR, 'L3'], m: [SH.TTR, 'T6:T35'], c: [SH.TTR, 'R3'], k: [SH.TTR, 'R6:R35'] }), [a, b] = t.i, cach = ttCach(t.c[0][0]);
      if (t.n.some(v => v[0] !== '')) {
        this.coTT = true;
        const thieu = [cach && b[0] === '' && `cách tính "${TT_CACH[cach]}" cần số tờ phiếu Ban kiểm phiếu đếm`, num(a[4]) > 0 && `còn ${a[4]} phiếu lỗi`, b[0] !== '' && num(b[0]) !== num(a[2]) && `Ban kiểm phiếu đếm ${b[0]} tờ, đã nhập ${a[2]} tờ`, a[0] !== 'Đã nhập xong' && `đã nhập ${a[2]} phiếu, trạng thái còn "${a[0] || 'trống'}" – nhập hết phiếu thì chọn "Đã nhập xong" rồi Lưu trạng thái`].filter(Boolean);
        this.cond.push(['Biểu quyết tờ trình có kết quả chính thức (15_TO_TRINH!I3)', () => a[6] === true, thieu.join('; '), num(a[4]) > 0 ? 'kpbq' : 'totrinh', undefined, 'ttSt', 'tt']);
        const ko = t.k.map((v, i) => t.n[i][0] !== '' && String(v[0]).startsWith('CHƯA') ? `số ${i + 1}: ${String(v[0]).toLowerCase()}` : '').filter(Boolean);
        if (ko.length) this.cond.push(['Mọi tờ trình đều tính được kết quả', () => false, 'tờ trình ' + ko.join('; '), 'totrinh', undefined, '', 'tt']);
        if (cach === 2) this.nhac.push(TT_CACH_CB);
        if (a[0] === 'Đã nhập xong' && num(a[2]) === 0) this.nhac.push('Chưa nhập phiếu biểu quyết tờ trình nào. Chỉ đúng khi mọi tờ trình đều dùng "Phần còn lại tính là".');
        const chua = cach !== 1 && String(t.l[0][0]).startsWith('Có') ? t.n.map((v, i) => v[0] !== '' && !(num(t.m[i][0]) > 0) ? i + 1 : 0).filter(Boolean) : [];
        this.chuaMau = !cach && String(t.l[0][0]).startsWith('Có') ? chua : ['mọi']; this.cachTT = cach;      // hai cách kia tính từ CP của từng phiếu và CP không nộp: sửa tham dự là đổi kết quả
        if (chua.length) this.nhac.push(`Tờ trình số ${ltGomSo(chua)} chưa chốt mẫu số lúc biểu quyết, đang tính theo CP dự họp hiện tại.`);
      }
    }
    if (!this.cond.length) this.cond.push(['Có ít nhất một nội dung để chốt (bầu cử hoặc tờ trình)', () => false, 'kỳ này không bầu cử và chưa có tờ trình', 'totrinh']);
    this.ksBad = r.ks[0][5] === 'KHÔNG HỢP LỆ';
    this.locked = b45 === 'ĐÃ CHỐT';
    this.soCD = num((await read({ s: [SH.TT, 'B13'] })).s[0][0]);
    this.renderCond(); this.renderPhan();
    const dd = khoaDo() && !this.dangChot;            // lần chốt trước bị ngắt giữa chừng
    $('chLock').disabled = b45 === 'ĐÃ CHỐT' || !!this.dangChot; $('chUnlock').disabled = !!this.dangChot || khoaCho() > 0 || !(b45 === 'ĐÃ CHỐT' || dd);
    if ($('chUnlock').dataset.armed !== '1') $('chUnlock').textContent = dd ? 'Phục hồi' : 'Mở chốt';
    $('chDoGt').hidden = !dd; if (dd) { clearTimeout(this.hen); if (khoaCho()) this.hen = setTimeout(() => { if (S.pageObj === this) refresh(true); }, Math.min(khoaCho(), 10) * 1000 + 200); $('chWhyF').hidden = false; $('chDoGt').innerHTML = khoaCho() ? `<b>Đang khóa dữ liệu ở cửa sổ khác</b>, hoặc lần chốt vừa bị dừng. Chờ thêm ${khoaCho()} giây; nếu lần chốt đó không xong thì nút Phục hồi sẽ bấm được.` : '<b>Lần chốt trước bị dừng giữa chừng.</b> Nhập mật khẩu đã gõ khi đó rồi bấm <b>Phục hồi</b> để trả mọi ô nhập về như trước khi chốt, sau đó chốt lại.'; }
    const k = KY(), kh = KHOA(), cho = k && k.trangThai === 'CHO_KY_MOI';
    $('chLockF').hidden = b45 === 'ĐÃ CHỐT' || cho || dd; $('chLock').hidden = !!cho || dd;
    if (!quiet) {
      const ngay = (await read({ d: [SH.TT, 'B5'] })).d[0][0];
      const nam = isNum(ngay) && ngay ? serialToDate(ngay).getUTCFullYear() : new Date().getFullYear();
      $('chKyMa').value = (k && k.ma) || String(nam);
      $('chKyTen').value = (k && k.ten) || `ĐHĐCĐ năm ${nam}`;
    }
    this.renderBs();
    this.ltHas = await ltExists();
    $('chLtLbl').textContent = this.ltHas ? 'Mật khẩu lưu trữ (để trống nếu trùng mật khẩu khóa ở trên)' : 'Đặt mật khẩu lưu trữ (để trống = dùng mật khẩu khóa ở trên)';
    $('chLtHint').innerHTML = this.ltHas
      ? `Sheet lưu trữ đang có ${(LTI() && LTI().ky || []).length || 'các'} kỳ. Đây là mật khẩu đặt ở lần chốt đầu tiên; nếu lần đó bỏ trống thì nó chính là mật khẩu khóa đã gõ khi ấy.`
      : 'Mật khẩu này dùng cho sheet lưu trữ qua <b>mọi kỳ sau</b> – ghi lại cẩn thận.';
    if (kh && kh.on) $('chSt').innerHTML += `<div class="banner err small">🔒 Dữ liệu đang KHÓA bằng mật khẩu${kh.boi ? ' – ' + esc(kh.boi) : ''}${kh.luc ? ' · ' + esc(fmtDT(kh.luc)) : ''}</div>`;
    const L = r.nk.map((v, i) => ({ row: 5 + i, v })).filter(x => x.v.slice(1).some(o => o !== ''));
    if (nt) $('nkLoi').innerHTML = (nt.cho && kh && kh.on ? `<div class="banner warn small">Còn ${nt.cho} mục chưa vào nhật ký vì kỳ đã khóa. Mở chốt thì add-in ghi nốt; đóng file trước đó thì mất.</div>` : nt.loi && !(kh && kh.on) ? `<div class="banner warn small">Còn ${nt.cho} mục chưa ghi được vào nhật ký, add-in đang tự ghi lại. Đừng đóng file. Lý do: ${esc(nt.loi)}</div>` : '') +
      (nt.bat ? '' : '<div class="banner warn small">Excel trên máy này không cho theo dõi việc sửa thẳng trên sheet. Nhật ký chỉ ghi những gì làm trong add-in.</div>');
    $('nkList').innerHTML = `<div class="small muted">${L.length} dòng${L.length > 100 ? ', đang hiện 100 dòng mới nhất (xem đủ ở sheet 14_NHAT_KY)' : ''}</div>` + L.slice(-100).reverse().map(x =>
      `<div class="item"><b>${esc(fmtDT(x.v[1]))}</b> · ${esc(x.v[2])} · <i>${esc(x.v[3])}</i><small>${esc(x.v[4])}${x.v[5] ? ' – ' + esc(x.v[5]) : ''}${x.v[6] ? ' · file: ' + esc(x.v[6]) : ''}${x.v[7] ? ' · ' + esc(x.v[7]) : ''}</small></div>`).join('');
  },
  verNext(ma) { const k = KY() || {}; return (String(k.ma) === String(ma) ? (k.phienBan || 0) : 0) + 1; },
  renderBs() {
    const k = KY() || {}, ds = (k.banSao || []).slice().reverse(), ma = $('chKyMa').value.trim() || k.ma || '';
    const ver = this.locked ? (k.phienBan || 1) : this.verNext(ma);
    $('chBs').innerHTML = `<b>💾 Bản sao tự động</b><br>
      ${this.locked ? 'Kỳ đã chốt.' : `Khi bấm chốt, add-in <b>tự tải bản sao</b> về thư mục <b>Downloads</b> với tên <code>${esc(tenBanSao(ma, ver, 'DA_CHOT').replace(/_\d{8}_\d{4}(\.\w+)$/, '_<ngày_giờ>$1'))}</code>. Mỗi lần chốt lại tăng phiên bản v1, v2, v3…`}
      <div class="row" style="margin-top:6px"><button class="btn auto" id="chBsNow">Tải bản sao ngay</button></div>
      ${ds.length ? '<div class="muted" style="margin-top:6px">Đã tạo:</div>' + ds.slice(0, 8).map(x => `<div>• ${esc(x.ten)} <span class="muted">– ${esc(fmtDT(x.luc))}${x.boi ? ' · ' + esc(x.boi) : ''}</span></div>`).join('') : ''}`;
    $('chBsNow').onclick = () => this.banSaoNgay();
  },
  async banSaoNgay() {
    if (!requireUser()) return;
    const k = KY() || {}, ma = $('chKyMa').value.trim() || k.ma || 'KY';
    const name = this.locked ? tenBanSao(ma, k.phienBan || 1, 'DA_CHOT_BANSAO') : tenBanSao(ma, this.verNext(ma), 'NHAP');
    try { msg('Đang tạo bản sao…', 'info'); const b = await taiBanSao(name); this.renderBs(); msg(`Đã tải ${b.ten} (${fmtN(b.n / 1024, 0)} KB) về thư mục Downloads.`, 'ok'); }
    catch (e) { fail(e); msg('Không tạo được bản sao tự động – dùng File → Save a Copy.', 'warn'); }
  },
  renderCond() {
    const loai = { both: 'bầu HĐQT và BKS', hdqt: 'chỉ bầu HĐQT', bks: 'chỉ bầu BKS', none: 'không bầu cử – chỉ xét tờ trình' }[S.bau || 'both'];
    $('chDk').innerHTML = `<div class="small" style="margin-bottom:4px">Kỳ này: <b>${loai}</b> <span class="muted">(đổi ở Thiết lập đại hội, B15)</span></div>` +
      this.cond.map((c, i) => c[1]() ? `<div><span class="chip ok">✔</span> ${esc(c[0])}</div>`
        : `<div class="item" style="cursor:default"><span class="chip err">✘</span> ${esc(c[0])}${c[2] ? `<small>Còn thiếu: ${esc(c[2])}</small>` : ''}${c[3] && !this.locked ? `<button class="btn auto" data-dk="${i}" style="margin-top:4px">Đến ${esc(PAGES[c[3]].title)} ›</button>` : ''}</div>`).join('') +
      this.nhac.map(t => `<div class="banner warn small" style="margin-top:4px">${esc(t)}</div>`).join('') +
      (this.ksBad ? '<div class="banner err small" style="margin-top:4px">13_KIEM_SOAT còn mục KHÔNG HỢP LỆ – nên xử lý trước khi chốt.</div>' : '');
    $('chDk').querySelectorAll('[data-dk]').forEach(b => b.onclick = async () => { const c = this.cond[+b.dataset.dk]; await show(c[3], c[4]); const o = c[5] && ($(c[5]) || document.querySelector(c[5])); if (o) { o.scrollIntoView({ block: 'center' }); o.focus(); } });
  },
  // ----- chốt từng phần -----
  phanDk(p) {                                       // điều kiện còn thiếu của một phần
    if (p === 'td') return this.soCD > 0 ? [] : [['Có cổ đông dự họp', null, 'chưa có lượt check-in nào', 'checkin']];
    const L = this.cond.filter(c => c[6] === p && !c[1]());
    // tỷ lệ tờ trình chưa chốt mẫu số còn chạy theo số CP dự họp → phải chốt mẫu số hoặc chốt phần Tham dự trước
    if (p === 'tt' && (this.chuaMau || []).length && !phanChot('td')) L.push(['Mẫu số tính tỷ lệ đã cố định', null, this.cachTT ? 'chốt phần Tham dự trước, vì cách tính đang chọn phụ thuộc số CP dự họp' : 'chốt mẫu số ở Tờ trình & kết quả, hoặc chốt phần Tham dự trước', 'totrinh']);
    return L;
  },
  renderPhan() {
    const P = ['td', ...(this.coTT || phanChot('tt') ? ['tt'] : []), ...(S.bau !== 'none' || phanChot('bc') ? ['bc'] : [])], mo = { td: 'Danh sách cổ đông, check-in, ủy quyền', tt: 'Nội dung tờ trình, phiếu biểu quyết, kết quả', bc: 'Ứng viên, phiếu bầu, bầu lại' };
    $('chPhGt').hidden = this.locked;
    $('chPhan').innerHTML = this.locked ? '<div class="small muted">Cả kỳ đã chốt.</div>' : P.map(p => {
      const x = PHANS()[p], on = phanChot(p), thieu = on ? [] : this.phanDk(p);
      return `<div class="item" style="cursor:default"><span class="chip ${on ? 'ok' : 'gray'}">${!on ? 'Chưa chốt' : x.on ? '🔒 Đã chốt' : 'Chốt dở – bấm Mở lại'}</span> <b>${PHAN[p].ten}</b><small>${mo[p]}${on && x.on ? ` · chốt ${esc(fmtDT(x.luc))} · ${esc(x.boi || '')}` : ''}</small>
        ${thieu.map(c => `<small>Còn thiếu: ${esc(c[2] || c[0])}</small>`).join('')}
        ${on ? `<div class="field" style="margin-top:4px"><input id="chLd_${p}" placeholder="Lý do mở lại (không bắt buộc)"></div>` : ''}
        <button class="btn auto ${on ? 'danger' : 'blue'}" id="chPh_${p}" style="margin-top:4px" ${thieu.length ? 'disabled' : ''}>${on ? 'Mở lại phần này' : 'Chốt phần này'}</button></div>`;
    }).join('');
    P.forEach(p => { const b = $('chPh_' + p); if (b) b.onclick = () => phanChot(p) ? this.moLai(p) : this.chotPhan(p); });
  },
  async chotPhan(p) {
    if (!requireUser()) return;
    try { await loadState(); await this.load(true); } catch (e) { return fail(e); }
    if (this.locked || phanChot(p)) return;
    const thieu = this.phanDk(p); if (thieu.length) return msg(`Chưa chốt được phần ${PHAN[p].ten}: ` + thieu.map(c => c[2] || c[0]).join('; '), 'err');
    await busy($('chPh_' + p), 'Đang chốt…', async () => {
      try { await khoaPhan(p); await logNK(PHAN[p].sheets.join(', ').slice(0, 60), `CHỐT PHẦN ${PHAN[p].ten.toUpperCase()}`); }
      catch (e) { return fail(e); }
      await refresh(true); msg(`Đã chốt phần ${PHAN[p].ten}. Nhớ Lưu (Ctrl+S).`, 'ok');
    });
  },
  async moLai(p) {
    if (!requireUser()) return;
    const ld = $('chLd_' + p).value.trim();
    try { await loadState(); await this.load(true); } catch (e) { return fail(e); }
    if (this.locked || !phanChot(p)) return;
    // tờ trình đã chốt mà mẫu số còn chạy theo CP dự họp: thêm check-in sẽ làm đổi kết quả đã chốt
    if (p === 'td' && phanChot('tt') && (this.chuaMau || []).length) return msg('Phần Biểu quyết tờ trình đã chốt nhưng tỷ lệ còn tính theo số CP dự họp – sửa tham dự sẽ làm đổi kết quả đó. Mở lại phần Biểu quyết tờ trình trước.', 'err');
    await busy($('chPh_' + p), 'Đang mở…', async () => {
      try { await moPhan(p); await logNK(PHAN[p].sheets.join(', ').slice(0, 60), `MỞ LẠI PHẦN ${PHAN[p].ten.toUpperCase()}`, ld); }
      catch (e) { return fail(e); }
      await refresh(true); msg(`Đã mở lại phần ${PHAN[p].ten}. Sửa xong nhớ chốt lại.`, 'warn');
    });
  },
  // ----- chốt toàn kỳ -----
  buoc(i, loi, chot) {                              // hiện tiến độ; loi = bước i bị hỏng; chot = kỳ đã chốt và khóa thật
    const T = ['Kiểm tra điều kiện, dò ô nhập liệu', 'Lưu trữ kết quả vào 17_LUU_TRU_KY', 'Ghi trạng thái ĐÃ CHỐT', 'Khóa dữ liệu bằng mật khẩu', 'Tải bản sao về Downloads'];
    if (!$('chBuoc')) return;                       // người dùng đã sang màn khác: vẫn chốt tiếp, kết quả báo bằng thông báo chung
    $('chBuoc').innerHTML = `<div class="card small">${T.map((t, j) => `<div>${j < i ? '✔' : j === i ? (loi ? '✘' : '⏳') : '·'} ${t}${j === i && loi ? `<br><b>${esc(loi)}</b>` : ''}</div>`).join('')}${!loi ? '' : `<div style="margin-top:4px">${khoaDo() ? 'Khóa dở dang: nhập mật khẩu vừa đặt ở dưới rồi bấm <b>Phục hồi</b>, sau đó chốt lại.' : chot ? 'Kỳ <b>đã chốt và khóa</b>; chỉ bước sau đó bị lỗi.' : 'Kỳ vẫn <b>CHƯA CHỐT</b>, dữ liệu nhập còn nguyên. Xử lý xong thì bấm chốt lại.'}</div>`}</div>`;
  },
  async lock() {
    if (this.dangChot || !requireUser()) return;
    try { await loadState(); await this.load(true); } catch (e) { return fail(e); }      // xét lại điều kiện theo số liệu mới nhất
    if (khoaDo()) return msg(KHOA_DO, 'err');
    if (this.locked) return msg('Kỳ này đã chốt.', 'info');
    if ((KY() || {}).xoaDo) return msg('Lần kết thúc kỳ trước xóa chưa xong – vào Kỳ đại hội để xóa nốt hoặc giữ lại dữ liệu đang có.', 'err');
    if ((KY() || {}).trangThai === 'CHO_KY_MOI') return msg('File đang chờ kỳ mới – vào Kỳ đại hội, bấm Tạo kỳ mới trước.', 'err');
    const miss = this.cond.filter(c => !c[1]());
    if (miss.length) return msg('Chưa đủ điều kiện chốt:\n– ' + miss.map(c => c[0] + (c[2] ? ': ' + c[2] : '')).join('\n– '), 'err');
    const ma = $('chKyMa').value.trim(), ten = $('chKyTen').value.trim(), pw = $('chPw').value;
    if (!ma) { $('chKyMa').focus(); return msg('Nhập mã kỳ đại hội.', 'err'); }
    if (((KY() || {}).lichSu || []).some(x => String(x.ma) === ma)) { $('chKyMa').focus(); return msg(`Mã ${ma} là của kỳ đã lưu trước đây – đặt mã khác để không ghi đè.`, 'err'); }
    if (pw.length < 4) { $('chPw').focus(); return msg('Mật khẩu khóa tối thiểu 4 ký tự.', 'err'); }
    if (pw !== $('chPw2').value) { $('chPw2').focus(); return msg('Hai lần nhập mật khẩu không khớp.', 'err'); }
    const ltPw = $('chLtPw').value || pw;            // để trống = trùng mật khẩu khóa
    if (ltPw.length < 4) { $('chLtPw').focus(); return msg('Mật khẩu lưu trữ tối thiểu 4 ký tự.', 'err'); }
    // có trong lưu trữ nhưng không phải kỳ này, hoặc là kỳ này nhưng số liệu đang có ít hơn bản đã lưu (từng xóa dở)
    const k0 = KY() || {}, de = ((LTI() || {}).ky || []).some(x => String(x) === ma) && (String(k0.ma || '') !== ma || k0.hoiDe === ma || k0.trangThai === 'DA_CHOT');
    if (!confirm2($('chLock'), de ? `Bấm lại: CHỐT, ghi đè lưu trữ ${ma}` : 'Bấm lại để CHỐT & KHÓA')) { if (de) msg(`Lưu trữ đã có kỳ ${ma}${k0.hoiDe === ma ? ', và dữ liệu trong file từng bị xóa dở nên có thể thiếu so với bản đã lưu' : ' (thường là từ lần chốt trước chưa thành)'}. Chắc chắn muốn thay bằng số liệu đang có thì bấm lại, nếu không thì đổi mã kỳ.`, 'warn'); return; }
    this.dangChot = true; $('chLock').disabled = $('chUnlock').disabled = true;
    try { await this.chotKy(ma, ten, pw, ltPw, $('chLtDh').checked); } finally { this.dangChot = false; if (S.pageObj === this && $('chLock')) await this.load(true).catch(() => { }); }
  },
  async chotKy(ma, ten, pw, ltPw, duHop) {
    const kyCu = KY(); let daGhi = false, b = 0;
    try {
      this.buoc(b);
      const cu = KHOA(); await sset(Object.assign({ dhd_dangchot: Date.now() }, cu && !cu.on && !cu.dang ? { dhd_khoa: null } : {}));   // bản đồ cũ còn lại sau lần mở chốt bằng bản trước: bỏ, kẻo bị hiểu là khóa dở
      await nkTinhTrang(false, 20).catch(e => console.warn('nkTinhTrang', e));      // ghi nốt và chừa sẵn chỗ: bảng nhật ký dài thêm SAU khi dò thì các dòng mới không bị khóa
      const q = await quetKhoa(), t = nowSerial();   // dò trước khi ghi bất cứ gì: hỏng ở đây thì file chưa đổi
      this.buoc(b = 1);
      // ghi lưu trữ trước – nếu sai mật khẩu lưu trữ thì dừng, chưa chốt gì
      const lt = await luuTruKy(ma, ten, t, S.user, ltPw, duHop);
      const ver = this.verNext(ma), bsName = tenBanSao(ma, ver, 'DA_CHOT');
      this.buoc(b = 2); daGhi = true;
      await write([[SH.TT, 'B44:B47', [['Đã lưu'], ['ĐÃ CHỐT'], [S.user], [t]]]]);
      await logNK('01_THONG_TIN!B45', `CHỐT KẾT QUẢ – kỳ ${ma} phiên bản v${ver} (khóa mật khẩu)`, '', bsName);
      let nk = null;                                 // khóa xong là nhật ký không nhận nữa → dòng CHỐT phải vào sheet trước khi khóa
      for (let i = 0; i < 4; i++) { nk = await nkTinhTrang().catch(() => null); if (nk && !nk.cho) break; await new Promise(r => setTimeout(r, 700)); }
      const old = KY() || {};
      await sset({ dhd_ky: { ma, ten, trangThai: 'DA_CHOT', chotLuc: t, chotBoi: S.user, url: docUrl(), file: fileName(docUrl()), tomTat: await tomTatKy(), lichSu: old.lichSu || [], taoLuc: old.taoLuc || '', phienBan: ver, banSao: old.banSao || [] } });
      this.buoc(b = 3); await hardLock(pw, q); daGhi = false; await sset({ dhd_dangchot: null }).catch(() => { }); this.buoc(b = 4);
      ['chPw', 'chPw2', 'chLtPw'].forEach(id => { if ($(id)) $(id).value = ''; });
      // bản sao tự động sau khi đã khóa – bản sao mang đúng trạng thái ĐÃ CHỐT
      let bsMsg;
      try { const bs = await taiBanSao(bsName, { phienBan: ver }); bsMsg = `Đã tải bản sao <b>${bs.ten}</b> về thư mục Downloads.`; }
      catch (e) { console.warn(e); bsMsg = `<b>Chưa tạo được bản sao tự động</b> – hãy dùng File → Save a Copy, đặt tên ${bsName}.`; }
      if ($('chBuoc')) $('chBuoc').innerHTML = ''; await refresh(false);
      msg(`Đã CHỐT và KHÓA dữ liệu kỳ ${ma} – phiên bản v${ver}. Đã lưu ${lt.n} dòng vào 17_LUU_TRU_KY${lt.moi ? ` (sheet mới tạo – mật khẩu lưu trữ ${ltPw === pw ? 'trùng mật khẩu khóa kỳ' : 'là mật khẩu vừa đặt'})` : ''}.\n${bsMsg.replace(/<\/?b>/g, '')}\nBấm Lưu (Ctrl+S) để ghi vào file đang mở. Khi nào muốn dọn file cho kỳ sau thì vào Kỳ đại hội.${!nk || nk.cho ? '\nLƯU Ý: Excel không nhận nhật ký lúc chốt nên 14_NHAT_KY thiếu dòng cuối. Số liệu đã chốt không bị ảnh hưởng. Muốn đủ nhật ký thì mở chốt rồi chốt lại, trước khi đóng file.' : ''}`, !nk || nk.cho ? 'warn' : 'ok');
    } catch (e) {
      await sset({ dhd_dangchot: null }).catch(() => { });
      if (daGhi && !khoaDo()) {                    // đã ghi ĐÃ CHỐT nhưng khóa không thành → trả về CHƯA CHỐT. Còn khóa dở thì để Phục hồi làm
        try {
          await write([[SH.TT, 'B44:B47', [['Chưa'], ['CHƯA CHỐT'], [''], ['']]]]); await sset({ dhd_ky: kyCu });
          await logNK('01_THONG_TIN!B45', 'CHỐT KHÔNG THÀNH – đã trả về CHƯA CHỐT', String(e.message || e).slice(0, 120)); await refresh(false);
        } catch (x) { console.warn('hoàn tác chốt', x); }
      }
      if (b === 1 && ltPw === pw && /mật khẩu lưu trữ/i.test(e.message)) { e = new Error('Mật khẩu lưu trữ không trùng mật khẩu khóa vừa gõ. Nhập mật khẩu lưu trữ đã đặt trước đây vào ô "Mật khẩu lưu trữ".'); if ($('chLtPw')) $('chLtPw').focus(); }
      this.buoc(b, e.message || String(e), !!(KHOA() && KHOA().on)); fail(e);
    }
  },
  async unlock() {
    if (!requireUser()) return;
    $('chWhyF').hidden = false;
    await brKhoa().catch(() => { }); if (khoaCho()) return msg(`Đang khóa dữ liệu ở cửa sổ khác, hoặc lần chốt vừa bị dừng – chờ ${khoaCho()} giây rồi thử lại.`, 'warn');
    const dd = khoaDo(), why = $('chWhy').value.trim() || (dd ? 'Lần chốt trước bị dừng giữa chừng' : ''), pw = $('chUpw').value;
    if ((dd || (KHOA() && KHOA().on)) && !pw) { $('chUpw').focus(); return msg('Nhập mật khẩu khóa kỳ.', 'err'); }
    if (!why) { $('chWhy').focus(); return msg('Nhập lý do mở chốt.', 'err'); }
    if (!confirm2($('chUnlock'), dd ? 'Bấm lại để PHỤC HỒI' : 'Bấm lại để MỞ CHỐT')) return;
    try {
      if (dd) await phucHoiKhoa(pw); else await hardUnlock(pw);
      await write([[SH.TT, 'B45:B47', [['CHƯA CHỐT'], [''], ['']]]]);
      await logNK('01_THONG_TIN!B45', dd ? 'PHỤC HỒI SAU LẦN CHỐT BỊ DỪNG' : 'MỞ CHỐT KẾT QUẢ', why);
      const k = KY(); if (k) { k.trangThai = 'MO_LAI'; await sset({ dhd_ky: k }); }
      $('chWhy').value = ''; $('chUpw').value = ''; $('chWhyF').hidden = true; $('chBuoc').innerHTML = '';
      await refresh(false); msg(dd ? 'Đã phục hồi như trước khi chốt, phần nào đã chốt riêng thì vẫn chốt. Kiểm tra lại rồi chốt lại.' : 'Đã mở chốt toàn bộ các phần. Mọi chỗ sửa sẽ tự ghi vào nhật ký. Sửa xong nhớ chốt lại và Lưu (Ctrl+S).', 'warn');
    } catch (e) { fail(e); }
  },
  async addLog() {
    if (!requireUser()) return;
    if (KHOA() && KHOA().on) return msg('Dữ liệu kỳ đã khóa – không ghi thêm nhật ký được. Mở chốt nếu thật sự cần.', 'err');
    const t = $('nkE').value.trim(); if (!t) return msg('Nhập nội dung ghi chú.', 'err');
    const loi = await logNK('Ghi chú', 'Ghi chú: ' + t); if (loi) { $('nkE').value = ''; return msg('Excel đang bận, ghi chú sẽ tự ghi vào nhật ký sau ít giây.', 'warn'); }
    $('nkE').value = ''; await this.load(true).catch(fail); msg('Đã ghi chú vào nhật ký.', 'ok');
  }
});
