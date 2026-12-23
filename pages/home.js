/* Tổng quan – thay cho 00_DASHBOARD, kèm quy trình từng bước */
page('home', {
  title: 'Tổng quan',
  async mount(el) {
    this.el = el;
    el.innerHTML = `
      <div id="hName" class="banner info">…</div>
      <div class="kpis" id="hKpi"></div>
      <h3>Hội đồng quản trị</h3><div id="hH"></div>
      <h3>Ban kiểm soát</h3><div id="hB"></div>
      <h3>Kiểm soát (13_KIEM_SOAT)</h3><div id="hK"></div>
      <h3>Quy trình</h3><div id="hSteps"></div>
      <h3>Gắn add-in với file này</h3>
      <div class="card small">
        <label style="display:flex;gap:6px;align-items:flex-start;cursor:pointer">
          <input type="checkbox" id="hAuto" style="margin-top:2px">
          <span><b>Tự mở khung add-in mỗi khi mở file Excel này</b><br>
          <span class="muted">Sau khi bật, bấm <b>Lưu (Ctrl+S)</b>. Lưu ý: với cách cài hiện tại (CaiDat.cmd – "Developer Add-ins"), mỗi lần <b>khởi động Excel</b> phải bấm <b>Home → Add-ins → DHD Check-in</b> một lần để Excel nạp add-in; sau đó các file đã bật sẽ tự mở khung.</span></span>
        </label>
      </div>`;
    const auto = $('hAuto');
    try {
      auto.checked = !!sget('Office.AutoShowTaskpaneWithDocument');
      auto.onchange = () => sset({ 'Office.AutoShowTaskpaneWithDocument': auto.checked ? true : null })
        .then(() => msg(auto.checked ? 'Đã bật tự mở. Nhớ bấm Lưu (Ctrl+S) để ghi vào file.' : 'Đã tắt tự mở. Nhớ bấm Lưu (Ctrl+S).', 'ok'))
        .catch(e => msg('Không ghi được thiết lập: ' + (e && e.message), 'err'));
    } catch (e) { auto.disabled = true; }
    const steps = [
      ['setup', 'Chuẩn bị', 'Thông tin đại hội, số ghế, tiêu chí phiếu, ngưỡng, Ban kiểm phiếu'],
      ['codong', 'Danh sách cổ đông', 'Kiểm tra / nhập danh sách chốt quyền'],
      ['ungvien', 'Ứng viên', 'Nhóm, mã, họ tên, ngày CBTT, loại TV / xác nhận tiêu chuẩn'],
      ['totrinh', 'Tờ trình', 'Nội dung, loại nghị quyết, tỷ lệ thông qua, cách tính'],
      ['checkin', 'Check-in', 'Trực tiếp / ủy quyền – ngày Đại hội'],
      ['thamdu', 'Báo cáo tham dự', 'Điều kiện tiến hành (Đ19), in cho Ban kiểm tra tư cách CĐ'],
      ['phieu', 'Phát phiếu', 'Mã phiếu HĐ-/BK-, số phiếu bầu, theo dõi thu phiếu'],
      ['kiemphieu', 'Kiểm phiếu', 'Nhập từng tờ phiếu HĐQT / BKS, kết thúc nhập'],
      ['ketqua', 'Kết quả & bầu lại', 'Xếp hạng, trúng cử, bằng phiếu / dưới ngưỡng'],
      ['kpbq', 'Kiểm phiếu tờ trình', 'Chốt mẫu số, nhập phiếu biểu quyết, rồi chọn "Đã nhập xong" ở Tờ trình & kết quả'],
      ['kiemsoat', 'Kiểm soát', 'Đối chiếu điều kiện, phiếu bầu, tờ trình – xử lý hết mục đỏ'],
      ['bienban', 'Công bố & biên bản', 'Văn bản đọc tại Đại hội, biên bản A4'],
      ['word', 'Xuất biên bản Word', 'Biên bản kiểm phiếu từ mẫu Word'],
      ['chot', 'Chốt', 'Chốt từng phần (tham dự, tờ trình, bầu cử), cuối cùng chốt toàn kỳ và lưu trữ'],
      ['ky', 'Kết thúc kỳ, tạo kỳ mới', 'Dọn dữ liệu cũ sau khi chốt; tạo kỳ mới khi nào cần']
    ];
    $('hSteps').innerHTML = steps.filter(s => pageOn(s[0])).map((s, i) => `<div class="step" data-p="${s[0]}"><span class="no">${i + 1}</span><div><b>${esc(s[1])}</b><br><small class="muted">${esc(s[2])}</small></div></div>`).join('');
    $('hSteps').querySelectorAll('.step').forEach(d => d.onclick = () => show(d.dataset.p));
    await capCheck();
    try { const m = await ensureBauLink(); if (m) { msg(m + ' Nhớ Lưu (Ctrl+S).', 'ok'); await loadState(); buildMenu(); buildNav(); } } catch (e) { console.warn('ensureBauLink', e); }
    await this.load();
  },
  async load() {
    const r = await read({
      tt: [SH.TT, 'A1:B14'], qh: [SH.KQH, 'Q6:Q37'], qb: [SH.KQB, 'Q6:Q37'],
      ks: [SH.KS, 'A3:F3'], bl: [SH.BL, 'E3']
    });
    const T = k => r.tt[k - 1][1];
    $('hName').innerHTML = `${esc(T(4) || '(chưa nhập tên công ty)')} – ${(KY() || {}).trangThai === 'CHO_KY_MOI' ? 'đang chờ tạo kỳ mới (vào Kỳ đại hội)' : 'ĐHĐCĐ ' + esc(fmtD(T(5)))}<br><small>${esc(r.tt[1][0])}</small>`;
    $('hName').className = 'banner ' + (S.locked ? 'err' : 'info');
    $('hKpi').innerHTML = [
      [fmtN(T(8), 0), 'CP có quyền biểu quyết'], [fmtN(T(11), 0), 'CP dự họp'],
      [fmtP(T(12)), 'Tỷ lệ dự họp (cần > 50%)'], [fmtN(T(13), 0), 'CĐ / đại diện dự họp']
    ].map(k => `<div class="kpi"><b>${esc(k[0])}</b><span>${esc(k[1])}</span></div>`).join('');
    const blk = (q, id, kq) => {
      const Q = n => q[n - 6][0];
      $(id).innerHTML = `<div class="banner ${cls(Q(37))}">${esc(Q(37))}</div>
        <div class="kv">
          <div>Ứng viên / số ghế</div><div>${Q(7)} / ${Q(6)}</div>
          <div>Phiếu phát ra / đã nhập</div><div>${Q(8)} / ${Q(9)}</div>
          <div>Hợp lệ / không hợp lệ</div><div>${num(Q(10))} / ${num(Q(11))}</div>
          <div>Chờ BKP / lỗi nhập</div><div>${num(Q(12))} / ${num(Q(13))}</div>
          <div>Phiếu chưa thu về</div><div>${num(Q(14))}</div>
          <div>Số người trúng cử</div><div>${num(Q(31))} / ${Q(6)}</div>
        </div>
        <div class="row" style="margin-top:6px"><button class="btn" data-g="kiemphieu" data-a="${kq}">Kiểm phiếu</button><button class="btn" data-g="ketqua" data-a="${kq}">Kết quả</button></div>`;
      $(id).querySelectorAll('button').forEach(b => b.onclick = () => show(b.dataset.g, b.dataset.a));
    };
    blk(r.qh, 'hH', 'hdqt'); blk(r.qb, 'hB', 'bks');
    // theo "Kỳ này có bầu": ẩn khối HĐQT / BKS không bầu
    [['hdqt', 'hH'], ['bks', 'hB']].forEach(([g, id]) => { const on = bauHas(g); $(id).hidden = !on; $(id).previousElementSibling.hidden = !on; });
    $('hK').innerHTML = `<div class="banner ${cls(r.ks[0][5])}">${esc(r.ks[0][5])}</div><div class="small">${esc(r.ks[0][0])}</div>
      <div class="small muted" style="margin-top:4px">${esc(r.bl[0][0])}</div>
      <button class="btn" style="margin-top:6px" id="hGoKs">Xem chi tiết kiểm soát</button>`;
    $('hGoKs').onclick = () => show('kiemsoat');
  }
});
