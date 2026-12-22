/* Tra cứu kết quả các kỳ đã lưu trữ – 17_LUU_TRU_KY (chỉ đọc) */
page('luutru', {
  title: 'Tra cứu kỳ trước',
  async mount(el) {
    el.innerHTML = '<div id="ltBody"><div class="muted pad">Đang đọc…</div></div>';
    const rows = await ltRead();
    if (!rows) {
      $('ltBody').innerHTML = `<div class="banner info">Chưa có dữ liệu lưu trữ.</div>
        <div class="small">Khi <b>Chốt kỳ</b> (Kết thúc → Chốt & nhật ký), hoặc khi xóa dữ liệu để sang kỳ mới, add-in tự ghi kết quả kỳ đó vào sheet <b>17_LUU_TRU_KY</b>. Sheet này được giữ nguyên khi tạo kỳ mới và cộng dồn qua các năm, khóa bằng mật khẩu lưu trữ.</div>
        <button class="btn blue" id="ltGoChot" style="margin-top:8px">Chốt & nhật ký ›</button>`;
      $('ltGoChot').onclick = () => show('chot'); return;
    }
    this.rows = rows;
    const kys = [...new Set(rows.map(v => String(v[0])))];
    this.kys = kys;
    const tq = k => rows.find(v => String(v[0]) === k && v[3] === 'TỔNG QUAN') || [];
    const cnt = (k, phan, re) => rows.filter(v => String(v[0]) === k && v[3] === phan && (!re || re.test(String(v[15])))).length;
    $('ltBody').innerHTML = `
      <div class="banner ok small">🔒 ${kys.length} kỳ đã lưu trong sheet 17_LUU_TRU_KY – sheet khóa bằng mật khẩu lưu trữ, chỉ xem.</div>
      <h3>So sánh các kỳ</h3>
      <div style="overflow-x:auto"><table class="t small">
        <tr><th>Kỳ</th><th>Ngày họp</th><th class="n">CĐ dự</th><th class="n">CP dự họp</th><th class="n">Tỷ lệ</th><th class="n">Trúng cử</th><th class="n">TT thông qua</th></tr>
        ${kys.map(k => { const t = tq(k); return `<tr data-k="${esc(k)}" style="cursor:pointer"><td><b>${esc(k)}</b></td><td>${esc(fmtD(t[2]))}</td><td class="n">${fmtN(t[8], 0)}</td><td class="n">${fmtN(t[10], 0)}</td><td class="n">${fmtP(t[9])}</td>
          <td class="n">${cnt(k, 'HĐQT', /^TRÚNG/) + cnt(k, 'BKS', /^TRÚNG/)}</td><td class="n">${cnt(k, 'TỜ TRÌNH', /^THÔNG QUA/)} / ${cnt(k, 'TỜ TRÌNH')}</td></tr>`; }).join('')}
      </table></div>
      <div class="field" style="margin-top:8px"><label>Xem chi tiết kỳ</label><select id="ltKy">${selOpts(kys.slice().reverse(), this.sel || kys[kys.length - 1])}</select></div>
      <div id="ltDet"></div>
      <div class="row" style="margin-top:8px"><button class="btn auto" id="ltSheet">Mở sheet 17_LUU_TRU_KY</button></div>`;
    $('ltBody').querySelectorAll('tr[data-k]').forEach(tr => tr.onclick = () => { $('ltKy').value = tr.dataset.k; this.detail(); });
    $('ltKy').onchange = () => this.detail();
    $('ltSheet').onclick = () => go(SH.LT, 'A5');
    this.detail();
  },
  detail() {
    const k = this.sel = $('ltKy').value, R = this.rows.filter(v => String(v[0]) === k);
    const t = R.find(v => v[3] === 'TỔNG QUAN') || [];
    const part = p => R.filter(v => v[3] === p);
    const ung = p => part(p).length ? `<h3>Bầu ${p}</h3>` + part(p).map(v =>
      `<div class="item"><b>${esc(v[4])}. ${esc(v[6])}</b> ${chip(v[15])}<small>${esc(v[5])} · ${esc(v[7])} · ${fmtN(v[8], 0)} phiếu · ${fmtP(v[9])}</small></div>`).join('') : '';
    const tt = part('TỜ TRÌNH');
    // danh sách cổ đông của một kỳ: gộp dự họp, check-in và các phiếu theo mã cổ đông
    const nguoi = ky => {
      const M = new Map(), L = this.rows.filter(v => String(v[0]) === ky && (v[3] === 'DỰ HỌP' || v[3] === 'CHECK-IN' || String(v[3]).startsWith('PHIẾU ')));
      L.forEach(v => { const m = String(v[5]); if (!M.has(m)) M.set(m, { ky, ma: m, ten: v[6], ph: [] }); const o = M.get(m); if (v[3] === 'DỰ HỌP') o.dh = v; else if (v[3] === 'CHECK-IN') o.ci = v; else o.ph.push(v); });
      return [...M.values()];
    };
    const dh = nguoi(k);
    $('ltDet').innerHTML = `
      <div class="card"><b>${esc(t[1] || k)}</b><br><small>${esc(fmtD(t[2]))} · ${esc(t[6])}${t[7] ? ' · nhiệm kỳ ' + esc(t[7]) : ''}</small><br>
        <small>Dự họp: ${fmtN(t[8], 0)} cổ đông · ${fmtN(t[10], 0)} CP · ${fmtP(t[9])}</small><br>
        <small class="muted">Lưu lúc ${esc(fmtDT(t[16]))} bởi ${esc(t[17])}</small></div>
      ${/chưa chốt/.test(String(t[17])) ? '<div class="banner warn small">Kỳ này được lưu khi CHƯA CHỐT – kết quả là tạm tính tại thời điểm lưu.</div>' : ''}
      ${ung('HĐQT')}${ung('BKS')}
      ${tt.length ? '<h3>Biểu quyết tờ trình</h3>' + tt.map(v => `<div class="item"><b>Tờ trình số ${esc(v[4])}</b> ${chip(v[15])}<br><small>${esc(v[6])}</small>
        <small>${esc(v[7])} · Đồng ý ${fmtN(v[8], 0)} (${fmtP(v[9])}) · Không đồng ý ${fmtN(v[10], 0)} (${fmtP(v[11])}) · Không ý kiến ${fmtN(v[12], 0)} (${fmtP(v[13])}) · mẫu số ${fmtN(v[14], 0)}</small></div>`).join('') : ''}
      ${dh.length ? `<h3>Tra cứu theo cổ đông (${dh.length})</h3><div class="field"><input id="ltQ" placeholder="Tìm mã / tên cổ đông, người được ủy quyền…"></div>
        ${this.kys.length > 1 ? '<label class="small"><input type="checkbox" id="ltAll"> Tìm ở mọi kỳ</label>' : ''}<div id="ltDh"></div>` : ''}`;
    if (dh.length) {
      const draw = () => {
        const q = norm($('ltQ').value), all = $('ltAll') && $('ltAll').checked, N = all ? this.kys.slice().reverse().flatMap(nguoi) : dh;
        const L = N.filter(o => !q || norm(o.ma + ' ' + o.ten + ' ' + (o.ci ? o.ci[15] : '')).includes(q));
        $('ltDh').innerHTML = L.slice(0, 100).map(o => { const v = o.dh || o.ci;
          return `<div class="item">${all ? `<span class="chip gray">Kỳ ${esc(o.ky)}</span> ` : ''}<b>${esc(o.ten)}</b><small>${esc(o.ma)}${v ? ` · sở hữu ${fmtN(v[8], 0)} · dự họp ${fmtN(v[10], 0)} CP` : ''}</small>
            ${o.ci ? `<small>Check-in: ${esc(o.ci[7])}${o.ci[15] ? ' · ' + esc(o.ci[15]) : ''}</small>` : ''}
            ${o.ph.map(p => `<small><b>${esc(String(p[3]).toLowerCase().replace('hđqt', 'HĐQT').replace('bks', 'BKS').replace(/^p/, 'P'))} ${esc(p[4])}</b> (${fmtN(p[8], 0)} CP) ${/^HỢP LỆ/.test(p[7]) ? '' : chip(p[7])} ${esc(p[15])}</small>`).join('')}</div>`; }).join('')
          + (L.length > 100 ? `<div class="small muted">… còn ${L.length - 100} cổ đông – gõ để lọc.</div>` : '');
      };
      $('ltQ').oninput = draw; if ($('ltAll')) $('ltAll').onchange = draw; draw();
    }
  }
});
