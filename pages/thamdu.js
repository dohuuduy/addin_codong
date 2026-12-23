/* Báo cáo tham dự – 02C_BC_THAM_DU (điều kiện tiến hành Đ19) */
page('thamdu', {
  title: 'Báo cáo tham dự',
  async mount(el) {
    el.innerHTML = `
      <div id="tdKl" class="banner gray">…</div>
      <div class="field"><label>Lần triệu tập cuộc họp</label><select id="tdLan"><option value="1">1 – lần thứ nhất (> 50%)</option><option value="2">2 – lần thứ hai (≥ 33%)</option><option value="3">3 – lần thứ ba (không phụ thuộc tỷ lệ)</option></select></div>
      <div class="field"><label>Thời điểm chốt số liệu</label><div class="row"><input id="tdChot" type="datetime-local"><button class="btn auto" id="tdNow">Bây giờ</button><button class="btn auto" id="tdClr">Xóa</button></div>
        <span class="hint">Để trống = tính tất cả CĐ đã check-in. Nhập giờ khai mạc để báo cáo tại thời điểm khai mạc.</span></div>
      <div class="field"><label>Người lập báo cáo</label><input id="tdNguoi"></div>
      <button class="btn primary" id="tdSave">Lưu thông tin báo cáo</button>
      <h3>Tình hình tham dự</h3><div id="tdTbl"></div>
      <h3>Điều kiện tiến hành (Điều lệ Đ19)</h3><div id="tdDk"></div>
      <h3>Kiểm tra dữ liệu check-in</h3><div id="tdKt"></div>
      <div class="row" style="margin-top:8px"><button class="btn blue" id="tdGo">Mở báo cáo để in (Ctrl+P)</button></div>`;
    $('tdNow').onclick = () => { $('tdChot').value = serialToInputDT(nowSerial()); };
    $('tdClr').onclick = () => { $('tdChot').value = ''; };
    $('tdSave').onclick = () => this.save();
    $('tdGo').onclick = () => go(SH.BC, 'A1');
    await this.load();
  },
  async load(quiet) {
    const r = await read({ inp: [SH.BC, 'C5:C7'], t: [SH.BC, 'A16:D22'], dk: [SH.BC, 'A25:C30'], kt: [SH.BC, 'A33:C35'] });
    if (!quiet || document.activeElement.closest('#view') == null) {
      $('tdLan').value = String(r.inp[0][0] || 1); $('tdChot').value = serialToInputDT(r.inp[1][0]); $('tdNguoi').value = r.inp[2][0];
    }
    const kl = r.dk[5][2];
    $('tdKl').className = 'banner ' + cls(kl); $('tdKl').textContent = kl;
    $('tdTbl').innerHTML = `<table class="t"><tr><th>Hình thức</th><th class="n">Số CĐ</th><th class="n">Số CP</th><th class="n">Tỷ lệ</th></tr>` +
      r.t.slice(1, 6).map(v => `<tr${v[0] === 'TỔNG CỘNG THAM DỰ' ? ' style="font-weight:600"' : ''}><td>${esc(v[0])}</td><td class="n">${fmtN(v[1], 0)}</td><td class="n">${fmtN(v[2], 0)}</td><td class="n">${fmtP(v[3])}</td></tr>`).join('') +
      `</table><div class="small">${esc(r.t[6][0])}: <b>${fmtN(r.t[6][1], 0)}</b></div>`;
    $('tdDk').innerHTML = '<div class="kv">' + r.dk.map(v => `<div>${esc(v[0])}</div><div>${typeof v[2] === 'number' ? (v[0].startsWith('Tỷ lệ tham') ? fmtP(v[2]) : fmtN(v[2], 0)) : esc(v[2])}</div>`).join('') + '</div>';
    $('tdKt').innerHTML = '<div class="kv">' + r.kt.map(v => `<div>${esc(v[0])}</div><div>${num(v[2]) ? `<span class="chip warn">${v[2]}</span>` : '<span class="chip ok">0</span>'}</div>`).join('') + '</div>';
  },
  async save() {
    if (!requireUser()) return;
    try {
      const m = [Number($('tdLan').value), inputToSerial($('tdChot').value), $('tdNguoi').value], g = (await read({ v: [SH.BC, 'C5:C7'] })).v.map(v => v[0]);
      await write([[SH.BC, 'C5:C7', m.map(x => [x])]]);
      const doi = nkDoi([['Lần triệu tập', g[0], m[0]], ['Thời điểm chốt số liệu', fmtDT(g[1]), fmtDT(m[1])], ['Người lập báo cáo', g[2], m[2]]]);
      if (doi) await logNK('02C_BC_THAM_DU!C5:C7', doi);
      await this.load(); msg('Đã lưu thông tin báo cáo tham dự.', 'ok');
    } catch (e) { fail(e); }
  }
});
