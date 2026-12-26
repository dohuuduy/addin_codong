/* Check-in bằng camera của máy tính (v1.37), không qua trạm Google, không gửi hình đi đâu.
   Chỉ chạy ở CỬA SỔ LỚN: khung bên của Excel không hiện được hộp hỏi quyền camera (đã thử trong Excel thật).
   Bộ đọc mã chạy ở luồng riêng (Worker) để gõ tìm kiếm không bị khựng, và nạp ngay lúc mở cửa sổ để mất mạng giữa chừng vẫn quét được.
   Trước khi ghi luôn đọc lại từ Excel, đã có dữ liệu thì không ghi đè (cùng quy tắc với quét bằng điện thoại, xem nhanquet.js). */
'use strict';
// thay: mã đang (vừa) ở trước camera → lúc thấy sau cùng · dang: lượt đang xử lý với Excel · cuoi: kết quả gần nhất có tên người · src: mã nguồn bộ đọc, giữ sẵn để mất mạng vẫn tạo lại được
const CAM = { s: null, lan: 0, thay: new Map(), dang: null, hinh: null, cuoi: null, w: null, src: '', cho: null, am: null, n: 0 };
const camGhiNgay = () => lsGet('dhd_cam_ghi', '1') === '1';

// ---------- bộ đọc mã QR ----------
function camDoc() {
  if (CAM.w) return CAM.w;
  const p = CAM.w = (async () => {
    if (!CAM.src) { const r = await fetch('jsQR.js?v=1.4.0'); if (!r.ok) throw new Error('không tải được bộ đọc mã'); CAM.src = await r.text(); }
    const w = new Worker(URL.createObjectURL(new Blob([CAM.src, `;onmessage=e=>{let r=null;try{r=self.jsQR(new Uint8ClampedArray(e.data.d),e.data.w,e.data.h,{inversionAttempts:'dontInvert'})}catch(x){}postMessage({t:r?r.data:''})}`], { type: 'text/javascript' })));
    w.onmessage = e => { const c = CAM.cho; CAM.cho = null; if (c) c(e.data.t); };
    return w;
  })();
  p.catch(() => { if (CAM.w === p) CAM.w = null; });
  return p;
}
if (WIN) camDoc().catch(e => console.warn('camDoc', e));
const camCv = document.createElement('canvas'), camG = camCv.getContext('2d', { willReadFrequently: true });
// đọc một hình: lần cỡ nhỏ (nhanh), lần cỡ đủ (mã nhỏ hoặc ở xa)
// từng hình một: tắt rồi bật nhanh thì hình của lần bật sau chờ hình trước đọc xong
function camHinh(v, nho) { const p = (CAM.hinh || Promise.resolve()).catch(() => { }).then(() => camHinh1(v, nho)); CAM.hinh = p; return p; }
async function camHinh1(v, nho) {
  if (!v.videoWidth) return '';
  const w = await camDoc(), k = nho ? Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)) : 1, x = Math.round(v.videoWidth * k), y = Math.round(v.videoHeight * k);
  camCv.width = x; camCv.height = y; camG.drawImage(v, 0, 0, x, y);
  const d = camG.getImageData(0, 0, x, y).data.buffer; let h;
  try {
    return await new Promise((r, loi) => { CAM.cho = r; h = setTimeout(() => { CAM.cho = null; CAM.w = null; w.terminate(); loi(new Error('bộ đọc mã không trả lời, đã tạo lại')); }, 5000); w.postMessage({ d, w: x, h: y }, [d]); });
  } finally { clearTimeout(h); }
}

// ---------- bật / tắt ----------
const camLoi = e => ({
  NotAllowedError: 'chưa được phép dùng camera. Bấm lại rồi chọn Allow (Cho phép); vẫn không được thì đóng cửa sổ lớn, mở lại, hoặc xem Settings → Privacy → Camera của Windows',
  NotFoundError: 'máy này không có camera', NotReadableError: 'camera đang bị chương trình khác dùng (Zoom, Teams…)'
})[e.name] || e.message;
async function camBat() {
  if (!requireUser() || !requireUnlocked()) return;
  const lan = ++CAM.lan; camDung(); camVe();
  try { CAM.am = CAM.am || new AudioContext(); CAM.am.resume(); } catch (e) { }          // chỉ được bật tiếng khi người dùng vừa bấm
  camTT('Đang mở camera. Có hộp hỏi quyền thì bấm Allow (Cho phép)…', 'warn');
  let s = null;
  try {
    if (!navigator.mediaDevices) throw new Error('Excel trên máy này không cho add-in dùng camera');
    await camDoc().catch(() => { throw new Error('không tải được bộ đọc mã, kiểm tra mạng rồi bấm lại'); });
    const id = lsGet('dhd_cam', ''), video = { width: { ideal: 1280 }, height: { ideal: 720 } }; if (id) video.deviceId = { ideal: id };
    s = await navigator.mediaDevices.getUserMedia({ video, audio: false });
    if (lan !== CAM.lan || !$('camV')) { s.getTracks().forEach(t => t.stop()); return; }  // đã bấm tắt hoặc rời màn trong lúc chờ cho phép
    CAM.s = s; s.getVideoTracks()[0].onended = () => { if (CAM.s === s) { camTat(); camTT('Camera bị ngắt. Cắm lại rồi bấm bật.', 'err'); } };
    camVe(); $('camV').srcObject = s; await $('camV').play(); if (lan !== CAM.lan) return; camChon().catch(e => console.warn('camChon', e)); camVong(lan);
  } catch (e) {
    if (s) s.getTracks().forEach(t => t.stop());
    if (lan !== CAM.lan) return;
    console.warn('camBat', e); CAM.s = null; camVe(); camTT('Không mở được camera: ' + camLoi(e) + '.', 'err');
  }
}
function camDung() { const s = CAM.s; CAM.s = null; if (s) s.getTracks().forEach(t => t.stop()); }
function camTat() { CAM.lan++; camDung(); camVe(); }      // show() cũng gọi mỗi lần chuyển màn
async function camChon() {                   // máy có nhiều camera (webcam cắm thêm) thì cho chọn
  const L = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), o = $('camSel'); if (!o || !CAM.s) return;
  const dang = CAM.s.getVideoTracks()[0].getSettings().deviceId; o.hidden = L.length < 2;
  o.innerHTML = L.map((d, i) => `<option value="${esc(d.deviceId)}" ${d.deviceId === dang ? 'selected' : ''}>${esc(d.label || 'Camera ' + (i + 1))}</option>`).join('');
  o.onchange = () => { lsSet('dhd_cam', o.value); camBat(); };
}

// ---------- vòng quét ----------
// cùng một thư còn để trước camera thì chỉ xử lý một lần; lấy ra quá 2 giây rồi đưa lại mới tính là lượt mới
const camGiu = () => { const n = Date.now(); for (const k of CAM.thay.keys()) CAM.thay.set(k, n); };
async function camVong(lan) {
  for (let i = 0; ;) {
    await new Promise(r => setTimeout(r, 60));
    if (CAM.dang) { await CAM.dang; camGiu(); }                                          // lượt của lần bật trước còn đang ghi: chờ xong, không xử lý chồng
    if (!CAM.s || lan !== CAM.lan) return;
    const v = $('camV'); if (!v) return camTat();
    if (document.hidden || v.readyState < 2) continue;
    const nghi = xdBan ? 'Tạm ngừng quét: đang xóa số liệu' : !$('ciCard').hidden ? 'Đang mở phiếu check-in. Lưu hoặc đóng phiếu để quét tiếp' : '';
    camTT(nghi || `Đang quét${CAM.n ? ` · đã ghi ${CAM.n} CĐ` : ''}`, nghi ? 'warn' : 'ok'); if (nghi) { camGiu(); continue; }
    let t = ''; try { t = String(await camHinh(v, i++ % 2 === 0) || '').trim().slice(0, 100); } catch (e) { console.warn('camHinh', e); continue; }
    if (!CAM.s || lan !== CAM.lan) return;
    if (CAM.dang || xdBan || !$('ciCard').hidden) continue;                               // vừa mở phiếu hoặc bấm xóa trong lúc đọc hình
    const n = Date.now(); for (const [k, x] of CAM.thay) if (n - x > 2000) CAM.thay.delete(k);
    if (!t) continue;
    const moi = !CAM.thay.has(t); CAM.thay.set(t, n);
    if (!moi) { const c = CAM.cuoi; if (c && c.ma === t && $('camKq').className === 'camkq err') camKq(...c.a, true); continue; }      // mã lạ lướt qua rồi thôi: hiện lại kết quả của người còn đứng đây
    CAM.ma = t; const h = setTimeout(() => CAM.s && lan === CAM.lan && camTT('Đang chờ Excel trả lời (có ô đang gõ dở?)…', 'warn'), 4000);
    CAM.dang = camNhan(t).finally(() => { clearTimeout(h); CAM.dang = null; });
    await CAM.dang; camGiu();
  }
}
// đọc mới từ Excel đúng dòng của người này; danh sách đang hiện chỉ dùng để biết dòng nào. Không khớp thì dò lại cả sheet
async function camDong(t) {
  const ma = mvScan(t).ma, i = (PAGES.checkin.data || []).find(x => norm(x.ma) === ma);
  if (i) { const r = await read({ v: [SH.CI, `A${i.row}:P${i.row}`], k: [SH.TT, 'B45'] }), v = r.v[0]; if (norm(v[1]) === ma) return { row: i.row, v, khoa: r.k[0][0] === 'ĐÃ CHỐT' || phanChot('td') || dangChotKy() }; }
  await loadCap(true); const d = await nqDoc(), x = nqTim(d.rows, t); return x && { row: x.row, v: x.v, khoa: d.khoa };
}
const CAM_DOI = 'vừa có thay đổi ở nơi khác', camNhap = v => JSON.stringify([4, 6, 8, 9, 10, 12, 13, 14].map(c => v[c] == null ? '' : v[c]));      // các ô nhập E, G, I:K, M:O
async function camNhan(t, lai) {
  const c = mvScan(t), P = PAGES.checkin;
  if (!c) return camKq('err', 'Mã này không phải thư mời của đại hội.');
  if (c.loai !== 'cd') return camKq('err', 'Đây là mã trên phiếu, không phải thư mời. Đưa thư mời vào.');
  if (!S.user.trim()) { requireUser(); return camKq('err', 'Chưa nhập người thao tác. Nhập tên rồi đưa thư vào lại.'); }
  let gui = false; camKq('cho', 'Đang tìm…');
  try {
    const x = await camDong(t); if (!x) return camKq('err', `Mã ${t} không khớp cổ đông nào trong danh sách.`);
    const o = nqTT(x), ai = `${o.stt}. ${o.ten}`, r = x.row, v = x.v;
    if (o.kq !== 'CHUA') return camKq('warn', `${ai} ĐÃ check-in trước đó`, [o.ht, o.nhan && '→ ' + o.nhan, o.luc, o.boi].filter(Boolean).join(' · '), r);
    if (x.khoa) return camKq('err', 'Phần Tham dự đã chốt, không ghi thêm check-in.');
    if (!camGhiNgay()) { const k = await camMo(r); return k ? camKq('warn', ai, 'CHƯA mở phiếu: ' + k) : camKq('ok', ai, `${o.cp} CP. Xem phiếu check-in, bấm Lưu để ghi`); }
    camKq('cho', ai, `${o.cp} CP · đang ghi…`);
    const W = [[SH.CI, `E${r}`, [[1]]], [SH.CI, `N${r}:O${r}`, [[nowSerial(), S.user.trim() + ' (camera)']]]];
    if (String(v[6]) !== '') W.push([SH.CI, `G${r}`, [['']]]);
    if (v.slice(8, 11).some(y => String(y) !== '')) W.push([SH.CI, `I${r}:K${r}`, [['', '', '']]]);
    if (String(v[12]) !== '') W.push([SH.CI, `M${r}`, [['']]]);
    await write(W, [SH.CI, `A${r}:P${r}`, m => { if (norm(m[0][1]) !== o.ma || camNhap(m[0]) !== camNhap(v)) return CAM_DOI; gui = true; return ''; }]);
    const s = (await read({ v: [SH.CI, `A${r}:P${r}`] })).v[0], kt = String(s[15] || ''), xau = /^(LỖI|CẢNH)/.test(kt);
    if (norm(s[1]) !== o.ma || num(s[4]) !== 1 || [6, 8, 9, 10, 12].some(k => String(s[k]) !== '')) return camKq('warn', ai, 'Dòng này vừa được sửa ở nơi khác. Bấm nút dưới để xem lại', r);
    CAM.n++; camKq(xau ? 'warn' : 'ok', ai, `${o.cp} CP · Trực tiếp · đã check-in${xau ? ' · ' + kt : '. Mời người tiếp theo'}`, r);
    if (!(P.data || []).some(z => z.row === r)) await P.load().catch(z => console.warn('camNhan', z));      // người ở dòng vừa mở rộng: phải có trong danh sách mới in được
    if ($('ciInA') && $('ciInA').checked && !kt.startsWith('LỖI')) P.inPhieu(r, null, true);
    onSheetChanged();                                    // tải lại danh sách sau 0,6 giây, gộp chung với tin báo của Excel nên chỉ đọc một lần
  } catch (e) {
    if (e.message === CAM_DOI && !lai) return camNhan(t, true);        // nơi khác vừa ghi đúng dòng này: đọc lại rồi báo đúng tình trạng
    console.warn('camNhan', e); camKq('err', `Lỗi: ${e.message}`, gui ? 'Chưa chắc đã ghi. Lấy thư ra 3 giây rồi đưa vào lại để kiểm tra.' : 'Chưa ghi gì. Lấy thư ra 3 giây rồi đưa vào lại.');
  }
}
// mở phiếu check-in của dòng row. Trả lý do khi không mở; không bao giờ thay phiếu của người khác đang gõ dở
async function camMo(row) {
  const P = PAGES.checkin, roi = 'đã rời màn Check-in.', mo = () => !$('ciCard').hidden && P.cur; if (!$('ciCard')) return roi;
  if (mo() && P.cur.row === row) return '';                                              // phiếu của chính người này đang mở: giữ nguyên phần đang gõ
  try { await P.load(); } catch (e) { if (!$('ciCard')) return roi; throw e; }
  if (!$('ciCard')) return roi;
  if (mo()) return P.cur.row === row ? '' : 'đang mở phiếu của người khác. Lưu hoặc đóng phiếu đó trước.';
  P.pick(row); return '';
}
// ---------- hiển thị ----------
function camBip(k) {                         // ok: một tiếng cao · warn: hai tiếng · err: một tiếng trầm dài. Sóng vuông, to: hội trường ồn, loa laptop nhỏ
  try { const a = CAM.am, t0 = a.currentTime; (k === 'ok' ? [[880, 0, .18]] : k === 'warn' ? [[620, 0, .14], [620, .24, .14]] : [[330, 0, .6]]).forEach(([f, t, d]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.45, t0 + t); g.gain.setValueAtTime(.45, t0 + t + d - .02); g.gain.linearRampToValueAtTime(0, t0 + t + d); o.connect(g).connect(a.destination); o.start(t0 + t); o.stop(t0 + t + d); }); } catch (e) { }
}
function camKq(k, t, phu, row, im) {
  if (k !== 'cho' && !im) camBip(k); if (row) CAM.cuoi = { ma: CAM.ma, a: [k, t, phu, row] }; const e = $('camKq');
  if (!e || !CAM.s) { if (k !== 'cho') msg('Quét camera: ' + t + (phu ? ' – ' + phu : ''), k); return; }      // đã tắt camera hoặc rời màn khi lượt cuối chưa xong
  e.className = 'camkq ' + k; e.innerHTML = `<b>${esc(t)}</b>${phu ? `<div>${esc(phu)}</div>` : ''}${row ? '<button class="btn auto mini" data-sua>Đến theo ủy quyền? Bấm để sửa</button>' : ''}`;
  if (row) e.querySelector('[data-sua]').onclick = async () => { try { const l = await camMo(row); if (l) msg('Chưa mở được: ' + l, 'warn'); else $('ciCard').scrollIntoView({ block: 'center' }); } catch (x) { fail(x); } };
}
function camTT(t, c) { const e = $('camTT'); if (e && e.textContent !== t) { e.textContent = t; e.className = 'chip auto ' + (c || 'gray'); } }
function camVe() {
  const h = $('camBox'); if (!h) return;
  if (!WIN) {
    h.innerHTML = '<button class="btn blue auto" id="camB">📷 Quét bằng camera máy này</button>';
    $('camB').onclick = () => { if (BR.dlg) return msg('Cửa sổ lớn đang mở: bấm "Quét bằng camera máy này" ở màn Check-in trong cửa sổ đó.', 'info'); const mo = brCanOpen(); brOpenWin('checkin'); if (mo) msg('Camera chỉ dùng được ở cửa sổ lớn. Cửa sổ đang mở, bấm "Quét bằng camera máy này" ở đó.', 'info'); };
    return;
  }
  const on = !!CAM.s;
  h.innerHTML = `<div class="card cambox"><div class="row"><button class="btn ${on ? 'danger' : 'blue'} auto" id="camB">${on ? 'Tắt camera' : '📷 Quét bằng camera máy này'}</button><span id="camTT" class="chip gray auto"></span><select id="camSel" class="auto" hidden></select>
      <label class="auto small" title="Bỏ tích: quét xong chỉ mở phiếu check-in để xem, bấm Lưu mới ghi"><input type="checkbox" id="camG" ${camGhiNgay() ? 'checked' : ''}> Ghi check-in Trực tiếp ngay khi quét</label></div>
    <div class="camrow" ${on ? '' : 'hidden'}><video id="camV" muted playsinline></video><div id="camKq" class="camkq">Đưa mã QR trên thư mời vào trước camera, cách 10–25 cm, từng thư một</div></div></div>`;
  $('camB').onclick = () => CAM.s ? camTat() : camBat();
  $('camG').onchange = () => lsSet('dhd_cam_ghi', $('camG').checked ? '1' : '0');
}
