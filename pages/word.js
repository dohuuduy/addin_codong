/* Xuất biên bản ra Word từ file mẫu (.docx) có biến {ten_bien} – dùng docxtemplater */
const WORD_LIBS = ['https://cdn.jsdelivr.net/npm/pizzip@3.1.7/dist/pizzip.min.js',
  'https://cdn.jsdelivr.net/npm/docxtemplater@3.47.4/build/docxtemplater.js'];
const WORD_BUILTIN = [
  { id: 'bb_hdqt', g: 'hdqt', ten: 'Biên bản kiểm phiếu bầu HĐQT', file: 'templates/BB_KiemPhieu_HDQT.docx', out: 'BB_KiemPhieu_HDQT' },
  { id: 'bb_bks', g: 'bks', ten: 'Biên bản kiểm phiếu bầu BKS', file: 'templates/BB_KiemPhieu_BKS.docx', out: 'BB_KiemPhieu_BKS' },
  { id: 'bb_bq', ten: 'Biên bản kiểm phiếu biểu quyết tờ trình', file: 'templates/BB_KiemPhieu_BieuQuyet.docx', out: 'BB_KiemPhieu_BieuQuyet' }
];
let wordLibP = null;
function loadWordLibs() {
  if (window.PizZip && window.docxtemplater) return Promise.resolve();
  if (wordLibP) return wordLibP;
  wordLibP = WORD_LIBS.reduce((p, u) => p.then(() => new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = u; s.onload = res;
    s.onerror = () => { wordLibP = null; rej(new Error('Không tải được thư viện tạo Word (cần Internet): ' + u)); };
    document.head.appendChild(s);
  })), Promise.resolve());
  return wordLibP;
}
const b64ToBuf = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const bufToB64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
function saveBlob(blob, name) {
  if (WIN) return blob.arrayBuffer().then(b => brCall({ op: 'download', name, type: blob.type, b64: bufToB64(b) }));   // tải qua taskpane
  if (window.navigator && navigator.msSaveOrOpenBlob) return navigator.msSaveOrOpenBlob(blob, name);
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
// dòng BẢN NHÁP của biên bản bầu cử; nhóm kỳ này không bầu thì coi như không có
const bbNhap = (g, v) => !bauHas(g) || /^KHÔNG SỬ DỤNG/.test(String(v || '')) ? '' : String(v || '');
// văn bản 12_CONG_BO: chỉ giữ phần HĐQT / BKS mà kỳ này có bầu
function congBoText(cot) {
  const i = cot.findIndex(v => /^B\. /.test(String(v))), A = i < 0 ? cot : cot.slice(0, i), B = i < 0 ? [] : cot.slice(i);
  const h = bauHas('hdqt'), b = bauHas('bks'), L = [...(h ? A : []), ...(b ? B : [])].map(v => h && b ? v : String(v).replace(/^[AB]\. /, ''));
  return L.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
const safeName = t => norm(t).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// ---------- dữ liệu truyền vào mẫu ----------
async function wordData() {
  const r = await read({
    tt: [SH.TT, 'A4:B66'], h: [SH.KQH, 'A6:K25'], hp: [SH.KQH, 'P6:Q42'], b: [SH.KQB, 'A6:K25'], bp: [SH.KQB, 'P6:Q42'],
    cb: [SH.CB, 'A4:A40'], hb: [SH.BBH, 'A8'], bb: [SH.BBB, 'A8']
  });
  const T = n => r.tt[n - 4][1];
  const N = v => fmtN(v, 0), P = v => fmtP(v);
  const d5 = T(5), dt = isNum(d5) && d5 ? serialToDate(d5) : null;
  const k = KY() || {};
  const D = {
    cong_ty: T(4), ngay_dh: fmtD(d5), ngay: dt ? pad2(dt.getUTCDate()) : '....', thang: dt ? pad2(dt.getUTCMonth() + 1) : '....', nam: dt ? dt.getUTCFullYear() : '........',
    dia_diem: T(17), nhiem_ky: T(18), quy_che: T(20),
    cp_phat_hanh: N(T(6)), cp_quy: N(T(7)), cp_luu_hanh: N(T(8)), so_tv_hdqt: T(9), so_tv_bks: T(10),
    cp_du_hop: N(T(11)), ty_le_du_hop: P(T(12)), so_cd_du_hop: N(T(13)),
    chu_toa: T(36), thu_ky: T(37), truong_bkp: T(38), bkp_1: T(39), bkp_2: T(40), bkp_3: T(41), bkp_4: T(42),
    nguong_hdqt: P(T(50)), trang_thai_chot: T(45), nguoi_chot: T(46), thoi_diem_chot: fmtDT(T(47)),
    ky_ma: k.ma || '', ky_ten: k.ten || '', ngay_in: fmtDT(nowSerial()), nguoi_in: S.user,
    cong_bo: congBoText(r.cb.map(v => v[0]))
  };
  D.ban_kiem_phieu = [[38, 'Trưởng ban'], [39, 'Thành viên'], [40, 'Thành viên'], [41, 'Thành viên'], [42, 'Thành viên']]
    .filter(x => T(x[0])).map((x, i) => ({ stt: i + 1, ho_ten: T(x[0]), chuc_vu: x[1] }));
  // v1.18: Đoàn chủ tịch (B36 + B59:B64), Ban thư ký (B37 + B65:B66) – dùng {#doan_chu_tich}…{/doan_chu_tich}, {#ban_thu_ky}…{/ban_thu_ky}
  const kyOk = String(r.tt[58 - 4][0]).startsWith('THÀNH PHẦN KÝ BỔ SUNG');
  const ds = (first, rows, l1, l2) => [[first, l1], ...(kyOk ? rows.map(n => [n, l2]) : [])].filter(x => T(x[0]))
    .map((x, i) => ({ stt: i + 1, ho_ten: T(x[0]), chuc_vu: x[1] }));
  D.doan_chu_tich = ds(36, [59, 60, 61, 62, 63, 64], 'Chủ tịch đoàn – Chủ tọa', 'Thành viên');
  D.ban_thu_ky = ds(37, [65, 66], 'Trưởng ban thư ký', 'Thành viên');
  D.so_doan_chu_tich = D.doan_chu_tich.length; D.so_ban_thu_ky = D.ban_thu_ky.length;
  D.ten_doan_chu_tich = D.doan_chu_tich.map(x => x.ho_ten).join(', '); D.ten_ban_thu_ky = D.ban_thu_ky.map(x => x.ho_ten).join(', ');
  const cpDH = num(T(11));
  const grp = (p, rows, par, draft) => {
    const Q = n => par[n - 6][1];
    const tl = v => cpDH ? P(num(v) / cpDH) : '';
    const cpThu = num(Q(15)) + num(Q(16));
    D[p + '_so_ghe'] = Q(6); D[p + '_so_uv'] = Q(7);
    D[p + '_phieu_phat'] = N(Q(8)); D[p + '_phieu_thu_ve'] = N(num(Q(10)) + num(Q(11)));
    D[p + '_phieu_hop_le'] = N(Q(10)); D[p + '_phieu_khong_hop_le'] = N(Q(11)); D[p + '_phieu_khong_thu'] = N(Q(14));
    D[p + '_cp_phat'] = N(cpDH); D[p + '_cp_thu_ve'] = N(cpThu); D[p + '_cp_hop_le'] = N(Q(15)); D[p + '_cp_khong_hop_le'] = N(Q(16));
    D[p + '_cp_khong_thu'] = N(cpDH - cpThu);
    D[p + '_tl_thu_ve'] = tl(cpThu); D[p + '_tl_hop_le'] = tl(Q(15)); D[p + '_tl_khong_hop_le'] = tl(Q(16)); D[p + '_tl_khong_thu'] = tl(cpDH - cpThu);
    D[p + '_tong_quyen'] = N(Q(19)); D[p + '_tong_phieu_bau'] = N(Q(21)); D[p + '_quyen_chua_dung'] = N(Q(22));
    D[p + '_so_trung_cu'] = num(Q(31)); D[p + '_ket_luan'] = Q(37); D[p + '_ban_nhap'] = draft || '';
    const L = rows.filter(v => v[2] !== '').sort((a, b) => num(a[6]) - num(b[6]));
    D[p + '_ds'] = L.map((v, i) => ({ stt: i + 1, hang: v[6], ma: v[1], ho_ten: v[2], loai: v[3], so_phieu: N(v[4]), ty_le: P(v[5]), ket_qua: v[9], ghi_chu: v[10] }));
    D[p + '_trung_cu'] = L.filter(v => /^TRÚNG CỬ/i.test(String(v[9]))).map((v, i) => ({ stt: i + 1, ma: v[1], ho_ten: v[2], loai: v[3], so_phieu: N(v[4]), ty_le: P(v[5]) }));
  };
  grp('hdqt', bauHas('hdqt') ? r.h : [], r.hp, bbNhap('hdqt', r.hb[0][0])); grp('bks', bauHas('bks') ? r.b : [], r.bp, bbNhap('bks', r.bb[0][0]));   // nhóm không bầu: bỏ ứng viên còn sót từ kỳ trước
  for (const p of ['hdqt', 'bks']) if (!bauHas(p)) D[p + '_so_trung_cu'] = 0;
  // biểu quyết tờ trình (nếu file đã có sheet 15/16)
  D.to_trinh = []; D.tt_so_phieu = ''; D.tt_so_phieu_hop_le = ''; D.tt_so_thong_qua = ''; D.tt_ban_nhap = ''; D.cach_tinh = ''; D.mau_so_la = ''; D.ty_le_tren = '';
  try {
    const ex = await sheetsExist([SH.TTR]);
    if (ex[SH.TTR]) {
      const t = await read({ top: [SH.TTR, 'C3:I4'], t: [SH.TTR, 'A6:V35'], l3: [SH.TTR, 'L3'], r3: [SH.TTR, 'R3'], b11: [SH.TT, 'B11'] });
      const cach = ttCach(t.r3[0][0]), chotOn = String(t.l3[0][0]).startsWith('Có') && cach !== 1;
      const b11 = num(t.b11[0][0]), dh = v => cach === 1 && b11 > 0 ? 'Tính trên tổng số cổ phần dự họp: ' + [['Đồng ý', 7], ['Không đồng ý', 9], ['Không ý kiến', 11], ['Không hợp lệ', 13], ['Không nộp phiếu', 15]].map(([k, i]) => `${k} ${P(num(v[i]) / b11)}`).join('; ') + (loaiTru(v) > 0 ? '; Không tính (có lợi ích liên quan) ' + P(loaiTru(v) / b11) : '') + '.' : '';
      const DH = 'tổng số cổ phần có quyền biểu quyết của cổ đông dự họp';
      D.cach_tinh = TT_CACH[cach]; D.mau_so_la = [DH, DH + ' và đã nộp phiếu biểu quyết', DH + '; cổ phần không nộp phiếu được tính là Đồng ý'][cach]; D.ty_le_tren = cach === 1 ? 'Tỷ lệ / CP đã nộp phiếu' : 'Tỷ lệ / CP biểu quyết dự họp';
      const goc = v => (chotOn && num(v[19]) > 0) ? num(v[19]) : num(t.b11[0][0]);   // mẫu số gốc: số đã chốt lúc biểu quyết hoặc CP dự họp
      const loaiTru = v => cach === 1 ? num(t.b11[0][0]) - num(v[6]) - num(v[15]) : goc(v) - num(v[6]);   // CP loại khỏi mẫu số = phiếu "Không tính" (lợi ích liên quan) + nhập tay cột F
      const [, , e3, , , , i3] = t.top[0], [, , e4, , g4, , i4] = t.top[1];
      D.tt_so_phieu = N(e3); D.tt_so_phieu_hop_le = N(e4); D.tt_so_thong_qua = g4; D.tt_ban_nhap = i3 === true ? '' : 'BẢN NHÁP – ' + i4;
      D.to_trinh = t.t.filter(v => v[1] !== '').map(v => ({
        so: v[0], noi_dung: v[1], loai: v[2], nguong: `${v[4] === '≥' ? 'từ' : 'trên'} ${fmtP(v[3], 0)}`,
        mau_so: N(v[6]), cp_loai_tru: loaiTru(v) > 0 ? N(loaiTru(v)) : '',
        mau_so_chot: chotOn && num(v[19]) > 0 ? N(v[19]) : '', chot_luc: chotOn && num(v[19]) > 0 ? fmtDT(v[20]) : '',
        dong_y: N(v[7]), tl_dong_y: P(v[8]), khong_dong_y: N(v[9]), tl_khong_dong_y: P(v[10]),
        khong_y_kien: N(v[11]), tl_khong_y_kien: P(v[12]), khong_hop_le: N(v[13]), tl_khong_hop_le: P(v[14]),
        tl_tren_du_hop: dh(v), cp_khong_nop: cach === 2 && num(v[21]) ? N(v[21]) : '', khong_bieu_quyet: N(v[15]), tl_khong_bieu_quyet: P(v[16]), ket_qua: v[17]
      }));
    }
  } catch (e) { console.warn('to_trinh', e); }
  return D;
}

page('word', {
  title: 'Xuất biên bản Word',
  async mount(el) {
    el.innerHTML = `
      <div class="small">Chọn mẫu Word rồi bấm <b>Xuất Word</b>. Add-in thay các biến <code>{ten_bien}</code> trong mẫu bằng số liệu trong file và tải về file .docx.</div>
      <div id="wdWarn"></div>
      <h3>Mẫu có sẵn</h3><div id="wdBuiltin"></div>
      <h3>Mẫu riêng (lưu trong file Excel này)</h3><div id="wdCustom"></div>
      <div class="card">
        <div class="field"><label>Thêm mẫu .docx của bạn</label><input type="file" id="wdFile" accept=".docx"></div>
        <div class="field"><label>Tên mẫu</label><input id="wdName" placeholder="VD: Biên bản họp ĐHĐCĐ"></div>
        <button class="btn blue" id="wdAdd">Lưu mẫu vào file</button>
      </div>
      <h3>Danh sách biến <button class="btn auto" id="wdVarsBtn" style="float:right;padding:2px 8px">Hiện</button></h3>
      <div id="wdVars" hidden></div>`;
    $('wdAdd').onclick = () => this.addTpl();
    $('wdVarsBtn').onclick = () => { const v = $('wdVars'); v.hidden = !v.hidden; $('wdVarsBtn').textContent = v.hidden ? 'Hiện' : 'Ẩn'; if (!v.hidden) this.showVars(); };
    await this.load();
  },
  async load() {
    const r = await read({ hb: [SH.BBH, 'A8'], bb: [SH.BBB, 'A8'] });
    const nhap = [['HĐQT', bbNhap('hdqt', r.hb[0][0])], ['BKS', bbNhap('bks', r.bb[0][0])]].filter(x => x[1]).map(x => `Bầu ${x[0]}: ${x[1].replace(/^BẢN NHÁP – /, '')}`);
    if ((await sheetsExist([SH.TTR]))[SH.TTR]) { const t = await read({ i: [SH.TTR, 'I3:I4'], n: [SH.TTR, 'B6:B35'] }); if (t.n.some(v => v[0] !== '') && t.i[0][0] !== true) nhap.push(`Tờ trình: ${t.i[1][0]}`); }
    $('wdWarn').innerHTML = nhap.length ? `<div class="banner warn small"><b>Kết quả chưa chính thức</b> – biên bản xuất lúc này sẽ ghi "BẢN NHÁP".${nhap.map(x => '<br>• ' + esc(x)).join('')}<br><button class="btn auto" id="wdChot" style="margin-top:4px">Xem còn thiếu gì ›</button></div>` : '';
    if ($('wdChot')) $('wdChot').onclick = () => show('chot');
    $('wdBuiltin').innerHTML = WORD_BUILTIN.filter(t => !t.g || bauHas(t.g)).map(t => `<div class="item"><b>${esc(t.ten)}</b><div class="row" style="margin-top:4px">
      <button class="btn blue" data-x="${t.id}">Xuất Word</button><button class="btn auto" data-dl="${t.id}">Tải mẫu về để sửa</button></div></div>`).join('');
    const C = sget('dhd_tpl') || [];
    $('wdCustom').innerHTML = C.length ? C.map((t, i) => `<div class="item"><b>${esc(t.ten)}</b> <small class="muted">${esc(t.file || '')} · ${Math.round(t.b64.length * 0.75 / 1024)} KB</small>
      <div class="row" style="margin-top:4px"><button class="btn blue" data-cx="${i}">Xuất Word</button><button class="btn auto" data-cdl="${i}">Tải mẫu</button><button class="btn danger auto" data-cdel="${i}">Xóa</button></div></div>`).join('')
      : '<div class="small muted">Chưa có. Tải "mẫu có sẵn" về, sửa trong Word theo ý (giữ nguyên các {biến}), rồi thêm vào đây.</div>';
    if (C.length && (await sheetsExist([SH.TTR]))[SH.TTR]) { const c = ttCach((await read({ r: [SH.TTR, 'R3'] })).r[0][0]); if (c) $('wdCustom').insertAdjacentHTML('afterbegin', `<div class="banner warn small">Kỳ này tính tỷ lệ tờ trình theo "${esc(TT_CACH[c])}". Mẫu riêng của bạn cần ghi rõ điều đó: thêm biến <code>{mau_so_la}</code>${c === 2 ? ' và <code>{cp_khong_nop}</code>' : ''}, hoặc tải mẫu có sẵn mới về dùng.</div>`); }
    const el = this.el || document;
    document.querySelectorAll('#wdBuiltin [data-x]').forEach(b => b.onclick = () => this.run(WORD_BUILTIN.find(t => t.id === b.dataset.x)));
    document.querySelectorAll('#wdBuiltin [data-dl]').forEach(b => b.onclick = async () => {
      const t = WORD_BUILTIN.find(x => x.id === b.dataset.dl);
      try { const buf = await (await fetch(t.file + '?v=' + APP_VER)).arrayBuffer(); saveBlob(new Blob([buf]), t.file.split('/').pop()); msg('Đã tải mẫu ' + t.file.split('/').pop(), 'ok'); } catch (e) { fail(e); }
    });
    document.querySelectorAll('#wdCustom [data-cx]').forEach(b => b.onclick = () => { const t = C[+b.dataset.cx]; this.run({ ten: t.ten, b64: t.b64, out: safeName(t.ten) || 'BienBan' }); });
    document.querySelectorAll('#wdCustom [data-cdl]').forEach(b => b.onclick = () => { const t = C[+b.dataset.cdl]; saveBlob(new Blob([b64ToBuf(t.b64)]), t.file || safeName(t.ten) + '.docx'); });
    document.querySelectorAll('#wdCustom [data-cdel]').forEach(b => b.onclick = async () => {
      if (!confirm2(b, 'Bấm lại để xóa')) return;
      C.splice(+b.dataset.cdel, 1); try { await sset({ dhd_tpl: C }); await this.load(); msg('Đã xóa mẫu. Nhớ Lưu (Ctrl+S).', 'ok'); } catch (e) { fail(e); }
    });
  },
  async addTpl() {
    const f = $('wdFile').files[0];
    if (!f) return msg('Chọn file mẫu .docx.', 'err');
    if (!/\.docx$/i.test(f.name)) return msg('Chỉ nhận file .docx (Word 2007 trở lên).', 'err');
    if (f.size > 1024 * 1024) return msg('File mẫu quá lớn (> 1 MB). Bỏ bớt hình ảnh rồi thử lại.', 'err');
    const C = sget('dhd_tpl') || [];
    const ten = $('wdName').value.trim() || f.name.replace(/\.docx$/i, '');
    try {
      const b64 = bufToB64(await f.arrayBuffer());
      const total = C.reduce((s, t) => s + t.b64.length, 0) + b64.length;
      if (total > 1.6 * 1024 * 1024) return msg('Tổng dung lượng mẫu lưu trong file vượt giới hạn (~1,2 MB). Xóa bớt mẫu cũ.', 'err');
      // kiểm tra mẫu đọc được
      await loadWordLibs(); new window.docxtemplater(new PizZip(b64ToBuf(b64)), { paragraphLoop: true, linebreaks: true });
      const i = C.findIndex(t => t.ten === ten);
      const item = { ten, file: f.name, b64, luc: nowSerial() };
      if (i >= 0) C[i] = item; else C.push(item);
      await sset({ dhd_tpl: C });
      $('wdFile').value = ''; $('wdName').value = '';
      await this.load(); msg(`Đã lưu mẫu "${ten}" vào file. Bấm Lưu (Ctrl+S) để giữ lại.`, 'ok');
    } catch (e) { this.tplErr(e); }
  },
  async run(t) {
    try {
      msg('Đang tạo file Word…', 'info');
      await loadWordLibs();
      const buf = t.b64 ? b64ToBuf(t.b64) : await (await fetch(t.file + '?v=' + APP_VER)).arrayBuffer();
      const doc = new window.docxtemplater(new PizZip(buf), { paragraphLoop: true, linebreaks: true, nullGetter: () => '' });
      const data = await wordData();
      doc.render(data);
      const blob = doc.getZip().generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
      const name = `${t.out}_${data.ky_ma || data.nam}_${(d => `${d.getFullYear()}${pad2(d.getMonth() + 1)}${pad2(d.getDate())}_${pad2(d.getHours())}${pad2(d.getMinutes())}`)(new Date())}.docx`;
      saveBlob(blob, name);
      msg(`Đã tạo ${name} – xem thư mục Tải về (Downloads). Mở bằng Word để in / ký.`, 'ok');
    } catch (e) { this.tplErr(e); }
  },
  tplErr(e) {
    const er = e && e.properties && e.properties.errors;
    if (er && er.length) return msg('Mẫu Word có lỗi:\n– ' + er.slice(0, 8).map(x => (x.properties && x.properties.explanation) || x.message).join('\n– '), 'err');
    fail(e);
  },
  async showVars() {
    try {
      const D = await wordData();
      const rowsOf = (k, v) => Array.isArray(v)
        ? `<tr><td><code>{#${k}}…{/${k}}</code><br><small class="muted">lặp: ${esc(Object.keys(v[0] || {}).map(x => '{' + x + '}').join(' '))}</small></td><td>${v.length} dòng</td></tr>`
        : `<tr><td><code>{${k}}</code></td><td>${esc(String(v).slice(0, 80))}</td></tr>`;
      $('wdVars').innerHTML = `<div class="small muted">Bảng lặp: đặt <code>{#ten_bang}</code> ở ô đầu và <code>{/ten_bang}</code> ở ô cuối của MỘT dòng bảng – dòng đó sẽ nhân ra theo số ứng viên. Điều kiện: <code>{#hdqt_ban_nhap}</code>…<code>{/hdqt_ban_nhap}</code> chỉ hiện khi còn là bản nháp.</div>
        <table class="t">${Object.keys(D).map(k => rowsOf(k, D[k])).join('')}</table>`;
    } catch (e) { fail(e); }
  }
});
