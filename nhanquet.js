/* Nhận check-in từ điện thoại (qua trạm Google) và ghi vào 02B_CHECKIN.
   Chỉ khung add-in (taskpane) nhận; chỉ MỘT máy nhận tại một thời điểm (máy bật sau cùng).
   Đóng khung thì vẫn nhận (manifest: Runtime lifetime="long"). Khung nạp lại (F5, cập nhật) thì nqTuNhan() nhận tiếp.
   Dấu "cửa sổ này đang nhận" để ở sessionStorage: riêng từng cửa sổ Excel, mất khi đóng file. Không để ở localStorage vì mọi file dùng chung,
   sau Save As mà mở lại file gốc thì file gốc sẽ giành nhận và check-in ghi nhầm file.
   Mỗi cổ đông có một dòng cố định: trước khi ghi luôn đọc lại dòng đó, đã có dữ liệu thì không ghi đè. */
'use strict';
const NQ = { on: false, h: QM.rand(12), st: '', cl: '', log: [], done: new Map(), thu: new Map(), n: 0, lan: 0, noi: false };
const nqKy = () => String((KY() || {}).taoLuc || '');
const nqDau = k => { try { if (k) { sessionStorage.setItem('dhd_nhan', k); sessionStorage.setItem('dhd_nhan_ky', NQ.ky || ''); } else { sessionStorage.removeItem('dhd_nhan'); sessionStorage.removeItem('dhd_nhan_ky'); } } catch (e) { } };
const nqDoiKy = () => { try { return (sessionStorage.getItem('dhd_nhan_ky') || '') !== nqKy(); } catch (e) { return false; } };
const nqCoDau = k => { try { return !!k && sessionStorage.getItem('dhd_nhan') === k; } catch (e) { return false; } };
const nqCfg = () => { try { return JSON.parse(lsGet('dhd_quet', '{}')) || {}; } catch (e) { return {}; } };
const nqSet = o => lsSet('dhd_quet', JSON.stringify(o));
const nqLuu = C => { if (nqCfg().k === C.k) nqSet(C); };      // cửa sổ khác đã tạo mã mới thì không ghi đè mã của họ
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
      if (r.loi === 'MAYKHAC') { NQ.on = false; nqDau(''); nqMoKhung(); nqBao('Đã dừng: máy hoặc cửa sổ Excel khác vừa bật nhận check-in.', 'err'); return; }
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
  const lan = ++NQ.lan, c = nqCfg(); NQ.ky = nqKy(); if (!c.id) { msg('Dán địa chỉ trạm Google trước.', 'err'); return false; }
  const maMoi = moi || !c.k; if (maMoi) { c.k = QM.rand(16); c.a = QM.rand(24); c.may = {}; }
  c.may = c.may || {}; c.kt = c.kt || QM.rand(24); nqSet(c);
  const key = await QM.key(c.k), p = await QM.phong(c.k); if (lan !== NQ.lan) return false;
  NQ.c = c; NQ.key = key; NQ.p = p; if (maMoi) { NQ.n = 0; NQ.log = []; }
  const r = await nqMo(); if (lan !== NQ.lan) return false;
  if (r.loi === 'KHOA') throw new Error('trạm đã khóa cho máy tính khác. Dán cấu hình chép từ máy đó, hoặc chạy hàm datLaiKhoa trong Apps Script (xem HUONG_DAN_TRAM_GOOGLE.md)');
  if (!r.ok) throw new Error('Trạm không nhận: ' + (r.loi || 'bận, thử lại'));
  NQ.v2 = r.v >= 2; NQ.hien = Object.values(c.may).some(x => x.ok === 1) ? 0 : Date.now();
  nqDau(c.k); NQ.noi = false; NQ.on = true; nqBao('Đang nhận…'); nqVong(); return true;
}
// việc cần người xem ngay thì hiện lại khung nếu khung đang đóng
async function nqMoKhung() { try { if (!WIN && Office.addin && Office.addin.showAsTaskpane) await Office.addin.showAsTaskpane(); } catch (e) { console.warn('nqMoKhung', e); } }
// gọi khi khung vừa nạp: cửa sổ này đang nhận mà chưa bấm Dừng thì nhận tiếp, mất mạng thì thử lại tới khi được hoặc bấm Dừng
async function nqTuNhan() {
  if (WIN || NQ.on || NQ.noi) return;
  const c = nqCfg(); if (!c.id || !c.k) return;
  if (!nqCoDau(c.k)) { msg('📱 File này chưa nhận check-in từ điện thoại. Cần dùng thì vào Check-in, bấm "Nhận tiếp" (file hoặc máy khác đang nhận sẽ dừng).', 'warn'); return; }
  NQ.noi = true; nqBao('Đang nối lại trạm…', 'warn');
  try {
    for (let i = 1; NQ.noi; i++) {
      if (!nqCoDau(nqCfg().k)) return;        // cửa sổ khác vừa tạo mã mới: không giành
      if (nqDoiKy()) { await nqTat(); return msg('Đã dừng nhận check-in bằng điện thoại vì file đã chuyển sang kỳ mới.', 'warn'); }
      try { if (await nqBat(false)) msg('📱 Đang nhận tiếp check-in từ điện thoại. Muốn dừng: vào Check-in, bấm "Dừng và hủy mã".', 'ok'); return; }
      catch (e) {
        if (!NQ.noi) return;
        if (/đã khóa/.test(e.message)) { nqDau(''); nqBao('Không nhận tiếp được: trạm đã khóa cho máy tính khác.', 'err'); msg('Không nhận tiếp được check-in từ điện thoại: ' + e.message, 'err'); return; }
        nqBao(`Mất kết nối trạm (${e.message}) – đang thử lại…`, 'err');
        await new Promise(r => setTimeout(r, Math.min(15000, 3000 * i)));
      }
    }
  } finally { NQ.noi = false; nqVe(); }
}
async function nqTat() {                    // dừng hẳn: hủy cả mã kết nối, điện thoại cũ không dùng được nữa
  const c = NQ.c || nqCfg(), xu = NQ.xu; NQ.lan++; NQ.on = NQ.noi = false; NQ.c = null; NQ.st = ''; nqDau(''); if (nqCfg().k === c.k) nqSet({ id: c.id, kt: c.kt }); nqVe();
  if (xu) await xu.catch(() => { });          // lượt đang ghi dở vào Excel: chờ xong hẳn
  if (c.k) try { await QM.goi(c.id, { viec: 'dong', p: await QM.phong(c.k), a: c.a }); } catch (e) { console.warn('nqTat', e); }
  nqVe();
}

// gọi trước khi xóa dữ liệu kỳ cũ; cửa sổ lớn thì nhờ khung add-in dừng
async function nqTatKy() {
  if (WIN) return brCall({ op: 'fn', name: 'nqTatKy', args: [] });
  if (!NQ.on && !NQ.noi) return false;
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
function nqVe() {
  const el = $('nqBody'); if (!el) return;
  $('nqChip').innerHTML = NQ.st ? `<span class="chip ${NQ.cl}">${esc(NQ.st)}</span>` : '';
  if (NQ.on && NQ.hien && Date.now() - NQ.hien > 180000) NQ.hien = 0;       // tự ẩn mã sau 3 phút
  const c = NQ.on && NQ.c ? NQ.c : nqCfg(), khung = [NQ.on, NQ.noi, c.id, c.k, !!NQ.hien, NQ.v2, JSON.stringify(c.may || {})].join(); if (el.dataset.k === khung) { if ($('nqLog')) $('nqLog').textContent = NQ.log.join('\n'); return; }
  el.dataset.k = khung;
  if (WIN) { el.innerHTML = '<div class="small">Bật nhận check-in ở <b>khung add-in</b> trong Excel (màn Check-in), không phải ở cửa sổ lớn. Dữ liệu vẫn hiện ở đây.</div>'; return; }
  if (!c.id) {
    el.innerHTML = `<div class="field"><label>Địa chỉ trạm Google (kết thúc bằng /exec) – xem HUONG_DAN_TRAM_GOOGLE.md</label><input id="nqU" placeholder="https://script.google.com/macros/s/…/exec" autocomplete="off"></div><button class="btn blue auto" id="nqS">Kiểm tra và lưu</button>`;
    $('nqS').onclick = () => busy($('nqS'), 'Đang kiểm tra…', async () => {
      const [dc, kt] = $('nqU').value.trim().split('#'), id = QM.id(dc); if (!id) return msg('Địa chỉ không đúng: phải có dạng https://script.google.com/macros/s/…/exec', 'err');
      try { const r = await (await fetch(QM.url(id))).json(); if (r.tram !== 'DHD') throw new Error('không phải trạm DHD'); nqSet({ id, kt: /^[\w-]{24,64}$/.test(kt || '') ? kt : c.kt }); msg('Trạm hoạt động tốt.', 'ok'); setTimeout(nqVe, 0); }
      catch (e) { msg('Không kết nối được trạm: ' + e.message + '. Kiểm tra mục "Who has access" phải là Anyone.', 'err'); }
    });
    return;
  }
  if (NQ.noi) {
    el.innerHTML = '<div class="small">Trước đó đang nhận, khung vừa nạp lại nên đang tự nối lại trạm.</div><div class="row" style="margin-top:6px"><button class="btn danger auto" id="nqT">Dừng và hủy mã</button></div>';
    $('nqT').onclick = () => { if (confirm2($('nqT'), 'Bấm lại để dừng')) nqTat(); };
    return;
  }
  if (!NQ.on) {
    el.innerHTML = `<div class="small">File đang mở: <b>${esc(fileName(docUrl()) || '(chưa lưu)')}</b>. Check-in từ điện thoại sẽ ghi vào file này.</div>
      <div class="row" style="margin-top:6px"><button class="btn blue auto" id="nqB">${c.k ? 'Nhận tiếp' : 'Bắt đầu nhận'}</button>${c.k ? '<button class="btn auto" id="nqM">Tạo mã kết nối mới</button>' : ''}<button class="btn auto" id="nqD">Đổi trạm</button></div>`;
    const run = (b, moi) => busy(b, 'Đang kết nối…', async () => { try { await nqBat(moi); } catch (e) { msg('Không bật được: ' + e.message, 'err'); } });
    $('nqB').onclick = () => { if (requireUnlocked()) run($('nqB'), false); };
    if ($('nqM')) $('nqM').onclick = () => { if (requireUnlocked()) run($('nqM'), true); };
    $('nqD').onclick = () => { if (confirm2($('nqD'), 'Bấm lại để đổi trạm')) { NQ.lan++; nqDau(''); nqSet({ kt: c.kt }); nqVe(); } };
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
    <div class="row" style="margin-top:6px"><button class="btn auto" id="nqH">${NQ.hien ? 'Ẩn mã' : 'Thêm điện thoại'}</button><button class="btn auto" id="nqC" title="Dùng khi phải chuyển sang máy tính khác">Chép cấu hình trạm</button><button class="btn danger auto" id="nqT">Dừng và hủy mã</button></div>`;
  el.querySelectorAll('[data-m]').forEach(b => { b.onclick = () => {
    const x = NQ.c.may[b.dataset.m]; if (!x) return; x.ok = +b.dataset.v; nqLuu(NQ.c);
    if (x.ok === 1 && !Object.values(NQ.c.may).some(y => !y.ok)) NQ.hien = 0;       // xong hết máy đang chờ → ẩn mã
    msg(x.ok === 1 ? `Đã cho phép điện thoại của ${x.nv}.` : `Đã chặn điện thoại của ${x.nv}.`, 'ok'); nqVe();
  }; });
  $('nqH').onclick = () => nqHien(!NQ.hien);
  $('nqC').onclick = () => { const a = document.createElement('textarea'); a.value = QM.url(c.id) + '#' + c.kt; document.body.appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); msg(ok ? 'Đã chép cấu hình trạm. Cất riêng, đừng gửi cho ai: dán vào máy tính dự phòng khi cần.' : 'Không chép được.', ok ? 'ok' : 'err'); };
  $('nqT').onclick = () => { if (confirm2($('nqT'), 'Bấm lại để dừng')) nqTat(); };
}
