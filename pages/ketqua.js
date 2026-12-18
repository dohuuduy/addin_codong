/* Kết quả – 07_KQ_HDQT / 08_KQ_BKS và bầu lại 09_BAU_LAI */
page('ketqua', {
  title: 'Kết quả & bầu lại',
  async mount(el, arg) {
    this.g = arg === 'bks' ? 'bks' : (arg === 'hdqt' ? 'hdqt' : (this.g || 'hdqt'));
    if (!bauHas(this.g)) this.g = this.g === 'hdqt' ? 'bks' : 'hdqt';      // theo "Kỳ này có bầu"
    el.innerHTML = `
      <div class="seg" id="kqG">${bauHas('hdqt') ? '<button data-g="hdqt">HĐQT</button>' : ''}${bauHas('bks') ? '<button data-g="bks">BKS</button>' : ''}</div>
      <div id="kqSt"></div>
      <div id="kqTbl"></div>
      <h3>Thông số kiểm phiếu</h3><div id="kqPar"></div>
      <h3>Bầu lại</h3><div id="kqBl"></div>
      <div class="row" style="margin-top:8px"><button class="btn" id="kqGo">Mở sheet kết quả</button></div>`;
    $('kqG').querySelectorAll('button').forEach(b => b.onclick = () => { this.g = b.dataset.g; this.load(); syncSheet(); });
    $('kqGo').onclick = () => go(this.g === 'hdqt' ? SH.KQH : SH.KQB, 'A1');
    await this.load();
  },
  async load() {
    const H = this.g === 'hdqt', sh = H ? SH.KQH : SH.KQB;
    $('kqG').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.g === this.g));
    const r = await read({ t: [sh, 'A6:K25'], p: [sh, 'P6:Q42'], bl: [SH.BL, H ? 'A5:H18' : 'A27:H40'] });
    const Q = n => r.p[n - 6][1];
    $('kqSt').innerHTML = `<div class="banner ${cls(Q(37))}">${esc(Q(37))}</div>` +
      (Q(24) !== true ? '<div class="small muted">Kết quả đang TẠM TÍNH: cần đã nhập phiếu, không còn phiếu lỗi/chờ BKP, trạng thái "Đã nhập xong" và số tờ BKP đếm khớp.</div>' : '');
    const L = r.t.filter(v => v[1] !== '').sort((a, b) => num(a[6]) - num(b[6]));
    $('kqTbl').innerHTML = `<table class="t"><tr><th>Hạng</th><th>Ứng viên</th><th class="n">Phiếu / tỷ lệ</th></tr>` +
      L.map(v => `<tr><td>${esc(v[6])}</td><td>${esc(v[2])}<br><small class="muted">${esc(v[1])} · ${esc(v[3])}</small><br>${chip(v[9])}${v[10] ? `<br><small class="muted">${esc(v[10])}</small>` : ''}</td>
        <td class="n">${fmtN(v[4])}<br><small>${fmtP(v[5])}</small></td></tr>`).join('') + '</table>';
    const rows = H ? [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 28, 29, 30, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41]
      : [6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 28, 29, 30, 31, 32, 33, 38, 39, 40, 41];
    $('kqPar').innerHTML = '<div class="kv">' + rows.map(n => {
      const lab = r.p[n - 6][0], v = Q(n); if (!lab) return '';
      const isP = /Tỷ lệ/i.test(lab) && typeof v === 'number' && v <= 1.5;
      return `<div>${esc(lab)}</div><div>${typeof v === 'boolean' ? (v ? '<span class="chip ok">ĐÚNG</span>' : '<span class="chip gray">CHƯA</span>') : isP ? fmtP(v) : typeof v === 'number' ? fmtN(v) : esc(v)}</div>`;
    }).join('') + '</div>';
    // bầu lại
    const b = r.bl, seats = num(b[0][1]);
    if (!seats) { $('kqBl').innerHTML = '<div class="small muted">Không có ghế phải bầu lại.</div>'; return; }
    const tb = b.slice(4).filter(v => v[1] !== '');
    $('kqBl').innerHTML = `<div class="banner warn">${seats} ghế phải bầu lại · trạng thái: ${esc(b[1][1])}</div>
      <div class="small">Phiếu bầu lại hợp lệ ${num(b[2][1])} / không hợp lệ ${num(b[2][2])}${b[2][5] === true ? ' · <span class="chip warn">BẰNG PHIẾU LẦN 2</span>' : ''}</div>
      <table class="t"><tr><th>Ứng viên</th><th class="n">Vòng 1</th><th class="n">Bầu lại</th></tr>` +
      tb.map(v => `<tr><td>${esc(v[2])} <small class="muted">${esc(v[1])}</small><br>${chip(v[6])}</td><td class="n">${fmtN(v[3])}</td><td class="n">${fmtN(v[4])}<br><small>${fmtP(v[7])}</small></td></tr>`).join('') +
      `</table><button class="btn blue" id="kqBlGo">Nhập phiếu bầu lại ${H ? 'HĐQT' : 'BKS'}</button>`;
    $('kqBlGo').onclick = () => show('kiemphieu', H ? 'blh' : 'blb');
  }
});
