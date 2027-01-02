// Máy chủ Logimi: 1 hàm "api" duy nhất. Trình duyệt không chạm trực tiếp Firestore.
//   du_lieu/{loai~id}  : 1 mục (phòng, hóa đơn, khoản chi…) { k, j: JSON nguyên bản, i: thứ tự, v: số phiên bản, x: đã xóa }
//   _he/phien_ban      : { v } tăng 1 mỗi lần lưu. Máy khách chỉ tải mục có v lớn hơn bản đang giữ
//   anh/{id}           : ảnh CCCD, công tơ (chia khúc). hd/{mã hóa đơn}: ảnh hóa đơn gửi Zalo
//   zalo/…: xem zalo.js. tinh.js: chia phần tiền 1 QR hay 2 QR
//   tk/{tên}, phien/{băm}, sai/{băm}: tài khoản, máy đang đăng nhập, số lần sai. tien/{số SePay}: tiền vào. sao_luu/{ngày}: bản sao lưu mỗi ngày, giữ 14 bản
'use strict';
const crypto = require('node:crypto'), zlib = require('node:zlib');
const ff = require('@google-cloud/functions-framework');
const { Firestore, FieldValue } = require('@google-cloud/firestore');

const E = process.env, db = new Firestore({ ignoreUndefinedProperties: true });
const ORIGINS = String(E.ORIGIN || 'https://logimidnvn.github.io').split(',');
const col = c => db.collection(c), refV = () => col('_he').doc('phien_ban');
const bam = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const nay = () => new Date().toISOString(), homNay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const HAN = 180 * 864e5, KHUC = 900000, GIU_BAN = 20, XOA_NHIEU = 40, GIU_ANH = 30 * 864e5;
class Loi extends Error { constructor(ma, tin, http) { super(tin); this.ma = ma; this.http = http || 400; } }
const idOk = (s, n) => typeof s === 'string' && s.length > 0 && s.length <= (n || 120) && !/[\/\s]/.test(s) && !/^\.+$/.test(s) && !/^__.*__$/.test(s);

/* ----- cài đặt: lệnh cài ghi vào _he/cai { ma: băm mã tạo chủ, sepay: khóa SePay }, nên deploy lại không cần khai gì ----- */
let nhoCai = null;
async function cai(moi) { if (!moi && nhoCai && Date.now() - nhoCai.luc < 6e4) return nhoCai.c; const s = await col('_he').doc('cai').get(); nhoCai = { luc: Date.now(), c: s.exists ? s.data() : {} }; return nhoCai.c; }

/* ----- tài khoản: tk/{tên} { vai: chu | quanly, muoi, bam, khoa }. Mật khẩu chỉ lưu bản băm scrypt ----- */
const scrypt = (mk, muoi) => new Promise((r, x) => crypto.scrypt(String(mk).normalize('NFC'), muoi, 32, { N: 16384, r: 8, p: 1 }, (e, k) => e ? x(e) : r(k.toString('hex'))));
const tenOk = t => { t = String(t || '').trim().toLowerCase(); if (!/^[a-z0-9][a-z0-9._-]{1,29}$/.test(t)) throw new Loi('SAI_TEN', 'Tên đăng nhập gồm 2-30 chữ thường không dấu hoặc số'); return t; };
const mkOk = (m, ten) => { m = String(m || ''); if (m.length < 6 || m.length > 200) throw new Loi('SAI_MK', 'Mật khẩu cần từ 6 ký tự'); if (m.toLowerCase() === ten || /^(.)\1+$/.test(m) || /^(123456\d*|password\d*|matkhau\d*)$/i.test(m)) throw new Loi('SAI_MK', 'Mật khẩu này quá dễ đoán'); return m; };
const taoBam = async mk => { const muoi = crypto.randomBytes(16).toString('hex'); return { muoi, bam: await scrypt(mk, muoi), doi: Date.now() }; };
const dungMK = async (t, mk) => { const k = await scrypt(mk, t ? t.muoi : 'x'); return !!t && trung(k, t.bam); };
const nhoPhien = new Map(), HAN_TAM = 12 * 36e5;
async function moPhien(ten, q, req) { const ma = crypto.randomBytes(32).toString('base64url'); await col('phien').doc(bam(ma)).set({ ten, luc: Date.now(), han: Date.now() + (q.nho === false ? HAN_TAM : HAN), may: String(req.headers['user-agent'] || '').slice(0, 200) }); return ma; }
async function dongPhien(loc) { const ds = (await loc.get()).docs; await Promise.all(ds.map(d => { nhoPhien.delete(d.id); return d.ref.delete(); })); return ds.length; }

/* sai 5 lần trên 1 mạng, hoặc 30 lần từ nhiều mạng, thì khóa 15 phút. Máy đang đăng nhập không bị ảnh hưởng */
const KHOA = 15 * 6e4, nhoSai = new Map();
const khoaSai = (ten, req) => { const ip = String(req.headers['x-forwarded-for'] || '').split(',').pop().trim() || '?'; return [[bam(ten + '|' + ip), 5], [bam(ten + '|*'), 30]]; };
async function xemKhoa(ten, req, that) {
  for (const [k, n] of khoaSai(ten, req)) { const s = that ? await col('sai').doc(k).get() : null, x = that ? (s.exists ? s.data() : null) : nhoSai.get(k); if (x && x.n >= n && x.den > Date.now()) throw new Loi('KHOA', 'Sai mật khẩu nhiều lần. Thử lại sau ' + Math.ceil((x.den - Date.now()) / 6e4) + ' phút', 429); }
}
async function ghiSai(ten, req, that) {
  for (const [k] of khoaSai(ten, req)) {
    const moi = x => ({ n: x && x.den > Date.now() ? x.n + 1 : 1, den: Date.now() + KHOA });
    if (that) await db.runTransaction(async t => { const r = col('sai').doc(k), s = await t.get(r); t.set(r, moi(s.exists ? s.data() : null)); }); else { if (nhoSai.size > 5000) nhoSai.clear(); nhoSai.set(k, moi(nhoSai.get(k))); }
  }
}
async function dangNhap(q, req) {
  const ten = String(q.ten || '').trim().toLowerCase(), hop = /^[a-z0-9][a-z0-9._-]{1,29}$/.test(ten), s = hop ? await col('tk').doc(ten).get() : null, t = s && s.exists ? s.data() : null;
  await xemKhoa(ten, req, !!t);
  if (!await dungMK(t, String(q.mk || '').slice(0, 200))) {
    await ghiSai(ten, req, !!t);
    if (!t && (await col('tk').limit(1).get()).empty) throw new Loi('CHUA_CO', 'Hệ thống chưa có tài khoản nào. Hãy mở link tạo tài khoản chủ trước, rồi mới đăng nhập được', 401);
    throw new Loi('SAI_DN', 'Sai tên đăng nhập hoặc mật khẩu', 401);
  }
  if (t.khoa) throw new Loi('BI_KHOA', 'Tài khoản này đang bị khóa', 403);
  await Promise.all(khoaSai(ten, req).map(([k]) => col('sai').doc(k).delete()));
  return { phien: await moPhien(ten, q, req), ten, vai: t.vai };
}
/** mo-dau.json: bản băm của mã tạo chủ đầu tiên, có hạn, chỉ có tác dụng khi hệ thống CHƯA có tài khoản chủ. Không đặt lại được mật khẩu */
const MO_DAU = (() => { try { return process.env.MO_DAU ? JSON.parse(process.env.MO_DAU) : require('./mo-dau.json'); } catch (e) { return []; } })();
/** Mã trong link của lệnh cài, dùng 1 lần: tạo tài khoản chủ, hoặc đặt lại mật khẩu chủ khi quên */
async function taoChu(q, req) {
  const c = await cai(true), m = String(q.ma || ''), hop = /^[a-f0-9]{48}$/.test(m), cu = hop && !!c.ma && trung(bam(m), c.ma), dau = hop && !cu && MO_DAU.some(x => x.han > Date.now() && trung(bam(m), x.bam)); if (!cu && !dau) throw new Loi('SAI_MA', 'Link tạo tài khoản đã dùng hoặc không đúng. Chạy lại lệnh cài để lấy link mới', 403);
  const ten = tenOk(q.ten), b = await taoBam(mkOk(q.mk, ten));
  await db.runTransaction(async t => {
    const rC = col('_he').doc('cai'), [sc, sk, chu] = await Promise.all([t.get(rC), t.get(col('tk').doc(ten)), t.get(col('tk').where('vai', '==', 'chu'))]);
    if (dau && !chu.empty) throw new Loi('SAI_MA', 'Tài khoản chủ đã được tạo rồi. Hãy đăng nhập', 403);
    if (cu && sc.data().ma !== c.ma) throw new Loi('SAI_MA', 'Link tạo tài khoản đã dùng', 403);
    if (!chu.empty && chu.docs[0].id !== ten) throw new Loi('CO_CHU', 'Tài khoản chủ đã có, tên là "' + chu.docs[0].id + '". Nhập đúng tên đó để đặt lại mật khẩu');
    if (chu.empty && sk.exists) throw new Loi('TRUNG', 'Tên này đã có');
    if (dau) t.create(col('_he').doc('chu_dau'), { ten, luc: nay() }); // chốt: 2 người mở link cùng lúc thì chỉ 1 người tạo được
    t.set(col('tk').doc(ten), Object.assign({ vai: 'chu', khoa: false, luc: nay() }, b)); t.set(rC, { ma: '' }, { merge: true });
  }).catch(e => { if (e && e.code === 6) throw new Loi('SAI_MA', 'Tài khoản chủ đã được tạo rồi. Hãy đăng nhập', 403); throw e; });
  nhoCai = null; await dongPhien(col('phien').where('ten', '==', ten));
  return { phien: await moPhien(ten, q, req), ten, vai: 'chu' };
}
async function xacThuc(req) {
  const ma = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim(), het = () => new Loi('DANG_NHAP', 'Cần đăng nhập lại', 401);
  if (!/^[\w-]{43}$/.test(ma)) throw het();
  const h = bam(ma); let p = nhoPhien.get(h);
  if (!p || Date.now() - p.doc > 6e4) {
    const s = await col('phien').doc(h).get(), t = s.exists ? await col('tk').doc(s.data().ten).get() : null;
    p = t && t.exists && !t.data().khoa ? { doc: Date.now(), ten: t.id, vai: t.data().vai, han: s.data().han } : null; if (p) nhoPhien.set(h, p); else nhoPhien.delete(h);
  }
  if (!p || Date.now() > p.han) throw het();
  return { h, ten: p.ten, vai: p.vai };
}
const chiChu = p => { if (p.vai !== 'chu') throw new Loi('KHONG_QUYEN', 'Chỉ tài khoản chủ làm được việc này', 403); };
async function layTK(ten) { ten = tenOk(ten); const r = col('tk').doc(ten), s = await r.get(); if (!s.exists) throw new Loi('KHONG_CO', 'Không có tài khoản này', 404); return { ten, r, t: s.data() }; }
const TK = {
  async dsTK(q, p) {
    const [a, b] = await Promise.all([p.vai === 'chu' ? col('tk').get() : null, p.vai === 'chu' ? col('phien').get() : col('phien').where('ten', '==', p.ten).get()]), may = {}; b.docs.forEach(d => { const x = d.data(); if (x.han > Date.now()) may[x.ten] = (may[x.ten] || 0) + 1; });
    return { toi: p.ten, vai: p.vai, ds: (a ? a.docs.map(d => ({ ten: d.id, vai: d.data().vai, khoa: !!d.data().khoa })) : [{ ten: p.ten, vai: p.vai, khoa: false }]).map(x => Object.assign(x, { may: may[x.ten] || 0 })).sort((x, y) => x.vai === y.vai ? (x.ten < y.ten ? -1 : 1) : x.vai === 'chu' ? -1 : 1) };
  },
  async themTK(q, p) { chiChu(p); const ten = tenOk(q.ten), b = await taoBam(mkOk(q.mk, ten)); try { await col('tk').doc(ten).create(Object.assign({ vai: 'quanly', khoa: false, luc: nay() }, b)); } catch (e) { if (e.code === 6) throw new Loi('TRUNG', 'Tên này đã có'); throw e; } return { ten }; },
  async datLaiMK(q, p) { chiChu(p); const x = await layTK(q.ten); if (x.ten === p.ten) throw new Loi('SAI', 'Dùng mục Đổi mật khẩu cho tài khoản của mình'); await x.r.update(await taoBam(mkOk(q.mk, x.ten))); await dongPhien(col('phien').where('ten', '==', x.ten)); return {}; },
  async khoaTK(q, p) { chiChu(p); const x = await layTK(q.ten); if (x.t.vai === 'chu') throw new Loi('SAI', 'Không khóa được tài khoản chủ'); await x.r.update({ khoa: q.khoa === true }); if (q.khoa === true) await dongPhien(col('phien').where('ten', '==', x.ten)); return {}; },
  async doiMK(q, p, req) { const x = await layTK(p.ten); await xemKhoa(p.ten, req, true); if (!await dungMK(x.t, String(q.cu || '').slice(0, 200))) { await ghiSai(p.ten, req, true); throw new Loi('SAI_DN', 'Mật khẩu hiện tại chưa đúng'); } await x.r.update(await taoBam(mkOk(q.mk, x.ten))); await dongMayKhac(p, p.ten); return {}; },
  async dangXuatKhac(q, p) { chiChu(p); return { n: await dongMayKhac(p) }; },
  async dangXuat(q, p) { nhoPhien.delete(p.h); await col('phien').doc(p.h).delete(); return {}; }
};
async function dongMayKhac(p, ten) { const ds = (await (ten ? col('phien').where('ten', '==', ten) : col('phien')).get()).docs.filter(d => d.id !== p.h); await Promise.all(ds.map(d => { nhoPhien.delete(d.id); return d.ref.delete(); })); return ds.length; }

/* ----- webhook Make dùng chung cho mọi máy đã đăng nhập ----- */
async function layRieng() { const [s, v] = await db.getAll(col('_he').doc('rieng'), refV()); return { rv: (v.exists && v.data().rv) || 0, r: s.exists ? s.data() : null }; }
async function luuRieng(q) {
  const x = q.r || {}, r = {}; for (const k of ['webhook', 'hookKey', 'hookSecret']) r[k] = String(x[k] || '').slice(0, 2000); if (r.webhook && !/^https:\/\//i.test(r.webhook)) throw new Loi('SAI', 'Webhook phải bắt đầu bằng https://');
  return db.runTransaction(async t => { const s = await t.get(refV()), rv = ((s.exists && s.data().rv) || 0) + 1; t.set(col('_he').doc('rieng'), r); t.set(refV(), { rv }, { merge: true }); return { rv }; });
}

/* ----- dữ liệu ----- */
const gon = d => { const x = d.data(); return x.x ? { id: d.id, x: 1, v: x.v } : { id: d.id, j: x.j, i: x.i, v: x.v }; };
/** q.v: phiên bản máy khách đang giữ. Không đổi thì tốn đúng 1 lượt đọc */
async function tai(q) {
  const tu = Number(q.v) || 0, s = await refV().get(), v = (s.exists && s.data().v) || 0, rv = (s.exists && s.data().rv) || 0, bot = !!(s.exists && s.data().bot), gem = !!(s.exists && s.data().gem);
  if (v === tu) return { v, rv, bot, gem, doi: [] };
  if (tu > v) return { v, rv, bot, gem, lui: true, doi: (await col('du_lieu').get()).docs.map(gon) };
  return { v, rv, bot, gem, doi: (await col('du_lieu').where('v', '>', tu).get()).docs.map(gon) };
}
/** q.doi: [{ id, j, i, x, v: phiên bản mục lúc máy khách nhận }]. Máy khác vừa sửa cùng mục thì không ghi gì, trả xung để máy khách gộp rồi gửi lại */
async function luu(q, p) {
  const ai = p.ten;
  const ds = Array.isArray(q.doi) ? q.doi : []; if (!ds.length) throw new Loi('TRONG', 'Không có gì để lưu');
  if (ds.length > 5000) throw new Loi('NHIEU', 'Quá nhiều mục trong 1 lần');
  const co = new Set();
  for (const d of ds) {
    if (!d || !idOk(d.id, 200) || !d.id.includes('~') || co.has(d.id)) throw new Loi('SAI', 'Mục không hợp lệ');
    co.add(d.id); if (!d.x) { if (typeof d.j !== 'string' || d.j.length > 700000) throw new Loi('SAI', 'Mục ' + d.id + ' quá lớn hoặc sai'); try { JSON.parse(d.j); } catch (e) { throw new Loi('SAI', 'Mục ' + d.id + ' không đọc được'); } }
  }
  await saoLuuNgay().catch(e => console.error('[sao_luu]', e && e.message));
  const soXoa = ds.filter(d => d.x).length;
  if (soXoa >= XOA_NHIEU && p.vai !== 'chu') throw new Loi('KHONG_QUYEN', 'Chỉ tài khoản chủ xóa được nhiều dữ liệu một lúc', 403);
  if (soXoa >= XOA_NHIEU || ds.length >= 150) await saoLuu(homNay() + '-' + Date.now().toString(36)); // xóa hoặc thay hàng loạt: chụp lại ngay trước đó, chụp hỏng thì không cho ghi
  return db.runTransaction(async t => {
    const refs = ds.map(d => col('du_lieu').doc(d.id)), [sv, ...cu] = await t.getAll(refV(), ...refs), truoc = (sv.exists && sv.data().v) || 0;
    if (q.dauTien && truoc) return { xung: true, v: truoc };
    if (cu.some((s, n) => (s.exists ? s.data().v : 0) !== (Number(ds[n].v) || 0))) return { xung: true, v: truoc };
    const v = truoc + 1; t.set(refV(), { v, luc: nay(), ai }, { merge: true });
    ds.forEach((d, n) => t.set(refs[n], d.x ? { k: d.id.split('~')[0], x: true, v } : { k: d.id.split('~')[0], j: d.j, i: Number(d.i) || 0, v }));
    return { v, truoc };
  });
}

/* ----- sao lưu: trước lần lưu đầu tiên trong ngày ----- */
let daSao = '';
async function saoLuuNgay() {
  const n = homNay(); if (daSao === n) return;
  const r = col('sao_luu').doc(n); if ((await r.get()).exists) { daSao = n; return; }
  if (!await saoLuu(n)) return; daSao = n;
  const lau = Date.now();
  for (const [c, k, t] of [['zalo_tin', 'luc', lau - 2 * 864e5], ['sai', 'den', lau], ['phien', 'han', lau]]) { const x = (await col(c).where(k, '<', t).limit(400).get()).docs; await Promise.all(x.map(d => d.ref.delete())); } // tin đã xử lý, lượt sai và phiên đăng nhập hết hạn
  const anh = (await col('anh').where('xoa', '<', lau - GIU_ANH).limit(50).get()).docs; for (const d of anh) await xoaHan(d);
}
async function saoLuu(id) {
  const ds = (await col('du_lieu').get()).docs; if (!ds.length) return false;
  const g = zlib.gzipSync(JSON.stringify(ds.map(gon).filter(x => !x.x)));
  if (g.length > 1000000) throw new Error('bản sao lưu quá lớn: ' + g.length);
  await col('sao_luu').doc(id).set({ luc: nay(), muc: ds.length, d: g });
  const cu = (await col('sao_luu').select().get()).docs.map(d => d.id).sort().slice(0, -GIU_BAN);
  await Promise.all(cu.map(i => col('sao_luu').doc(i).delete())); return true;
}
async function dsSaoLuu() { return { ds: (await col('sao_luu').select('luc', 'muc').get()).docs.map(d => Object.assign({ ngay: d.id }, d.data())).sort((a, b) => a.ngay < b.ngay ? 1 : -1) }; }
async function laySaoLuu(q) { if (!idOk(q.ngay, 24)) throw new Loi('SAI', 'Sai ngày'); const s = await col('sao_luu').doc(q.ngay).get(); if (!s.exists) throw new Loi('KHONG_CO', 'Không có bản này', 404); return { doi: JSON.parse(zlib.gunzipSync(s.data().d).toString()) }; }

/* ----- ảnh ----- */
async function luuAnh(q) {
  if (!idOk(q.id) || q.id.includes('~')) throw new Loi('SAI', 'Mã ảnh không đúng');
  const u = String(q.url || ''); if (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u) || u.length > 6e6) throw new Loi('SAI', 'Ảnh sai định dạng hoặc quá lớn');
  const n = Math.ceil(u.length / KHUC);
  for (let i = n - 1; i > 0; i--) await col('anh').doc(q.id + '~' + i).set({ d: u.slice(i * KHUC, (i + 1) * KHUC) });
  await col('anh').doc(q.id).set({ goc: true, n, d: u.slice(0, KHUC), luc: nay() }); return { id: q.id }; // phần đầu ghi sau cùng: có nó là đủ ảnh
}
async function layAnh(q) {
  if (!idOk(q.id)) throw new Loi('SAI', 'Mã ảnh không đúng');
  const s = await col('anh').doc(q.id).get(); if (!s.exists || !s.data().n) return { url: null };
  const x = s.data(); let u = x.d; for (let i = 1; i < x.n; i++) { const p = await col('anh').doc(q.id + '~' + i).get(); if (!p.exists) return { url: null }; u += p.data().d; }
  if (x.xoa) await s.ref.update({ goc: true, xoa: FieldValue.delete() }); // dữ liệu vừa khôi phục vẫn cần ảnh này
  return { url: u };
}
/** Xóa ảnh: ẩn ngay, 30 ngày sau mới xóa hẳn, phòng khi bấm nhầm */
async function xoaAnh(q) {
  if (!idOk(q.id)) throw new Loi('SAI', 'Mã ảnh không đúng');
  const r = col('anh').doc(q.id), s = await r.get(); if (!s.exists || !s.data().goc) return {};
  await r.update({ goc: false, xoa: Date.now() }); return {};
}
async function xoaHan(d) { for (let i = 1; i < (d.data().n || 1); i++) await col('anh').doc(d.id + '~' + i).delete(); await d.ref.delete(); }
async function dsAnh() { return { ds: (await col('anh').where('goc', '==', true).select().get()).docs.map(d => d.id) }; }

/* ----- ảnh hóa đơn cho bot Zalo: ai có link mới xem được ----- */
async function luuHD(q) {
  if (!idOk(q.inv)) throw new Loi('SAI', 'Mã hóa đơn không đúng');
  const b = Buffer.from(String(q.png || ''), 'base64'), loai = b.length > 8 && b.readUInt32BE(0) === 0x89504e47 ? 'image/png' : b[0] === 0xff && b[1] === 0xd8 ? 'image/jpeg' : '';
  if (!loai || b.length > 1000000) throw new Loi('SAI', 'Ảnh hóa đơn sai hoặc quá lớn');
  const r = col('hd').doc(q.inv), s = await r.get(), ma = s.exists ? s.data().ma : crypto.randomBytes(16).toString('hex'), lan = (s.exists ? s.data().lan : 0) + 1;
  await r.set({ ma, lan, loai, d: b, luc: nay() });
  const ten = String(q.ten || 'HD').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80) || 'HD';
  return { duong: `/hd/${encodeURIComponent(q.inv)}/${ma}/${lan}/${ten}.${loai === 'image/png' ? 'png' : 'jpg'}` };
}
async function xemHD(req, res) {
  const m = /^\/hd\/([^/]+)\/([0-9a-f]{32})\/\d+\/[^/]+$/.exec(req.path), id = m && decodeURIComponent(m[1]);
  const s = m && idOk(id) ? await col('hd').doc(id).get() : null;
  if (!s || !s.exists || s.data().ma !== m[2]) return res.status(404).send('Không có ảnh');
  res.set('Cache-Control', 'public, max-age=86400'); res.set('X-Robots-Tag', 'noindex'); res.set('Content-Type', s.data().loai); return res.status(200).send(Buffer.from(s.data().d));
}

/* ----- SePay báo tiền vào: khớp "Phong A01 T12 2026" + đúng số tiền thì tự ghi đã thanh toán ----- */
const chuan = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'D').toUpperCase().replace(/[^A-Z0-9]/g, '');
const trung = (a, b) => crypto.timingSafeEqual(Buffer.from(bam(a)), Buffer.from(bam(b)));
async function tienVao(p) {
  const so = String(p.id == null ? '' : p.id), n = Math.round(Number(p.transferAmount)); if (!/^[\w-]{1,60}$/.test(so)) throw new Loi('SAI', 'Thiếu số giao dịch');
  if (p.transferType !== 'in' || !(n > 0)) return 'BO_QUA';
  const chuoi = [p.content, p.description, p.code].map(chuan).join('|'), vao = String(p.subAccount || p.accountNumber || '').replace(/\D/g, ''), vao2 = String(p.accountNumber || '').replace(/\D/g, '');
  if (!/T(0[1-9]|1[0-2])20\d\d/.test(chuoi)) return 'KHONG_MA'; // tiền riêng của chủ tài khoản: không đọc, không lưu gì
  const kq = await db.runTransaction(async t => {
    const rG = col('tien').doc(so), g = await t.get(rG); if (g.exists) return { kq: 'DA_CO' };
    const [sv, sp, sh, sc, ss] = await Promise.all([t.get(refV()), ...['rooms', 'invoices', 'props'].map(k => t.get(col('du_lieu').where('k', '==', k))), t.get(col('du_lieu').doc('meta~settings'))]);
    const song = s => s.docs.filter(d => !d.data().x).map(d => ({ ref: d.ref, i: d.data().i, o: JSON.parse(d.data().j) })), rooms = song(sp).map(x => x.o), props = new Map(song(sc).map(x => [x.o.id, x.o])), S = ss.exists && !ss.data().x ? JSON.parse(ss.data().j) : {};
    const ma = []; // { r, k: '' | 'P' | 'D', thang }
    for (const r of rooms) {
      for (const c of [r.ma, ...(r.maCu || [])]) if (/^[A-Z0-9]{6}$/.test(c || '')) for (const m of chuoi.matchAll(new RegExp(c + '([PD]?)T(0[1-9]|1[0-2])(20\\d\\d)', 'g'))) ma.push({ r, k: m[1], thang: m[3] + '-' + m[2] });
      const ten = chuan(r.name); if (ten) for (const m of chuoi.matchAll(new RegExp('PHONG' + ten + 'T(0[1-9]|1[0-2])(20\\d\\d)', 'g'))) ma.push({ r, k: '', thang: m[2] + '-' + m[1] }); // hóa đơn gửi trước khi có mã phòng
    }
    if (!ma.length) return { kq: 'KHONG_MA' };
    const hd = song(sh), ung = []; let daTra = false;
    for (const m of ma) for (const h of hd) if (h.o.roomId === m.r.id && h.o.month === m.thang && !ung.some(u => u.h === h)) {
      if (h.o.status === 'paid') { daTra = true; continue; } if (h.o.status !== 'unpaid') continue;
      const con = tinh.conLai(h.o, tinh.phanTra(h.o, m.r, props.get(h.o.propId), S)), tong = con.reduce((a, b) => a + b.tien, 0), dung = con.filter(x => x.tien === n && (!m.k || x.k === m.k));
      ung.push({ h, r: m.r, con, phan: m.k && dung.length === 1 ? dung : tong === n ? con : dung.length === 1 ? dung : [] });
    }
    const khop = ung.filter(u => u.phan.length), gd = { luc: nay(), tien: n, phong: ma[0].r.name, rid: ma[0].r.id, thang: ma[0].thang, kq: 'XONG', cho: false };
    if (khop.length !== 1) { gd.kq = khop.length ? 'TRUNG_PHONG' : ung.length ? 'LECH_TIEN' : daTra ? 'DA_TRA' : 'KHONG_HD'; gd.cho = true; t.set(rG, gd); return gd; }
    const { h, r, con, phan } = khop[0], v = ((sv.exists && sv.data().v) || 0) + 1, tk = tinh.accs(S).find(a => { const x = String(a.acc || '').replace(/\D/g, ''); return x && (x === vao || x === vao2); }), xong = phan.length === con.length, l = r.ma && !h.o.khCu ? await t.get(col('zalo').doc(r.id)) : null, noi = !!(l && l.exists && l.data().ma === r.ma);
    h.o.nhan = (h.o.nhan || []).concat(phan.map(x => { const a = tk || x.acc; return { k: x.k, n: x.tien, acc: a.id, loai: a.loai || '', ngay: homNay(), hc: 'transfer', sp: so }; }));
    if (xong) { h.o.status = 'paid'; h.o.method = 'transfer'; h.o.paidDate = homNay(); if (noi) h.o.cam = nay(); } gd.hd = h.o.id;
    t.set(h.ref, { k: 'invoices', j: JSON.stringify(h.o), i: h.i, v }); t.set(refV(), { v, luc: nay(), ai: 'SePay' }, { merge: true }); t.set(rG, gd);
    return { kq: 'XONG', r, khCu: !!h.o.khCu, thang: h.o.month, tenPhan: phan.length === 1 ? phan[0].ten : '', conThieu: con.filter(x => !phan.includes(x)) };
  });
  if (kq.kq === 'XONG' && kq.khCu) await bot.baoChu(`Đã nhận ${bot.tien(n)}, hóa đơn tháng ${bot.thangVN(kq.thang)} của khách cũ phòng ${kq.r.name}.`);
  else if (kq.kq === 'XONG') await bot.baoPhong(kq.r, `Đã nhận ${bot.tien(n)}${kq.tenPhan ? ' ' + kq.tenPhan.toLowerCase() : ''} phòng ${kq.r.name} tháng ${bot.thangVN(kq.thang)}.${kq.conThieu.length ? '\nCòn lại: ' + kq.conThieu.map(x => x.ten.toLowerCase() + ' ' + bot.tien(x.tien)).join(', ') + '.' : ' Cảm ơn bạn!'}`);
  else if (kq.cho) await bot.baoChu(`Có ${bot.tien(n)} vào, nội dung phòng ${kq.phong} tháng ${bot.thangVN(kq.thang)}, nhưng ${{ LECH_TIEN: 'không khớp số tiền hóa đơn', DA_TRA: 'hóa đơn đã thanh toán rồi', KHONG_HD: 'chưa có hóa đơn tháng này', TRUNG_PHONG: 'khớp với nhiều phòng' }[kq.kq]}. Mở Logimi, mục Khách báo đã chuyển khoản để xử lý.`);
  return kq.kq;
}
async function nhanSePay(req, res) {
  const k = String(req.headers.authorization || '').replace(/^apikey\s+/i, '').trim();
  const K = k && (await cai()).sepay; if (!K || !trung(k, K)) return res.status(401).json({ success: false, message: 'Sai khóa' });
  try { return res.status(200).json({ success: true, kq: await tienVao(req.body || {}) }); } catch (e) { console.error('[sepay]', e); return res.status(e.http || 500).json({ success: false }); }
}
async function tienCho() { return { ds: (await col('tien').where('cho', '==', true).get()).docs.map(d => { const x = d.data(); return { id: d.id, rid: x.rid || '', phong: x.phong, thang: x.thang, tien: x.tien, luc: x.luc, kq: x.kq }; }).sort((a, b) => a.luc < b.luc ? -1 : 1) }; }
async function tienXong(q) { if (!idOk(q.id, 60)) throw new Loi('SAI', 'Sai số giao dịch'); await col('tien').doc(q.id).update({ cho: false, xem: nay() }); return {}; }

const tinh = require('./tinh');
const bot = require('./zalo')({ db, col, refV, cai, quenCai: () => { nhoCai = null; }, bam, trung, Loi, idOk, chiChu, nay });
const gemini = require('./gemini')({ col, refV, cai, quenCai: () => { nhoCai = null; }, Loi, chiChu });

/* ----- cửa vào ----- */
const LAM = Object.assign({ tai, luu, luuAnh, layAnh, xoaAnh, dsAnh, luuHD, tienCho, tienXong, dsSaoLuu, laySaoLuu, layRieng, luuRieng }, TK, bot.LENH, gemini);
ff.http('api', async (req, res) => {
  const o = req.headers.origin; if (o && ORIGINS.includes(o)) { res.set('Access-Control-Allow-Origin', o); res.set('Vary', 'Origin'); }
  try {
    if (req.method === 'OPTIONS') { res.set('Access-Control-Allow-Methods', 'POST'); res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization'); res.set('Access-Control-Max-Age', '86400'); return res.status(204).send(''); }
    if (req.method === 'GET' || req.method === 'HEAD') return req.path.startsWith('/hd/') ? await xemHD(req, res) : res.status(200).json({ ok: true, app: 'logimi', ban: 2 });
    if (req.method !== 'POST') return res.status(405).json({ ok: false });
    if (req.path === '/sepay') return await nhanSePay(req, res);
    if (req.path === '/zalo') return await bot.nhanZalo(req, res);
    const q = req.body && typeof req.body === 'object' ? req.body : {};
    if (q.lam === 'dangNhap') return res.json(Object.assign({ ok: true }, await dangNhap(q, req)));
    if (q.lam === 'taoChu') return res.json(Object.assign({ ok: true }, await taoChu(q, req)));
    const p = await xacThuc(req), f = Object.hasOwn(LAM, q.lam) && LAM[q.lam]; if (!f) throw new Loi('SAI_LENH', 'Không có lệnh này');
    return res.json(Object.assign({ ok: true }, await f(q, p, req)));
  } catch (e) { if (!(e instanceof Loi)) console.error(e); return res.status(e.http || 500).json({ ok: false, ma: e.ma || 'LOI', tin: e.ma ? e.message : 'Máy chủ lỗi, thử lại sau' }); }
});
