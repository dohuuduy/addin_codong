/* Phát phiếu – 04_DANG_KY (tự động từ check-in): tra cứu mã phiếu, theo dõi thu phiếu */
page('phieu', {
  title: 'Phát phiếu & thu phiếu',
  async mount(el) {
    el.innerHTML = `
      <div id="dkSum" class="card"></div>
      <input id="dkQ" class="search" placeholder="Tìm: tên / mã CĐ / số phiếu…" autocomplete="off">
      <div class="seg" id="dkF"><button data-f="all" class="on">Tất cả</button><button data-f="h">Chưa thu HĐQT</button><button data-f="b">Chưa thu BKS</button></div>
      <div id="dkList"></div>
      <div class="row" style="margin-top:6px"><button class="btn blue" id="dkGo">Mở danh sách để in (phụ lục biên bản)</button></div>`;
    this.f = 'all';
    $('dkQ').oninput = () => this.render();
    $('dkF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('dkF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); });
    $('dkGo').onclick = () => go(SH.DK, 'A1');
    await this.load();
  },
  async load() {
    const r = await read({ d: [SH.DK, `A6:O${R(SH.DK)}`], s: [SH.DK, 'A3:L3'] });
    this.rows = r.d.map((v, i) => ({ row: 6 + i, stt: v[0], ma: String(v[1]), ten: v[2], cp: v[4], fh: v[5], gh: v[6], fb: v[7], gb: v[8], kh: v[10], kb: v[11], ht: v[13], ng: v[14] })).filter(x => x.ma);
    const s = r.s[0];
    $('dkSum').innerHTML = `<div class="kv"><div>Cổ đông / đại diện</div><div>${esc(s[1])}</div>
      <div>CP dự họp</div><div>${fmtN(s[4], 0)}</div>
      <div>Tổng phiếu bầu HĐQT</div><div>${fmtN(s[6], 0)}</div><div>Tổng phiếu bầu BKS</div><div>${fmtN(s[8], 0)}</div>
      <div>Phiếu HĐQT đã thu</div><div>${esc(s[10])} / ${this.rows.length}</div><div>Phiếu BKS đã thu</div><div>${esc(s[11])} / ${this.rows.length}</div></div>`;
    this.render();
  },
  render() {
    const q = norm($('dkQ').value);
    let L = this.rows;
    if (this.f === 'h') L = L.filter(x => x.kh === 'Chưa thu');
    if (this.f === 'b') L = L.filter(x => x.kb === 'Chưa thu');
    if (q) L = L.filter(x => norm(x.ten + ' ' + x.ma + ' ' + x.fh + ' ' + x.fb + ' ' + x.ng).includes(q) || String(x.fh).endsWith(pad4(q)));
    $('dkList').innerHTML = `<div class="small muted">${L.length} dòng</div><table class="t"><tr><th>Cổ đông</th><th>Phiếu HĐQT</th><th>Phiếu BKS</th></tr>` +
      L.map(x => `<tr class="click" data-r="${x.row}"><td>${esc(x.stt)}. ${esc(x.ten)}<br><small class="muted">${fmtN(x.cp, 0)} CP · ${esc(x.ng)}</small></td>
        <td class="nowrap">${esc(x.fh)}<br><small>${fmtN(x.gh, 0)}</small> ${chip(x.kh === 'Đã thu' ? 'ĐÃ THU' : 'CHỜ THU')}</td>
        <td class="nowrap">${esc(x.fb)}<br><small>${fmtN(x.gb, 0)}</small> ${chip(x.kb === 'Đã thu' ? 'ĐÃ THU' : 'CHỜ THU')}</td></tr>`).join('') + '</table>';
    $('dkList').querySelectorAll('tr.click').forEach(t => t.onclick = () => go(SH.DK, `A${t.dataset.r}:O${t.dataset.r}`));
  }
});
