/* Nhận check-in từ điện thoại (qua trạm Google) và ghi vào 02B_CHECKIN.
   Chỉ khung add-in (taskpane) nhận; chỉ MỘT máy nhận tại một thời điểm (máy bật sau cùng).
   Đóng khung thì vẫn nhận (manifest: Runtime lifetime="long"). Khung nạp lại (F5, cập nhật) thì nqTuNhan() nhận tiếp.
   Dấu "cửa sổ này đang nhận" để ở sessionStorage: riêng từng cửa sổ Excel, mất khi đóng file. Không để ở localStorage vì mọi file dùng chung,
   sau Save As mà mở lại file gốc thì file gốc sẽ giành nhận và check-in ghi nhầm file.
   Mỗi cổ đông có một dòng cố định: trước khi ghi luôn đọc lại dòng đó, đã có dữ liệu thì không ghi đè.
   Trạm lưu trong file Excel (v1.37): settings 'dhd_tram' = { id: địa chỉ, m, n, d }. d là khóa trạm mã hóa bằng MẬT KHẨU BẬT TRẠM (m: muối, n: số vòng).
   Khóa trạm đã giải chỉ giữ trong phiên của cửa sổ này (NQ.ph + sessionStorage), xóa khi Dừng, khi bị máy khác giành, khi đóng file. */
'use strict';
const NQ = { on: false, h: QM.rand(12), st: '', cl: '', log: [], done: new Map(), thu: new Map(), n: 0, lan: 0, noi: false };
const nqKy = () => String((KY() || {}).taoLuc || '');
const nqDau = k => { try { if (k) { sessionStorage.setItem('dhd_nhan', k); sessionStorage.setItem('dhd_nhan_ky', NQ.ky || ''); } else { sessionStorage.removeItem('dhd_nhan'); sessionStorage.removeItem('dhd_nhan_ky'); } } catch (e) { } };
const nqDoiKy = () => { try { return (sessionStorage.getItem('dhd_nhan_ky') || '') !== nqKy(); } catch (e) { return false; } };
const nqCoDau = k => { try { return !!k && sessionStorage.getItem('dhd_nhan') === k; } catch (e) { return false; } };
// 'dhd_quet' là trạm dùng gần nhất trên máy; trạm khác (file khác) để ở ngăn 'dhd_quet:<địa chỉ>', để hai file không xóa mã kết nối của nhau
const nqNgan = k => { try { return JSON.parse(lsGet(k, '{}')) || {}; } catch (e) { return {}; } };
// Cấu hình đang dùng: trạm ghi trong file được ưu tiên, máy này chỉ nhớ thêm mã kết nối. kt chỉ còn ở máy cài bản cũ chưa đặt mật khẩu
const nqCfg = () => {
  let c = nqNgan('dhd_quet');
  const t = WIN ? null : sget('dhd_tram'), id = t && t.id || !WIN && (nqPh() || {}).id; if (id && c.id !== id) c = nqNgan('dhd_quet:' + id);
  if (t && t.id) { c.id = t.id; c.tram = t; }
  if (c.tram) delete c.kt; return c;
};
const nqSet = o => { const x = Object.assign({}, o), cu = nqNgan('dhd_quet'); if (x.tram) delete x.kt; if (cu.id && cu.id !== x.id) lsSet('dhd_quet:' + cu.id, JSON.stringify(cu)); lsSet('dhd_quet', JSON.stringify(x)); try { localStorage.removeItem('dhd_quet:' + x.id); } catch (e) { } };      // đã có mật khẩu thì không để khóa trạm nằm trần trên máy
// ---------- mật khẩu bật trạm ----------
const NQ_PW = 6;
async function nqMaPw(pw, m, n) { const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw.normalize('NFC')), 'PBKDF2', false, ['deriveKey']); return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: QM.un(m), iterations: n }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
async function nqGoi(id, kt, pw) { const m = QM.rand(16), n = 310000; return { id, m, n, d: await QM.ma(await nqMaPw(pw, m, n), { id, kt }) }; }
async function nqGiai(t, pw) { let o = null; try { o = await QM.giai(await nqMaPw(pw, t.m, t.n), t.d); } catch (e) { } if (!o || o.id !== t.id) throw new Error('Sai mật khẩu bật trạm.'); return o.kt; }
const nqPhien = (id, kt) => { NQ.ph = id ? { id, kt } : null; try { if (id) sessionStorage.setItem('dhd_tram_kt', JSON.stringify(NQ.ph)); else sessionStorage.removeItem('dhd_tram_kt'); } catch (e) { } };
const nqPh = () => { if (NQ.ph) return NQ.ph; try { return JSON.parse(sessionStorage.getItem('dhd_tram_kt') || 'null'); } catch (e) { return null; } };
const nqKt = id => { const p = nqPh(); return p && p.id === id ? p.kt : ''; };
// ghi trạm vào file đang mở (nằm trong file từ lần lưu kế tiếp)
async function nqGhiFile(t) {
  const cu = sget('dhd_tram'); if (JSON.stringify(cu) === JSON.stringify(t)) return;
  try { await sset({ dhd_tram: t }); } catch (e) { const st = Office.context.document.settings; if (cu) st.set('dhd_tram', cu); else st.remove('dhd_tram'); throw new Error('Excel không ghi được trạm vào file (' + e.message + ')'); }
}
// Khóa MỚI SINH đang thử với trạm. Trạm có thể đã khóa bằng nó mà câu trả lời không về tới máy: giữ lại (đã mã hóa bằng mật khẩu đang đặt) để bấm lại với đúng mật khẩu đó thì dùng lại
const nqCho = () => { const L = nqNgan('dhd_tram_cho').L; return Array.isArray(L) ? L : []; };
const nqChoGhi = L => { if (L.length) lsSet('dhd_tram_cho', JSON.stringify({ L: L.slice(-5) })); else try { localStorage.removeItem('dhd_tram_cho'); } catch (e) { } };
// tìm cả bản trạm đã mã hóa còn trên máy (vừa gỡ nhầm, hoặc quên lưu file); cũng phải đúng mật khẩu mới mở được
async function nqKhoaCho(id, pw) { for (const t of nqCho().reverse().concat(nqNgan('dhd_quet').tram, nqNgan('dhd_quet:' + id).tram)) if (t && t.id === id) try { return await nqGiai(t, pw); } catch (e) { } return ''; }
// trạm có nhận khóa này không: mở rồi đóng một phiên trống, không đụng phiên đang nhận. Trạm chưa khóa thì khóa luôn bằng khóa này
async function nqThuKhoa(id, kt) {
  const p = QM.rand(24), a = QM.rand(24), r = await QM.goi(id, { viec: 'mo', p, a, h: NQ.h, s: kt });
  if (r.loi === 'KHOA') throw Object.assign(new Error('trạm đang khóa bằng mật khẩu đã đặt trước đây. Vừa đặt mà bị rớt mạng thì gõ lại đúng mật khẩu lần đó. Quên mật khẩu thì chạy hàm datLaiKhoa trong Apps Script (xem HUONG_DAN_TRAM_GOOGLE.md) rồi bấm lại'), { khoa: true });
  if (!r.ok) throw new Error(r.loi || 'trạm đang bận, bấm lại sau vài giây');
  await QM.goi(id, { viec: 'dong', p, a }).catch(e => console.warn('nqThuKhoa', e));
}
const nqLuu = C => { const n = nqCfg(); if (n.k === C.k) nqSet(Object.assign(n, { may: C.may })); };      // cửa sổ khác đã tạo mã mới thì không ghi đè mã của họ
const nqLink = c => location.origin + location.pathname.replace(/[^/]*$/, '') + `quet.html?v=${APP_VER}#${c.id}.${c.k}`;

async function nqDoc() {                    // đọc mới từ Excel mỗi lần, không dùng dữ liệu đang hiện trên màn hình
  const r = await read({ d: [SH.CI, `A6:P${R(SH.CI)}`], k: [SH.TT, 'B45'], c: [SH.TT, 'B4'] });
  return { khoa: r.k[0][0] === 'ĐÃ CHỐT' || phanChot('td') || dangChotKy(), cty: r.c[0][0], rows: r.d.map((v, i) => ({ row: 6 + i, v })).filter(x => String(x.v[1]).trim()) };
}
function nqTim(rows, q) {                   // CD-<mã> từ thư mời, hoặc gõ tay: 1–4 số = STT, dài hơn = mã CĐ
  const s = norm(q), c = mvScan(s);
  if (c) return c.loai === 'cd' ? rows.find(x => norm(x.v[1]) === c.ma) : null;
  if (/^\d{1,4}$/.test(s)) return rows.find(x => num(x.v[0]) === +s);
  return rows.find(x => norm(x.v[1]) === s);
}
const nqDa = v => String(v[4]) !== '' || num(v[7]) > 0;
function nqTT(x) {
  const v = x.v, o = { stt: v[0], ma: norm(v[1]), ten: v[2], cp: fmtN(v[3], 0), kq: 'CHUA' };
  const tt = num(v[4]) === 1 || v[5] === HT1;
  if (nqDa(v)) Object.assign(o, { kq: tt ? 'ROI' : 'UQ', ht: String(v[5]), nhan: tt ? '' : String(v[11] || ''), luc: isNum(v[13]) && v[13] ? fmtDT(v[13]) : '', boi: String(v[14] || '') });
  return o;
}
// xử lý CẢ LÔ lượt đang chờ: đọc Excel một lần, ghi một lần (Excel chỉ tính lại một lần) → trả kết quả cùng thứ tự
// lai[i] = true: lượt này đã thử ghi trước đó mà bị lỗi giữa chừng
// chỉ điện thoại đã được bấm "Cho phép" mới nhận được dữ liệu; trả về null = được phép
async function nqGac(m) {
  if (!m) return { kq: 'LOI', ly: 'Tin không hợp lệ' };
  if (!/^[\w-]{16,40}$/.test(m.may || '')) return m.b === 'chao' ? { kq: 'OK', ver: APP_VER } : { kq: 'LOI', ly: 'Trang cũ – đóng trang và quét lại mã kết nối' };
  const C = NQ.c; if (!C) return { kq: 'CHO', ver: APP_VER };            // vừa bấm Dừng
  const M = C.may, x = Object.prototype.hasOwnProperty.call(M, m.may) ? M[m.may] : null;
  if (x && x.ok === 1) return null;
  if (x && x.ok === -1) return { kq: 'CHAN' };
  if (!x && m.b === 'chao' && Object.values(M).filter(y => !y.ok).length < 20) {
    const nv = String(m.nv || '').trim().slice(0, 60) || '(chưa có tên)', so = await QM.so(m.may);
    if (NQ.c !== C) return { kq: 'CHO', ver: APP_VER };               // bấm Dừng trong lúc chờ: không ghi lại mã đã hủy
    M[m.may] = { nv, so, ok: 0 }; nqLuu(C);
    nqMoKhung(); msg(`📱 Điện thoại của ${nv} (mã ${so}) xin kết nối – vào Check-in để cho phép.`, 'warn'); if ($('nqBox')) $('nqBox').open = true;
  }
  return { kq: 'CHO', ver: APP_VER };
}
async function nqXuLyLo(ms, lai = []) {
  const W = [], ghi = [], out = [], gac = []; for (const m of ms) gac.push(await nqGac(m));
  if (gac.every(Boolean)) return gac;                       // chưa máy nào được phép → không đọc Excel
  const d = await nqDoc();
  ms.forEach((m, i) => {
    out[i] = (() => {
      if (gac[i]) return gac[i];
      if (m.b === 'chao') return { kq: 'OK', ver: APP_VER, cty: d.cty, file: fileName(docUrl()), khoa: d.khoa };
      const tt = x => !nqDa(x.v) ? 0 : num(x.v[4]) === 1 || x.v[5] === HT1 ? 1 : 2;
      if (m.b === 'ds') { const L = []; let co = 0; for (const x of d.rows.slice(num(m.tu))) { const e = [x.v[0], norm(x.v[1]), x.v[2], fmtN(x.v[3], 0), tt(x)]; co += new TextEncoder().encode(JSON.stringify(e)).length + 1; if (L.length && co > 60000) break; L.push(e); } return { kq: 'DS', n: d.rows.length, d: L }; }   // trạm nhận tối đa 100 KB một tin
      if (m.b === 'tt') return { kq: 'TT', khoa: d.khoa, n: d.rows.length, r: [1, 2].map(k => d.rows.filter(x => tt(x) === k).map(x => x.v[0])) };
      const c = mvScan(m.ma); if (c && c.loai !== 'cd') return { kq: 'PHIEU' };
      const x = nqTim(d.rows, m.ma); if (!x) return { kq: 'KHONG' };
      const o = nqTT(x); if (m.b !== 'ghi') return o;
      const nv = String(m.nv || '').trim().slice(0, 60), boi = nv + ' (điện thoại)';
      if (o.kq === 'ROI' && lai[i] && x.v[14] === boi) return Object.assign(o, { kq: 'XONG', kt: String(x.v[15] || '') });
      if (o.kq !== 'CHUA') return o;
      if (d.khoa) return Object.assign(o, { kq: 'CHOT' });
      if (!nv) return Object.assign(o, { kq: 'LOI', ly: 'Chưa nhập tên nhân viên' });
      const r = x.row, luc = nowSerial();
      W.push([SH.CI, `E${r}`, [[1]]], [SH.CI, `N${r}:O${r}`, [[luc, boi]]]);
      if (String(x.v[6]) !== '') W.push([SH.CI, `G${r}`, [['']]]);
      if (x.v.slice(8, 11).some(v => String(v) !== '')) W.push([SH.CI, `I${r}:K${r}`, [['', '', '']]]);
      if (String(x.v[12]) !== '') W.push([SH.CI, `M${r}`, [['']]]);
      x.v = x.v.slice(); x.v[4] = 1; x.v[13] = luc; x.v[14] = boi;      // lượt sau trong cùng lô thấy ngay là đã check-in
      ghi.push({ i, r, nv }); return Object.assign(o, { kq: 'XONG', kt: '' });
    })();
  });
  if (!W.length) return out;
  await write(W);
  const sau = await read(Object.fromEntries(ghi.map(g => ['r' + g.r, [SH.CI, `A${g.r}:P${g.r}`]])));
  for (const g of ghi) {
    const b = sau['r' + g.r][0], kt = out[g.i].kt = String(b[15] || '');
    NQ.n++; NQ.log.unshift(`${b[0]}. ${b[2]} – ${g.nv} ${fmtDT(b[13]).slice(-5)}`); NQ.log.length = Math.min(NQ.log.length, 5);
    if (inLS('ci_tu') === '1' && !kt.startsWith('LỖI')) {   // "Tự in khi check-in xong" ở màn Check-in
      const L = (inLS('ci_loai') || inTypes().filter(t => t.id !== 'thumoi').map(t => t.id).join()).split(',').filter(l => inTypes().some(t => t.id === l));
      if (L.length) inXep(() => inNhanh(b[1], L, true)).then(k => { if (k.loi.length) msg(`In phiếu ${b[0]}. ${b[2]}: ${k.loi.join(' · ')}`, 'err'); }, fail);
    }
  }
  return out;
}

function nqBao(t, c) { NQ.st = t; NQ.cl = c || 'ok'; nqVe(); }
async function nqVong() {                   // vòng nhận: lấy lượt chờ → ghi Excel → trả kết quả
  const w = ms => new Promise(r => setTimeout(r, ms)), my = NQ.vong = {}; let kq = [], loi = 0; NQ.cuoi = Date.now();
  while (NQ.on && NQ.vong === my) {
    try {
      if (nqDangTam()) { nqBao('Tạm dừng nhận: đang xóa check-in…', 'warn'); await w(300); continue; }
      if (nqKy() !== NQ.ky) { await nqTat(); return msg('Đã dừng nhận check-in bằng điện thoại vì file vừa chuyển sang kỳ mới.', 'warn'); }
      const r = await QM.goi(NQ.c.id, { viec: 'lay', p: NQ.p, a: NQ.c.a, h: NQ.h, kq });
      if (!NQ.on || NQ.vong !== my) return;
      if (r.ban) { await w(500); continue; }
      if (r.loi === 'MAYKHAC') { NQ.on = false; nqDau(''); nqPhien(); nqMoKhung(); nqBao('Đã dừng: máy hoặc cửa sổ Excel khác vừa bật nhận check-in.', 'err'); return; }
      if (r.loi === 'DONG') { const k = await nqMo(); if (k.loi) throw new Error(k.loi === 'KHOA' ? 'trạm đã khóa cho máy tính khác' : k.loi); if (k.ban) await w(500); continue; }
      if (r.loi) throw new Error('Trạm từ chối: ' + r.loi);
      loi = 0; kq = [];
      if (nqDangTam()) continue;                // lượt vừa lấy còn ở trạm, lần sau lấy lại
      let cho = 0; const Q = r.q || [], moi = Q.filter(x => !NQ.done.has(x.id));
      if (moi.length) {
        NQ.cuoi = Date.now();
        const nho = (x, o) => { NQ.done.set(x.id, o); if (NQ.done.size > 2000) NQ.done.delete(NQ.done.keys().next().value); };
        try {
          const ms = await Promise.all(moi.map(x => QM.giai(NQ.key, x.d).catch(() => null)));
          if (!NQ.on || NQ.vong !== my) return;
          if (nqDangTam()) continue;
          NQ.xu = nqXuLyLo(ms, moi.map(x => NQ.thu.has(x.id)));
          try { (await NQ.xu).forEach((o, i) => nho(moi[i], o)); } finally { NQ.xu = null; }
        } catch (e) {                       // Excel bận (đang gõ dở trong ô…) → để lượt chờ, thử lại
          console.warn('nqXuLy', e); cho = 1;
          moi.forEach(x => { const n = (NQ.thu.get(x.id) || 0) + 1; NQ.thu.set(x.id, n); if (n >= 40) nho(x, { kq: 'LOI', ly: e.message }); });
        }
      }
      for (const x of Q) { const o = NQ.done.get(x.id); if (!o) continue; let t; try { t = await QM.ma(NQ.key, o); } catch (e) { t = await QM.ma(NQ.key, { kq: 'LOI', ly: e.message }); } kq.push({ id: x.id, d: t }); }
      if (!NQ.on || NQ.vong !== my) return;      // đã bấm Dừng: không hiện lại 'Đang nhận'
      nqBao(cho ? 'Excel đang bận (có ô đang gõ dở?) – sẽ thử lại…' : `Đang nhận · ${NQ.n} CĐ đã check-in bằng điện thoại`, cho ? 'warn' : 'ok');
      if (!kq.length) await w(cho ? 1000 : Date.now() - NQ.cuoi > 180000 ? 1500 : 300);     // vắng khách trên 3 phút thì hỏi thưa hơn
    } catch (e) { if (!NQ.on || NQ.vong !== my) return; loi++; nqBao(`Mất kết nối trạm (${e.message}) – đang thử lại…`, 'err'); await w(Math.min(15000, 2000 * loi)); }
  }
}
const nqMo = () => QM.goi(NQ.c.id, { viec: 'mo', p: NQ.p, a: NQ.c.a, h: NQ.h, s: NQ.c.kt });
const nqHien = b => { NQ.hien = b ? Date.now() : 0; nqVe(); };
async function nqBat(moi) {                 // trả về true khi đã nhận; false khi có lệnh mới hơn (Dừng, bật lại) chen vào lúc đang chờ trạm
  const c = nqCfg(); if (!c.id) { msg('Dán địa chỉ trạm Google trước.', 'err'); return false; }
  if (c.tram) { c.kt = nqKt(c.id); if (!c.kt) throw new Error('cần nhập mật khẩu bật trạm'); }
  const lan = ++NQ.lan; NQ.ky = nqKy();
  const maMoi = moi || !c.k; if (maMoi) { c.k = QM.rand(16); c.a = QM.rand(24); c.may = {}; }
  c.may = c.may || {}; c.kt = c.kt || QM.rand(24); nqSet(c);
  const key = await QM.key(c.k), p = await QM.phong(c.k); if (lan !== NQ.lan) return false;
  NQ.c = c; NQ.key = key; NQ.p = p; if (maMoi) { NQ.n = 0; NQ.log = []; }
  const r = await nqMo(); if (lan !== NQ.lan) return false;
  if (r.loi === 'KHOA') throw new Error('trạm đã khóa bằng mật khẩu khác (đặt sau, ở file khác). Dùng file đó, hoặc chạy hàm datLaiKhoa trong Apps Script rồi bấm Đổi trạm để đặt lại (xem HUONG_DAN_TRAM_GOOGLE.md)');
  if (!r.ok) throw new Error('Trạm không nhận: ' + (r.loi || 'bận, thử lại'));
  NQ.v2 = r.v >= 2; NQ.hien = Object.values(c.may).some(x => x.ok === 1) ? 0 : Date.now();
  nqDau(c.k); nqPhien(c.id, c.kt); NQ.noi = false; NQ.on = true; nqBao('Đang nhận…'); nqVong(); return true;
}
// việc cần người xem ngay thì hiện lại khung nếu khung đang đóng
async function nqMoKhung() { try { if (!WIN && Office.addin && Office.addin.showAsTaskpane) await Office.addin.showAsTaskpane(); } catch (e) { console.warn('nqMoKhung', e); } }
// gọi khi khung vừa nạp: cửa sổ này đang nhận mà chưa bấm Dừng thì nhận tiếp, mất mạng thì thử lại tới khi được hoặc bấm Dừng
async function nqTuNhan() {
  if (WIN || NQ.on || NQ.noi) return;
  const c = nqCfg(); let dau = ''; try { dau = sessionStorage.getItem('dhd_nhan') || ''; } catch (e) { }
  if (!dau) nqPhien();                      // khung nạp lại lúc đang bật dở: phải nhập mật khẩu lại
  if (!c.id || !c.k) { if (dau) { nqDau(''); nqPhien(); msg('📱 Đã ngừng nhận check-in từ điện thoại vì mã kết nối không còn. Vào Check-in để bật lại và thêm lại điện thoại.', 'err'); } return; }
  if (!nqCoDau(c.k)) { msg('📱 File này chưa nhận check-in từ điện thoại. Cần dùng thì vào Check-in, bấm "Nhận tiếp" (file hoặc máy khác đang nhận sẽ dừng).', 'warn'); return; }
  NQ.noi = true; nqBao('Đang nối lại trạm…', 'warn');
  try {
    for (let i = 1; NQ.noi; i++) {
      if (!nqCoDau(nqCfg().k)) return;        // cửa sổ khác vừa tạo mã mới: không giành
      if (nqDoiKy()) { await nqTat(); return msg('Đã dừng nhận check-in bằng điện thoại vì file đã chuyển sang kỳ mới.', 'warn'); }
      try { if (await nqBat(false)) msg('📱 Đang nhận tiếp check-in từ điện thoại. Muốn dừng: vào Check-in, bấm "Dừng và hủy mã".', 'ok'); return; }
      catch (e) {
        if (!NQ.noi) return;
        if (/đã khóa|mật khẩu/.test(e.message)) { nqDau(''); nqPhien(); nqBao('Không nhận tiếp được: cần mật khẩu bật trạm.', 'err'); msg('Không nhận tiếp được check-in từ điện thoại: ' + e.message, 'err'); return; }
        nqBao(`Mất kết nối trạm (${e.message}) – đang thử lại…`, 'err');
        await new Promise(r => setTimeout(r, Math.min(15000, 3000 * i)));
      }
    }
  } finally { NQ.noi = false; nqVe(); }
}
async function nqTat() {                    // dừng hẳn: hủy cả mã kết nối, điện thoại cũ không dùng được nữa
  const c = NQ.c || nqCfg(), xu = NQ.xu; NQ.lan++; NQ.on = NQ.noi = false; NQ.c = null; NQ.st = ''; const n = nqCfg(); nqDau(''); nqPhien(); if (n.k === c.k) { delete n.k; delete n.a; delete n.may; nqSet(n); } nqVe();
  if (xu) await xu.catch(() => { });          // lượt đang ghi dở vào Excel: chờ xong hẳn
  if (c.k) try { await QM.goi(c.id, { viec: 'dong', p: await QM.phong(c.k), a: c.a }); } catch (e) { console.warn('nqTat', e); }
  nqVe();
}

// gọi trước khi xóa dữ liệu kỳ cũ; cửa sổ lớn thì nhờ khung add-in dừng
async function nqTatKy() {
  if (WIN) return brCall({ op: 'fn', name: 'nqTatKy', args: [] });
  if (!NQ.on && !NQ.noi) { NQ.lan++; nqPhien(); return false; }      // đang bật dở thì hủy luôn
  await nqTat(); return true;
}
// Tạm ngưng xử lý lượt quét ms mili giây (0 = nhận tiếp), giữ nguyên mã kết nối; lượt gửi lên nằm chờ ở trạm.
// Chỉ gọi ở khung bên (xdXoa). Có hạn để không kẹt nếu lệnh xóa hỏng bất thường. daXoa: vừa xóa hết check-in → đếm lại từ đầu
const nqDangTam = () => (NQ.tam || 0) > Date.now();
async function nqTam(ms, daXoa) {
  NQ.tam = ms ? Date.now() + ms : 0; if (daXoa) { NQ.n = 0; NQ.log = []; }
  if (ms && NQ.xu) await NQ.xu.catch(() => { });      // lượt đang ghi dở vào Excel: chờ xong hẳn
}

// ---------- khung điều khiển ở màn Check-in ----------
// gỡ trạm khỏi file khi quên mật khẩu mà trạm cũ không còn. Chỉ khi chưa có ai check-in, để giữa đại hội không ai thay được trạm
async function nqGo(id) {
  NQ.luu = true;
  try {
    if ((await nqDoc()).rows.some(x => nqDa(x.v))) return msg('Đã có người check-in nên không gỡ được trạm. Nhập mật khẩu đang dùng để đổi trạm.', 'err');
    const t = sget('dhd_tram'); await nqGhiFile(null); nqPhien();
    // chuyển sang ngăn riêng: file khác còn dùng trạm này vẫn thấy mã kết nối; giữ bản trạm đã mã hóa để gỡ nhầm thì đặt lại được bằng đúng mật khẩu; bỏ khóa trần của bản cũ
    const m = nqNgan('dhd_quet'), c = m.id === id ? m : nqNgan('dhd_quet:' + id); if (m.id === id) lsSet('dhd_quet', '{}');
    delete c.kt; lsSet('dhd_quet:' + id, JSON.stringify(Object.assign(c, { id, tram: t })));
    NQ.mau = ''; await logNK('Check-in điện thoại', 'GỠ trạm Google khỏi file', ''); msg('Đã gỡ trạm khỏi file. Bấm Ctrl+S để giữ.', 'ok'); setTimeout(nqVe, 0);
  } catch (e) { msg('Chưa gỡ được: ' + e.message, 'err'); } finally { NQ.luu = false; }
}
// form đặt trạm. kieu: tram = địa chỉ + mật khẩu mới · dat = máy đang dùng bản cũ, chỉ cần đặt mật khẩu · mk = đổi mật khẩu
function nqForm(el, c, kieu) {
  const o = (id, ten, them) => `<div class="field"><label>${ten}</label><input id="${id}" ${them || 'type="password" autocomplete="new-password"'}></div>`, huy = !!c.tram, trong = !!sget('dhd_tram');      // trong: trạm nằm trong chính file này, đổi phải có mật khẩu
  el.innerHTML = `${kieu === 'dat' ? '<div class="small">Trạm Google đã có. Đặt mật khẩu bật trạm để lưu trạm vào file Excel này.</div>' : ''}
    ${kieu === 'tram' ? o('nqU', 'Địa chỉ trạm Google (kết thúc bằng /exec) – xem HUONG_DAN_TRAM_GOOGLE.md', 'placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"') : ''}
    ${kieu === 'mk' || c.tram ? o('nqP0', 'Mật khẩu đang dùng' + (kieu === 'tram' ? (trong ? ' (quên thì để trống, chỉ đặt lại được chính trạm này sau khi chạy datLaiKhoa)' : ' (chỉ cần khi nhập lại trạm máy này đang nhớ)') : '')) : ''}${o('nqP1', `${kieu === 'mk' ? 'Mật khẩu mới' : 'Đặt mật khẩu bật trạm'} (tối thiểu ${NQ_PW} ký tự)`)}${o('nqP2', 'Nhập lại mật khẩu')}
    <div class="hint small">Chỉ người biết mật khẩu này mới bật được nhận check-in bằng điện thoại. Địa chỉ và khóa trạm lưu trong file Excel, khóa đã mã hóa bằng mật khẩu.${kieu === 'mk' ? ' Các bản sao file cũ vẫn dùng mật khẩu cũ.' : ''}</div>
    <div class="row" style="margin-top:6px"><button class="btn blue auto" id="nqS">${kieu === 'tram' ? 'Kiểm tra và lưu' : 'Lưu mật khẩu'}</button>${huy ? '<button class="btn auto" id="nqX">Hủy</button>' : ''}${kieu === 'tram' && trong ? '<button class="btn danger auto" id="nqG" title="Dùng khi quên mật khẩu mà trạm cũ không còn. Chỉ gỡ được khi chưa có ai check-in">Gỡ trạm khỏi file</button>' : ''}</div>`;
  if ($('nqG')) $('nqG').onclick = () => { if (NQ.luu || !requireUser() || !requireUnlocked() || !confirm2($('nqG'), 'Bấm lại để gỡ trạm')) return; return busy($('nqG'), 'Đang gỡ…', () => nqGo(c.id)); };
  if (huy) $('nqX').onclick = () => { if (NQ.luu) return; NQ.mau = ''; nqVe(); };
  $('nqS').onclick = () => {
    if (NQ.luu || !requireUser() || !requireUnlocked()) return;
    const [dc, dan] = kieu === 'tram' ? $('nqU').value.trim().split('#') : [], id = kieu === 'tram' ? QM.id(dc) : c.id, pw = $('nqP1').value, pw0 = $('nqP0') ? $('nqP0').value : '';
    if (!id) { $('nqU').focus(); return msg('Địa chỉ không đúng: phải có dạng https://script.google.com/macros/s/…/exec', 'err'); }
    if (c.tram && !pw0 && (kieu === 'mk' || trong && id !== c.id)) { $('nqP0').focus(); return msg('Nhập mật khẩu đang dùng: chỉ người biết mật khẩu mới đổi được trạm.', 'err'); }
    if (pw.length < NQ_PW) { $('nqP1').focus(); return msg(`Mật khẩu bật trạm tối thiểu ${NQ_PW} ký tự.`, 'err'); }
    if (pw !== $('nqP2').value) { $('nqP2').focus(); return msg('Hai lần nhập mật khẩu không khớp.', 'err'); }
    return busy($('nqS'), 'Đang kiểm tra…', async () => {
      NQ.luu = true;
      try {
        let kt = c.tram && pw0 ? await nqGiai(c.tram, pw0) : '', t;
        if (kieu === 'mk') t = await nqGoi(id, kt, pw);
        else {
          if (kieu === 'tram') { const r = await (await fetch(QM.url(id), { signal: AbortSignal.timeout(20000) }).catch(e => { throw e.name === 'TimeoutError' ? new Error('trạm không trả lời sau 20 giây') : e; })).json(); if (r.tram !== 'DHD') throw new Error('không phải trạm DHD'); }
          // khóa trần của bản cũ chỉ dùng khi file này chưa có mật khẩu cho trạm đó
          kt = /^[\w-]{24,64}$/.test(dan || '') ? dan : c.id === id && kt || !(trong && c.id === id) && [nqNgan('dhd_quet'), nqNgan('dhd_quet:' + id)].filter(x => x.id === id && x.kt).map(x => x.kt)[0] || await nqKhoaCho(id, pw);
          const sinh = !kt; if (sinh) kt = QM.rand(24); t = await nqGoi(id, kt, pw); if (sinh) nqChoGhi(nqCho().concat([t]));
          try { await nqThuKhoa(id, kt); } catch (e) { if (sinh && e.khoa) nqChoGhi(nqCho().filter(x => x.d !== t.d)); throw e; }      // trạm từ chối: dừng ở đây, trạm cũ trong file còn nguyên
        }
        await nqGhiFile(t); nqChoGhi(nqCho().filter(x => x.id !== id)); nqPhien();
        const n = nqCfg(); n.id = id; n.tram = t; nqSet(n); NQ.mau = '';      // đọc lại rồi mới ghi: file khác có thể vừa tạo mã kết nối trên cùng trạm
        await logNK('Check-in điện thoại', kieu === 'mk' ? 'ĐỔI mật khẩu bật trạm' : 'ĐẶT trạm Google và mật khẩu bật trạm', '');
        msg((kieu === 'mk' ? 'Đã đổi mật khẩu bật trạm.' : 'Trạm hoạt động tốt, đã đặt mật khẩu.') + ' Bấm Ctrl+S để giữ trong file Excel.', 'ok'); setTimeout(nqVe, 0);
      } catch (e) { msg(/^Sai/.test(e.message) ? e.message : (kieu === 'tram' ? 'Chưa lưu được trạm: ' : 'Chưa lưu được: ') + e.message + (kieu === 'tram' && /fetch|JSON|không phải trạm/i.test(e.message) ? '. Kiểm tra mục "Who has access" phải là Anyone.' : ''), 'err'); } finally { NQ.luu = false; }
    });
  };
}
function nqVe() {
  const el = $('nqBody'); if (!el) return;
  $('nqChip').innerHTML = NQ.st ? `<span class="chip ${NQ.cl}">${esc(NQ.st)}</span>` : '';
  if (NQ.on && NQ.hien && Date.now() - NQ.hien > 180000) NQ.hien = 0;       // tự ẩn mã sau 3 phút
  const c = NQ.on && NQ.c ? NQ.c : nqCfg(), khung = [NQ.on, NQ.noi, NQ.mau, c.id, c.tram && c.tram.d, c.k, !!NQ.hien, NQ.v2, JSON.stringify(c.may || {})].join(); if (el.dataset.k === khung) { if ($('nqLog')) $('nqLog').textContent = NQ.log.join('\n'); return; }
  el.dataset.k = khung;
  if (WIN) { el.innerHTML = '<div class="small">Bật nhận check-in ở <b>khung add-in</b> trong Excel (màn Check-in), không phải ở cửa sổ lớn. Dữ liệu vẫn hiện ở đây.</div>'; return; }
  if (!NQ.on && !NQ.noi && (!c.id || !c.tram || NQ.mau)) return nqForm(el, c, !c.id || NQ.mau === 'tram' ? 'tram' : c.tram ? 'mk' : 'dat');
  if (NQ.noi) {
    el.innerHTML = '<div class="small">Trước đó đang nhận, khung vừa nạp lại nên đang tự nối lại trạm.</div><div class="row" style="margin-top:6px"><button class="btn danger auto" id="nqT">Dừng và hủy mã</button></div>';
    $('nqT').onclick = () => { if (confirm2($('nqT'), 'Bấm lại để dừng')) nqTat(); };
    return;
  }
  if (!NQ.on) {
    el.innerHTML = `<div class="small">File đang mở: <b>${esc(fileName(docUrl()) || '(chưa lưu)')}</b>. Check-in từ điện thoại sẽ ghi vào file này.</div>
      <div class="field" style="margin-top:6px"><label>Mật khẩu bật trạm</label><input id="nqP" type="password" autocomplete="off"></div>
      <div class="row" style="margin-top:6px"><button class="btn blue auto" id="nqB">${c.k ? 'Nhận tiếp' : 'Bắt đầu nhận'}</button>${c.k ? '<button class="btn auto" id="nqM">Tạo mã kết nối mới</button>' : ''}<button class="btn auto" id="nqDm">Đổi mật khẩu</button><button class="btn auto" id="nqD">Đổi trạm</button></div>`;
    const run = (b, moi) => { if (!requireUser() || !requireUnlocked()) return; const pw = $('nqP').value; if (!pw) { $('nqP').focus(); return msg('Nhập mật khẩu bật trạm.', 'err'); }
      return busy(b, 'Đang kết nối…', async () => {
        const lan = NQ.lan, t = nqCfg().tram; NQ.dbat = (NQ.dbat || 0) + 1;
        try {
          const kt = await nqGiai(t, pw); if (lan !== NQ.lan) return; nqPhien(t.id, kt); if (!await nqBat(moi)) return;
          if (!sget('dhd_tram')) await nqGhiFile(t).catch(e => msg('Đang nhận, nhưng ' + e.message + '. Lần sau có thể phải đặt lại trạm.', 'warn'));
          await logNK('Check-in điện thoại', 'BẬT nhận check-in bằng điện thoại', '');
        } catch (e) { if (!NQ.on) nqPhien(); msg(/^Sai/.test(e.message) ? e.message : 'Không bật được: ' + e.message, 'err'); } finally { NQ.dbat--; }
      }); };
    $('nqB').onclick = () => run($('nqB'), false); $('nqP').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('nqB').click(); } };
    if ($('nqM')) $('nqM').onclick = () => run($('nqM'), true);
    const mau = k => { if (NQ.dbat) return msg('Đang bật nhận, chờ xong rồi mới đổi được.', 'warn'); NQ.mau = k; nqVe(); }; $('nqDm').onclick = () => mau('mk'); $('nqD').onclick = () => mau('tram');
    return;
  }
  const u = nqLink(c), M = Object.entries(c.may || {}), hang = (t, x, nut) => `<div class="row" style="margin-top:6px;align-items:center"><span style="flex:1"><b>${esc(x.so)}</b> · ${esc(x.nv)}</span>${nut.map(([v, ten, cl]) => `<button class="btn auto ${cl}" data-m="${esc(t)}" data-v="${v}">${ten}</button>`).join('')}</div>`;
  const cho = M.filter(([, x]) => !x.ok), duoc = M.filter(([, x]) => x.ok === 1), chan = M.filter(([, x]) => x.ok === -1);
  el.innerHTML = `<div class="small">Ghi vào file: <b>${esc(fileName(docUrl()) || '(chưa lưu)')}</b></div>
    ${NQ.v2 ? '' : '<div class="small" style="color:#B45309;margin-top:4px">Trạm Google đang chạy bản cũ, chưa có khóa trạm. Dán lại Code.gs theo HUONG_DAN_TRAM_GOOGLE.md, mục D.</div>'}
    ${cho.length ? `<div style="border:2px solid #D97706;border-radius:8px;padding:8px;margin-top:8px"><b>Điện thoại xin kết nối</b><div class="small">Chỉ cho phép khi 4 số này trùng với số trên máy của nhân viên.</div>${cho.map(([t, x]) => hang(t, x, [[1, 'Cho phép', 'blue'], [-1, 'Từ chối', '']])).join('')}</div>` : ''}
    ${NQ.hien ? `<div class="row" style="align-items:flex-start;gap:12px;margin-top:8px"><img id="nqQ" alt="Mã kết nối" style="width:190px;height:190px;flex:0 0 auto;border:1px solid var(--line)" src="data:image/png;base64,${mvAnh('qr', u).b64}">
      <div class="small" style="flex:1"><b>Dùng camera điện thoại quét mã này</b>, nhập tên, rồi bấm Cho phép tại đây. Mã tự ẩn sau 3 phút.</div></div>` : ''}
    ${duoc.length ? `<div style="margin-top:8px"><b>Điện thoại được phép (${duoc.length})</b>${duoc.map(([t, x]) => hang(t, x, [[-1, 'Chặn', '']])).join('')}</div>` : ''}
    ${chan.length ? `<details style="margin-top:8px"><summary class="small">Đã chặn (${chan.length})</summary>${chan.map(([t, x]) => hang(t, x, [[1, 'Cho phép lại', '']])).join('')}</details>` : ''}
    <div class="small" style="margin-top:8px">Đóng khung add-in vẫn nhận bình thường. Chỉ dừng khi bấm <b>Dừng và hủy mã</b> hoặc đóng file.</div>
    <pre id="nqLog" class="small" style="white-space:pre-wrap;margin:6px 0">${esc(NQ.log.join('\n'))}</pre>
    <div class="row" style="margin-top:6px"><button class="btn auto" id="nqH">${NQ.hien ? 'Ẩn mã' : 'Thêm điện thoại'}</button><button class="btn danger auto" id="nqT">Dừng và hủy mã</button></div>`;
  el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => {
    const x = NQ.c.may[b.dataset.m]; if (!x) return; x.ok = +b.dataset.v; nqLuu(NQ.c);
    if (x.ok === 1 && !Object.values(NQ.c.may).some(y => !y.ok)) NQ.hien = 0;       // xong hết máy đang chờ → ẩn mã
    msg(x.ok === 1 ? `Đã cho phép điện thoại của ${x.nv}.` : `Đã chặn điện thoại của ${x.nv}.`, 'ok'); nqVe();
  }; });
  $('nqH').onclick = () => nqHien(!NQ.hien);
  $('nqT').onclick = () => { if (confirm2($('nqT'), 'Bấm lại để dừng')) nqTat(); };
}
