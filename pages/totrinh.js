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
    if (!this.upg) { this.upg = !S.locked && !phanChot('tt');      // đang chốt thì chưa nâng cấp được: mở chốt xong thử lại
      try { const m = await ttUpgrade(); if (m) msg(m, 'ok'); } catch (e) { console.warn('ttUpgrade', e); } }
    const r = await read({ top: [SH.TTR, 'C3:I4'], opt: [SH.TTR, 'L3:L4'], ct: [SH.TTR, 'Q3:R3'], t: [SH.TTR, 'A6:V35'], am: [SH.KBQ, `F${KBQ_FIRST}:${TT_LAST_COL}${R(SH.KBQ)}`], b11: [SH.TT, 'B11'] });
    this.r = r;
    this.coCach = r.ct[0][0] === TT_CACH_NHAN; const cach = this.cach = this.coCach ? ttCach(r.ct[0][1]) : 0;
    this.chotOn = r.opt[0][0] !== TT_CHOT[1] && cach !== 1;                              // cách "đã nộp phiếu" không dùng mẫu số chốt
    this.base = v => (this.chotOn && num(v[19]) > 0) ? num(v[19]) : num(r.b11[0][0]);   // mẫu số gốc trước khi trừ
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
      <h3>Cách tính</h3>
      <div class="card">
        <div class="field"><label>Cách tính tỷ lệ, mẫu số <span class="muted small">(R3)</span></label><select id="ttOptCach"${this.coCach ? '' : ' disabled'}>${selOpts(TT_CACH, TT_CACH[cach])}</select>
          <span class="hint" id="ttCachGt"></span><div class="banner warn small" id="ttCachCb" hidden></div></div>
        <div class="field"${cach === 1 ? ' hidden' : ''}><label>Chốt mẫu số lúc biểu quyết <span class="muted small">(L3)</span></label><select id="ttOptChot">${selOpts(TT_CHOT, r.opt[0][0] || TT_CHOT[0])}</select>
          <span class="hint">Có: bấm "Chốt mẫu số" lúc bắt đầu biểu quyết – người đến sau không tính vào mẫu số. Không: mẫu số luôn = CP dự họp hiện tại (${fmtN(r.b11[0][0], 0)}).</span></div>
        <div class="field"><label>Phiếu để trống một tờ trình <span class="muted small">(L4)</span></label><select id="ttOptTrong">${selOpts(TT_TRONG, r.opt[1][0] || TT_TRONG[0])}</select>
          <span class="hint">Theo Quy chế đại hội. Tờ trình có chọn "Phần còn lại" thì ô trống tính vào phần còn lại.</span></div>
        <button class="btn blue" id="ttOptSave">Lưu cách tính</button>
        ${this.chotOn ? `<div class="row" style="margin-top:8px"><button class="btn primary" id="ttChotAll">Chốt mẫu số các tờ trình chưa chốt (${fmtN(r.b11[0][0], 0)} CP)</button></div>` : ''}
        <div class="field" style="margin-top:8px"${cach ? ' hidden' : ''}><label>Chọn nhanh "Phần còn lại tính là" cho tất cả tờ trình</label>
          <div class="row"><button class="btn auto" data-cl="${TT_CONLAI[0]}">Đồng ý</button><button class="btn auto" data-cl="${TT_CONLAI[1]}">Không đồng ý</button><button class="btn auto" data-cl="${TT_CONLAI[2]}">Không ý kiến</button><button class="btn auto" data-cl="">Bỏ chọn (nhập đủ)</button></div>
          <span class="hint">Chỉ nhập phiếu thuộc các ý kiến ít; phiếu không nhập tự tính vào ý kiến đã chọn. Đổi riêng từng tờ trình ở phần Danh sách.</span></div>
      </div>
      <h3>Kết quả từng tờ trình</h3><div id="ttRes"></div>
      <h3>Danh sách tờ trình</h3><div id="ttList"></div>
      <div class="card" id="ttForm"></div>
      <h3>Kết thúc nhập phiếu</h3>
      <div class="field"><label>Trạng thái nhập phiếu <span class="muted small">(15_TO_TRINH!C3)</span></label><select id="ttSt">${selOpts(['Đang kiểm phiếu', 'Đã nhập xong'], c3)}</select></div>
      <div class="field"><label>Số tờ phiếu thu về theo Ban kiểm phiếu đếm <span class="muted small">(C4)</span></label><input id="ttCnt" type="number" min="0" step="1" value="${esc(c4)}"><span class="hint">Đã nhập ${esc(e3)} tờ.${cach ? ' Cách tính đang chọn bắt buộc nhập số này, vì sót một phiếu là sai kết quả.' : ''}</span></div>
      <button class="btn blue" id="ttEndSave">Lưu trạng thái</button>
      <div class="row" style="margin-top:8px"><button class="btn" id="ttWord">Xuất biên bản Word ›</button></div>`;
    $('ttGoKp').onclick = () => show('kpbq');
    $('ttSheet').onclick = () => go(SH.TTR, 'B6');
    $('ttWord').onclick = () => show('word');
    $('ttEndSave').onclick = () => this.saveEnd();
    $('ttOptSave').onclick = () => this.saveOpt();
    const gt = () => { const i = ttCach($('ttOptCach').value); $('ttCachGt').textContent = this.coCach ? TT_CACH_GT[i] + ' Quy chế của kỳ phải ghi cùng cách này và không trái Luật, Điều lệ.' : 'File chưa có ô này. Mở chốt phần Biểu quyết tờ trình rồi mở lại màn này để thêm.'; $('ttCachCb').hidden = i !== 2; $('ttCachCb').textContent = TT_CACH_CB; };
    $('ttOptCach').onchange = gt; gt();
    if ($('ttChotAll')) $('ttChotAll').onclick = () => this.chot(this.list.filter(x => !(num(x.v[19]) > 0)).map(x => x.n));
    $('ttBody').querySelectorAll('[data-cl]').forEach(b => b.onclick = () => this.setConLai(this.list.map(x => x.n), b.dataset.cl));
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
      const v = x.v, c1 = this.cach === 1, lq = c1 ? num(this.r.b11[0][0]) - num(v[6]) - num(v[15]) : this.base(v) - num(v[5]) - num(v[6]), need = v[3] === '' ? '?' : `${v[4] === '≥' ? 'từ' : 'trên'} ${fmtP(v[3], 0)}`;
      return `<div class="item"><b>Tờ trình số ${x.n}</b> ${chip(v[17])}<br><small>${esc(v[1])}</small>
        <table class="t small" style="margin-top:4px">
          <tr><td>Đồng ý</td><td class="n">${fmtN(v[7], 0)}</td><td class="n"><b>${fmtP(v[8])}</b></td></tr>
          <tr><td>Không đồng ý</td><td class="n">${fmtN(v[9], 0)}</td><td class="n">${fmtP(v[10])}</td></tr>
          <tr><td>Không ý kiến</td><td class="n">${fmtN(v[11], 0)}</td><td class="n">${fmtP(v[12])}</td></tr>
          <tr><td>Không hợp lệ</td><td class="n">${fmtN(v[13], 0)}</td><td class="n">${fmtP(v[14])}</td></tr>
          ${this.cach === 2 ? `<tr><td>– trong Đồng ý: không nộp phiếu</td><td class="n">${fmtN(v[21], 0)}</td><td></td></tr>` : ''}
          <tr><td>Không nộp / chưa thu${c1 ? ' (ngoài mẫu số)' : ''}</td><td class="n">${fmtN(v[15], 0)}</td><td class="n">${fmtP(v[16])}</td></tr>
        </table>
        <small class="muted">${esc(v[2])} · cần ${need} · mẫu số ${fmtN(v[6], 0)} CP${lq > 0 ? ` · đã trừ ${fmtN(lq, 0)} CP phiếu "Không tính" (lợi ích liên quan)` : ''}${num(v[5]) && !c1 ? ` · trừ thêm ${fmtN(v[5], 0)} CP nhập tay` : ''}
        <br>${c1 ? 'Mẫu số là CP đã nộp phiếu' : this.chotOn ? (num(v[19]) > 0 ? `Mẫu số đã chốt ${fmtN(v[19], 0)} CP lúc ${fmtDT(v[20])}` : '<b>Chưa chốt mẫu số</b> – đang dùng CP dự họp hiện tại') : 'Mẫu số theo CP dự họp hiện tại'}${v[18] && !this.cach ? ` · phần còn lại tính là <b>${esc(v[18])}</b>` : ''}</small></div>`;
    }).join('') : '<div class="small muted">Chưa có tờ trình.</div>';
  },
  renderList() {
    const L = this.list;
    $('ttList').innerHTML = (L.length ? L.map(x => `<div class="item" data-n="${x.n}"><b>Số ${x.n}.</b> ${esc(x.v[1])}
      <small>${esc(x.v[2])} · ${esc(x.v[4])} ${fmtP(x.v[3], 0)}${num(x.v[5]) ? ' · trừ ' + fmtN(x.v[5], 0) + ' CP' : ''}${x.v[18] ? ' · còn lại = ' + esc(x.v[18]) : ''}${this.chotOn && num(x.v[19]) > 0 ? ' · đã chốt mẫu số' : ''} · ${this.used(x.n)} phiếu đã ghi${num(x.v[3]) < 0.65 && ttGoi65(x.v[1], true).length ? ' · <b>xem lại loại: có thể cần từ 65%</b>' : ''}</small></div>`).join('') : '')
      + (L.length < TT_MAX ? '<button class="btn" id="ttAdd">+ Thêm tờ trình</button>' : '');
    $('ttList').querySelectorAll('.item').forEach(d => d.onclick = () => { this.renderForm(+d.dataset.n); $('ttForm').scrollIntoView(); });
    if ($('ttAdd')) $('ttAdd').onclick = () => { this.renderForm(this.list.length + 1); $('ttForm').scrollIntoView(); };
  },
  renderForm(n) {
    this.editN = n;
    const f = $('ttForm');
    if (!n) { f.hidden = true; return; }
    f.hidden = false;
    // tờ trình mới: lấy tỷ lệ còn giữ sẵn ở dòng đó (kỳ trước), không có thì theo Điều lệ
    const x = this.list.find(t => t.n === n), g = this.r.t[n - 1] || [], co = !x && TT_LOAI[g[2]] && isNum(g[3]) && g[4];
    const v = x ? x.v : ['', '', co ? g[2] : 'Thông thường', co ? g[3] : 0.5, co ? g[4] : '>', '', ...Array(12).fill(''), co && !this.cach ? g[18] : ''];
    const isLast = n === this.list.length;
    f.innerHTML = `<b>${x ? 'Sửa' : 'Thêm'} tờ trình số ${n}</b>
      <div class="field"><label>Nội dung tờ trình</label><textarea id="ttB" rows="3">${esc(v[1])}</textarea></div>
      <div class="field"><label>Loại nghị quyết</label><select id="ttC">${selOpts(Object.keys(TT_LOAI), v[2])}</select>
        <span class="hint">Thông thường: TRÊN 50% · Đặc biệt: TỪ 65% (Đ21.1: cổ phần; ngành nghề; cơ cấu quản lý; dự án, bán tài sản ≥ 35%; tổ chức lại, giải thể)</span>
        <div id="ttGoi" class="banner warn small" hidden></div></div>
      <div class="row"><div class="field" style="flex:1"><label>Tỷ lệ thông qua (%)</label><input id="ttD" type="number" min="0" max="100" step="0.01" value="${v[3] === '' ? '' : +(num(v[3]) * 100).toFixed(4)}"></div>
        <div class="field" style="flex:1"><label>So sánh</label><select id="ttE"><option value=">"${v[4] === '>' ? ' selected' : ''}>&gt; (trên)</option><option value="≥"${v[4] === '≥' ? ' selected' : ''}>≥ (từ … trở lên)</option></select></div></div>
      <div class="field"><label>CP không được biểu quyết nhập thêm – thường để trống</label><span class="hint">Cổ đông có lợi ích liên quan: tích "Không tính" ngay trên phiếu ở màn Kiểm phiếu biểu quyết – mẫu số tự trừ. ${this.cach === 1 ? 'Không có tác dụng với cách tính "CP đã nộp phiếu", vì CP không nộp phiếu đã ở ngoài mẫu số.' : this.cach === 2 ? '<b>Người có lợi ích liên quan không nộp phiếu: phải nhập CP của họ ở đây, nếu không sẽ bị tính là Đồng ý.</b>' : 'Ô này chỉ dùng cho CP không có phiếu (nếu Ban kiểm phiếu yêu cầu).'}</span><input id="ttF" type="number" min="0" step="1" value="${esc(v[5])}"></div>
      <div class="field"${this.cach ? ' hidden' : ''}><label>Phần còn lại tính là <span class="muted small">(chỉ nhập phiếu thuộc ý kiến ít)</span></label><select id="ttS"><option value="">— Không dùng (nhập đủ mọi phiếu) —</option>${TT_CONLAI.map(o => `<option${v[18] === o && !this.cach ? ' selected' : ''}>${o}</option>`).join('')}</select></div>
      ${x && this.chotOn ? `<div class="field"><label>Mẫu số đã chốt</label><div class="row">${num(v[19]) > 0
        ? `<span class="small" style="flex:1">${fmtN(v[19], 0)} CP lúc ${fmtDT(v[20])}</span><button class="btn auto" id="ttUnchot">Bỏ chốt</button>`
        : `<span class="small" style="flex:1">Chưa chốt</span><button class="btn auto" id="ttChot1">Chốt ngay (${fmtN(this.r.b11[0][0], 0)} CP)</button>`}</div></div>` : ''}
      <div class="row"><button class="btn primary" id="ttSave">Lưu tờ trình</button><button class="btn auto" id="ttCancel">Đóng</button>
        ${x && isLast ? '<button class="btn danger auto" id="ttDel">Xóa</button>' : ''}</div>
      ${x && !isLast ? '<div class="small muted">Chỉ xóa được tờ trình cuối cùng (để giữ nguyên số thứ tự và cột phiếu).</div>' : ''}`;
    $('ttC').onchange = () => { const d = TT_LOAI[$('ttC').value]; $('ttD').value = d[0] === '' ? '' : d[0] * 100; $('ttE').value = d[1]; goi(); };
    // nhắc khi tên tờ trình có thể thuộc nhóm 65% mà tỷ lệ đang đặt thấp hơn
    const goi = () => { const g65 = num($('ttD').value) < 65 ? ttGoi65($('ttB').value) : []; $('ttGoi').hidden = !g65.length; $('ttGoi').textContent = g65.length ? `Xem lại loại: có thể cần TỪ 65% – ${g65.join('; ')}.` : ''; };
    $('ttB').oninput = $('ttD').oninput = goi; goi();
    $('ttSave').onclick = () => this.save(n);
    $('ttCancel').onclick = () => this.renderForm(null);
    if ($('ttDel')) $('ttDel').onclick = () => this.del(n);
    if ($('ttChot1')) $('ttChot1').onclick = () => this.chot([n]);
    if ($('ttUnchot')) $('ttUnchot').onclick = () => this.unchot(n);
  },
  async saveOpt() {
    if (!requireUser() || !requireUnlocked()) return;
    const a = $('ttOptChot').value, b = $('ttOptTrong').value, ci = this.coCach ? ttCach($('ttOptCach').value) : 0;
    try {
      const r = await read({ v: [SH.TTR, 'L3:L4'], ct: [SH.TTR, 'Q3:R3'], s: [SH.TTR, 'S6:S35'], b: [SH.TTR, 'B6:B35'], c3: [SH.TTR, 'C3'] }), cu = r.v, c0 = this.coCach ? ttCach(r.ct[0][1]) : 0;
      if (this.coCach && r.ct[0][0] !== TT_CACH_NHAN) return msg('Ô chọn cách tính trên sheet đã bị xóa. Mở lại màn này rồi thử lại.', 'err');
      const coS = ci ? r.s.map((v, i) => v[0] !== '' ? i + 1 : 0).filter(Boolean) : [], hienS = coS.filter(n => r.b[n - 1][0] !== '');
      if (ci !== c0) {
        const vi = [hienS.length && `bỏ "Phần còn lại tính là" ở tờ trình số ${ltGomSo(hienS)} (cách mới phải nhập đủ mọi phiếu; đổi về cách cũ thì phải chọn lại mục này)`, r.c3[0][0] === 'Đã nhập xong' && 'kết quả đã công bố có thể thay đổi', ci && 'phải nhập số tờ Ban kiểm phiếu đếm mới có kết quả chính thức'].filter(Boolean);
        const nut = $('ttOptSave');                       // đã hỏi cho cách khác thì hỏi lại từ đầu
        if (this.hoi !== ci && nut.dataset.armed === '1') { nut.dataset.armed = ''; nut.textContent = nut.dataset.label; nut.classList.remove('armed'); } this.hoi = ci;
        if (!confirm2(nut, 'Bấm lại để đổi cách tính')) return msg(`Đổi cách tính từ "${TT_CACH[c0]}" sang "${TT_CACH[ci]}"${vi.length ? ': ' + vi.join('; ') : ''}. Bấm lần nữa để đổi.`, 'warn');
      }
      await write([[SH.TTR, 'L3:L4', [[a], [b]]], ...(this.coCach ? [[SH.TTR, 'R3', [[TT_CACH[ci]]]]] : []), ...(coS.length ? [[SH.TTR, 'S6:S35', r.s.map(() => [''])]] : [])]);
      const doi = nkDoi([['cách tính tỷ lệ', TT_CACH[c0], TT_CACH[ci]], ['chốt mẫu số', cu[0][0], a], ['phiếu để trống', cu[1][0], b], ...hienS.map(n => [`phần còn lại của số ${n}`, r.s[n - 1][0], ''])]);
      if (doi) await logNK('15_TO_TRINH!L3:L4, R3', `Cách tính tờ trình. ${doi}`);
      msg('Đã lưu cách tính. Nhớ Lưu (Ctrl+S).', 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  // chốt mẫu số = CP dự họp hiện tại (01_THONG_TIN!B11) cho các tờ trình ns
  async chot(ns) {
    if (!requireUser() || !requireUnlocked()) return;
    if (!ns.length) return msg('Các tờ trình đều đã chốt mẫu số.', 'info');
    const b11 = num(this.r.b11[0][0]), t = nowSerial();
    if (!(b11 > 0)) return msg('Chưa có CP dự họp (01_THONG_TIN!B11) – check-in trước khi chốt.', 'err');
    try {
      const cu = (await read({ v: [SH.TTR, 'T6:T35'] })).v, doi = nkDoi(ns.map(n => ['số ' + n, cu[n - 1][0], b11]));
      await write(ns.map(n => [SH.TTR, `T${5 + n}:U${5 + n}`, [[b11, t]]]));
      await logNK('15_TO_TRINH!T:U', `Chốt mẫu số ${fmtN(b11, 0)} CP cho tờ trình số ${ns.join(', ')}${doi ? '. ' + doi : ''}`);
      msg(`Đã chốt mẫu số ${fmtN(b11, 0)} CP cho tờ trình số ${ns.join(', ')}. Nhớ Lưu (Ctrl+S).`, 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  async unchot(n) {
    if (!requireUser() || !requireUnlocked()) return;
    if (!confirm2($('ttUnchot'), 'Bấm lại để bỏ chốt')) return;
    try {
      const cu = (await read({ v: [SH.TTR, `T${5 + n}:U${5 + n}`] })).v[0];
      await write([[SH.TTR, `T${5 + n}:U${5 + n}`, [['', '']]]]);
      await logNK(`15_TO_TRINH!T${5 + n}`, `Bỏ chốt mẫu số tờ trình số ${n} (đang chốt ${fmtN(cu[0], 0)} CP lúc ${fmtDT(cu[1])})`);
      msg('Đã bỏ chốt – mẫu số theo CP dự họp hiện tại.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  async setConLai(ns, val) {
    if (!requireUser() || !requireUnlocked()) return;
    if (!ns.length) return msg('Chưa có tờ trình.', 'info');
    if (this.cach) return msg(`Cách tính "${TT_CACH[this.cach]}" phải nhập đủ mọi phiếu, không dùng "Phần còn lại".`, 'err');
    try {
      const cu = (await read({ v: [SH.TTR, 'S6:S35'] })).v, doi = nkDoi(ns.map(n => ['số ' + n, cu[n - 1][0], val]));
      await write(ns.map(n => [SH.TTR, `S${5 + n}`, [[val]]]));
      if (doi) await logNK('15_TO_TRINH!S', `"Phần còn lại tính là" của tờ trình ${doi}`);
      msg(val ? `Tất cả tờ trình: phần còn lại tính là ${val}.` : 'Đã bỏ chọn – nhập đủ mọi phiếu.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  // các ô nhập của một tờ trình trước → sau; a, b = [nội dung, loại, tỷ lệ, so sánh, CP trừ thêm, phần còn lại]
  doiTT: (a, b) => nkDoi(['Nội dung', 'Loại', 'Tỷ lệ thông qua', 'So sánh', 'CP trừ thêm', 'Phần còn lại tính là'].map((t, i) => [t, a[i], b[i], i === 2 ? 'pct' : ''])),
  async docTT(n) { const r = await read({ a: [SH.TTR, `B${5 + n}:F${5 + n}`], s: [SH.TTR, `S${5 + n}`] }); return [...r.a[0], r.s[0][0]]; },
  async save(n) {
    if (!requireUser() || !requireUnlocked()) return;
    const B = $('ttB').value.trim(), D = $('ttD').value, F = $('ttF').value;
    if (!B) return msg('Nhập nội dung tờ trình.', 'err');
    if (D === '' || !(+D > 0 && +D <= 100)) return msg('Tỷ lệ thông qua phải trong khoảng 0–100%.', 'err');
    if (F !== '' && !(Number.isInteger(+F) && +F >= 0)) return msg('CP không được biểu quyết phải là số nguyên ≥ 0.', 'err');
    const row = 5 + n;
    try {
      const moi = [B, $('ttC').value, +D / 100, $('ttE').value, F === '' ? '' : +F, $('ttS').value], cu = await this.docTT(n), doi = this.doiTT(cu, moi);
      await write([[SH.TTR, `B${row}:F${row}`, [moi.slice(0, 5)]], [SH.TTR, `S${row}`, [[moi[5]]]]]);
      if (cu[0] === '') await logNK(`15_TO_TRINH!B${row}:F${row}`, `Thêm tờ trình số ${n}: ${B}; ${moi[1]}, ${moi[3]} ${fmtP(moi[2])}${moi[4] !== '' ? `; trừ thêm ${fmtN(moi[4], 0)} CP` : ''}${moi[5] ? '; phần còn lại tính là ' + moi[5] : ''}`);
      else if (doi) await logNK(`15_TO_TRINH!B${row}:F${row}`, `Sửa tờ trình số ${n}. ${doi}`);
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
      const cu = await this.docTT(n);
      await write([[SH.TTR, `B${row}:F${row}`, [['', '', '', '', '']]], [SH.TTR, `S${row}:U${row}`, [['', '', '']]]]);
      await logNK(`15_TO_TRINH!B${row}`, `Xóa tờ trình số ${n}. ${this.doiTT(cu, ['', '', '', '', '', ''])}`);
      this.editN = null; msg('Đã xóa.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  },
  async saveEnd() {
    if (!requireUser() || !requireUnlocked()) return;
    const st = $('ttSt').value, c = $('ttCnt').value;
    if (c !== '' && !(Number.isInteger(+c) && +c >= 0)) return msg('Số tờ phải là số nguyên ≥ 0.', 'err');
    const [, , e3, , g3] = this.r.top[0];
    if (st === 'Đã nhập xong' && num(g3) > 0) return msg(`Còn ${g3} phiếu LỖI – sửa trước khi chọn "Đã nhập xong".`, 'err');
    if (st === 'Đã nhập xong' && this.cach && c === '') { $('ttCnt').focus(); return msg(`Cách tính "${TT_CACH[this.cach]}" cần số tờ phiếu Ban kiểm phiếu đếm. Nhập số tờ rồi lưu.`, 'err'); }
    if (st === 'Đã nhập xong' && c !== '' && +c !== num(e3)) return msg(`Số tờ Ban kiểm phiếu đếm (${c}) khác số đã nhập (${e3}).`, 'err');
    try {
      const cu = (await read({ v: [SH.TTR, 'C3:C4'] })).v;
      await write([[SH.TTR, 'C3:C4', [[st], [c === '' ? '' : +c]]]]);
      const doi = nkDoi([['Trạng thái biểu quyết', cu[0][0], st], ['Số tờ Ban kiểm phiếu đếm', cu[1][0], c === '' ? '' : +c]]);
      if (doi) await logNK('15_TO_TRINH!C3:C4', doi, `Đã nhập ${e3} tờ`);
      msg('Đã lưu trạng thái.', 'ok'); await this.load();
    } catch (e) { fail(e); }
  }
});
