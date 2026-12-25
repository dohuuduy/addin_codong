/* "Cửa sổ lớn" – giao diện dạng phần mềm mở bằng Office Dialog.
   Hộp thoại không gọi trực tiếp được Excel, nên mọi lệnh Excel.run trong cửa sổ lớn được ghi lại
   và gửi sang taskpane thực thi (taskpane = cầu nối). Taskpane phải đang mở khi dùng cửa sổ lớn. */
'use strict';
const WIN = new URLSearchParams(location.search).get('mode') === 'win';
const BR = { dlg: null, seq: 0, wait: {}, chunks: {}, settings: {}, url: '', sess: {} };
const BR_CHUNK = 30000;
const BR_KEYS = ['dhd_ky', 'dhd_khoa', 'dhd_phan', 'dhd_luutru', 'dhd_banluu', 'dhd_tpl', 'dhd_ptpl', 'dhd_thumoi', 'Office.AutoShowTaskpaneWithDocument'];

// Kiểm tra bộ API. Trong cửa sổ lớn, Office luôn trả lời "không có ExcelApi" dù Excel có đủ → hỏi taskpane (BR.api)
const BR_API = ['1.6', '1.9', '1.13', '1.14'];
function apiOk(set, ver) { if (WIN && set === 'ExcelApi') return !BR.api || BR.api[ver] !== false; try { return Office.context.requirements.isSetSupported(set, ver); } catch (e) { return true; } }

// ---------- gửi/nhận có chia nhỏ (thông điệp lớn bị giới hạn) ----------
function brSend(send, obj) {
  const s = JSON.stringify(obj);
  if (s.length <= BR_CHUNK) return send(s);
  const id = 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), n = Math.ceil(s.length / BR_CHUNK);
  for (let i = 0; i < n; i++) send(JSON.stringify({ __ck: id, i, n, d: s.slice(i * BR_CHUNK, (i + 1) * BR_CHUNK) }));
}
function brRecv(raw, cb) {
  let o; try { o = JSON.parse(raw); } catch (e) { return; }
  if (o && o.__ck) {
    const a = BR.chunks[o.__ck] = BR.chunks[o.__ck] || { n: o.n, got: 0, d: [] };
    if (a.d[o.i] == null) { a.d[o.i] = o.d; a.got++; }
    if (a.got < a.n) return;
    delete BR.chunks[o.__ck]; o = JSON.parse(a.d.join(''));
  }
  cb(o);
}

// =====================================================================
// PHÍA CỬA SỔ LỚN
// =====================================================================
function brCall(req) {
  return new Promise((res, rej) => {
    const rid = 'r' + (++BR.seq); BR.wait[rid] = { res, rej };
    brSend(s => Office.context.ui.messageParent(s), Object.assign({ rid }, req));
  });
}
function brFromParent(o) {
  if (o.ev === 'changed') { if (typeof onSheetChanged === 'function') onSheetChanged(); return; }
  const w = BR.wait[o.rid]; if (!w) return; delete BR.wait[o.rid];
  if (o.ok) w.res(o.res); else { const e = new Error(o.err && o.err.message || 'Lỗi'); if (o.err) e.code = o.err.code; w.rej(e); }
}
async function brPull() { const r = await brCall({ op: 'state' }); BR.settings = r.settings || {}; BR.url = r.url || ''; BR.api = r.api || null; }
// Chỉ lấy lại trạng thái kỳ / khóa (nhẹ, không kèm mẫu Word): khung bên có thể vừa chốt hoặc mở. Gọi trước mọi lệnh khóa, mở, ghi
const BR_KHOA = ['dhd_ky', 'dhd_khoa', 'dhd_phan', 'dhd_luutru', 'dhd_banluu', 'dhd_dangchot'];
async function brKhoa() { if (!WIN) return; const r = await brCall({ op: 'state', keys: BR_KHOA }), st = r.settings || {}; BR_KHOA.forEach(k => { if (st[k] == null) delete BR.settings[k]; else BR.settings[k] = st[k]; }); BR.xoa = r.xoa || null; }

// ----- Excel.run từ xa: ghi lại thao tác bằng Proxy, gửi khi ctx.sync() -----
const BR_REF = new WeakMap();   // proxy → hàm lấy id
function brEnc(v) {
  if (v && (typeof v === 'object' || typeof v === 'function')) {
    if (BR_REF.has(v)) return { __ref: BR_REF.get(v)() };
    if (Array.isArray(v)) return v.map(brEnc);
    const o = {}; for (const k in v) o[k] = brEnc(v[k]); return o;
  }
  return v;
}
function brRef(st, id) {
  const p = new Proxy(function () { }, {
    get(_, k) {
      if (typeof k === 'symbol' || k === 'then' || k === 'toJSON') return undefined;
      const d = st.data[id];
      if (d && Object.prototype.hasOwnProperty.call(d, k)) return d[k];
      if (k === 'load') return (...a) => { st.ops.push({ t: 'load', on: id, a: brEnc(a) }); return p; };
      return brMember(st, id, k);
    },
    set(_, k, v) { st.ops.push({ t: 'set', on: id, k, v: brEnc(v) }); return true; }
  });
  BR_REF.set(p, () => id); return p;
}
function brMember(st, on, k) {
  const key = on + '.' + k; st.mem = st.mem || {};
  if (st.mem[key]) return st.mem[key];             // cùng thuộc tính của cùng đối tượng → cùng một tham chiếu
  let mid = null;
  const mat = () => { if (!mid) { mid = 'o' + (++st.n); st.ops.push({ t: 'get', id: mid, on, k }); } return mid; };
  const p = new Proxy(function () { }, {
    apply(_, __, args) { const id = 'o' + (++st.n); st.ops.push({ t: 'call', id, on, m: k, a: brEnc(args) }); return brRef(st, id); },
    get(_, k2) { if (typeof k2 === 'symbol' || k2 === 'then' || k2 === 'toJSON') return undefined; return brRef(st, mat())[k2]; },
    set(_, k2, v) { brRef(st, mat())[k2] = v; return true; }
  });
  BR_REF.set(p, mat); st.mem[key] = p; return p;
}
async function brSync(st) {
  const ops = st.ops; st.ops = []; st.used = true;
  const r = await brCall({ op: 'sync', sid: st.sid, ops });
  for (const id in r) st.data[id] = Object.assign(st.data[id] || {}, r[id]);
}
async function brRun(a, b) {
  const fn = typeof a === 'function' ? a : b;
  const st = { sid: 's' + (++BR.seq) + Math.random().toString(36).slice(2, 5), ops: [], n: 0, data: {}, used: false };
  const ctx = { workbook: brRef(st, 'wb'), sync: () => brSync(st), trackedObjects: { add() { }, remove() { } } };
  try {
    const out = await fn(ctx);
    if (st.ops.length) await brSync(st);          // Excel.run tự sync phần còn lại khi kết thúc
    return out;
  } finally { if (st.used) brCall({ op: 'end', sid: st.sid }).catch(() => { }); }
}

async function brInitWin() {
  document.body.classList.add('win');
  await new Promise(res => Office.context.ui.addHandlerAsync(Office.EventType.DialogParentMessageReceived, e => brRecv(e.message, brFromParent), () => res()));
  window.Excel = window.Excel || {};
  Excel.ClearApplyTo = Excel.ClearApplyTo || { all: 'All', formats: 'Formats', contents: 'Contents' };
  Excel.run = brRun;
  await brPull();
}
function brCloseWin() { brCall({ op: 'close' }).catch(() => { }); }

// =====================================================================
// PHÍA TASKPANE (cầu nối)
// =====================================================================
function brCanOpen() { return !WIN && apiOk('DialogApi', '1.2'); }
function brOpenWin(pageId) {
  if (BR.dlg) { msg('Cửa sổ lớn đang mở.', 'info'); return; }
  if (!brCanOpen()) return msg('Excel này chưa hỗ trợ cửa sổ lớn (cần Microsoft 365 / Excel 2021 trở lên).', 'err');
  const url = location.origin + location.pathname + '?mode=win&p=' + encodeURIComponent(pageId || S.page || 'home') + '&t=' + Date.now();
  Office.context.ui.displayDialogAsync(url, { height: 92, width: 92, displayInIframe: false }, r => {
    if (r.status !== Office.AsyncResultStatus.Succeeded) return msg('Không mở được cửa sổ lớn: ' + (r.error && r.error.message), 'err');
    BR.dlg = r.value;
    BR.dlg.addEventHandler(Office.EventType.DialogMessageReceived, e => brRecv(e.message, brFromChild));
    BR.dlg.addEventHandler(Office.EventType.DialogEventReceived, () => brWinClosed());
    brBanner();
  });
}
function brWinClosed() {
  BR.dlg = null;
  for (const sid in BR.sess) brPush(BR.sess[sid], { end: true });
  brBanner(); refresh(true);
}
function brBanner() {
  const b = $('winBanner'); if (!b) return;
  b.hidden = !BR.dlg;
  b.innerHTML = BR.dlg ? '🖥 <b>Cửa sổ lớn đang mở.</b> Giữ taskpane này mở – nó là cầu nối dữ liệu. <a id="winClose">Đóng cửa sổ lớn</a>' : '';
  if (BR.dlg) $('winClose').onclick = () => { try { BR.dlg.close(); } catch (e) { } brWinClosed(); };
}
function brToChild(obj) { if (BR.dlg) brSend(s => BR.dlg.messageChild(s), obj); }
function brNotifyChanged() { if (BR.dlg) brToChild({ ev: 'changed' }); }

// Phiên Excel.run phía taskpane: giữ đối tượng thật giữa các lần sync của cùng một lệnh
function brPush(s, job) { if (s.wake) { const w = s.wake; s.wake = null; w(job); } else s.q.push(job); }
function brSession(sid) {
  if (BR.sess[sid]) return BR.sess[sid];
  const s = BR.sess[sid] = { q: [], wake: null };
  Excel.run(async ctx => {
    const objs = { wb: ctx.workbook };
    const dec = v => v && typeof v === 'object' ? (v.__ref ? objs[v.__ref] : Array.isArray(v) ? v.map(dec) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v;
    for (; ;) {
      const job = await new Promise(r => { if (s.q.length) r(s.q.shift()); else s.wake = r; });
      if (job.end) break;
      const loads = [], results = [], rong = [];
      try {
        for (const op of job.ops) {
          if (op.t === 'get') objs[op.id] = objs[op.on][op.k];
          else if (op.t === 'set') objs[op.on][op.k] = dec(op.v);
          else if (op.t === 'call') {
            const res = objs[op.on][op.m](...dec(op.a)); objs[op.id] = res;
            if (/OrNullObject$/.test(op.m)) rong.push(op.id);      // Excel cho biết isNullObject dù chưa load: cửa sổ lớn cũng phải thế, nếu không sẽ coi mọi sheet là không có
            if (res && typeof res === 'object' && typeof res.load !== 'function' && 'value' in res) results.push(op.id);
          } else if (op.t === 'load') {
            const a = dec(op.a); objs[op.on].load(...a);
            const pr = typeof a[0] === 'string' ? a[0].split(',').map(x => x.trim()).filter(Boolean) : (a[0] && typeof a[0] === 'object' ? Object.keys(a[0]) : []);
            loads.push([op.on, pr]);
          }
        }
        await ctx.sync();
        const data = {};
        for (const [id, pr] of loads) {
          const o = objs[id], d = data[id] = data[id] || {};
          // tập hợp (VD worksheets.load('items/name')) → trả mảng items với các thuộc tính đã nạp
          const it = pr.filter(p => p === 'items' || p.startsWith('items/')).map(p => p.slice(6));
          if (it.length) { try { d.items = o.items.map(x => { const y = {}; it.forEach(p => { try { if (p) y[p] = x[p]; else Object.assign(y, x.toJSON()); } catch (e) { } }); return y; }); } catch (e) { } }
          if (pr.length) pr.filter(p => !p.startsWith('items')).forEach(p => { try { d[p] = o[p]; } catch (e) { } });
          else { try { Object.assign(d, o.toJSON()); } catch (e) { } }
          try { d.isNullObject = o.isNullObject; } catch (e) { }
        }
        for (const id of rong) { try { data[id] = Object.assign(data[id] || {}, { isNullObject: objs[id].isNullObject }); } catch (e) { } }
        for (const id of results) { try { data[id] = { value: objs[id].value }; } catch (e) { } }
        job.reply({ ok: true, res: data });
      } catch (e) { job.reply({ ok: false, err: { message: e.message, code: e.code } }); }
    }
  }).catch(e => console.warn('bridge session', e)).finally(() => { delete BR.sess[sid]; });
  return s;
}
async function brFromChild(o) {
  const reply = r => brToChild(Object.assign({ rid: o.rid }, r));
  try {
    if (o.op === 'state') {
      const st = {}; (o.keys || BR_KEYS).forEach(k => { const v = sget(k); if (v != null) st[k] = v; });
      return reply({ ok: true, res: { settings: st, url: docUrl(), xoa: XD_KHOA.s, api: Object.fromEntries(BR_API.map(v => [v, apiOk('ExcelApi', v)])) } });
    }
    if (o.op === 'sset') { await sset(o.obj); return reply({ ok: true }); }
    if (o.op === 'sync') return brPush(brSession(o.sid), { ops: o.ops, reply });
    if (o.op === 'end') { if (BR.sess[o.sid]) brPush(BR.sess[o.sid], { end: true }); return reply({ ok: true }); }
    if (o.op === 'download') {
      const u = Uint8Array.from(atob(o.b64), c => c.charCodeAt(0));
      saveBlob(new Blob([u], { type: o.type || 'application/octet-stream' }), o.name); return reply({ ok: true });
    }
    if (o.op === 'fn' && ['taiBanSao', 'scanUnlocked', 'nqTatKy', 'xdXoa', 'datPhan', 'logNK', 'nkTinhTrang'].includes(o.name)) {
      return reply({ ok: true, res: await window[o.name](...(o.args || [])) });      // tên người thao tác đi kèm trong args: đổi tạm S.user thì việc chạy chồng nhau sẽ ghi nhầm tên
    }
    if (o.op === 'close') { try { BR.dlg.close(); } catch (e) { } brWinClosed(); return; }
    reply({ ok: false, err: { message: 'Lệnh không hỗ trợ: ' + o.op } });
  } catch (e) { reply({ ok: false, err: { message: e.message, code: e.code } }); }
}
