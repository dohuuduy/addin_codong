/* Kỳ đại hội – xem kỳ hiện tại, lịch sử các kỳ đã chốt, kết thúc kỳ (lưu trữ + xóa dữ liệu, giữ quy tắc tính tỷ lệ) và tạo kỳ mới.
   Hai việc tách rời: kết thúc kỳ không hỏi gì về kỳ mới; file ở trạng thái CHO_KY_MOI tới khi bấm Tạo kỳ mới. */

// Các ô QUY TẮC – không bao giờ xóa; đọc trước và sau khi xóa để đối chiếu
const KY_QT = {
  dl: [SH.DL, 'A5:E50'], bau: [SH.TT, 'B15'], ny: [SH.TT, 'B19:B20'], phieu: [SH.TT, 'B22:B29'], trung: [SH.TT, 'B50:B56']
};
const KY_QT_TT = { tt: [SH.TTR, 'L3:L4'], ct: [SH.TTR, 'R3'], tl: [SH.TTR, 'C6:E35'], cl: [SH.TTR, 'S6:S35'] };

page('ky', {
  title: 'Kỳ đại hội',
  async mount(el) {
    el.innerHTML = `<div id="kyCur"></div>
      <div id="kyAct"></div>
      <h3>Lịch sử các kỳ đã chốt</h3><div id="kyHist"></div>`;
    await this.load();
  },
  async load(quiet) {
    if (quiet && [$('kyForm'), $('kyMa')].some(x => x && x.offsetParent)) return;      // đang điền form thì không vẽ lại
    const k = KY(), kh = KHOA(), url = docUrl();
    const chot = (await read({ s: [SH.TT, 'B45'] })).s[0][0] === 'ĐÃ CHỐT';
    this.saoLuu = null;
    const tt = !k ? '<span class="chip gray">Chưa đặt mã kỳ</span>'
      : k.trangThai === 'DA_CHOT' ? '<span class="chip err">ĐÃ CHỐT</span>'
      : k.trangThai === 'CHO_KY_MOI' ? '<span class="chip warn">CHỜ TẠO KỲ MỚI</span>'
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
    } else { $('kyAct').innerHTML = '<div id="kyTao"></div><div id="kyXoa"></div>'; await this.veXoa(k, chot); await this.veTao(KY()); }

    const H = (k && k.lichSu) || [];
    const all = (k && k.trangThai === 'DA_CHOT' ? [...H, k] : H).slice().reverse();
    $('kyHist').innerHTML = all.length ? all.map(x => {
      const t = x.tomTat || {};
      return `<div class="item"><b>Kỳ ${esc(x.ma)}</b> · ${esc(x.ten || '')}${x.trangThai === 'MO_LAI' ? ' <span class="chip warn">đã mở chốt, chưa chốt lại</span>' : x.trangThai === 'CHUA_CHOT' ? ' <span class="chip warn">lưu khi chưa chốt</span>' : ''}<br>
        <small>Đại hội ${esc(fmtD(t.ngayDH))}${t.diaDiem ? ' tại ' + esc(t.diaDiem) : ''} · CP dự họp ${esc(fmtN(t.cpDuHop, 0))} (${esc(fmtP(t.tyLe))}) · ${esc(t.soCD || '')} CĐ</small><br>
        <small>${x.trangThai === 'CHUA_CHOT' ? 'Lưu' : 'Chốt'} ${esc(fmtDT(x.chotLuc))} · ${esc(x.chotBoi || '')} · file: ${esc(x.file || '?')}</small>
        ${t.trungCuHDQT && t.trungCuHDQT.length ? `<br><small><b>HĐQT:</b> ${esc(t.trungCuHDQT.join(', '))}</small>` : ''}
        ${t.trungCuBKS && t.trungCuBKS.length ? `<br><small><b>BKS:</b> ${esc(t.trungCuBKS.join(', '))}</small>` : ''}
        ${t.toTrinh && t.toTrinh.length ? `<br><small><b>Tờ trình${t.cachTinh ? ` (${esc(t.cachTinh)})` : ''}:</b> ${t.toTrinh.map(x => `số ${esc(x.so)} ${esc(fmtP(x.dy))} – ${esc(x.kq)}`).join('; ')}</small>` : ''}</div>`;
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
      lh: [SH.BLH, `B6:B${R(SH.BLH)}`], lb: [SH.BLB, `B6:B${R(SH.BLB)}`], uv: [SH.UV, 'D5:D44'], nk: [SH.NK, `B5:B${await nkCuoi()}`]
    }, this.hasTT ? { t: [SH.TTR, 'B6:B35'], k: [SH.KBQ, `B${KBQ_FIRST}:B${R(SH.KBQ)}`] } : {}));
    const n = x => (r[x] || []).filter(v => v[0] !== '' && v[0] != null).length;
    return { cd: n('cd'), ci: n('ci'), bau: n('h') + n('b') + n('lh') + n('lb'), uv: n('uv'), nk: n('nk'), t: n('t'), bq: n('k') };
  },

  async veXoa(k, chot) {
    const d = await this.dem(), kh = KHOA(), khoa = kh && kh.on, coKQ = d.ci + d.bau + d.bq > 0;
    k = await this.xetXoaDo(k, d); const xd = k && k.xoaDo;
    chot = chot || (!!k && k.trangThai === 'DA_CHOT');      // xóa kỳ đã chốt bị ngắt: B45 có thể đã trả về, lưu trữ vẫn là bản đủ
    const b5 = (await read({ d: [SH.TT, 'B5'] })).d[0][0], namCu = String(isNum(b5) && b5 ? serialToDate(b5).getUTCFullYear() : new Date().getFullYear()), cho = !!k && k.trangThai === 'CHO_KY_MOI';
    if (cho && !coKQ && !xd) return;                                   // đã dọn xong, chỉ còn chờ tạo kỳ mới
    const ltCo = await ltExists(), phan = Object.keys(PHAN).filter(phanChot);
    // đã chốt = đã ghi 17_LUU_TRU_KY; chưa chốt mà có dữ liệu → lưu trữ ngay trước khi xóa
    this.canLuu = !chot && coKQ && !xd; this.deMa = null;
    $('kyXoa').innerHTML = `<h3>Kết thúc kỳ ${esc((k && k.ma) || '')} và dọn file</h3>
      ${xd ? `<div class="banner warn small">Kỳ ${esc(xd.ma)} đã lưu trữ đủ${xd.n ? ` (${fmtN(xd.n, 0)} dòng)` : ''} nhưng lần trước <b>xóa chưa xong</b>. Làm lại bước dưới để xóa nốt; bản lưu trữ giữ nguyên, <b>không lưu lại</b>. Dữ liệu nhập thêm sau lúc đó cũng sẽ bị xóa.</div><button class="btn" id="kyGiu">Không xóa nữa, giữ dữ liệu đang có</button>` : chot ? `<div class="banner ok small">Kỳ ${esc(k ? k.ma : '')} đã chốt, kết quả đã nằm trong 17_LUU_TRU_KY. Có thể xóa dữ liệu nhập để file sẵn sàng cho kỳ sau.</div>`
        : coKQ ? `<div class="banner warn small">Kỳ này <b>CHƯA CHỐT</b>. Đại hội đã họp thật thì nên chốt trước; nếu không, bước xóa sẽ tự lưu kết quả vào 17_LUU_TRU_KY và ghi rõ "chưa chốt".</div>
          <button class="btn" id="kyGoChot">Đến Chốt & nhật ký ›</button>`
        : '<div class="banner info small">Chưa có check-in hay phiếu nào.</div>'}
      <button class="btn" id="kyMo">Kết thúc kỳ, xóa dữ liệu nhập…</button>
      <div class="card" id="kyForm" hidden>
        <div class="small" style="margin-bottom:6px">Chưa cần thông tin kỳ sau. Khi nào chuẩn bị đại hội mới thì bấm <b>Tạo kỳ mới</b> ở màn này.</div>
        ${khoa ? `<div class="field"><label>Mật khẩu khóa của kỳ ${esc(k ? k.ma : '')}</label><input id="kyPw" type="password" autocomplete="off"></div>` : ''}
        <b class="small">Luôn giữ – quy tắc và mẫu</b>
        <ul class="small" style="margin:4px 0 8px;padding-left:18px">
          <li>Tỷ lệ tiến hành đại hội lần 1, 2, 3 và tỷ lệ thông qua theo Điều lệ (00_DIEU_LE)</li>
          <li>Loại nghị quyết, tỷ lệ thông qua, cách so sánh ( &gt; / ≥ ), cách tính tỷ lệ, cách tính phiếu trống và phần còn lại của tờ trình</li>
          <li>Tiêu chí phiếu bầu, ngưỡng trúng cử, cách bầu lại, cách chia đều phiếu</li>
          <li>Tên công ty, số cổ phiếu, cổ phiếu quỹ, địa điểm, nhiệm kỳ, số ghế (nếu có bầu) – xem lại ở Thiết lập</li>
          <li>Thông tin in trên thư mời – có ngày họp mới thì phải xem lại</li>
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
        <label class="small"><input type="checkbox" id="kyKeepUV"> ${fmtN(d.uv, 0)} ứng viên</label><br>
        <label class="small"><input type="checkbox" id="kyKeepBKP"> Đoàn chủ tịch, Ban thư ký, Ban kiểm phiếu</label>
        ${this.canLuu ? `<hr>
        <b class="small">Lưu trữ kỳ cũ để tra cứu (ghi vào 17_LUU_TRU_KY ngay trước khi xóa)</b>
        <div id="kyLtF">
          <div class="field"><label>Mã kỳ cũ</label><input id="kyMaCu" value="${cho ? '' : esc((k && k.ma) || namCu)}"></div>
          <div class="field"><label>Tên kỳ cũ</label><input id="kyTenCu" value="${cho ? '' : esc((k && k.ten) || 'ĐHĐCĐ năm ' + namCu)}"></div>
          <div class="field"><label>${ltCo ? 'Mật khẩu lưu trữ (đã đặt trước đây)' : 'Đặt mật khẩu lưu trữ (tối thiểu 4 ký tự)'}</label><input id="kyLtPw" type="password" autocomplete="new-password"></div>
          ${ltCo ? '' : '<div class="field"><label>Nhập lại mật khẩu lưu trữ</label><input id="kyLtPw2" type="password" autocomplete="new-password"></div>'}
          <div class="small muted">Lưu kết quả bầu, tờ trình, từng lượt check-in, ủy quyền và ý kiến từng phiếu. Xem lại ở màn Tra cứu kỳ trước, không cần mật khẩu; mật khẩu chỉ để ghi thêm hoặc sửa.</div>
        </div>
        <label class="small"><input type="checkbox" id="kyBo"> Đây là dữ liệu tập dượt – không lưu trữ</label>` : ''}
        <hr>
        ${phan.length ? `<div class="small">Các phần đang chốt (${phan.map(p => PHAN[p].ten).join(', ')}) sẽ được mở ra để xóa.</div>` : ''}
        <b class="small">Bước 1 – Tải bản sao để phòng khi cần lại</b>
        <div class="row" style="margin-top:4px"><button class="btn blue" id="kySao">Tải bản sao</button></div>
        <div class="small" id="kySaoKq"></div>
        <label class="small"><input type="checkbox" id="kyTuSao"> Tôi đã thấy bản sao trong Downloads và mở được (hoặc đã tự Save a Copy)</label>
        <hr>
        <b class="small">Bước 2 – Xóa</b>
        <div class="field"><label>Gõ chữ XOA để xác nhận</label><input id="kyGo" autocomplete="off"></div>
        <div class="row"><button class="btn danger" id="kyInit">Kết thúc kỳ, xóa dữ liệu nhập</button></div>
        <div class="small muted" style="margin-top:4px">File trên đĩa chỉ thay đổi khi bạn bấm Lưu. Nếu file nằm trên OneDrive có AutoSave thì thay đổi ngay.</div>
      </div>`;
    if ($('kyGoChot')) $('kyGoChot').onclick = () => show('chot');
    if ($('kyGiu')) $('kyGiu').onclick = () => this.giuLai();
    $('kyMo').onclick = () => { $('kyForm').hidden = false; $('kyMo').hidden = true; };
    if ($('kyBo')) $('kyBo').onchange = () => { $('kyLtF').hidden = $('kyBo').checked; };
    $('kySao').onclick = () => busy($('kySao'), 'Đang tạo bản sao…', () => this.sao());
    $('kyInit').onclick = () => this.ketThuc();
  },

  // Dấu "đã lưu trữ, đang xóa dở" (dhd_ky.xoaDo). Chưa mất dòng nào so với lúc đánh dấu → bỏ dấu, làm lại từ đầu như thường
  async xetXoaDo(k, d) {
    if (!k || !k.xoaDo) return k;
    const c = k.xoaDo.dem || {}; if (Object.keys(c).some(x => d[x] < c[x])) return k;
    const m = Object.assign({}, k); delete m.xoaDo; await sset({ dhd_ky: Object.keys(m).length ? m : null }); return Object.keys(m).length ? m : null;
  },

  // Bỏ lần xóa dở, dùng tiếp dữ liệu còn trong file. Bản lưu trữ cũ giữ nguyên: lưu lại cùng mã thì phải xác nhận ghi đè (hoiDe)
  async giuLai() {
    if (!requireUser()) return;
    if (!confirm2($('kyGiu'), 'Bấm lại: GIỮ dữ liệu, không xóa')) return;
    try {
      await loadState(); const k = Object.assign({}, KY() || {}), xd = k.xoaDo; if (!xd) return refresh(false);
      if (xd.daChot) { await write([[SH.TT, 'B44:B47', [['Chưa'], ['CHƯA CHỐT'], [''], ['']]]]); k.trangThai = 'MO_LAI'; }
      delete k.xoaDo; k.hoiDe = xd.ma;
      await sset(Object.assign({ dhd_ky: k }, xd.daChot ? { dhd_khoa: null } : {}));      // đã xóa được ô nào thì các sheet chắc chắn đã mở khóa
      await logNK('Kỳ đại hội', `BỎ LẦN XÓA DỞ kỳ ${xd.ma}, giữ dữ liệu đang có`);
      await refresh(false); msg(`Đã giữ dữ liệu đang có. Phần đã bị xóa ở lần trước không tự trở lại – cần thì lấy từ bản sao hoặc Tra cứu kỳ trước (kỳ ${xd.ma}).`, 'warn');
    } catch (e) { fail(e); }
  },

  async sao() {
    if (!requireUser()) return;
    const k = KY() || {};
    try {
      const b = await taiBanSao(tenBanSao(k.ma || ($('kyMaCu') || {}).value || 'KY', k.phienBan || 1, 'TRUOC_KHI_XOA'));
      $('kySaoKq').innerHTML = `✔ Đã gửi <b>${esc(b.ten)}</b> (${fmtN(b.n / 1024, 0)} KB) về Downloads. Hãy mở thử rồi đánh dấu ô dưới.`;
      msg('Đã tải bản sao ' + b.ten, 'ok');
    } catch (e) { fail(e); $('kySaoKq').textContent = 'Không tạo được bản sao tự động – dùng File → Save a Copy rồi đánh dấu ô dưới.'; }
  },

  docQT() { return read(Object.assign({}, KY_QT, this.hasTT ? KY_QT_TT : {})); },

  // mã các kỳ đã chốt / đã lưu trữ
  maCu(k) { return [...(k.lichSu || []).map(x => x.ma), ...(k.chotLuc ? [k.ma] : []), ...((LTI() || {}).ky || [])].map(String); },

  // ---------- Tạo kỳ mới: chỉ khi file đã dọn xong, làm lúc nào cũng được ----------
  async veTao(k) {
    if (!k || k.trangThai !== 'CHO_KY_MOI' || k.xoaDo) return;
    const r = await read({ b: [SH.TT, 'A15:B15'], d: [SH.TT, 'B5'] }), b = r.b[0]; this.coB15 = String(b[0]).startsWith('Kỳ này có bầu');
    const so = this.maCu(k).map(Number).filter(x => x > 1900 && x < 3000), nam = String(so.length ? Math.max(...so) + 1 : new Date().getFullYear());
    $('kyTao').innerHTML = `<h3>Tạo kỳ mới</h3>
      <div class="banner info small">File đã dọn xong, đang chờ kỳ mới. Chưa có thông tin thì cứ để vậy, khi nào chuẩn bị đại hội mới điền.</div>
      <div class="card">
        <div class="field"><label>Mã kỳ mới</label><input id="kyMa" value="${esc(nam)}"></div>
        <div class="field"><label>Tên kỳ mới</label><input id="kyTen" value="ĐHĐCĐ năm ${esc(nam)}"></div>
        <div class="field"><label>Ngày họp (để trống nếu chưa có)</label><input id="kyNgay" type="date" value="${serialToInputDate(r.d[0][0])}"></div>
        ${this.coB15 ? `<div class="field"><label>Kỳ mới có bầu cử HĐQT / BKS?</label><select id="kyBau"><option value="">— Chọn —</option>${BAU_OPTS.map(o => `<option>${esc(o)}</option>`).join('')}</select><span class="hint">Kỳ trước: ${esc(b[1] || 'chưa chọn')}. Đổi lại được ở Thiết lập đại hội.</span></div>` : ''}
        <div class="row"><button class="btn primary" id="kyTaoB">Tạo kỳ mới</button></div>
      </div>`;
    $('kyMa').oninput = () => { $('kyTen').value = 'ĐHĐCĐ năm ' + $('kyMa').value.trim(); };
    $('kyTaoB').onclick = () => busy($('kyTaoB'), 'Đang tạo…', () => this.taoKy());
  },
  async taoKy() {
    if (!requireUser()) return;
    try { await loadState(); } catch (e) { return fail(e); }
    const k = KY() || {}, ma = $('kyMa').value.trim(), ten = $('kyTen').value.trim(), bau = $('kyBau') ? $('kyBau').value : '', ngay = inputToSerial($('kyNgay').value);
    if (k.trangThai !== 'CHO_KY_MOI') return refresh(false);
    if (!ma) { $('kyMa').focus(); return msg('Nhập mã kỳ mới.', 'err'); }
    if (this.maCu(k).includes(ma)) { $('kyMa').focus(); return msg(`Mã ${ma} đã dùng cho kỳ trước – chọn mã khác để không ghi đè lưu trữ.`, 'err'); }
    if ($('kyBau') && !bau) { $('kyBau').focus(); return msg('Chọn kỳ mới có bầu cử hay không.', 'err'); }
    try {
      await write([[SH.TT, 'B5', [[ngay]]], ...(bau ? [[SH.TT, 'B15', [[bau]]]] : [])]);
      await sset({ dhd_ky: { ma, ten, trangThai: 'DANG_NHAP', taoLuc: nowSerial(), taoBoi: S.user, lichSu: k.lichSu || [] } });
      await logNK('Kỳ đại hội', `TẠO KỲ ${ma}${bau ? ` (${bau})` : ''}`);
      await loadState();
      if (bau) try { ensureBauLink.done = false; await ensureBauLink(true); } catch (e) { console.warn('ensureBauLink', e); }
    } catch (e) { return fail(e); }
    buildMenu(); buildNav(); $('kyTao').innerHTML = ''; await refresh(false);
    msg(`Đã tạo kỳ ${ma}. Việc tiếp theo ở Thiết lập đại hội: ${S.bau === 'none' ? 'ngày họp, số cổ phiếu' : 'ngày họp, số cổ phiếu, số ghế cần bầu, nhiệm kỳ; rồi nhập ứng viên'}. Nhớ Lưu (Ctrl+S).`, 'ok');
  },

  // ---------- Kết thúc kỳ: lưu trữ (nếu chưa chốt), mở khóa, xóa dữ liệu nhập; quy tắc tính tỷ lệ giữ nguyên và được đối chiếu lại ----------
  async ketThuc() {
    if (!requireUser()) return;
    if (sget('dhd_banluu')) return msg('File này là BẢN LƯU tự động – chỉ để lưu trữ. Mở file chính rồi làm lại.', 'err');
    try { await loadState(); } catch (e) { return fail(e); }
    if (khoaDo()) return msg(KHOA_DO, 'err');
    if (!!$('kyPw') !== !!(KHOA() && KHOA().on) || (this.canLuu && S.locked)) { $('kyForm').hidden = true; await this.load(); return msg('Kỳ vừa được chốt hoặc mở chốt ở cửa sổ khác. Xem lại thông tin rồi làm lại.', 'warn'); }
    const k = KY() || {}, pw = $('kyPw') ? $('kyPw').value : '', khoa = KHOA() && KHOA().on, cu = this.maCu(k);
    const luu = this.canLuu && !$('kyBo').checked, maCu = luu ? $('kyMaCu').value.trim() : '', tenCu = luu ? $('kyTenCu').value.trim() : '', ltPw = luu ? $('kyLtPw').value : '';
    if (luu) {
      if (!maCu) { $('kyMaCu').focus(); return msg('Nhập mã kỳ cũ để lưu trữ.', 'err'); }
      if (ltPw.length < 4) { $('kyLtPw').focus(); return msg('Nhập mật khẩu lưu trữ (tối thiểu 4 ký tự), hoặc đánh dấu là dữ liệu tập dượt.', 'err'); }
      if ($('kyLtPw2') && ltPw !== $('kyLtPw2').value) { $('kyLtPw2').focus(); return msg('Hai lần nhập mật khẩu lưu trữ không khớp.', 'err'); }
      if (cu.includes(maCu) && (maCu !== String(k.ma) || k.hoiDe === maCu) && this.deMa !== maCu) { this.deMa = maCu; $('kyMaCu').focus(); return msg(`Kỳ ${maCu} đã có trong lưu trữ. Đổi mã khác, hoặc bấm lần nữa để GHI ĐÈ kỳ ${maCu} đã lưu.`, 'warn'); }
    }
    if (khoa && !pw) { $('kyPw').focus(); return msg('Nhập mật khẩu khóa của kỳ cũ.', 'err'); }
    if (!$('kyTuSao').checked) return msg('Làm Bước 1: tải bản sao, mở thử rồi đánh dấu xác nhận.', 'err');
    if (norm($('kyGo').value) !== 'xoa') { $('kyGo').focus(); return msg('Gõ chữ XOA vào ô xác nhận.', 'err'); }
    if (!confirm2($('kyInit'), 'Bấm lại để XÓA')) return;
    const keepCD = $('kyKeepCD').checked, keepUV = $('kyKeepUV').checked, keepBKP = $('kyKeepBKP').checked, keepTT = $('kyKeepTT2').checked;
    const kq = await busy($('kyInit'), 'Đang xóa…', async () => {
      try {
        let luuK = k.xoaDo && !k.xoaDo.daChot ? Object.assign({}, k.xoaDo) : null; if (luuK) delete luuK.dem;      // đã lưu trữ ở lần trước → chỉ xóa nốt
        await nkTinhTrang();                                     // ghi nốt nhật ký của kỳ cũ
        const tatDt = await nqTatKy();                           // dừng nhận từ điện thoại trước khi lưu trữ và xóa, để lượt quét không lọt sang kỳ mới
        if (luu) {                                               // lưu trữ hỏng (sai mật khẩu…) → dừng, chưa xóa gì
          msg('Đang lưu trữ kỳ cũ…', 'info');
          const t = nowSerial(), boi = S.user + ' (chưa chốt)', tomTat = await tomTatKy();
          const lt = await luuTruKy(maCu, tenCu, t, boi, ltPw, true); this.deMa = maCu;
          luuK = { ma: maCu, ten: tenCu, trangThai: 'CHUA_CHOT', chotLuc: t, chotBoi: S.user, file: fileName(docUrl()), tomTat, n: lt.n };
        }
        msg('Đang xóa dữ liệu kỳ cũ…', 'info');
        if (!khoa) for (const p of Object.keys(PHAN)) await moPhan(p);      // phần đã chốt: trả ô nhập về trước khi dò và xóa
        const truoc = JSON.stringify(await this.docQT()), hasTT = this.hasTT;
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
        if (!k.xoaDo && (luuK || k.trangThai === 'DA_CHOT')) await sset({ dhd_ky: Object.assign({}, k, { xoaDo: Object.assign({ dem: await this.dem() }, luuK || { ma: k.ma, daChot: true }) }) });   // từ đây bị ngắt thì lần sau không lưu đè bằng dữ liệu đã xóa dở
        await hardUnlock(pw, async ctx => {
          const wb = ctx.workbook, xoa = (n, a) => wb.worksheets.getItem(n).getRange(a).clear(Excel.ClearApplyTo.contents);
          const k58 = wb.worksheets.getItem(SH.TT).getRange('A58'); k58.load('values'); await ctx.sync();
          try { wb.application.suspendApiCalculationUntilNextSync(); } catch (e) { }
          for (const n in tu) (map[n] || []).map(a => cat(a, tu[n])).filter(Boolean).forEach(a => xoa(n, a));
          const tt = wb.worksheets.getItem(SH.TT);
          tt.getRange('B5').values = [['']];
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
        const cuK = Object.assign({}, k); delete cuK.lichSu; delete cuK.xoaDo; delete cuK.hoiDe;
        await sset({
          dhd_ky: { ma: '', ten: '', trangThai: 'CHO_KY_MOI', taoLuc: nowSerial(), taoBoi: S.user, lichSu: [...(k.lichSu || []), ...(luuK ? [luuK] : k.chotLuc ? [cuK] : [])] },
          dhd_khoa: null, dhd_phan: null
        });
        if (JSON.stringify(await this.docQT()) !== truoc) cb.push('Có ô quy tắc khác trước khi xóa – so lại 01_THONG_TIN, 00_DIEU_LE, 15_TO_TRINH với bản sao.');
        await nkTinhTrang(true);                                 // thay đổi của kỳ cũ còn chờ thì bỏ, không để lọt sang nhật ký kỳ mới
        await logNK('Kỳ đại hội', `KẾT THÚC KỲ ${maCu || k.ma || ''}: xóa dữ liệu nhập${luuK ? ` (đã lưu ${luuK.n} dòng vào ${SH.LT})` : ''}`, `Giữ quy tắc tính tỷ lệ; giữ thêm: ${[keepCD && 'cổ đông', keepUV && 'ứng viên', keepBKP && 'thành phần ký', keepTT && 'tờ trình'].filter(Boolean).join(', ') || 'không'}`);
        return { cb, luuK, tatDt };
      } catch (e) { fail(e); return { loi: e }; }
    });
    if (kq.loi) { const x = await this.dem().then(d => this.xetXoaDo(KY(), d)).catch(() => KY()); if (x && x.xoaDo && $('kyForm')) { $('kyForm').hidden = true; await this.load().catch(() => { }); fail(kq.loi); } return; }
    if ($('kyForm')) $('kyForm').hidden = true;                 // để load() vẽ lại
    await loadCap(true).catch(() => { }); await loadState(); buildMenu(); buildNav(); await refresh(false);
    msg(`Đã kết thúc kỳ ${maCu || k.ma || ''} và dọn file. ${kq.luuK ? `Đã lưu ${kq.luuK.n} dòng, xem ở Tra cứu kỳ trước. ` : ''}${kq.tatDt ? 'Đã dừng nhận check-in từ điện thoại. ' : ''}${kq.cb.length ? kq.cb.join(' ') : 'Quy tắc tính tỷ lệ còn nguyên (đã đối chiếu).'} Dùng File → Save As đặt TÊN MỚI cho file. Khi nào chuẩn bị đại hội mới thì vào đây bấm Tạo kỳ mới.`, kq.cb.length ? 'warn' : 'ok');  }
});
