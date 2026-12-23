/* Kỳ đại hội – xem kỳ hiện tại, lịch sử các kỳ đã chốt, xóa dữ liệu kỳ cũ để chuẩn bị kỳ mới (giữ quy tắc tính tỷ lệ) */

// Các ô QUY TẮC – không bao giờ xóa; đọc trước và sau khi xóa để đối chiếu
const KY_QT = {
  dl: [SH.DL, 'A5:E50'], bau: [SH.TT, 'B15'], ny: [SH.TT, 'B19:B20'], phieu: [SH.TT, 'B22:B29'], trung: [SH.TT, 'B50:B56']
};
const KY_QT_TT = { tt: [SH.TTR, 'L3:L4'], tl: [SH.TTR, 'C6:E35'], cl: [SH.TTR, 'S6:S35'] };

page('ky', {
  title: 'Kỳ đại hội',
  async mount(el) {
    el.innerHTML = `<div id="kyCur"></div>
      <div id="kyAct"></div>
      <h3>Lịch sử các kỳ đã chốt</h3><div id="kyHist"></div>`;
    await this.load();
  },
  async load(quiet) {
    if (quiet && ($('kyMa') || {}).offsetParent) return;      // đang điền form xóa thì không vẽ lại
    const k = KY(), kh = KHOA(), url = docUrl();
    const chot = (await read({ s: [SH.TT, 'B45'] })).s[0][0] === 'ĐÃ CHỐT';
    this.saoLuu = null;
    const tt = !k ? '<span class="chip gray">Chưa đặt mã kỳ</span>'
      : k.trangThai === 'DA_CHOT' ? '<span class="chip err">ĐÃ CHỐT</span>'
      : k.trangThai === 'MO_LAI' ? '<span class="chip warn">ĐÃ MỞ CHỐT LẠI</span>' : '<span class="chip ok">ĐANG NHẬP</span>';
    $('kyCur').innerHTML = `<div class="card">
      <div class="kv">
        <div>Kỳ hiện tại</div><div><b>${esc(k && k.ma ? k.ma : '—')}</b> ${k && k.ten ? '· ' + esc(k.ten) : ''}</div>
        <div>Trạng thái</div><div>${tt}${kh && kh.on ? ' <span class="chip err">🔒 Khóa mật khẩu</span>' : ''}</div>
        ${k && k.chotLuc ? `<div>Chốt lúc</div><div>${esc(fmtDT(k.chotLuc))} · ${esc(k.chotBoi || '')}</div>` : ''}
        ${k && k.file ? `<div>File lúc chốt</div><div class="small">${esc(k.file)}</div>` : ''}
        <div>File đang mở</div><div class="small">${esc(fileName(url) || '(chưa lưu)')}</div>
      </div></div>`;

    const bl = sget('dhd_banluu');
    if (bl) {
      $('kyAct').innerHTML = `<div class="banner warn">💾 Đây là <b>BẢN LƯU tự động</b> <b>${esc(bl.ten || '')}</b> – tạo lúc ${esc(fmtDT(bl.luc))}${bl.goc ? ' từ file ' + esc(bl.goc) : ''}.</div>
        <div class="small">Chỉ dùng để lưu trữ / đối chiếu. Muốn sang kỳ mới, mở <b>file chính</b> rồi vào Kỳ đại hội.</div>
        <div class="row" style="margin-top:6px"><button class="btn auto" id="kyPhuc">File chính bị hỏng? Dùng bản lưu này làm file chính</button></div>`;
      $('kyPhuc').onclick = () => this.phucHoi();
    } else await this.veXoa(k, chot);

    const H = (k && k.lichSu) || [];
    const all = (k && k.trangThai === 'DA_CHOT' ? [...H, k] : H).slice().reverse();
    $('kyHist').innerHTML = all.length ? all.map(x => {
      const t = x.tomTat || {};
      return `<div class="item"><b>Kỳ ${esc(x.ma)}</b> · ${esc(x.ten || '')}${x.trangThai === 'MO_LAI' ? ' <span class="chip warn">đã mở chốt, chưa chốt lại</span>' : x.trangThai === 'CHUA_CHOT' ? ' <span class="chip warn">lưu khi chưa chốt</span>' : ''}<br>
        <small>Đại hội ${esc(fmtD(t.ngayDH))}${t.diaDiem ? ' tại ' + esc(t.diaDiem) : ''} · CP dự họp ${esc(fmtN(t.cpDuHop, 0))} (${esc(fmtP(t.tyLe))}) · ${esc(t.soCD || '')} CĐ</small><br>
        <small>${x.trangThai === 'CHUA_CHOT' ? 'Lưu' : 'Chốt'} ${esc(fmtDT(x.chotLuc))} · ${esc(x.chotBoi || '')} · file: ${esc(x.file || '?')}</small>
        ${t.trungCuHDQT && t.trungCuHDQT.length ? `<br><small><b>HĐQT:</b> ${esc(t.trungCuHDQT.join(', '))}</small>` : ''}
        ${t.trungCuBKS && t.trungCuBKS.length ? `<br><small><b>BKS:</b> ${esc(t.trungCuBKS.join(', '))}</small>` : ''}
        ${t.toTrinh && t.toTrinh.length ? `<br><small><b>Tờ trình:</b> ${t.toTrinh.map(x => `số ${esc(x.so)} ${esc(fmtP(x.dy))} – ${esc(x.kq)}`).join('; ')}</small>` : ''}</div>`;
    }).join('') : '<div class="small muted">Chưa có kỳ nào được chốt.</div>';
  },

  async phucHoi() {
    if (!requireUser() || !confirm2($('kyPhuc'), 'Bấm lại để dùng làm file chính')) return;
    try { await sset({ dhd_banluu: null }); await refresh(false); msg('Đã bỏ dấu BẢN LƯU. Lưu file với tên mới (File → Save As) rồi dùng tiếp.', 'ok'); } catch (e) { fail(e); }
  },

  // đếm dữ liệu đang có của kỳ này
  async dem() {
    const ex = await sheetsExist([SH.TTR, SH.KBQ]); this.hasTT = ex[SH.TTR] && ex[SH.KBQ];
    const r = await read(Object.assign({
      cd: [SH.CD, `B5:B${R(SH.CD)}`], ci: [SH.CI, `E6:E${R(SH.CI)}`], h: [SH.KPH, `B6:B${R(SH.KPH)}`], b: [SH.KPB, `B6:B${R(SH.KPB)}`],
      lh: [SH.BLH, `B6:B${R(SH.BLH)}`], lb: [SH.BLB, `B6:B${R(SH.BLB)}`], uv: [SH.UV, 'D5:D44'], nk: [SH.NK, 'B5:B104']
    }, this.hasTT ? { t: [SH.TTR, 'B6:B35'], k: [SH.KBQ, `B${KBQ_FIRST}:B${R(SH.KBQ)}`] } : {}));
    const n = x => (r[x] || []).filter(v => v[0] !== '' && v[0] != null).length;
    return { cd: n('cd'), ci: n('ci'), bau: n('h') + n('b') + n('lh') + n('lb'), uv: n('uv'), nk: n('nk'), t: n('t'), bq: n('k') };
  },

  async veXoa(k, chot) {
    const d = await this.dem(), kh = KHOA(), khoa = kh && kh.on, coKQ = d.ci + d.bau + d.bq > 0;
    const r0 = await read({ d: [SH.TT, 'B5'], b: [SH.TT, 'A15:B15'] }); this.coB15 = String(r0.b[0][0]).startsWith('Kỳ này có bầu'); this.bauCu = r0.b[0][1];
    const b5 = r0.d[0][0], namCu = String(isNum(b5) && b5 ? serialToDate(b5).getUTCFullYear() : new Date().getFullYear());
    const nam = String((+(k && k.ma) || +namCu) + 1), ltCo = await ltExists();
    // đã chốt = đã ghi 17_LUU_TRU_KY; chưa chốt mà có dữ liệu → lưu trữ ngay trước khi xóa
    this.canLuu = !chot && coKQ; this.deMa = null;
    $('kyAct').innerHTML = `<h3>Chuẩn bị kỳ đại hội mới</h3>
      ${chot ? `<div class="banner ok small">Kỳ ${esc(k ? k.ma : '')} đã chốt, kết quả đã nằm trong 17_LUU_TRU_KY. Có thể xóa dữ liệu để sang kỳ mới.</div>`
        : coKQ ? `<div class="banner warn small">Kỳ này <b>CHƯA CHỐT</b>. Đại hội đã họp thật thì nên chốt trước; nếu không, bước xóa sẽ tự lưu kết quả vào 17_LUU_TRU_KY và ghi rõ "chưa chốt".</div>
          <button class="btn" id="kyGoChot">Đến Chốt & nhật ký ›</button>`
        : '<div class="banner info small">Chưa có check-in hay phiếu nào.</div>'}
      <button class="btn" id="kyMo">Xóa dữ liệu để chuẩn bị kỳ mới…</button>
      <div class="card" id="kyForm" hidden>
        <div class="field"><label>Mã kỳ mới</label><input id="kyMa" value="${esc(nam)}"></div>
        <div class="field"><label>Tên kỳ mới</label><input id="kyTen" value="ĐHĐCĐ năm ${esc(nam)}"></div>
        <div class="field"><label>Ngày họp kỳ mới (để trống nếu chưa có)</label><input id="kyNgay" type="date"></div>
        ${this.coB15 ? `<div class="field"><label>Kỳ mới có bầu cử HĐQT / BKS?</label><select id="kyBau"><option value="">— Chọn —</option>${BAU_OPTS.map(o => `<option>${esc(o)}</option>`).join('')}</select><span class="hint">Kỳ cũ: ${esc(this.bauCu || 'chưa chọn')}. Đổi lại được ở Thiết lập đại hội.</span></div>` : ''}
        ${khoa ? `<div class="field"><label>Mật khẩu khóa của kỳ ${esc(k ? k.ma : '')}</label><input id="kyPw" type="password" autocomplete="off"></div>` : ''}
        <b class="small">Luôn giữ – quy tắc và mẫu</b>
        <ul class="small" style="margin:4px 0 8px;padding-left:18px">
          <li>Tỷ lệ tiến hành đại hội lần 1, 2, 3 và tỷ lệ thông qua theo Điều lệ (00_DIEU_LE)</li>
          <li>Loại nghị quyết, tỷ lệ thông qua, cách so sánh ( &gt; / ≥ ), cách tính phiếu trống và phần còn lại của tờ trình</li>
          <li>Tiêu chí phiếu bầu, ngưỡng trúng cử, cách bầu lại, cách chia đều phiếu</li>
          <li>Tên công ty, số cổ phiếu, cổ phiếu quỹ, địa điểm, nhiệm kỳ, số ghế (nếu có bầu) – xem lại ở Thiết lập</li>
          <li>Mọi công thức, mẫu Word / Excel, và kết quả các kỳ trước (17_LUU_TRU_KY)</li>
        </ul>
        <b class="small">Sẽ xóa</b>
        <ul class="small" style="margin:4px 0 8px;padding-left:18px">
          <li>${fmtN(d.ci, 0)} lượt check-in, thông tin báo cáo tham dự</li>
          <li>${fmtN(d.bau, 0)} phiếu bầu, ${fmtN(d.bq, 0)} phiếu biểu quyết, mẫu số đã chốt, CP trừ thêm của tờ trình</li>
          <li>${fmtN(d.nk, 0)} dòng nhật ký, sổ in 18_IN_AN, phiếu đã dựng ở IN_TAM</li>
        </ul>
        <b class="small">Bạn chọn – đánh dấu để GIỮ LẠI</b><br>
        <label class="small"><input type="checkbox" id="kyKeepCD"> Danh sách ${fmtN(d.cd, 0)} cổ đông</label><br>
        <label class="small"><input type="checkbox" id="kyKeepTT2"> Nội dung ${fmtN(d.t, 0)} tờ trình</label><br>
        <label class="small" id="kyUvL"><input type="checkbox" id="kyKeepUV"> ${fmtN(d.uv, 0)} ứng viên</label><span class="small muted" id="kyUvN" hidden>Ứng viên cũ sẽ xóa vì kỳ mới không bầu cử</span><br>
        <label class="small"><input type="checkbox" id="kyKeepBKP"> Đoàn chủ tịch, Ban thư ký, Ban kiểm phiếu</label>
        ${this.canLuu ? `<hr>
        <b class="small">Lưu trữ kỳ cũ để tra cứu (ghi vào 17_LUU_TRU_KY ngay trước khi xóa)</b>
        <div id="kyLtF">
          <div class="field"><label>Mã kỳ cũ</label><input id="kyMaCu" value="${esc((k && k.ma) || namCu)}"></div>
          <div class="field"><label>Tên kỳ cũ</label><input id="kyTenCu" value="${esc((k && k.ten) || 'ĐHĐCĐ năm ' + namCu)}"></div>
          <div class="field"><label>${ltCo ? 'Mật khẩu lưu trữ (đã đặt trước đây)' : 'Đặt mật khẩu lưu trữ (tối thiểu 4 ký tự)'}</label><input id="kyLtPw" type="password" autocomplete="new-password"></div>
          ${ltCo ? '' : '<div class="field"><label>Nhập lại mật khẩu lưu trữ</label><input id="kyLtPw2" type="password" autocomplete="new-password"></div>'}
          <div class="small muted">Lưu kết quả bầu, tờ trình, từng lượt check-in, ủy quyền và ý kiến từng phiếu. Xem lại ở màn Tra cứu kỳ trước, không cần mật khẩu; mật khẩu chỉ để ghi thêm hoặc sửa.</div>
        </div>
        <label class="small"><input type="checkbox" id="kyBo"> Đây là dữ liệu tập dượt – không lưu trữ</label>` : ''}
        <hr>
        <b class="small">Bước 1 – Tải bản sao để phòng khi cần lại</b>
        <div class="row" style="margin-top:4px"><button class="btn blue" id="kySao">Tải bản sao</button></div>
        <div class="small" id="kySaoKq"></div>
        <label class="small"><input type="checkbox" id="kyTuSao"> Tôi đã thấy bản sao trong Downloads và mở được (hoặc đã tự Save a Copy)</label>
        <hr>
        <b class="small">Bước 2 – Xóa</b>
        <div class="field"><label>Gõ chữ XOA để xác nhận</label><input id="kyGo" autocomplete="off"></div>
        <div class="row"><button class="btn danger" id="kyInit">Xóa dữ liệu, sang kỳ mới</button></div>
        <div class="small muted" style="margin-top:4px">File trên đĩa chỉ thay đổi khi bạn bấm Lưu. Nếu file nằm trên OneDrive có AutoSave thì thay đổi ngay.</div>
      </div>`;
    if ($('kyGoChot')) $('kyGoChot').onclick = () => show('chot');
    $('kyMo').onclick = () => { $('kyForm').hidden = false; $('kyMo').hidden = true; $('kyMa').focus(); };
    if ($('kyBau')) $('kyBau').onchange = () => { const k = bauMode($('kyBau').value) === 'none'; $('kyUvL').hidden = k; $('kyUvN').hidden = !k; if (k) $('kyKeepUV').checked = false; };
    if ($('kyBo')) $('kyBo').onchange = () => { $('kyLtF').hidden = $('kyBo').checked; };
    $('kySao').onclick = () => busy($('kySao'), 'Đang tạo bản sao…', () => this.sao());
    $('kyInit').onclick = () => this.khoiTao();
    $('kyMa').oninput = () => { $('kyTen').value = 'ĐHĐCĐ năm ' + $('kyMa').value.trim(); };
  },

  async sao() {
    if (!requireUser()) return;
    const k = KY() || {};
    try {
      const b = await taiBanSao(tenBanSao(k.ma || 'KY', k.phienBan || 1, 'TRUOC_KHI_XOA'));
      $('kySaoKq').innerHTML = `✔ Đã gửi <b>${esc(b.ten)}</b> (${fmtN(b.n / 1024, 0)} KB) về Downloads. Hãy mở thử rồi đánh dấu ô dưới.`;
      msg('Đã tải bản sao ' + b.ten, 'ok');
    } catch (e) { fail(e); $('kySaoKq').textContent = 'Không tạo được bản sao tự động – dùng File → Save a Copy rồi đánh dấu ô dưới.'; }
  },

  docQT() { return read(Object.assign({}, KY_QT, this.hasTT ? KY_QT_TT : {})); },

  // Mở khóa (nếu có), xóa dữ liệu nhập của kỳ cũ, đặt kỳ mới; quy tắc tính tỷ lệ giữ nguyên và được đối chiếu lại
  async khoiTao() {
    if (!requireUser()) return;
    if (sget('dhd_banluu')) return msg('File này là BẢN LƯU tự động – chỉ để lưu trữ. Mở file chính rồi làm lại.', 'err');
    const k = KY() || {}, ma = $('kyMa').value.trim(), ten = $('kyTen').value.trim(), pw = $('kyPw') ? $('kyPw').value : '', khoa = KHOA() && KHOA().on;
    if (!ma) { $('kyMa').focus(); return msg('Nhập mã kỳ mới.', 'err'); }
    const bauMoi = $('kyBau') ? $('kyBau').value : '';
    if ($('kyBau') && !bauMoi) { $('kyBau').focus(); return msg('Chọn kỳ mới có bầu cử hay không.', 'err'); }
    const cu = [...(k.lichSu || []).map(x => x.ma), ...(k.chotLuc ? [k.ma] : []), ...((LTI() || {}).ky || [])].map(String);
    if (cu.includes(ma)) { $('kyMa').focus(); return msg(`Mã ${ma} đã dùng cho kỳ đã chốt – chọn mã khác để không ghi đè lưu trữ.`, 'err'); }
    const luu = this.canLuu && !$('kyBo').checked, maCu = luu ? $('kyMaCu').value.trim() : '', tenCu = luu ? $('kyTenCu').value.trim() : '', ltPw = luu ? $('kyLtPw').value : '';
    if (luu) {
      if (!maCu) { $('kyMaCu').focus(); return msg('Nhập mã kỳ cũ để lưu trữ.', 'err'); }
      if (maCu === ma) { $('kyMa').focus(); return msg('Mã kỳ mới phải khác mã kỳ cũ.', 'err'); }
      if (ltPw.length < 4) { $('kyLtPw').focus(); return msg('Nhập mật khẩu lưu trữ (tối thiểu 4 ký tự), hoặc đánh dấu là dữ liệu tập dượt.', 'err'); }
      if ($('kyLtPw2') && ltPw !== $('kyLtPw2').value) { $('kyLtPw2').focus(); return msg('Hai lần nhập mật khẩu lưu trữ không khớp.', 'err'); }
      if (cu.includes(maCu) && maCu !== String(k.ma) && this.deMa !== maCu) { this.deMa = maCu; $('kyMaCu').focus(); return msg(`Kỳ ${maCu} đã có trong lưu trữ. Đổi mã khác, hoặc bấm xóa lần nữa để GHI ĐÈ kỳ ${maCu} đã lưu.`, 'warn'); }
    }
    if (khoa && !pw) { $('kyPw').focus(); return msg('Nhập mật khẩu khóa của kỳ cũ.', 'err'); }
    if (!$('kyTuSao').checked) return msg('Làm Bước 1: tải bản sao, mở thử rồi đánh dấu xác nhận.', 'err');
    if (norm($('kyGo').value) !== 'xoa') { $('kyGo').focus(); return msg('Gõ chữ XOA vào ô xác nhận.', 'err'); }
    if (!confirm2($('kyInit'), 'Bấm lại để XÓA')) return;
    const ngay = inputToSerial($('kyNgay').value);
    const keepCD = $('kyKeepCD').checked, keepUV = $('kyKeepUV').checked, keepBKP = $('kyKeepBKP').checked, keepTT = $('kyKeepTT2').checked;
    const kq = await busy($('kyInit'), 'Đang xóa…', async () => {
      try {
        let luuK = null;
        const tatDt = await nqTatKy();                           // dừng nhận từ điện thoại trước khi lưu trữ và xóa, để lượt quét không lọt sang kỳ mới
        if (luu) {                                               // lưu trữ hỏng (sai mật khẩu…) → dừng, chưa xóa gì
          msg('Đang lưu trữ kỳ cũ…', 'info');
          const t = nowSerial(), boi = S.user + ' (chưa chốt)', tomTat = await tomTatKy();
          const lt = await luuTruKy(maCu, tenCu, t, boi, ltPw, true); this.deMa = maCu;
          luuK = { ma: maCu, ten: tenCu, trangThai: 'CHUA_CHOT', chotLuc: t, chotBoi: S.user, file: fileName(docUrl()), tomTat, n: lt.n };
        }
        msg('Đang xóa dữ liệu kỳ cũ…', 'info');
        const qt0 = await this.docQT(); if (bauMoi) qt0.bau = [[bauMoi]];      // ô B15 được đổi có chủ ý
        const truoc = JSON.stringify(qt0), hasTT = this.hasTT;
        // đang khóa: ô nhập đã bị đổi thành khóa → dùng bản đồ ghi lúc chốt; chưa khóa: quét ngay
        const map = khoa ? KHOA().map : (await scanUnlocked(await lockSheets())).map;
        // sheet → [dòng đầu, cột đầu] của vùng nhập cần xóa (03_UNG_VIEN giữ cột A = STT)
        const tu = { [SH.CI]: [6, 'A'], [SH.DK]: [6, 'A'], [SH.KPH]: [6, 'A'], [SH.KPB]: [6, 'A'], [SH.BLH]: [6, 'A'], [SH.BLB]: [6, 'A'], [SH.NK]: [5, 'A'] };
        if (!keepCD) tu[SH.CD] = [5, 'A'];
        if (!keepUV) tu[SH.UV] = [5, 'B'];
        if (hasTT) tu[SH.KBQ] = [KBQ_FIRST, 'A'];
        const cat = (a, [r0, c0]) => {
          const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a); if (!m) return null;
          const r2 = +(m[4] || m[2]), c1 = Math.max(colIndex(m[1]), colIndex(c0)), c2 = colIndex(m[3] || m[1]);
          return r2 < r0 || c2 < c1 ? null : `${colLetter(c1)}${Math.max(+m[2], r0)}:${colLetter(c2)}${r2}`;
        };
        await hardUnlock(pw, async ctx => {
          const wb = ctx.workbook, xoa = (n, a) => wb.worksheets.getItem(n).getRange(a).clear(Excel.ClearApplyTo.contents);
          const k58 = wb.worksheets.getItem(SH.TT).getRange('A58'); k58.load('values'); await ctx.sync();
          try { wb.application.suspendApiCalculationUntilNextSync(); } catch (e) { }
          for (const n in tu) (map[n] || []).map(a => cat(a, tu[n])).filter(Boolean).forEach(a => xoa(n, a));
          const tt = wb.worksheets.getItem(SH.TT);
          tt.getRange('B5').values = [[ngay]];
          if (bauMoi) tt.getRange('B15').values = [[bauMoi]];
          tt.getRange('B31:B34').values = [['Đang kiểm phiếu'], ['Đang kiểm phiếu'], [''], ['']];
          tt.getRange('B44:B47').values = [['Chưa'], ['CHƯA CHỐT'], [''], ['']];
          if (!keepBKP) { xoa(SH.TT, 'B36:B42'); if (String(k58.values[0][0]).startsWith('THÀNH PHẦN KÝ BỔ SUNG')) xoa(SH.TT, 'B59:B66'); }
          const bl = wb.worksheets.getItem(SH.BL);
          bl.getRange('B6').values = [['Chưa bầu lại']]; bl.getRange('D6').values = [['']];
          bl.getRange('B28').values = [['Chưa bầu lại']]; bl.getRange('D28').values = [['']];
          wb.worksheets.getItem(SH.BC).getRange('C5:C7').values = [[1], [''], ['']];
          if (hasTT) {
            wb.worksheets.getItem(SH.TTR).getRange('C3:C4').values = [['Đang kiểm phiếu'], ['']];
            xoa(SH.TTR, 'F6:F35'); xoa(SH.TTR, 'T6:U35');      // CP trừ thêm, mẫu số đã chốt: của riêng kỳ cũ
            if (!keepTT) xoa(SH.TTR, 'B6:B35');                // C:E (loại, tỷ lệ, so sánh) và S là quy tắc → giữ
          }
        });
        const cb = [];
        try { await iaClear(); } catch (e) { console.warn('iaClear', e); cb.push(`Chưa xóa được sổ in ${SH.IA} – xóa tay từ dòng 5.`); }
        try { await Excel.run(async ctx => { const o = ctx.workbook.worksheets.getItemOrNullObject(IN_SHEET); o.load('name'); await ctx.sync(); if (!o.isNullObject) { o.delete(); await ctx.sync(); } }); }
        catch (e) { console.warn('IN_TAM', e); cb.push(`Chưa xóa được sheet ${IN_SHEET} (phiếu đã dựng của kỳ cũ).`); }
        const cuK = Object.assign({}, k); delete cuK.lichSu;
        await sset({
          dhd_ky: { ma, ten, trangThai: 'DANG_NHAP', taoLuc: nowSerial(), taoBoi: S.user, lichSu: [...(k.lichSu || []), ...(luuK ? [luuK] : k.chotLuc ? [cuK] : [])] },
          dhd_khoa: null
        });
        if (JSON.stringify(await this.docQT()) !== truoc) cb.push('Có ô quy tắc khác trước khi xóa – so lại 01_THONG_TIN, 00_DIEU_LE, 15_TO_TRINH với bản sao.');
        await logNK('Kỳ đại hội', `KHỞI TẠO KỲ ${ma}${bauMoi ? ` (${bauMoi})` : ''}: xóa dữ liệu kỳ ${maCu || k.ma || 'trước'}${luuK ? ` (đã lưu ${luuK.n} dòng vào ${SH.LT})` : ''}`, `Giữ quy tắc tính tỷ lệ; giữ thêm: ${[keepCD && 'cổ đông', keepUV && 'ứng viên', keepBKP && 'thành phần ký', keepTT && 'tờ trình'].filter(Boolean).join(', ') || 'không'}`);
        return { cb, luuK, tatDt };
      } catch (e) { fail(e); }
    });
    if (!kq) return;
    $('kyForm').hidden = true;                                  // để load() vẽ lại
    await loadCap(true).catch(() => { }); await loadState();
    if (bauMoi) try { ensureBauLink.done = false; await ensureBauLink(true); } catch (e) { console.warn('ensureBauLink', e); }
    buildMenu(); buildNav(); await refresh(false);
    const viec = S.bau === 'none' ? 'ngày họp, số cổ phiếu' : 'ngày họp, số cổ phiếu, số ghế cần bầu, nhiệm kỳ; rồi nhập ứng viên';
    msg(`Đã sang kỳ ${ma}. ${kq.luuK ? `Kỳ ${maCu} đã lưu ${kq.luuK.n} dòng, xem ở Tra cứu kỳ trước. ` : ''}${kq.tatDt ? 'Đã dừng nhận check-in từ điện thoại. ' : ''}${kq.cb.length ? kq.cb.join(' ') : 'Quy tắc tính tỷ lệ còn nguyên (đã đối chiếu).'} Dùng File → Save As đặt TÊN MỚI cho file kỳ này, rồi xem lại ở Thiết lập: ${viec}.`, kq.cb.length ? 'warn' : 'ok');
  }
});
