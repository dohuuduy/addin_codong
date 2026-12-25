/* Xóa toàn bộ số liệu đã nhập của MỘT nghiệp vụ (v1.36): check-in, phiếu bầu, phiếu bầu lại, phiếu biểu quyết.
   Luôn theo thứ tự: gõ đúng số lượng → tải bản sao file → đối chiếu số liệu chưa đổi → xóa → đọc lại → ghi nhật ký.
   Việc xóa luôn chạy ở khung bên (xdXoa): đóng cửa sổ lớn giữa chừng vẫn làm xong và vẫn ghi nhật ký.
   Chỉ xóa ô nhập; danh sách cổ đông, ứng viên, tờ trình, quy tắc tính và số tờ Ban kiểm phiếu đếm giữ nguyên. */
'use strict';
// cot: các cột ô nhập · tt: ô trạng thái nhập phiếu · truoc: phần phải xóa trước (đang dựa vào phần này)
const XD_COT = ['B:B', 'G:AA', 'AD:AG', 'AK:AM'];
const XD = {
  hdqt: { ten: 'phiếu bầu HĐQT', sheet: SH.KPH, dau: 6, cot: XD_COT, tt: [SH.TT, 'B31'], truoc: ['blh'], giu: 'Danh sách ứng viên, quy tắc bầu và số tờ Ban kiểm phiếu đếm' },
  bks: { ten: 'phiếu bầu BKS', sheet: SH.KPB, dau: 6, cot: XD_COT, tt: [SH.TT, 'B32'], truoc: ['blb'], giu: 'Danh sách ứng viên, quy tắc bầu và số tờ Ban kiểm phiếu đếm' },
  blh: { ten: 'phiếu bầu lại HĐQT', sheet: SH.BLH, dau: 6, cot: XD_COT, tt: [SH.BL, 'B6'], truoc: [], giu: 'Phiếu và kết quả bầu lần đầu' },
  blb: { ten: 'phiếu bầu lại BKS', sheet: SH.BLB, dau: 6, cot: XD_COT, tt: [SH.BL, 'B28'], truoc: [], giu: 'Phiếu và kết quả bầu lần đầu' },
  bq: { ten: 'phiếu biểu quyết tờ trình', sheet: SH.KBQ, dau: KBQ_FIRST, cot: ['B:B', 'F:' + TT_LAST_COL, 'AJ:AL'], tt: [SH.TTR, 'C3'], truoc: [], giu: 'Danh sách tờ trình, cách tính và số tờ Ban kiểm phiếu đếm' },
  ci: { ten: 'lượt check-in', sheet: SH.CI, dau: 6, cot: ['E:E', 'G:G', 'I:K', 'M:O'], truoc: ['hdqt', 'bks', 'blh', 'blb', 'bq'], dt: true, giu: 'Danh sách cổ đông, ghi chú check-in (cột Q) và sổ in phiếu' }
};
// Đang xóa: các sheet không nhận ghi từ add-in (kể cả cửa sổ lớn, xem brKhoa), nếu không phiếu lưu chen vào sẽ mất theo
const XD_KHOA = { s: null, han: 120000, gui: false };      // han: tạo bản sao lâu hơn chừng này (ms) thì bỏ, không xóa · gui: lệnh xóa đã gửi cho Excel
const xdKhoa = list => { const s = WIN ? BR.xoa : XD_KHOA.s; return !!s && list.some(x => s.includes(x[0])); };
const xdVung = (x, c) => { const [a, b] = c.split(':'), r2 = R(x.sheet); return `${a}${x.dau}:${b}${r2}`; };
// đọc mọi ô nhập: so = số thứ tự các dòng có dữ liệu (dòng đầu = 1), dau = dấu để biết số liệu có đổi không
async function xdDoc(k) {
  const x = XD[k], r = await read(Object.fromEntries(x.cot.map((c, i) => ['c' + i, [x.sheet, xdVung(x, c)]]))), v = x.cot.map((c, i) => r['c' + i]), so = [];
  v[0].forEach((_, i) => { if (v.some(b => b[i].some(o => o !== '' && o != null))) so.push(i); });
  return { n: so.length, so: so.map(i => k === 'ci' ? i + 1 : parseBallotNo(v[0][i][0]) || 0).filter(Boolean).sort((a, b) => a - b), dau: JSON.stringify(v) };
}
// Vì sao chưa được xóa ('' = được). Trạng thái chốt đọc lại từ file, không tin vào màn hình đang mở
async function xdChan(k) {
  const x = XD[k]; await loadCap(true); await loadState();         // cửa sổ kia có thể vừa mở rộng danh sách: đọc lại số dòng
  if (sget('dhd_banluu')) return 'Đang tạo bản sao ở cửa sổ kia, hoặc file này là BẢN LƯU. Chờ vài giây rồi thử lại; vẫn báo như vậy thì bạn đang mở bản lưu, hãy mở file chính.';
  if (khoaDo()) return KHOA_DO;
  if (S.locked) return 'Kỳ này ĐÃ CHỐT – không xóa được. Muốn xóa: vào "Chốt & nhật ký" → Mở chốt.';
  if (dangChotKy()) return 'Đang chốt kỳ – chờ xong rồi xem lại.';
  const p = phanCua(x.sheet, 'B6'); if (p) return phanBao(p);
  const co = x.truoc.length ? await sheetsExist(x.truoc.map(t => XD[t].sheet)) : {}, con = []; let an = false;
  for (const t of x.truoc) if (co[XD[t].sheet]) { const d = await xdDoc(t); if (d.n) { con.push(`${d.n} ${XD[t].ten}`); if (t !== 'bq' && !bauHas(/^b[kl][bs]$/.test(t) ? 'bks' : 'hdqt')) an = true; } }
  return con.length ? `Chưa xóa được ${x.ten}: đang có ${con.join(', ')}. Xóa phần đó trước, nếu không phiếu sẽ thành phiếu lỗi.${an ? ' Màn Kiểm phiếu đang ẩn vì kỳ này không bầu: tạm đổi "Kỳ này có bầu cử?" ở Thiết lập (01_THONG_TIN!B15), xóa phiếu xong thì đổi lại.' : ''}` : '';
}
// Nút "Xóa phiếu vừa nhập": phiếu có giờ ghi mới nhất (cột c trong dòng). Đang chờ bấm lần hai thì không vẽ lại
function vuaVe(id, rows, c, ten, xoa) {
  const h = $(id); if (!h) return;
  const x = S.locked ? null : rows.reduce((a, b) => isNum(b.v[c]) && b.v[c] > 0 && (!a || b.v[c] >= a.v[c]) ? b : a, null), dau = x ? `${x.row}|${x.n}|${x.v[c]}|${ten(x)}` : '';
  if (h.dataset.k === dau) { h.xdX = x; return; }
  h.dataset.k = dau; h.xdX = x;
  h.innerHTML = x ? `<div class="row small" style="margin:4px 0"><span class="muted">Phiếu vừa nhập: <b>${esc(ten(x))}</b> · ${esc(fmtDT(x.v[c]).slice(-5))}</span><button class="btn danger auto mini" data-vua>Xóa phiếu vừa nhập</button></div>` : '';
  if (x) { const b = h.querySelector('[data-vua]'); b.onclick = () => xoa(h.xdX, b); }
}
let xdBan = false;                                                 // đang xóa: không nhận lệnh xóa thứ hai
// vẽ nút ở cuối màn; hộp xác nhận đang mở thì để yên khi màn tự tải lại
function xdVe(id, k, xong) {
  const h = $(id); if (!h) return; h.xdXong = xong;
  if (h.dataset.k === k && h.querySelector('.xdbox')) return;
  h.dataset.k = k; h.innerHTML = `<button class="btn danger auto mini" data-xd>Xóa toàn bộ ${esc(XD[k].ten)}…</button>`;
  const b = h.querySelector('[data-xd]'); b.onclick = () => busy(b, 'Đang xem…', () => xdMo(h, k));
}
async function xdMo(h, k) {
  if (!requireUser() || xdBan) return;
  const x = XD[k];
  try {
    const ly = await xdChan(k); if (ly) return msg(ly, 'err');
    const d = await xdDoc(k), st = x.tt ? (await read({ s: x.tt })).s[0][0] : '';
    // mẫu số tờ trình đã chốt theo số dự họp cũ: không tự bỏ, chỉ nhắc
    const ms = x.dt && (await sheetsExist([SH.TTR]))[SH.TTR] ? (await read({ t: [SH.TTR, 'T6:T35'] })).t.filter(v => num(v[0]) > 0).length : 0;
    if (h.dataset.k !== k || !h.isConnected) return;                // vừa chuyển sang cuộc bầu khác
    if (!d.n) return msg(`Chưa có ${x.ten} nào để xóa.`, 'info');
    h.innerHTML = `<div class="card xdbox"><div class="banner err">Sẽ xóa ${fmtN(d.n, 0)} ${esc(x.ten)} trong sheet ${esc(x.sheet)}</div>
      <div class="small">Giữ nguyên: ${esc(x.giu)}.${st === 'Đã nhập xong' ? ' Trạng thái trở về <b>Đang kiểm phiếu</b>.' : ''}<br>Trước khi xóa, add-in tự tải một bản sao của file về thư mục Downloads. Không tạo được bản sao thì không xóa.
      ${x.dt ? '<br><b>Đang quét bằng điện thoại?</b> Add-in tự tạm dừng nhận rồi nhận tiếp. Xem trên các điện thoại không còn lượt CHƯA GỬI: lượt gửi sau khi xóa vẫn được ghi là check-in mới.' : ''}${ms ? `<br>${ms} tờ trình đang chốt mẫu số theo số dự họp cũ và vẫn giữ. Cần thì bỏ chốt ở màn Tờ trình.` : ''}</div>
      <div class="field" style="margin-top:8px"><label>Gõ số ${d.n} để xác nhận</label><input data-go inputmode="numeric" autocomplete="off"></div>
      <div class="row"><button class="btn danger" data-ok disabled>Xóa ${fmtN(d.n, 0)} ${esc(x.ten)}</button><button class="btn auto" data-huy>Không xóa</button></div></div>`;
    const go = h.querySelector('[data-go]'), ok = h.querySelector('[data-ok]'), dong = () => { h.innerHTML = ''; xdVe(h.id, k, h.xdXong); };
    go.oninput = () => { ok.disabled = go.value.replace(/[.\s]/g, '') !== String(d.n); };
    h.querySelector('[data-huy]').onclick = () => { if (!xdBan) dong(); };
    ok.onclick = async () => {
      if (ok.disabled || xdBan || !requireUser()) return; xdBan = true; go.disabled = true;
      let kq; try { kq = await busy(ok, 'Đang xóa…', () => { msg('Đang tạo bản sao rồi xóa…', 'info'); return xdXoa(k, d.dau); }); } catch (e) { kq = { loi: `Lỗi: ${e.message || e}. Xem lại danh sách để biết đã xóa chưa.` }; } finally { xdBan = false; }
      if (h.isConnected && h.dataset.k === k) dong();
      if (h.isConnected && h.xdXong) { try { await h.xdXong(!kq.loi); } catch (e) { console.warn('xdXong', e); } }
      msg(kq.loi || kq.xong, kq.loi ? 'err' : kq.nk ? 'warn' : 'ok');
    };
    h.scrollIntoView({ block: 'nearest' }); go.focus({ preventScroll: true });
  } catch (e) { fail(e); }
}
// Excel không trả lời khi tạo bản sao: thôi chờ (khóa ghi được nhả, chưa xóa gì) và bỏ dấu "bản lưu" đang treo trong file
async function xdHan(tao) {
  const huy = { bo: false }, p = tao(huy); let h; const het = new Promise((_, rej) => { h = setTimeout(() => rej(new Error('Excel tạo bản sao quá lâu, đã thôi chờ')), XD_KHOA.han); });
  try { return await Promise.race([p, het]); }
  catch (e) { huy.bo = true; p.catch(() => { }); goDauBanSao(huy.dau).catch(() => { }); throw e; }      // không đợi việc gỡ dấu: Excel đang treo thì khóa ghi vẫn phải nhả
  finally { clearTimeout(h); }
}
// So số liệu rồi xóa trong CÙNG một lượt Excel: khác dấu thì không xóa. Trả {st: trạng thái trước khi xóa}, hoặc null khi số liệu đã đổi
function xdGhi(x, dau) {
  return Excel.run(async ctx => {
    const o = (s, a) => { const r = ctx.workbook.worksheets.getItem(s).getRange(a); r.load('values,formulas'); return r; };
    const rs = x.cot.map(c => o(x.sheet, xdVung(x, c))), st = x.tt ? o(...x.tt) : null; await ctx.sync();
    if (JSON.stringify(rs.map(r => r.values)) !== dau) return null;
    if (rs.some(r => r.formulas.some(v => v.some(f => typeof f === 'string' && f.startsWith('='))))) throw new Error(`Vùng nhập của ${x.sheet} đang có ô công thức`);
    if (dangChotKy() || phanCua(x.sheet, 'B6')) throw new Error('Vừa bắt đầu chốt ở cửa sổ kia');
    const cu = st ? st.values[0][0] : '';
    if (apiOk('ExcelApi', '1.6')) ctx.workbook.application.suspendApiCalculationUntilNextSync();
    XD_KHOA.gui = true; rs.forEach(r => r.clear('Contents'));      // không ghi ô trống bằng values: sheet đang lọc thì mất hơn 80 giây, clear chỉ 1–3 giây và xóa cả dòng ẩn
    if (cu === 'Đã nhập xong') st.values = [['Đang kiểm phiếu']];
    await ctx.sync(); return { st: cu };
  });
}
// Trả {xong} hoặc {loi}. dau: dấu số liệu lúc hiện số lượng cho người dùng xác nhận · ai: người thao tác ở cửa sổ lớn
async function xdXoa(k, dau, ai) {
  if (WIN) return brCall({ op: 'fn', name: 'xdXoa', args: [k, dau, S.user] });
  if (XD_KHOA.s) return { loi: 'Cửa sổ kia đang xóa số liệu – chờ xong rồi xem lại. Chưa xóa gì.' };
  const x = XD[k], DOI = 'Số liệu vừa thay đổi trong lúc xác nhận – CHƯA xóa gì. Xem lại số lượng rồi làm lại.';
  let daXoa = false, d, bs, nkXong = false;
  XD_KHOA.gui = false; XD_KHOA.s = [x.sheet, ...x.truoc.map(t => XD[t].sheet)];
  try {
    if (x.dt) await nqTam(180000);                                  // chờ lượt đang ghi dở xong, lượt mới nằm chờ ở trạm
    await new Promise(r => setTimeout(r, 600));                     // phiếu đã qua bước kiểm khóa thì cho ghi xong, lần đọc dưới sẽ thấy
    await nkTinhTrang();
    let ly = await xdChan(k); if (ly) return { loi: ly };
    d = await xdDoc(k); if (d.dau !== dau) return { loi: DOI };
    const ky = KY() || {}; bs = await xdHan(huy => taiBanSao(tenBanSao(ky.ma || 'KY', ky.phienBan || 1, 'TRUOC_XOA_' + kyName(x.ten).toUpperCase()), null, ai, huy));
    if (x.dt) await nqTam(180000);
    ly = await xdChan(k); if (ly) return { loi: ly };               // tạo bản sao mất vài giây: xem lại lần nữa
    const g = await xdGhi(x, dau); if (!g) return { loi: DOI };
    const con = await xdDoc(k), doiTT = g.st === 'Đã nhập xong'; daXoa = !con.n;
    const nk = await logNK(x.sheet, `XÓA TOÀN BỘ ${d.n} ${x.ten}${d.so.length ? ` (số ${ltGomSo(d.so)})` : ''}${con.n ? `, còn sót ${con.n} dòng` : ''}${doiTT ? '; trạng thái: Đã nhập xong → Đang kiểm phiếu' : ''}`, 'Người dùng xác nhận bằng số lượng', bs.ten, ai); nkXong = true;
    if (con.n) return { loi: `Còn ${con.n} dòng ${x.ten} chưa xóa được trong ${x.sheet}. Bản sao trước khi xóa: ${bs.ten} (Downloads).` };
    return { nk, xong: `Đã xóa ${fmtN(d.n, 0)} ${x.ten}. Bản sao trước khi xóa: ${bs.ten} – xem đã có trong thư mục Downloads chưa. Nhớ Lưu file (Ctrl+S).${nk ? ' Nhật ký chưa ghi được, add-in sẽ tự ghi lại.' : ''}` };
  } catch (e) {
    console.error('xdXoa', e); const l = `Lỗi: ${String(e.message || e).replace(/[.\s]+$/, '')}`;
    if (!XD_KHOA.gui) return { loi: l + ' – chưa xóa gì.' };
    // lệnh xóa đã gửi rồi Excel mới báo lỗi: đọc lại xem còn gì, và vẫn phải có dòng nhật ký
    const con = await xdDoc(k).catch(() => null); if (con && con.dau === dau) return { loi: l + ' – chưa xóa gì.' };
    daXoa = !!con && !con.n; const sot = !con ? 'chưa đọc lại được số còn lại' : con.n ? `còn ${con.n} dòng` : 'đã xóa hết';
    if (!nkXong) await logNK(x.sheet, `XÓA ${d.n} ${x.ten}, Excel báo lỗi giữa chừng: ${sot}`, String(e.message || e).slice(0, 120), bs.ten, ai).catch(o => console.warn('logNK', o));
    return { loi: `${l}. Kết quả: ${sot}. Bản sao trước khi xóa: ${bs.ten} (Downloads).` };
  }
  finally {
    XD_KHOA.s = null; if (x.dt) await nqTam(0, daXoa).catch(e => console.warn('nqTam', e));
    if (ai) onSheetChanged();                                       // lệnh từ cửa sổ lớn: khung bên cũng tải lại màn đang mở
  }
}
