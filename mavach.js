/* Mã QR và mã vạch Code128 cho thư mời / phiếu – tự tạo trong add-in, không cần Internet.
   Nội dung mã chỉ dùng chữ không dấu để máy quét đọc đúng dù bộ gõ tiếng Việt đang bật:
   HD-0012 (phiếu HĐQT) · BK-0012 (phiếu BKS) · BQ-0012 (phiếu biểu quyết) · CD-<mã cổ đông> (thư mời) */
'use strict';

// Đọc chuỗi máy quét gõ vào ô tìm → {loai:'hdqt'|'bks'|'bq'|'cd', n, ma}; không phải mã thì trả null
function mvScan(v) {
  const m = /^(hd|bk|bq|cd)-(\S+)$/.exec(norm(v)); if (!m) return null;
  const loai = { hd: 'hdqt', bk: 'bks', bq: 'bq', cd: 'cd' }[m[1]];
  if (loai === 'cd') return { loai, ma: m[2] };
  return /^\d+$/.test(m[2]) ? { loai, n: +m[2], ma: m[2] } : null;
}

// ---------- QR: chế độ byte, mức sửa lỗi M, phiên bản 1–9 (tối đa 180 ký tự) ----------
// [byte dữ liệu/khối, byte sửa lỗi/khối, số khối, tâm các ô canh, số khối cuối dài hơn 1 byte]
const QR_V = [null, [16, 10, 1, [], 0], [28, 16, 1, [6, 18], 0], [44, 26, 1, [6, 22], 0], [32, 18, 2, [6, 26], 0], [43, 24, 2, [6, 30], 0],
  [27, 16, 4, [6, 34], 0], [31, 18, 4, [6, 22, 38], 0], [38, 22, 4, [6, 24, 42], 2], [36, 22, 5, [6, 26, 46], 2]];
const QR_EXP = [], QR_LOG = [];
for (let i = 0, x = 1; i < 255; i++) { QR_EXP[i] = x; QR_LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
const qrMul = (a, b) => a && b ? QR_EXP[(QR_LOG[a] + QR_LOG[b]) % 255] : 0;
function qrEcc(data, n) {
  let g = [1];
  for (let i = 0; i < n; i++) { const t = new Array(g.length + 1).fill(0); g.forEach((c, j) => { t[j] ^= c; t[j + 1] ^= qrMul(c, QR_EXP[i]); }); g = t; }
  const r = data.concat(new Array(n).fill(0));
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= qrMul(c, f); }); }
  return r.slice(data.length);
}
function qrMatrix(text) {
  const B = [...text].map(c => c.charCodeAt(0));
  const sz = x => QR_V[x][0] * QR_V[x][2] + QR_V[x][4];
  let v = 1; while (v <= 9 && B.length > sz(v) - 2) v++;
  if (v > 9) throw new Error('Nội dung mã QR quá dài: ' + text);
  const [nd, ne, nb, al, dai] = QR_V[v], tot = sz(v), N = 17 + 4 * v;
  // dữ liệu: 0100 + độ dài 8 bit + nội dung + 0000, đệm EC/11
  const bits = []; const put = (x, k) => { for (let i = k - 1; i >= 0; i--) bits.push(x >> i & 1); };
  put(4, 4); put(B.length, 8); B.forEach(b => put(b, 8)); put(0, 4);
  const D = []; for (let i = 0; i < bits.length; i += 8) D.push(parseInt(bits.slice(i, i + 8).join('').padEnd(8, '0'), 2));
  for (let i = 0; D.length < tot; i++) D.push(i % 2 ? 0x11 : 0xEC);
  let vt = 0; const bl = Array.from({ length: nb }, (_, i) => { const n = nd + (i >= nb - dai ? 1 : 0); vt += n; return D.slice(vt - n, vt); }), ec = bl.map(b => qrEcc(b, ne)), all = [];
  for (let i = 0; i <= nd; i++) bl.forEach(b => { if (i < b.length) all.push(b[i]); });
  for (let i = 0; i < ne; i++) ec.forEach(b => all.push(b[i]));
  // khung cố định
  const M = Array.from({ length: N }, () => new Array(N).fill(0)), F = Array.from({ length: N }, () => new Array(N).fill(false));
  const set = (r, c, x) => { if (r >= 0 && c >= 0 && r < N && c < N) { M[r][c] = x ? 1 : 0; F[r][c] = true; } };
  for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [3, N - 4], [N - 4, 3]].forEach(([r, c]) => { for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const d = Math.max(Math.abs(i), Math.abs(j)); set(r + i, c + j, d !== 2 && d !== 4); } });
  const e6 = N - 7;
  al.forEach(r => al.forEach(c => { if ((r === 6 && c === 6) || (r === 6 && c === e6) || (r === e6 && c === 6)) return; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); }));
  if (v >= 7) {                                        // thông tin phiên bản
    let r = v; for (let i = 0; i < 12; i++) r = r << 1 ^ (r >> 11) * 0x1f25; const b = v << 12 | r;
    for (let i = 0; i < 18; i++) { const x = N - 11 + i % 3, y = Math.floor(i / 3), t = b >> i & 1; set(y, x, t); set(x, y, t); }
  }
  const fmt = (Q, mask) => {                           // thông tin định dạng: mức M (00) + mặt nạ
    let d = mask, r = d; for (let i = 0; i < 10; i++) r = r << 1 ^ (r >> 9) * 0x537;
    const f = (d << 10 | r) ^ 0x5412, b = i => f >> i & 1, w = (y, x, k) => { Q[y][x] = b(k); F[y][x] = true; };
    for (let i = 0; i <= 5; i++) w(i, 8, i); w(7, 8, 6); w(8, 8, 7); w(8, 7, 8); for (let i = 9; i < 15; i++) w(8, 14 - i, i);
    for (let i = 0; i < 8; i++) w(8, N - 1 - i, i); for (let i = 8; i < 15; i++) w(N - 15 + i, 8, i);
    Q[N - 8][8] = 1; F[N - 8][8] = true;
  };
  fmt(M, 0);
  let k = 0;
  for (let right = N - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let q = 0; q < N; q++) for (let j = 0; j < 2; j++) {
      const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - q : q;
      if (!F[y][x]) { M[y][x] = k < all.length * 8 ? all[k >> 3] >> (7 - (k & 7)) & 1 : 0; k++; }
    }
  }
  const MK = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2,
    (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2];
  let best = null, bs = Infinity;
  MK.forEach((fn, m) => {
    const Q = M.map((row, r) => row.map((x, c) => F[r][c] ? x : x ^ (fn(r, c) === 0 ? 1 : 0))); fmt(Q, m);
    let s = 0, dark = 0; const T = Q[0].map((_, c) => Q.map(r => r[c]));
    [Q, T].forEach(X => X.forEach(r => {
      const t = r.join(''); (t.match(/0{5,}|1{5,}/g) || []).forEach(g => { s += g.length - 2; });
      for (let i = 0; i + 11 <= N; i++) { const u = t.substr(i, 11); if (u === '10111010000' || u === '00001011101') s += 40; }
    }));
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { dark += Q[r][c]; if (r && c && Q[r][c] === Q[r - 1][c] && Q[r][c] === Q[r][c - 1] && Q[r][c] === Q[r - 1][c - 1]) s += 3; }
    s += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    if (s < bs) { bs = s; best = Q; }
  });
  return best;
}

// ---------- Code128 (bộ B, dãy số dài chuyển sang bộ C cho ngắn) ----------
const C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 ' +
  '212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 ' +
  '314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 ' +
  '214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
function code128(text) {                               // → chuỗi độ rộng vạch/khoảng xen kẽ
  const m = /^(.*?)((?:\d\d){3,})$/.exec(text), b = m ? m[1] : text, c = m ? m[2] : '';
  const S = b || !c ? [104, ...[...b].map(x => x.charCodeAt(0) - 32)] : [105];
  if (c) { if (S[0] === 104) S.push(99); c.match(/\d\d/g).forEach(x => S.push(+x)); }
  S.push(S.reduce((s, x, i) => s + x * (i || 1), 0) % 103, 106);
  return S.map(x => C128[x]).join('');
}

// Ảnh PNG đen trắng (đã có viền trắng quanh mã) → {b64, ty} (ty = rộng / cao)
const MV_CACHE = new Map();
function mvAnh(kieu, text) {
  text = String(text).replace(/[^\x20-\x7e]/g, ''); const key = kieu + text;
  if (MV_CACHE.has(key)) return MV_CACHE.get(key);
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  const nen = (w, h) => { cv.width = w; cv.height = h; g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; };
  if (kieu === 'qr') {
    const M = qrMatrix(text), p = 8, q = 4, n = (M.length + 2 * q) * p; nen(n, n);
    M.forEach((r, i) => r.forEach((x, j) => { if (x) g.fillRect((j + q) * p, (i + q) * p, p, p); }));
  } else {
    const w = [...code128(text)].map(Number), p = 4, q = 10, n = (w.reduce((s, x) => s + x, 0) + 2 * q) * p; nen(n, Math.round(n / 4));
    let x = q * p; w.forEach((d, i) => { if (i % 2 === 0) g.fillRect(x, 0, d * p, cv.height); x += d * p; });
  }
  const o = { b64: cv.toDataURL('image/png').split(',')[1], ty: cv.width / cv.height };
  if (MV_CACHE.size > 3000) MV_CACHE.clear();
  MV_CACHE.set(key, o); return o;
}

// ---------- chèn ảnh mã vào Word: thẻ ⟦qr:…⟧ / ⟦vach:…⟧ trong văn bản đã trộn → ảnh ----------
const MV_TAG = (kieu, ma) => `⟦${kieu}:${ma}⟧`;
const MV_RX = /⟦(qr|vach):([^⟧]*)⟧/g;
const MV_MM = { qr: [22, 22], vach: [56, 14] };        // cỡ ảnh trong Word (mm)
function mvWord(zip) {
  let id = 9000;
  zip.file(/^word\/(document|header\d*|footer\d*)\.xml$/).forEach(f => {
    const xml = f.asText(); if (!xml.includes('⟦')) return;
    const rp = f.name.replace(/^word\//, 'word/_rels/') + '.rels', rf = zip.file(rp), rel = new Map();
    const out = xml.replace(MV_RX, (_, kieu, ma) => {
      const k = kieu + ma, n = ++id;
      if (!rel.has(k)) { const name = `ma_${n}.png`; zip.file('word/media/' + name, mvAnh(kieu, ma).b64, { base64: true }); rel.set(k, ['rIdMa' + n, name]); }
      const [cx, cy] = MV_MM[kieu].map(x => x * 36000), rid = rel.get(k)[0];
      return '</w:t><w:drawing><wp:inline xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" distT="0" distB="0" distL="0" distR="0">' +
        `<wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Ma ${n}" descr="${ma}"/>` +
        '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
        `<pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="Ma ${n}"/><pic:cNvPicPr/></pic:nvPicPr>` +
        `<pic:blipFill><a:blip xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" r:embed="${rid}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
        `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing><w:t xml:space="preserve">`;
    });
    zip.file(f.name, out);
    const rx = [...rel.values()].map(([r, n]) => `<Relationship Id="${r}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${n}"/>`).join('');
    const r0 = rf ? rf.asText() : '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"></Relationships>';
    zip.file(rp, /<Relationships[^>]*\/>/.test(r0) ? r0.replace(/<Relationships([^>]*)\/>/, `<Relationships$1>${rx}</Relationships>`) : r0.replace('</Relationships>', rx + '</Relationships>'));
    const ct = zip.file('[Content_Types].xml').asText();
    if (!/Extension="png"/i.test(ct)) zip.file('[Content_Types].xml', ct.replace(/(<Types[^>]*>)/, '$1<Default Extension="png" ContentType="image/png"/>'));
  });
  return zip;
}
