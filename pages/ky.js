/* Kỳ đại hội – xem kỳ hiện tại, lịch sử các kỳ đã chốt, tạo kỳ mới từ kỳ đã chốt */
page('ky', {
  title: 'Kỳ đại hội',
  async mount(el) {
    el.innerHTML = `<div id="kyCur"></div>
      <div id="kyAct"></div>
      <h3>Lịch sử các kỳ đã chốt</h3><div id="kyHist"></div>`;
    await this.load();
  },
  async load() {
    const k = KY(), kh = KHOA(), url = docUrl();
    const b45 = (await read({ s: [SH.TT, 'B45'] })).s[0][0];
    const chot = b45 === 'ĐÃ CHỐT';
    // File này là bản sao của một kỳ đã chốt (đường dẫn khác với lúc chốt, hoặc chưa lưu)?
    const banSao = chot && k && k.trangThai === 'DA_CHOT' && (url || '') !== (k.url || '');
    const tt = !k ? '<span class="chip gray">Chưa đặt mã kỳ</span>'
      : k.trangThai === 'DA_CHOT' ? '<span class="chip err">ĐÃ CHỐT</span>'
      : k.trangThai === 'MO_LAI' ? '<span class="chip warn">ĐÃ MỞ CHỐT LẠI</span>' : '<span class="chip ok">ĐANG NHẬP</span>';
    $('kyCur').innerHTML = `<div class="card">
      <div class="kv">
        <div>Kỳ hiện tại</div><div><b>${esc(k ? k.ma : '—')}</b> ${k && k.ten ? '· ' + esc(k.ten) : ''}</div>
        <div>Trạng thái</div><div>${tt}${kh && kh.on ? ' <span class="chip err">🔒 Khóa mật khẩu</span>' : ''}</div>
        ${k && k.chotLuc ? `<div>Chốt lúc</div><div>${esc(fmtDT(k.chotLuc))} · ${esc(k.chotBoi || '')}</div>` : ''}
        ${k && k.file ? `<div>File lúc chốt</div><div class="small">${esc(k.file)}</div>` : ''}
        <div>File đang mở</div><div class="small">${esc(fileName(url) || '(chưa lưu)')}</div>
      </div></div>`;

    let act = '';
    const bl = sget('dhd_banluu');
    if (bl) {
      act = `<div class="banner warn">💾 Đây là <b>BẢN LƯU tự động</b> <b>${esc(bl.ten || '')}</b> – tạo lúc ${esc(fmtDT(bl.luc))}${bl.goc ? ' từ file ' + esc(bl.goc) : ''}.</div>
        <div class="small">Chỉ dùng để lưu trữ / đối chiếu. Dữ liệu đã khóa bằng mật khẩu kỳ. Muốn sang kỳ mới, mở <b>file chính</b> rồi bấm "Tạo file kỳ mới".</div>`;
    } else if (!chot) {
      act = `<div class="banner info small">Kỳ đang nhập liệu. Khi đại hội xong: vào <b>Chốt & nhật ký</b> để chốt và khóa dữ liệu kỳ này. Sau đó mới tạo được kỳ mới.</div>
        <button class="btn" id="kyGoChot">Đến Chốt & nhật ký ›</button>`;
    } else if (!banSao) {
      act = `<div class="banner warn small">File này là dữ liệu <b>kỳ ${esc(k ? k.ma : '')} đã chốt</b> – giữ nguyên làm hồ sơ lưu trữ, không sửa.</div>
        <h3>Tạo kỳ đại hội mới</h3>
        <div class="small">Add-in sẽ mở <b>một bản sao</b> của file này ở cửa sổ Excel mới. Trong cửa sổ mới: mở add-in → <b>Kỳ đại hội</b> → <b>Khởi tạo kỳ mới</b>, rồi <b>Lưu với tên mới</b> (VD: DHCD_2028.xlsx). File hiện tại không bị thay đổi.</div>
        <div class="row" style="margin-top:6px"><button class="btn blue" id="kyNew">Tạo file kỳ mới</button></div>
        <div class="small muted" style="margin-top:4px">Cách khác: File → Save a Copy (Lưu bản sao) → mở bản sao → Kỳ đại hội → Khởi tạo kỳ mới.</div>`;
    } else {
      act = `<div class="banner warn">Đây là <b>BẢN SAO</b> của kỳ ${esc(k.ma)} đã chốt. Khởi tạo để bắt đầu kỳ mới.</div>
        <div class="card">
          <div class="field"><label>Mã kỳ mới</label><input id="kyMa" value="${esc(String((+k.ma || new Date().getFullYear()) + 1))}"></div>
          <div class="field"><label>Tên kỳ mới</label><input id="kyTen" value="ĐHĐCĐ năm ${esc(String((+k.ma || new Date().getFullYear()) + 1))}"></div>
          <div class="field"><label>Mật khẩu khóa của kỳ ${esc(k.ma)}</label><input id="kyPw" type="password" autocomplete="off"></div>
          <div class="small"><b>Giữ lại</b> (không xóa):</div>
          <label class="small"><input type="checkbox" id="kyKeepTT" checked disabled> Thông tin công ty & tham số bầu cử (01_THONG_TIN)</label><br>
          <label class="small"><input type="checkbox" id="kyKeepBKP"> Đoàn chủ tịch, Ban thư ký, Ban kiểm phiếu (01_THONG_TIN B36:B42, B59:B66)</label><br>
          <label class="small"><input type="checkbox" id="kyKeepCD"> Danh sách cổ đông (02_CO_DONG)</label><br>
          <label class="small"><input type="checkbox" id="kyKeepUV"> Danh sách ứng viên (03_UNG_VIEN)</label><br>
          <label class="small"><input type="checkbox" id="kyKeepTT2"> Danh sách tờ trình (15_TO_TRINH) – thường mỗi kỳ khác nhau</label>
          <div class="small muted" style="margin-top:4px">Luôn xóa: check-in, báo cáo tham dự, phiếu kiểm phiếu HĐQT/BKS/bầu lại, phiếu biểu quyết tờ trình, trạng thái nhập phiếu, chốt, nhật ký, sổ in 18_IN_AN.<br>Luôn giữ nguyên và vẫn khóa mật khẩu: <b>17_LUU_TRU_KY</b> (kết quả các kỳ trước).</div>
          <div class="row" style="margin-top:6px"><button class="btn primary" id="kyInit">Khởi tạo kỳ mới</button></div>
        </div>`;
    }
    $('kyAct').innerHTML = act;
    if ($('kyGoChot')) $('kyGoChot').onclick = () => show('chot');
    if ($('kyNew')) $('kyNew').onclick = () => this.taoFile();
    if ($('kyInit')) $('kyInit').onclick = () => this.khoiTao();

    const H = (k && k.lichSu) || [];
    const all = (k && k.trangThai === 'DA_CHOT' && !banSao ? [...H, k] : H).slice().reverse();
    $('kyHist').innerHTML = all.length ? all.map(x => {
      const t = x.tomTat || {};
      return `<div class="item"><b>Kỳ ${esc(x.ma)}</b> · ${esc(x.ten || '')}<br>
        <small>Đại hội ${esc(fmtD(t.ngayDH))}${t.diaDiem ? ' tại ' + esc(t.diaDiem) : ''} · CP dự họp ${esc(fmtN(t.cpDuHop, 0))} (${esc(fmtP(t.tyLe))}) · ${esc(t.soCD || '')} CĐ</small><br>
        <small>Chốt ${esc(fmtDT(x.chotLuc))} · ${esc(x.chotBoi || '')} · file: ${esc(x.file || '?')}</small>
        ${t.trungCuHDQT && t.trungCuHDQT.length ? `<br><small><b>HĐQT:</b> ${esc(t.trungCuHDQT.join(', '))}</small>` : ''}
        ${t.trungCuBKS && t.trungCuBKS.length ? `<br><small><b>BKS:</b> ${esc(t.trungCuBKS.join(', '))}</small>` : ''}
        ${t.toTrinh && t.toTrinh.length ? `<br><small><b>Tờ trình:</b> ${t.toTrinh.map(x => `số ${esc(x.so)} ${esc(fmtP(x.dy))} – ${esc(x.kq)}`).join('; ')}</small>` : ''}</div>`;
    }).join('') : '<div class="small muted">Chưa có kỳ nào được chốt.</div>';
  },

  // Mở bản sao file hiện tại trong cửa sổ Excel mới
  async taoFile() {
    if (!apiOk('ExcelApi', '1.8')) return msg('Excel này không hỗ trợ tạo file tự động – dùng File → Save a Copy.', 'warn');
    try {
      msg('Đang tạo bản sao…', 'info');
      await taoFileKyMoi();
      msg('Đã mở bản sao ở cửa sổ Excel mới. Sang cửa sổ đó → add-in → Kỳ đại hội → Khởi tạo kỳ mới → Lưu với tên mới.', 'ok');
    } catch (e) { fail(e); msg('Không tạo được bản sao tự động – dùng File → Save a Copy rồi mở bản sao.', 'warn'); }
  },

  // Trong BẢN SAO: mở khóa, xóa dữ liệu nhập của kỳ cũ, đặt kỳ mới
  async khoiTao() {
    if (!requireUser()) return;
    if (sget('dhd_banluu')) return msg('File này là BẢN LƯU tự động của kỳ đã chốt – chỉ để lưu trữ, không khởi tạo kỳ mới trên nó. Mở file chính rồi bấm "Tạo file kỳ mới".', 'err');
    const k = KY(), ma = $('kyMa').value.trim(), ten = $('kyTen').value.trim(), pw = $('kyPw').value;
    if (!ma) return msg('Nhập mã kỳ mới.', 'err');
    if (ma === String(k.ma)) return msg('Mã kỳ mới phải khác kỳ cũ.', 'err');
    if (KHOA() && KHOA().on && !pw) { $('kyPw').focus(); return msg('Nhập mật khẩu khóa của kỳ cũ.', 'err'); }
    if (!confirm2($('kyInit'), 'Bấm lại để XÓA dữ liệu kỳ cũ trong bản sao')) return;
    const keepCD = $('kyKeepCD').checked, keepUV = $('kyKeepUV').checked, keepBKP = $('kyKeepBKP').checked, keepTT = $('kyKeepTT2').checked;
    try {
      msg('Đang khởi tạo kỳ mới…', 'info');
      let map = KHOA() && KHOA().map;
      if (!map) map = (await scanUnlocked(await lockSheets())).map;
      const ex = await sheetsExist([SH.TTR, SH.KBQ]), hasTT = ex[SH.TTR] && ex[SH.KBQ];
      // các sheet xóa toàn bộ ô nhập từ dòng dữ liệu đầu tiên
      const rowsFrom = { [SH.CI]: 6, [SH.DK]: 6, [SH.KPH]: 6, [SH.KPB]: 6, [SH.BLH]: 6, [SH.BLB]: 6, [SH.NK]: 5 };
      if (!keepCD) rowsFrom[SH.CD] = 5;
      if (!keepUV) rowsFrom[SH.UV] = 5;
      const clip = (a, r0) => {
        const m = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d+))?$/.exec(a); if (!m) return null;
        const c1 = m[1], r1 = +m[2], c2 = m[3] || m[1], r2 = +(m[4] || m[2]);
        if (r2 < r0) return null;
        return `${c1}${Math.max(r1, r0)}:${c2}${r2}`;
      };
      await hardUnlock(pw, async ctx => {
        const wb = ctx.workbook;
        for (const n in rowsFrom) (map[n] || []).map(a => clip(a, rowsFrom[n])).filter(Boolean)
          .forEach(a => wb.worksheets.getItem(n).getRange(a).clear(Excel.ClearApplyTo.contents));
        const tt = wb.worksheets.getItem(SH.TT);
        tt.getRange('B31:B34').values = [['Đang kiểm phiếu'], ['Đang kiểm phiếu'], [''], ['']];
        tt.getRange('B44:B47').values = [['Chưa'], ['CHƯA CHỐT'], [''], ['']];
        if (!keepBKP) { tt.getRange('B36:B42').clear(Excel.ClearApplyTo.contents);
          const k58 = tt.getRange('A58'); k58.load('values'); await ctx.sync();
          if (String(k58.values[0][0]).startsWith('THÀNH PHẦN KÝ BỔ SUNG')) tt.getRange('B59:B66').clear(Excel.ClearApplyTo.contents); }
        const bl = wb.worksheets.getItem(SH.BL);
        bl.getRange('B6').values = [['Chưa bầu lại']]; bl.getRange('D6').values = [['']];
        bl.getRange('B28').values = [['Chưa bầu lại']]; bl.getRange('D28').values = [['']];
        wb.worksheets.getItem(SH.BC).getRange('C5:C7').values = [[1], [''], ['']];
        if (hasTT) { // biểu quyết tờ trình: luôn xóa phiếu; tờ trình tùy chọn giữ
          const k = wb.worksheets.getItem(SH.KBQ);
          [`B${KBQ_FIRST}:B${R(SH.KBQ)}`, `F${KBQ_FIRST}:${TT_LAST_COL}${R(SH.KBQ)}`, `AJ${KBQ_FIRST}:AL${R(SH.KBQ)}`].forEach(a => k.getRange(a).clear(Excel.ClearApplyTo.contents));
          const t = wb.worksheets.getItem(SH.TTR);
          t.getRange('C3:C4').values = [['Đang kiểm phiếu'], ['']];
          t.getRange('T6:U35').clear(Excel.ClearApplyTo.contents);   // mẫu số đã chốt thuộc kỳ cũ
          if (!keepTT) { t.getRange('B6:F35').clear(Excel.ClearApplyTo.contents); t.getRange('S6:S35').clear(Excel.ClearApplyTo.contents); }
        }
      });
      try { await iaClear(); } catch (e) { console.warn('iaClear', e); msg(`Chưa xóa được sổ in ${SH.IA} của kỳ cũ – xóa tay từ dòng 5.`, 'warn'); }
      const old = Object.assign({}, k); delete old.lichSu;
      await sset({
        dhd_ky: { ma, ten, trangThai: 'DANG_NHAP', taoLuc: nowSerial(), taoBoi: S.user, lichSu: [...(k.lichSu || []), old] },
        dhd_khoa: null
      });
      await logNK('Kỳ đại hội', `KHỞI TẠO KỲ ${ma} từ bản sao kỳ ${k.ma}`, `Giữ: ${[keepCD && 'cổ đông', keepUV && 'ứng viên', keepBKP && 'Ban kiểm phiếu', keepTT && 'tờ trình'].filter(Boolean).join(', ') || 'chỉ thông tin công ty'}`);
      await refresh(false);
      msg(`Đã khởi tạo kỳ ${ma}. Bấm Lưu (Ctrl+S) và đặt TÊN FILE MỚI cho kỳ này. Nhớ cập nhật ngày họp, số ghế… ở Thiết lập.`, 'ok');
    } catch (e) { fail(e); }
  }
});
