/* Mã hóa + gửi tin qua trạm Google – dùng chung cho add-in và trang quét trên điện thoại.
   Khóa chỉ nằm trong mã QR kết nối (phần sau dấu # của địa chỉ, không gửi lên máy chủ nào). */
'use strict';
const QM = {
  b64: u => { let s = ''; for (let i = 0; i < u.length; i += 4096) s += String.fromCharCode.apply(null, u.subarray(i, i + 4096)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },          // ghép từng đoạn: tin dài (danh sách) không làm tràn bộ nhớ gọi hàm
  un: s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)),
  rand: n => QM.b64(crypto.getRandomValues(new Uint8Array(n))),
  // mã máy 4 số: điện thoại và add-in cùng tính từ thẻ máy (thẻ là bí mật, chỉ hiện 4 số này để đối chiếu)
  async so(t) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dhd-may:' + t))); return String((h[0] << 16 | h[1] << 8 | h[2]) % 10000).padStart(4, '0'); },
  url: id => `https://script.google.com/macros/s/${id}/exec`,
  // lấy mã triển khai từ địa chỉ trạm; chỉ nhận địa chỉ script.google.com
  id: s => { const m = /^https:\/\/script\.google\.com\/(?:a\/(?:macros\/)?[\w.-]+\/)?(?:macros\/)?s\/([\w-]{20,120})\/exec\/?$/.exec(String(s).trim()); return m ? m[1] : ''; },
  async phong(k) { return QM.b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('dhd-phong:' + k)))).slice(0, 32); },
  key: k => crypto.subtle.importKey('raw', QM.un(k), 'AES-GCM', false, ['encrypt', 'decrypt']),
  async ma(key, o) { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(o)))), u = new Uint8Array(12 + c.length); u.set(iv); u.set(c, 12); return QM.b64(u); },
  async giai(key, s) { const u = QM.un(s); return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: u.slice(0, 12) }, key, u.slice(12)))); },
  async goi(id, o) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 20000);
    try { const r = await fetch(QM.url(id), { method: 'POST', body: JSON.stringify(o), signal: ac.signal }); if (!r.ok) throw new Error('Trạm báo lỗi ' + r.status); return await r.json(); }
    finally { clearTimeout(t); }
  }
};
