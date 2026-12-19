/* Tờ trình & kết quả biểu quyết – 15_TO_TRINH */
page('totrinh', {
  title: 'Tờ trình & kết quả',
  async mount(el) {
    this.el = el;
    el.innerHTML = '<div id="ttBody"><div class="muted pad">Đang đọc…</div></div>';
    await this.load();
  },
  async load() {
    const ex = await sheetsExist([SH.TTR, SH.KBQ]);
    if (!ex[SH.TTR] || !ex[SH.KBQ]) return this.renderInit();
    if (!this.upg) { this.upg = true; try { if (await ttUpgrade()) msg('Đã nâng cấp sheet tờ trình: thêm lựa chọn "Không tính" (cổ đông có lợi ích liên quan). Nhớ Lưu (Ctrl+S).', 'ok'); } catch (e) { console.warn('ttUpgrade', e); } }
    const r = await read({ top: [SH.TTR, 'C3:I4'], t: [SH.TTR, 'A6:R35'], am: [SH.KBQ, `F${KBQ_FIRST}:${TT_LAST_COL}${R(SH.KBQ)}`], b11: [SH.TT, 'B11'] });
    this.r = r;
    this.list = r.t.map((v, i) => ({ n: i + 1, row: 6 + i, v })).filter(x => x.v[1] !== '');
    // số phiếu đã ghi ý kiến cho từng tờ trình
    this.used = n => r.am.filter(row => row[n - 1] !== '' && row[n - 1] != null).length;
    const [c3, , e3, , g3, , i3] = r.top[0], [c4, , e4, , g4, , i4] = r.top[1];
    $('ttBody').innerHTML = `
      <div class="banner ${i3 === true ? 'ok' : 'warn'}">${esc(i4)}</div>
      <div class="kpis">
        <div class="kpi"><b>${this.list.length}</b><span>tờ trình</span></div>
        <div class="kpi"><b>${esc(e3)} / ${esc(e4)}</b><span>phiếu đã nhập / hợp lệ</span></div>
        <div class="kpi"><b>${esc(g3)}</b><span>phiếu lỗi</span></div>
        <div class="kpi"><b>${esc(g4)}</b><span>thông qua</span></div>
      </div>
      <div class="row" style="margin-top:6px"><button class="btn blue" id="ttGoKp">Kiểm phiếu biểu quyết ›</button><button class="btn auto" id="ttSheet">Sheet</button></div>
      <h3>Kết quả từng tờ trình</h3><div id="ttRes"></div>
      <h3>Danh sách tờ trình</h3><div id="ttList"></div>
      <div class="card" id="ttForm"></div>
      <h3>Kết thúc nhập phiếu</h3>
      <div class="field"><label>Trạng thái nhập phiếu <span class="muted small">(15_TO_TRINH!C3)</span></label><select id="ttSt">${selOpts(['Đang kiểm phiếu', 'Đã nhập xong'], c3)}</select></div>
      <div class="field"><label>Số tờ phiếu thu về theo Ban kiểm phiếu đếm <span class="muted small">(C4)</span></label><input id="ttCnt" type="number" min="0" step="1" value="${esc(c4)}"><span class="hint">Đã nhập ${esc(e3)} tờ.</span></div>
      <button class="btn blue" id="ttEndSave">Lưu trạng thái</button>
      <div class="row" style="margin-top:8px"><button class="btn" id="ttWord">Xuất biên bản Word ›</button></div>`;
    $('ttGoKp').onclick = () => show('kpbq');
    $('ttSheet').onclick = () => go(SH.TTR, 'B6');
    $('ttWord').onclick = () => show('word');
    $('ttEndSave').onclick = () => this.saveEnd();
    this.renderRes(); this.renderList(); this.renderForm(this.editN || null);
  },
  renderInit() {
    $('ttBody').innerHTML = `<div class="banner info">File này chưa có sheet ghi nhận biểu quyết tờ trình.</div>
      <div class="small">Add-in sẽ thêm 2 sheet vào file (sau 09B_KP_BL_BKS):</div>
      <ul class="small"><li><b>15_TO_TRINH</b> – danh sách tờ trình (số, nội dung, tỷ lệ thông qua) và bảng kết quả tự tính.</li>
      <li><b>16_KP_TO_TRINH</b> – mỗi tờ phiếu biểu quyết 1 dòng: 1 = Đồng ý, 2 = Không đồng ý, 3 = Không ý kiến, X = Không hợp lệ, - = Không tính (cổ đông có lợi ích liên quan).</li></ul>
      <div class="small muted">Tối đa ${TT_MAX} tờ trình, ${R(SH.DK) - 5} tờ phiếu (bằng sức chứa 04_DANG_KY). Các công thức nằm trong file nên vẫn tính khi không mở add-in.</div>
      <button class="btn primary" id="ttInit" style="margin-top:8px">Tạo sheet tờ trình</button>`;
    $('ttInit').onclick = async () => {
      if (!requireUser() || !requireUnlocked()) return;
      try {
        msg('Đang tạo sheet…', 'info');
        await createTTSheets();
        await logNK('15_TO_TRINH, 16_KP_TO_TRINH', 'Tạo sheet biểu quyết tờ trình');
        try { await ksUpgrade(); } catch (e) { console.warn('ksUpgrade', e); }   // thêm phần kiểm tra tờ trình vào 13_KIEM_SOAT
        msg('Đã tạo 2 sheet. Nhập các tờ trình bên dưới. Nhớ Lưu (Ctrl+S).', 'ok');
        await this.load();
      } catch (e) { fail(e); }
    };
  },
  renderRes() {
    const L = this.list;
    $('ttRes').innerHTML = L.length ? L.map(x => {
      const v = x.v, lq = num(this.r.b11[0][0]) - num(v[5]) - num(v[6]), need = v[3] === '' ? '?' : `${v[4] === '≥' ? 'từ' : 'trên'} ${fmtP(v[3], 0)}`;
      return `<div class="item"><b>Tờ trình số ${x.n}</b> ${chip(v[17])}<br><small>${esc(v[1])}</small>
        <table class="t small" style="margin-top:4px">
          <tr><td>Đồng ý</td><td class="n">${fmtN(v[7], 0)}</td><td class="n"><b>${fmtP(v[8])}</b></td></tr>
          <tr><td>Không đồng ý</td><td class="n">${fmtN(v[9], 0)}</td><td class="n">${fmtP(v[10])}</td></tr>
          <tr><td>Không ý kiến</td><td class="n">${fmtN(v[11], 0)}</td><td class="n">${fmtP(v[12])}</td></tr>
          <tr><td>Không hợp lệ</td><td class="n">${fmtN(v[13], 0)}</td><td class="n">${fmtP(v[14])}</td></tr>
          <tr><td>Không biểu quyết / chưa thu</td><td class="n">${fmtN(v[15], 0)}</td><td class="n">${fmtP(v[16])}</td></tr>
        </table>
        <small class="muted">${esc(v[2])} · cần ${need} · mẫu số ${fmtN(v[6], 0)} CP${lq > 0 ? ` · đã trừ ${fmtN(lq, 0)} CP phiếu "Không tính" (lợi ích liên quan)` : ''}${num(v[5]) ? ` · trừ thêm ${fmtN(v[5], 0)} CP nhập tay` : ''}</small></div>`;
    }).join('') : '<div class="small muted">Chưa có tờ trình.</div>';
  },
  renderList() {
    const L = this.list;
    $('ttList').innerHTML = (L.length ? L.map(x => `<div class="item" data-n="${x.n}"><b>Số ${x.n}.</b> ${esc(x.v[1])}
      <small>${esc(x.v[2])} · ${esc(x.v[4])} ${fmtP(x.v[3], 0)}${num(x.v[5]) ? ' · trừ ' + fmtN(x.v[5], 0) + ' CP' : ''} · ${this.used(x.n)} phiếu đã ghi</small></div>`).join('') : '')
      + (L.length < TT_MAX ? '<button class="btn" id="ttAdd">+ Thêm tờ trình</button>' : '');
    $('ttList').querySelectorAll('.item').forEach(d => d.onclick = () => { this.renderForm(+d.dataset.n); $('ttForm').scrollIntoView(); });
    if ($('ttAdd')) $('ttAdd').onclick = () => { this.renderForm(this.list.length + 1); $('ttForm').scrollIntoView(); };
  },
  renderForm(n) {
    this.editN = n;
    const f = $('ttForm');
    if (!n) { f.hidden = true; return; }
    f.hidden = false;
    const x = this.list.find(t => t.n === n), v = x ? x.v : ['', '', 'Thông thường', 0.5, '>', ''];
    const isLast = n === this.list.length;
    f.innerHTML = `<b>${x ? 'Sửa' : 'Thêm'} tờ trình số ${n}</b>
      <div class="field"><label>Nội dung tờ trình</label><textarea id="ttB" rows="3">${esc(v[1])}</textarea></div>
      <div class="field"><label>Loại nghị quyết</label><select id="ttC">${selOpts(Object.keys(TT_LOAI), v[2])}</select>
        <span class="hint">Thông thường: TRÊN 50% · Đặc biệt (Điều lệ Đ21.1 – sửa Điều lệ, cơ cấu tổ chức, bán tài sản ≥ 35%…): TỪ 65%</span></div>
      <div class="row"><div class="field" style="flex:1"><label>Tỷ lệ thông qua (%)</label><input id="ttD" type="number" min="0" max="100" step="0.01" value="${v[3] === '' ? '' : +(num(v[3]) * 100).toFixed(4)}"></div>
        <div class="field" style="flex:1"><label>So sánh</label><select id="ttE"><option value=">"${v[4] === '>' ? ' selected' : ''}>&gt; (trên)</option><option value="≥"${v[4] === '≥' ? ' selected' : ''}>≥ (từ … trở lên)</option></select></div></div>
      <div class="field"><label>CP không được biểu quyết nhập thêm – thường để trống</label><span class="hint">Cổ đông có lợi ích liên quan: tích "Không tính" ngay trên phiếu ở màn Kiểm phiếu biểu quyết – mẫu số tự trừ. Ô này chỉ dùng cho CP không có phiếu (nếu Ban kiểm phiếu yêu cầu).</span><input id="ttF" type="number" min="0" step="1" value="${esc(v[5])}"></div>
      <div class="row"><button class="btn primary" id="ttSave">Lưu tờ trình</button><button class="btn auto" id="ttCancel">Đóng</button>
        ${x && isLast ? '<button class="btn danger auto" id="ttDel">Xóa</button>' : ''}</div>
      ${x && !isLast ? '<div class="small muted">Chỉ xóa được tờ trình cuối cùng (để giữ nguyên số thứ tự và cột phiếu).</div>' : ''}`;
    $('ttC').onchange = () => { const d = TT_LOAI[$('ttC').value]; $('ttD').value = d[0] === '' ? '' : d[0] * 100; $('ttE').value = d[1]; };
    $('ttSave').onclick = () => this.save(n);
    $('ttCancel').onclick = () => this.renderForm(null);
    if ($('ttDel')) $('ttDel').onclick = () => this.del(n);
  },
  async save(n) {
    if (!requireUser() || !requireUnlocked()) return;
    const B = $('ttB').value.trim(), D = $('ttD').value, F = $('ttF').value;
    if (!B) return msg('Nhập nội dung tờ trình.', 'err');
    if (D === '' || !(+D > 0 && +D <= 100)) return msg('Tỷ lệ thông qua phải trong khoảng 0–100%.', 'err');
    if (F !== '' && !(Number.isInteger(+F) && +F >= 0)) return msg('CP không được biểu quyết phải là số nguyên ≥ 0.', 'err');
    const row = 5 + n;
    try {
      await write([[SH.TTR, `B${row}:F${row}`, [[B, $('ttC').value, +D / 100, $('ttE').value, F === '' ? '' : +F]]]]);
      await logNK(`15_TO_TRINH!B${row}:F${row}`, `${this.list.find(t => t.n === n) ? 'Sửa' : 'Thêm'} tờ trình số ${n}: ${B.slice(0, 60)}`);
      this.editN = null; msg(`Đã lưu tờ trình số ${n}.`, 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  async del(n) {
    if (!requireUser() || !requireUnlocked()) return;
    const u = this.used(n);
    if (u) return msg(`Đã có ${u} phiếu ghi ý kiến cho tờ trình số ${n} – xóa ý kiến trên các phiếu trước.`, 'err');
    if (!confirm2($('ttDel'), 'Bấm lại để xóa')) return;
    const row = 5 + n;
    try {
      await write([[SH.TTR, `B${row}:F${row}`, [['', '', '', '', '']]]]);
      await logNK(`15_TO_TRINH!B${row}`, `Xóa tờ trình số ${n}`);
      this.editN = null; msg('Đã xóa.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  async saveEnd() {
    if (!requireUser() || !requireUnlocked()) return;
    const st = $('ttSt').value, c = $('ttCnt').value;
    if (c !== '' && !(Number.isInteger(+c) && +c >= 0)) return msg('Số tờ phải là số nguyên ≥ 0.', 'err');
    const [, , e3, , g3] = this.r.top[0];
    if (st === 'Đã nhập xong' && num(g3) > 0) return msg(`Còn ${g3} phiếu LỖI – sửa trước khi chọn "Đã nhập xong".`, 'err');
    if (st === 'Đã nhập xong' && c !== '' && +c !== num(e3)) return msg(`Số tờ Ban kiểm phiếu đếm (${c}) khác số đã nhập (${e3}).`, 'err');
    try {
      await write([[SH.TTR, 'C3:C4', [[st], [c === '' ? '' : +c]]]]);
      await logNK('15_TO_TRINH!C3:C4', `Trạng thái biểu quyết: ${st}${c !== '' ? ', ' + c + ' tờ' : ''}`);
      msg('Đã lưu trạng thái.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  }
});
