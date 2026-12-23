/* Kiểm tra bản mới trên GitHub mỗi lần khung add-in mở (v1.29). Có bản mới thì bắt cập nhật; mất mạng thì bỏ qua.
   core.js chờ pbKiemTra() xong rồi mới mở màn đầu: tải lại khung giữa lúc add-in đang ghi sheet sẽ để lại sheet dở dang. */
'use strict';

// > 0 nếu a mới hơn b
function pbSo(a, b) {
  const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; }
  return 0;
}
// Tải một trang có giới hạn thời gian, trả về số phiên bản ghi trong đó ('' nếu không phải trang add-in)
async function pbDoc(url, cache, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try {
    const r = await fetch(url, { cache, signal: c.signal });
    const m = r.ok && /core\.js\?v=(\d+(?:\.\d+)+)"/.exec(await r.text());
    return m ? m[1] : '';
  } finally { clearTimeout(t); }
}
// Số phiên bản lấy ngay từ taskpane.html trên mạng nên không phải giữ thêm file nào
const pbTrenMang = () => pbDoc(location.origin + location.pathname + '?kt=' + Date.now(), 'no-store', 4000);
const pbDaThu = v => { try { return sessionStorage.getItem('dhd_capnhat') === v; } catch (e) { return false; } };
const pbDanhDau = v => { try { if (v) sessionStorage.setItem('dhd_capnhat', v); else sessionStorage.removeItem('dhd_capnhat'); } catch (e) { } };
function pbTaiLai() { location.reload(); }
// Thay bản Excel đang giữ trong bộ nhớ đệm; chỉ tải lại khung khi đã nhận đúng bản mới, nếu không khung có thể mất hẳn
async function pbCapNhat(v) {
  let co = '';
  try { co = await pbDoc(location.href.split('#')[0], 'reload', 10000); } catch (e) { console.warn('Chưa tải được bản mới', e); }
  if (!co || pbSo(co, v) < 0) return false;
  pbDanhDau(v); pbTaiLai();
  return true;
}
// Che khung tới khi cập nhật xong hoặc người dùng chọn dùng tạm (chỉ có sau khi đã thử mà không được)
function pbChan(v) {
  return new Promise(xong => {
    const o = h(`<div id="pbChan" role="alertdialog" aria-modal="true" style="position:fixed;inset:0;z-index:99999;background:rgba(15,32,60,.72);display:flex;align-items:center;justify-content:center;padding:16px">
      <div style="background:#fff;border-radius:12px;max-width:360px;width:100%;padding:18px;box-shadow:0 10px 40px rgba(0,0,0,.35)">
        <div style="font-weight:700;font-size:1.1em;margin-bottom:8px">Có bản add-in mới</div>
        <div>Đang dùng <b>${esc(APP_VER)}</b>, bản mới là <b>${esc(v)}</b>.</div>
        <div id="pbLy" class="small muted" style="margin:8px 0 14px">Cần cập nhật trước khi dùng tiếp. Mất vài giây, dữ liệu trong file Excel không đổi.</div>
        <button id="pbOk" class="btn blue">Cập nhật ngay</button>
        <button id="pbBo" class="btn" style="margin-top:8px" hidden>Dùng tạm bản đang có</button>
      </div></div>`);
    const nen = [...document.body.children]; nen.forEach(e => { e.inert = true; });   // chặn cả bàn phím và máy quét
    const mo = () => { nen.forEach(e => { e.inert = false; }); o.remove(); xong(v); };
    document.body.appendChild(o);
    const loiThoat = ly => { $('pbLy').textContent = ly; $('pbOk').textContent = 'Thử lại'; $('pbOk').disabled = false; $('pbBo').hidden = false; $('pbBo').style.display = ''; };
    $('pbBo').style.display = 'none';
    $('pbBo').onclick = mo;
    $('pbOk').onclick = async () => {
      $('pbOk').disabled = true; $('pbOk').textContent = 'Đang cập nhật…';
      if (!await pbCapNhat(v)) loiThoat('Chưa tải được bản mới, mạng có thể đang chập chờn. Thử lại, hoặc dùng tạm bản đang có.');
    };
    if (pbDaThu(v)) loiThoat('Vừa cập nhật nhưng máy vẫn nhận bản cũ, có thể GitHub chưa phát xong. Đợi một phút rồi thử lại.');
    $('pbOk').focus();
  });
}
async function pbKiemTra() {
  let v = '';
  try { v = await pbTrenMang(); } catch (e) { console.warn('Không kiểm tra được bản mới', e); }
  if (v && pbSo(v, APP_VER) > 0) return pbChan(v);
  if (v) pbDanhDau('');
  return '';
}
