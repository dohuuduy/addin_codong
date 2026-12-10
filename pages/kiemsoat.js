/* Kiểm soát – 13_KIEM_SOAT (39 kiểm tra) */
page('kiemsoat', {
  title: 'Kiểm soát bầu cử',
  async mount(el) {
    el.innerHTML = `<div id="ksSum"></div>
      <div class="seg" id="ksF"><button data-f="pb" class="on">Cần xử lý</button><button data-f="all">Tất cả</button></div>
      <div id="ksList"></div>`;
    this.f = 'pb';
    $('ksF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('ksF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); });
    await this.load();
  },
  async load() {
    const r = await read({ s: [SH.KS, 'A3:F3'], d: [SH.KS, 'A6:G48'] });
    this.d = r.d.map((v, i) => ({ row: 6 + i, v }));
    $('ksSum').innerHTML = `<div class="banner ${cls(r.s[0][5])}">TỔNG HỢP: ${esc(r.s[0][5])}</div><div class="small">${esc(r.s[0][0])}</div>`;
    this.render();
  },
  render() {
    const sheetNames = Object.values(SH);
    let html = '';
    for (const { row, v } of this.d) {
      if (v[0] !== '' && !isNum(v[0])) { html += `<h3>${esc(v[0])}</h3>`; continue; }
      if (!v[2]) continue;
      const st = v[5];
      if (this.f === 'pb' && !['KHÔNG HỢP LỆ', 'CẢNH BÁO'].includes(st)) continue;
      const target = sheetNames.find(s => String(v[6]).includes(s) || String(v[2]).includes(s));
      html += `<div class="item" data-row="${row}" data-s="${esc(target || '')}"><b>${esc(v[0])}.</b> ${esc(v[2])} ${chip(st)}
        <small>${v[3] ? 'Căn cứ: ' + esc(v[3]) + ' · ' : ''}Giá trị: ${esc(typeof v[4] === 'number' ? (v[4] > 0 && v[4] < 1.5 && !Number.isInteger(v[4]) ? fmtP(v[4]) : fmtN(v[4])) : v[4])}<br>${esc(v[6])}</small></div>`;
    }
    $('ksList').innerHTML = html.replace(/(<h3>[^<]*<\/h3>)(?=<h3>|$)/g, '') || '<div class="banner ok">Không có mục cần xử lý.</div>';
    $('ksList').querySelectorAll('.item').forEach(d => d.onclick = () => {
      const s = d.dataset.s;
      const map = { [SH.UV]: 'ungvien', [SH.TT]: 'setup', [SH.CD]: 'codong', [SH.DK]: 'phieu', [SH.KPH]: 'kiemphieu', [SH.KPB]: 'kiemphieu', [SH.BC]: 'thamdu' };
      if (map[s]) show(map[s], s === SH.KPB ? 'bks' : s === SH.KPH ? 'hdqt' : undefined);
      else go(s || SH.KS, s ? 'A1' : `A${d.dataset.row}:G${d.dataset.row}`);
    });
  }
});
