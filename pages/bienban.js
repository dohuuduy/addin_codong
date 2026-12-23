/* Công bố & biên bản – 12_CONG_BO, 10_BB_HDQT, 11_BB_BKS, 02C, 04 */
page('bienban', {
  title: 'Công bố & biên bản',
  async mount(el) {
    el.innerHTML = `
      <div id="bbSt"></div>
      <h3>Văn bản công bố kết quả (đọc tại Đại hội)</h3>
      <pre class="doc" id="bbDoc">…</pre>
      <div class="row"><button class="btn" id="bbCopy">Sao chép văn bản</button><button class="btn auto" id="bbCB">Mở 12_CONG_BO</button></div>
      <h3>Xuất ra Word</h3>
      <button class="btn blue" id="bbWord">Xuất biên bản Word từ mẫu ›</button>
      <h3>In tài liệu (mở sheet rồi Ctrl+P)</h3>
      <div class="tiles">
        <button class="tile" data-s="${SH.BBH}"><b>Biên bản kiểm phiếu HĐQT</b><small>10_BB_HDQT · A4</small></button>
        <button class="tile" data-s="${SH.BBB}"><b>Biên bản kiểm phiếu BKS</b><small>11_BB_BKS · A4</small></button>
        <button class="tile" data-s="${SH.BC}"><b>Báo cáo tham dự</b><small>02C – Ban kiểm tra tư cách CĐ ký</small></button>
        <button class="tile" data-s="${SH.DK}"><b>DS cổ đông dự họp</b><small>04_DANG_KY – phụ lục biên bản</small></button>
        <button class="tile" data-s="${SH.CB}"><b>Nội dung công bố</b><small>12_CONG_BO</small></button>
        <button class="tile" data-s="${SH.DL}"><b>Trích Điều lệ</b><small>00_DIEU_LE</small></button>
      </div>
      <div class="small muted" style="margin-top:6px">Dòng đỏ "BẢN NHÁP" trong biên bản tự biến mất khi kết quả đã đủ điều kiện xác định.</div>`;
    el.querySelectorAll('.tile').forEach(t => t.onclick = () => go(t.dataset.s, 'A1'));
    $('bbCB').onclick = () => go(SH.CB, 'A1');
    $('bbCopy').onclick = () => this.copy();
    $('bbWord').onclick = () => show('word');
    await this.load();
  },
  async load() {
    const r = await read({ h: [SH.BBH, 'A8'], b: [SH.BBB, 'A8'], cb: [SH.CB, 'A4:A40'] });
    const st = (name, v) => `<div class="banner ${v[0][0] ? 'warn' : 'ok'} small">${esc(name)}: ${esc(v[0][0] || 'BẢN CHÍNH THỨC – đủ điều kiện in, ký')}</div>`;
    $('bbSt').innerHTML = (bauHas('hdqt') ? st('Biên bản HĐQT', r.h) : '') + (bauHas('bks') ? st('Biên bản BKS', r.b) : '');
    [['hdqt', SH.BBH], ['bks', SH.BBB]].forEach(([g, s]) => { document.querySelectorAll('.tile').forEach(t => { if (t.dataset.s === s) t.hidden = !bauHas(g); }); });
    this.text = congBoText(r.cb.map(v => v[0]));
    $('bbDoc').textContent = this.text;
  },
  async copy() {
    try { await navigator.clipboard.writeText(this.text); msg('Đã sao chép văn bản công bố.', 'ok'); }
    catch (e) {
      const rg = document.createRange(); rg.selectNodeContents($('bbDoc'));
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
      msg('Trình duyệt chặn sao chép tự động – văn bản đã được bôi đen, bấm Ctrl+C.', 'warn');
    }
  }
});
