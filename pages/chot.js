/* Chốt kết quả (01_THONG_TIN B44:B47) và nhật ký (14_NHAT_KY) */
page('chot', {
  title: 'Chốt & nhật ký',
  async mount(el) {
    el.innerHTML = `
      <div id="chSt"></div>
      <h3>Điều kiện chốt</h3><div id="chDk"></div>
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
      <div class="card" id="chWhyF" hidden>
        <div class="field"><label>Mật khẩu khóa kỳ</label><input id="chUpw" type="password" autocomplete="off"></div>
        <div class="field"><label>Lý do mở chốt (bắt buộc)</label><input id="chWhy"></div>
      </div>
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
    $('chKyMa').oninput = () => this.renderBs();
    await this.load();
  },
  async load(quiet) {
    const r = await read({
      tt: [SH.TT, 'B44:B47'], qh: [SH.KQH, 'Q6:Q37'], jh: [SH.KQH, 'J6:J25'], qb: [SH.KQB, 'Q6:Q37'], jb: [SH.KQB, 'J6:J25'],
      ks: [SH.KS, 'A3:F3'], nk: [SH.NK, 'A5:H104']
    });
    const [b44, b45, b46, b47] = r.tt.map(v => v[0]);
    $('chSt').innerHTML = `<div class="banner ${b45 === 'ĐÃ CHỐT' ? 'err' : 'ok'}">${esc(b45 || 'CHƯA CHỐT')}${b46 ? ' · ' + esc(b46) : ''}${b47 ? ' · ' + esc(fmtDT(b47)) : ''}</div>`;
    // Điều kiện chốt theo "Kỳ này có bầu cử" (01_THONG_TIN!B15) + tờ trình (nếu có)
    const H = bauHas('hdqt') && S.bau !== 'none', B = bauHas('bks') && S.bau !== 'none';
    const choH = H ? r.jh.filter(v => String(v[0]).startsWith('CHỜ')).length : 0, choB = B ? r.jb.filter(v => String(v[0]).startsWith('CHỜ')).length : 0;
    // mỗi điều kiện: [tên, đạt?, còn thiếu gì, màn cần tới, tham số, ô cần tới]
    this.cond = []; this.nhac = [];
    const Q = (q, n) => q[n - 6][0];
    if (H) this.cond.push(['Kết quả HĐQT đủ điều kiện xác định (07!Q24)', () => Q(r.qh, 24) === true, Q(r.qh, 37), 'kiemphieu', 'hdqt']);
    if (B) this.cond.push(['Kết quả BKS đủ điều kiện xác định (08!Q24)', () => Q(r.qb, 24) === true, Q(r.qb, 37), 'kiemphieu', 'bks']);
    if (H || B) this.cond.push([`Không còn ứng viên "CHỜ…" (${[H ? 'HĐQT ' + choH : '', B ? 'BKS ' + choB : ''].filter(Boolean).join(', ')})`, () => choH + choB === 0, 'còn ứng viên chờ bầu lại hoặc chờ Ban kiểm phiếu', 'ketqua', choH ? 'hdqt' : 'bks']);
    // 07/08!Q24 không xét số ghế → phải chặn ở đây, nếu không sẽ chốt được kỳ bầu 0 ghế
    for (const [co, q, ten, o9] of [[H, r.qh, 'HĐQT', 9], [B, r.qb, 'BKS', 10]]) if (co) {
      if (!(num(Q(q, 6)) >= 1)) this.cond.push([`Đã nhập số thành viên ${ten} cần bầu`, () => false, `ô B${o9} ở Thiết lập đại hội đang trống hoặc bằng 0`, 'setup', undefined, `#stForm [data-r="${o9}"]`]);
      else if (String(Q(q, 37)).startsWith('THIẾU')) this.nhac.push(`Bầu ${ten}: ${Q(q, 37)}. Vẫn chốt được, nhưng nên có quyết định của Ban kiểm phiếu / Đoàn chủ tịch trước.`);
    }
    for (const [co, q, ten] of [[H, r.qh, 'HĐQT'], [B, r.qb, 'BKS']]) if (!co && num(Q(q, 9)) > 0) this.nhac.push(`Kỳ này không bầu ${ten} nhưng sheet kiểm phiếu còn ${num(Q(q, 9))} phiếu bầu cũ. Số phiếu này không vào kết quả và lưu trữ, sẽ được xóa khi sang kỳ mới. Nếu thật ra có bầu ${ten} thì đổi ở Thiết lập đại hội (B15) trước khi chốt.`);
    const ex = await sheetsExist([SH.TTR]);
    if (ex[SH.TTR]) {
      const t = await read({ i: [SH.TTR, 'C3:I4'], n: [SH.TTR, 'B6:B35'], l: [SH.TTR, 'L3'], m: [SH.TTR, 'T6:T35'] }), [a, b] = t.i;
      if (t.n.some(v => v[0] !== '')) {
        const thieu = [num(a[4]) > 0 && `còn ${a[4]} phiếu lỗi`, b[0] !== '' && num(b[0]) !== num(a[2]) && `Ban kiểm phiếu đếm ${b[0]} tờ, đã nhập ${a[2]} tờ`, a[0] !== 'Đã nhập xong' && `đã nhập ${a[2]} phiếu, trạng thái còn "${a[0] || 'trống'}" – nhập hết phiếu thì chọn "Đã nhập xong" rồi Lưu trạng thái`].filter(Boolean);
        this.cond.push(['Biểu quyết tờ trình có kết quả chính thức (15_TO_TRINH!I3)', () => a[6] === true, thieu.join('; '), num(a[4]) > 0 ? 'kpbq' : 'totrinh', undefined, 'ttSt']);
        if (a[0] === 'Đã nhập xong' && num(a[2]) === 0) this.nhac.push('Chưa nhập phiếu biểu quyết tờ trình nào. Chỉ đúng khi mọi tờ trình đều dùng "Phần còn lại tính là".');
        const chua = String(t.l[0][0]).startsWith('Có') ? t.n.map((v, i) => v[0] !== '' && !(num(t.m[i][0]) > 0) ? i + 1 : 0).filter(Boolean) : [];
        if (chua.length) this.nhac.push(`Tờ trình số ${ltGomSo(chua)} chưa chốt mẫu số lúc biểu quyết, đang tính theo CP dự họp hiện tại.`);
      }
    }
    if (!this.cond.length) this.cond.push(['Có ít nhất một nội dung để chốt (bầu cử hoặc tờ trình)', () => false, 'kỳ này không bầu cử và chưa có tờ trình', 'totrinh']);
    this.ksBad = r.ks[0][5] === 'KHÔNG HỢP LỆ';
    this.locked = b45 === 'ĐÃ CHỐT';
    this.renderCond();
    $('chLock').disabled = b45 === 'ĐÃ CHỐT'; $('chUnlock').disabled = b45 !== 'ĐÃ CHỐT';
    $('chLockF').hidden = b45 === 'ĐÃ CHỐT';
    const k = KY(), kh = KHOA();
    if (!quiet) {
      const ngay = (await read({ d: [SH.TT, 'B5'] })).d[0][0];
      const nam = isNum(ngay) && ngay ? serialToDate(ngay).getUTCFullYear() : new Date().getFullYear();
      $('chKyMa').value = (k && k.ma) || String(nam);
      $('chKyTen').value = (k && k.ten) || `ĐHĐCĐ năm ${nam}`;
    }
    this.renderBs();
    this.ltHas = await ltExists();
    $('chLtLbl').textContent = this.ltHas ? 'Mật khẩu lưu trữ (đã đặt từ kỳ trước) *' : 'Đặt mật khẩu lưu trữ (để trống = dùng mật khẩu khóa kỳ)';
    $('chLtHint').innerHTML = this.ltHas
      ? `Sheet lưu trữ đang có ${(LTI() && LTI().ky || []).length || 'các'} kỳ. Cần mật khẩu này để ghi thêm kỳ mới; ai muốn sửa dữ liệu kỳ cũ trên sheet cũng phải có mật khẩu này.`
      : 'Mật khẩu này dùng cho sheet lưu trữ qua <b>mọi kỳ sau</b> – ghi lại cẩn thận.';
    if (kh && kh.on) $('chSt').innerHTML += `<div class="banner err small">🔒 Dữ liệu đang KHÓA bằng mật khẩu${kh.boi ? ' – ' + esc(kh.boi) : ''}${kh.luc ? ' · ' + esc(fmtDT(kh.luc)) : ''}</div>`;
    const L = r.nk.map((v, i) => ({ row: 5 + i, v })).filter(x => x.v[1] !== '');
    this.nkFree = r.nk.findIndex(v => v[1] === '' || v[1] == null);
    $('nkList').innerHTML = `<div class="small muted">${L.length} / 100 dòng</div>` + L.slice().reverse().map(x =>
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
  async lock() {
    if (!requireUser()) return;
    try { await loadState(); await this.load(true); } catch (e) { return fail(e); }      // xét lại điều kiện theo số liệu mới nhất
    const miss = this.cond.filter(c => !c[1]());
    if (miss.length) return msg('Chưa đủ điều kiện chốt:\n– ' + miss.map(c => c[0] + (c[2] ? ': ' + c[2] : '')).join('\n– '), 'err');
    const ma = $('chKyMa').value.trim(), ten = $('chKyTen').value.trim(), pw = $('chPw').value;
    if (!ma) { $('chKyMa').focus(); return msg('Nhập mã kỳ đại hội.', 'err'); }
    if (pw.length < 4) { $('chPw').focus(); return msg('Mật khẩu khóa tối thiểu 4 ký tự.', 'err'); }
    if (pw !== $('chPw2').value) { $('chPw2').focus(); return msg('Hai lần nhập mật khẩu không khớp.', 'err'); }
    const ltPw = $('chLtPw').value || (this.ltHas ? '' : pw);
    if (this.ltHas && !ltPw) { $('chLtPw').focus(); return msg('Nhập mật khẩu lưu trữ (đã đặt ở kỳ trước).', 'err'); }
    if (ltPw.length < 4) { $('chLtPw').focus(); return msg('Mật khẩu lưu trữ tối thiểu 4 ký tự.', 'err'); }
    if (!confirm2($('chLock'), 'Bấm lại để CHỐT & KHÓA')) return;
    const kyCu = KY(); let daGhi = false;
    try {
      msg('Đang ghi lưu trữ, chốt và khóa dữ liệu…', 'info');
      const t = nowSerial();
      // ghi lưu trữ trước – nếu sai mật khẩu lưu trữ thì dừng, chưa chốt gì
      const lt = await luuTruKy(ma, ten, t, S.user, ltPw, $('chLtDh').checked);
      const ver = this.verNext(ma), bsName = tenBanSao(ma, ver, 'DA_CHOT');
      daGhi = true;
      await write([[SH.TT, 'B44:B47', [['Đã lưu'], ['ĐÃ CHỐT'], [S.user], [t]]]]);
      await logNK('01_THONG_TIN!B45', `CHỐT KẾT QUẢ – kỳ ${ma} phiên bản v${ver} (khóa mật khẩu)`, '', bsName);
      const old = KY() || {};
      await sset({ dhd_ky: { ma, ten, trangThai: 'DA_CHOT', chotLuc: t, chotBoi: S.user, url: docUrl(), file: fileName(docUrl()), tomTat: await tomTatKy(), lichSu: old.lichSu || [], taoLuc: old.taoLuc || '', phienBan: ver, banSao: old.banSao || [] } });
      await hardLock(pw); daGhi = false;
      $('chPw').value = $('chPw2').value = $('chLtPw').value = '';
      // bản sao tự động sau khi đã khóa – bản sao mang đúng trạng thái ĐÃ CHỐT
      let bsMsg;
      try { msg('Đang tạo bản sao ' + bsName + '…', 'info'); const b = await taiBanSao(bsName, { phienBan: ver }); bsMsg = `Đã tải bản sao <b>${b.ten}</b> về thư mục Downloads.`; }
      catch (e) { console.warn(e); bsMsg = `<b>Chưa tạo được bản sao tự động</b> – hãy dùng File → Save a Copy, đặt tên ${bsName}.`; }
      await refresh(false);
      msg(`Đã CHỐT và KHÓA dữ liệu kỳ ${ma} – phiên bản v${ver}. Đã lưu ${lt.n} dòng vào 17_LUU_TRU_KY${lt.moi ? ` (sheet mới tạo – mật khẩu lưu trữ ${ltPw === pw ? 'trùng mật khẩu khóa kỳ' : 'là mật khẩu vừa đặt'})` : ''}.\n${bsMsg.replace(/<\/?b>/g, '')}\nBấm Lưu (Ctrl+S) để ghi vào file đang mở.`, 'ok');
    } catch (e) {
      if (daGhi) {                                 // đã ghi ĐÃ CHỐT nhưng khóa không thành → trả về CHƯA CHỐT, không để lửng
        try {
          await write([[SH.TT, 'B44:B47', [['Chưa'], ['CHƯA CHỐT'], [''], ['']]]]); await sset({ dhd_ky: kyCu });
          await logNK('01_THONG_TIN!B45', 'CHỐT KHÔNG THÀNH – đã trả về CHƯA CHỐT', String(e.message || e).slice(0, 120)); await refresh(false);
        } catch (x) { console.warn('hoàn tác chốt', x); }
      }
      fail(e);
    }
  },
  async unlock() {
    if (!requireUser()) return;
    $('chWhyF').hidden = false;
    const why = $('chWhy').value.trim(), pw = $('chUpw').value;
    if (KHOA() && KHOA().on && !pw) { $('chUpw').focus(); return msg('Nhập mật khẩu khóa kỳ.', 'err'); }
    if (!why) { $('chWhy').focus(); return msg('Nhập lý do mở chốt.', 'err'); }
    if (!confirm2($('chUnlock'), 'Bấm lại để MỞ CHỐT')) return;
    try {
      await hardUnlock(pw);
      await write([[SH.TT, 'B45:B47', [['CHƯA CHỐT'], [''], ['']]]]);
      await logNK('01_THONG_TIN!B45', 'MỞ CHỐT KẾT QUẢ', why);
      const k = KY(); if (k) { k.trangThai = 'MO_LAI'; await sset({ dhd_ky: k }); }
      $('chWhy').value = ''; $('chUpw').value = ''; $('chWhyF').hidden = true;
      await refresh(false); msg('Đã mở chốt – nhớ ghi rõ nội dung sửa vào nhật ký, chốt lại và Lưu (Ctrl+S).', 'warn');
    } catch (e) { fail(e); }
  },
  async addLog() {
    if (!requireUser()) return;
    if (KHOA() && KHOA().on) return msg('Dữ liệu kỳ đã khóa – không ghi thêm nhật ký được. Mở chốt nếu thật sự cần.', 'err');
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
