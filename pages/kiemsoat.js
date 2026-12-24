/* Kiểm soát – 13_KIEM_SOAT (39 kiểm tra + 5 kiểm tra tờ trình từ v1.12) */

// ---- Nâng cấp 13_KIEM_SOAT (v1.12) – sửa ngay công thức trong sheet để file vẫn đúng khi không có add-in ----
// B5: mục HĐQT / BKS hiện "KHÔNG ÁP DỤNG" khi kỳ không bầu nhóm đó (01_THONG_TIN!B15)
// B11: thêm phần "IV. BIỂU QUYẾT TỜ TRÌNH" (khi file đã có 15_TO_TRINH), chốt kết quả thành phần V
const KS_B15 = `'01_THONG_TIN'!$B$15`;
const KS_ON = {
  h: `AND(${KS_B15}<>"${BAU_OPTS[3]}",${KS_B15}<>"${BAU_OPTS[2]}")`,     // có bầu HĐQT
  b: `AND(${KS_B15}<>"${BAU_OPTS[3]}",${KS_B15}<>"${BAU_OPTS[1]}")`,     // có bầu BKS
  a: `${KS_B15}<>"${BAU_OPTS[3]}"`                                         // có bầu cử
};
const KS_STT = { h: [5, 7, 11, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26], b: [6, 8, 12, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37], a: [9, 10, 13, 14] };
// mục 40: có cột kết quả âm (H, J, L, N – khi dùng "phần còn lại"; P – khi nhập đủ; V – không nộp tính là Đồng ý)
const ksE40 = () => { const T = `'${SH.TTR}'!`, c = x => `(${T}$${x}$6:$${x}$35<0)`; return `=SUMPRODUCT((${T}$B$6:$B$35<>"")*((${['H', 'J', 'L', 'N', 'P', 'V'].map(c).join('+')})>0))`; };
const KS_G40 = `="15_TO_TRINH có số âm – kiểm tra phiếu ""Không tính"", CP nhập tay cột F, mẫu số đã chốt (cột T) và ""Phần còn lại"" (cột S)"`;
function ksTTRows() {
  const T = `'${SH.TTR}'!`, NO = `COUNTIF(${T}$B$6:$B$35,"?*")=0`, NA = (x) => `=IF(${NO},"KHÔNG ÁP DỤNG",${x})`;
  return r => [
    [38, 'Tờ trình', 'Phiếu biểu quyết bị lỗi (mã phiếu sai, trùng phiếu, ký hiệu sai, thiếu ý kiến)', 'Quy chế đại hội', `=${T}G3`,
      NA(`IF(N(E${r})=0,"HỢP LỆ","KHÔNG HỢP LỆ")`), `="16_KP_TO_TRINH – lọc cột AM = LỖI"`],
    [39, 'Tờ trình', 'Số tờ phiếu đã nhập khớp số Ban kiểm phiếu đếm', '', `=IF(${T}C4="","",${T}C4)`,
      NA(`IF(E${r + 1}="","CHƯA ĐỦ DỮ LIỆU",IF(E${r + 1}=${T}E3,"HỢP LỆ","KHÔNG HỢP LỆ"))`), `="Đã nhập: "&${T}E3&" tờ; BKP đếm (15_TO_TRINH!C4): "&IF(E${r + 1}="","chưa nhập",E${r + 1})`],
    [40, 'Tờ trình', 'Tờ trình có tổng ý kiến vượt mẫu số (tỷ lệ cộng lại > 100%)', 'LDN Đ148', ksE40(),
      NA(`IF(E${r + 2}=0,"HỢP LỆ","KHÔNG HỢP LỆ")`), KS_G40],
    [41, 'Tờ trình', 'Tờ trình chưa đặt tỷ lệ thông qua', 'Điều lệ Đ21', `=SUMPRODUCT((${T}$B$6:$B$35<>"")*(((${T}$D$6:$D$35="")+(${T}$E$6:$E$35=""))>0))`,
      NA(`IF(E${r + 3}=0,"HỢP LỆ","KHÔNG HỢP LỆ")`), `="15_TO_TRINH cột D (tỷ lệ) và E (so sánh)"`],
    [42, 'Tờ trình', 'Đã kết thúc nhập phiếu biểu quyết', '', `=${T}C3`,
      NA(`IF(E${r + 4}="Đã nhập xong","HỢP LỆ","CHƯA ĐỦ DỮ LIỆU")`), `="15_TO_TRINH!C3"`]
  ];
}
const ksH = r => `=IF(OR(F${r}="CẢNH BÁO",F${r}="KHÔNG HỢP LỆ"),ROW(),"")`;

async function ksUpgrade() {
  if (S.locked || (typeof KHOA === 'function' && KHOA() && KHOA().on)) return false;
  const hasTT = (await sheetsExist([SH.TTR]))[SH.TTR];
  const rd = () => Excel.run(async ctx => { const g = ctx.workbook.worksheets.getItem(SH.KS).getRange('A6:H70'); g.load('values,formulas'); await ctx.sync(); return { v: g.values, f: g.formulas }; });
  const scan = d => {
    const o = { stt: {}, tt: 0, chotH: 0, sec3: 0, chot: 0 };
    d.v.forEach((v, i) => {
      const r = 6 + i, a = String(v[0]);
      if (typeof v[0] === 'number') o.stt[v[0]] = r;
      if (a.includes('BIỂU QUYẾT TỜ TRÌNH')) o.tt = r;
      if (a.includes('CHỐT KẾT QUẢ')) o.chotH = r;
      if (a.includes('KIỂM PHIẾU BẦU BKS')) o.sec3 = r;
      if (String(v[2]).startsWith('Không chốt khi còn lỗi')) o.chot = r;
    });
    return o;
  };
  let d = await rd(), s = scan(d);
  const F = r => String(d.f[r - 6][5]);
  const needTT = hasTT && !s.tt && s.chotH;
  const wrapRows = []; for (const g of ['h', 'b', 'a']) for (const n of KS_STT[g]) { const r = s.stt[n]; if (r && F(r).startsWith('=') && !F(r).includes('$B$15')) wrapRows.push([r, g]); }
  // lỗi sẵn trong file mẫu: mục 33 ghi "Bằng phiếu…" nhưng công thức kiểm tra "Đã kết thúc nhập phiếu BKS" (01_THONG_TIN!B32)
  const r33 = s.stt[33], fix33 = r33 && String(d.v[r33 - 6][2]).startsWith('Bằng phiếu') && String(d.f[r33 - 6][4]).includes('B32');
  const chotOld = s.chot && (!F(s.chot).includes('$B$15') || (hasTT && !F(s.chot).includes(SH.TTR)));
  const r40 = s.tt && s.stt[40], fix40 = r40 && !String(d.f[r40 - 6][4]).includes('$V$6');   // v1.13: mục 40 xét cả cột H, J, L, N; v1.35: thêm cột V
  if (!needTT && !wrapRows.length && !fix33 && !chotOld && !fix40) return false;

  await Excel.run(async ctx => {
    const ws = ctx.workbook.worksheets.getItem(SH.KS); ws.protection.load('protected,options'); await ctx.sync();
    const opt = ws.protection.protected ? JSON.parse(JSON.stringify(ws.protection.options)) : null;
    if (opt) { ws.protection.unprotect(''); await ctx.sync(); }
    try {
      // 1) B5 + sửa mục 33 – các dòng này nằm trên chỗ chèn nên số dòng không đổi
      wrapRows.forEach(([r, g]) => { ws.getRange(`F${r}`).formulas = [[`=IF(NOT(${KS_ON[g]}),"KHÔNG ÁP DỤNG",${F(r).slice(1)})`]]; });
      if (fix33) {
        ws.getRange(`C${r33}:D${r33}`).values = [['Đã kết thúc nhập phiếu', '']];
        ws.getRange(`F${r33}:G${r33}`).formulas = [[`=IF(NOT(${KS_ON.b}),"KHÔNG ÁP DỤNG",IF(E${r33}="Đã nhập xong","HỢP LỆ","CHƯA ĐỦ DỮ LIỆU"))`, `="01_THONG_TIN!B32"`]];
      }
      if (fix40) { ws.getRange(`E${r40}`).formulas = [[ksE40()]]; ws.getRange(`G${r40}`).formulas = [[KS_G40]]; }
      // 2) B11: chèn 6 dòng (tiêu đề + 5 kiểm tra) ngay trước "CHỐT KẾT QUẢ"
      let chotH = s.chotH, chot = s.chot;
      if (needTT) {
        const h = s.chotH;
        ws.getRange(`${h}:${h + 5}`).insert(Excel.InsertShiftDirection.down);
        await ctx.sync();
        try { ws.getRange(`A${h}:H${h}`).copyFrom(ws.getRange(`A${s.sec3}:H${s.sec3}`), Excel.RangeCopyType.formats); await ctx.sync(); }
        catch (e) { const x = ws.getRange(`A${h}:H${h}`); x.format.fill.color = '#D9E1F2'; x.format.font.bold = true; await ctx.sync(); }
        ws.getRange(`A${h}:H${h}`).formulas = [['IV. BIỂU QUYẾT TỜ TRÌNH', '', '', '', '', '', '', ksH(h)]];
        ws.getRange(`A${h + 1}:H${h + 5}`).formulas = ksTTRows()(h + 1).map((x, i) => [...x, ksH(h + 1 + i)]);
        chotH = h + 6; chot = s.chot ? s.chot + 6 : 0;
        ws.getRange(`A${chotH}`).values = [['V. CHỐT KẾT QUẢ']];
        for (let r = chotH + 1; r <= chotH + 2; r++) { const n = d.v[r - 6 - 6][0]; if (typeof n === 'number') ws.getRange(`A${r}`).values = [[n + 5]]; }
      }
      // 3) mục "Không chốt khi còn lỗi": chỉ xét nhóm có bầu + tờ trình (nếu có)
      if (chot && (chotOld || needTT)) {
        const tt = hasTT ? `,AND(COUNTIF('${SH.TTR}'!$B$6:$B$35,"?*")>0,'${SH.TTR}'!$I$3<>TRUE)` : '';
        ws.getRange(`F${chot}:G${chot}`).formulas = [[
          `=IF(E${chot}<>"ĐÃ CHỐT","CHƯA ĐỦ DỮ LIỆU",IF(OR(AND(${KS_ON.h},'07_KQ_HDQT'!Q24=FALSE),AND(${KS_ON.b},'08_KQ_BKS'!Q24=FALSE)${tt},COUNTIF(F6:F${chotH - 1},"KHÔNG HỢP LỆ")>0),"KHÔNG HỢP LỆ","HỢP LỆ"))`,
          `="Chỉ chốt khi kết quả các nhóm được bầu (07/08)${hasTT ? ' và tờ trình' : ''} đã xác định, không còn mục đỏ"`]];
      }
      await ctx.sync();
    } finally {
      if (opt) { ws.protection.protect(opt); await ctx.sync(); }   // luôn bảo vệ lại
    }
  });
  const parts = [wrapRows.length && `${wrapRows.length} mục HĐQT/BKS tự "KHÔNG ÁP DỤNG" theo B15`, needTT && 'thêm phần IV. Biểu quyết tờ trình (5 kiểm tra)', fix33 && 'sửa nhãn mục 33', fix40 && 'mục 40 xét cả "phần còn lại" và CP không nộp phiếu', chotOld && 'cập nhật điều kiện chốt'].filter(Boolean);
  await logNK(SH.KS, 'Nâng cấp 13_KIEM_SOAT: ' + parts.join('; '), 'Cập nhật add-in v' + APP_VER);
  return parts;
}

page('kiemsoat', {
  title: 'Kiểm soát số liệu',
  async mount(el) {
    el.innerHTML = `<div id="ksSum"></div>
      <div class="seg" id="ksF"><button data-f="pb" class="on">Cần xử lý</button><button data-f="all">Tất cả</button></div>
      <div id="ksList"></div>`;
    this.f = 'pb';
    $('ksF').querySelectorAll('button').forEach(b => b.onclick = () => { this.f = b.dataset.f; $('ksF').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); this.render(); });
    try { const m = await ensureBauLink(); if (m) msg(m + ' Nhớ Lưu (Ctrl+S).', 'ok'); } catch (e) { console.warn('ensureBauLink', e); }
    try { const p = await ksUpgrade(); if (p) msg('Đã nâng cấp 13_KIEM_SOAT: ' + p.join('; ') + '. Nhớ Lưu (Ctrl+S).', 'ok'); }
    catch (e) { console.warn('ksUpgrade', e); msg('Chưa nâng cấp được 13_KIEM_SOAT: ' + e.message, 'warn'); }
    await this.load();
  },
  async load() {
    const r = await read({ s: [SH.KS, 'A3:F3'], d: [SH.KS, 'A6:G70'] });
    this.d = r.d.map((v, i) => ({ row: 6 + i, v }));
    $('ksSum').innerHTML = `<div class="banner ${cls(r.s[0][5])}">TỔNG HỢP: ${esc(r.s[0][5])}</div><div class="small">${esc(r.s[0][0])}</div>`;
    this.render();
  },
  render() {
    const sheetNames = Object.values(SH);
    let html = '', an = 0;
    for (const { row, v } of this.d) {
      if (v[0] !== '' && !isNum(v[0])) { html += `<h3>${esc(v[0])}</h3>`; continue; }
      if (!v[2]) continue;
      const st = v[5]; if (st === 'KHÔNG ÁP DỤNG') { an++; continue; }      // kỳ này không có phần đó
      if (this.f === 'pb' && !['KHÔNG HỢP LỆ', 'CẢNH BÁO'].includes(st)) continue;
      const target = sheetNames.find(s => String(v[6]).includes(s) || String(v[2]).includes(s));
      html += `<div class="item" data-row="${row}" data-s="${esc(target || '')}"><b>${esc(v[0])}.</b> ${esc(v[2])} ${chip(st)}
        <small>${v[3] ? 'Căn cứ: ' + esc(v[3]) + ' · ' : ''}Giá trị: ${esc(typeof v[4] === 'number' ? (v[4] > 0 && v[4] < 1.5 && !Number.isInteger(v[4]) ? fmtP(v[4]) : fmtN(v[4])) : v[4])}<br>${esc(v[6])}</small></div>`;
    }
    $('ksList').innerHTML = html.replace(/(<h3>[^<]*<\/h3>)(?=<h3>|$)/g, '') || '<div class="banner ok">Không có mục cần xử lý.</div>';
    if (an && this.f === 'all') $('ksList').insertAdjacentHTML('beforeend', `<div class="small muted">Đã ẩn ${an} mục không áp dụng cho kỳ này.</div>`);
    $('ksList').querySelectorAll('.item').forEach(d => d.onclick = () => {
      const s = d.dataset.s;
      const map = { [SH.UV]: 'ungvien', [SH.TT]: 'setup', [SH.CD]: 'codong', [SH.DK]: 'phieu', [SH.KPH]: 'kiemphieu', [SH.KPB]: 'kiemphieu', [SH.BC]: 'thamdu' };
      if (map[s]) show(map[s], s === SH.KPB ? 'bks' : s === SH.KPH ? 'hdqt' : undefined);
      else go(s || SH.KS, s ? 'A1' : `A${d.dataset.row}:G${d.dataset.row}`);
    });
  }
});
