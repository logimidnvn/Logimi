// Bot Zalo: nhận tin thẳng từ Zalo (không qua Make), nối Zalo của khách với phòng bằng mã phòng, gửi hóa đơn và báo đã nhận tiền.
//   zalo/{id phòng} { uid, chat, ten, ma, luc }: chỉ có hiệu lực khi ma còn đúng với mã hiện tại của phòng (đổi khách là mã đổi)
//   zalo/_chu: Zalo của chủ, nhận tin thử và tin báo tiền lệch. zalo_tin/{băm}: chống xử lý 1 tin 2 lần
'use strict';
const crypto = require('node:crypto');
module.exports = ({ db, col, refV, cai, quenCai, bam, trung, Loi, idOk, chiChu, nay }) => {
  const API = process.env.ZALO_API || 'https://bot-api.zaloplatforms.com', CHU = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  const khongDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd'), tien = n => Math.round(n).toLocaleString('vi-VN').replace(/,/g, '.') + 'đ';
  const thangVN = m => m.slice(5) + '/' + m.slice(0, 4), tenGoi = r => String(((r.tenants || []).find(t => t.phone) || (r.tenants || [])[0] || {}).name || '').trim().split(/\s+/).pop() || 'bạn';
  const maMoi = () => { for (;;) { let s = ''; for (let i = 0; i < 6; i++) s += CHU[crypto.randomInt(CHU.length)]; if (/\d/.test(s) && /[A-Z]/.test(s)) return s; } };
  async function goi(token, lam, body) {
    let r, j = {}; try { r = await fetch(`${API}/bot${token}/${lam}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), signal: AbortSignal.timeout(15000) }); } catch (e) { throw new Loi('ZALO', 'Zalo không phản hồi, thử lại sau', 502); } // không in lỗi gốc: có chứa token
    try { j = await r.json(); } catch (e) { /* không phải JSON */ }
    if (!r.ok || j.ok === false) throw new Loi('ZALO', 'Zalo từ chối: ' + String(j.description || j.message || 'HTTP ' + r.status).slice(0, 120), 502); return j.result || {};
  }
  async function nhan(chat, text) { const c = await cai(); if (!c.bot || !chat) return false; for (let i = 0, t = String(text); i < t.length; i += 1900) await goi(c.bot.token, 'sendMessage', { chat_id: chat, text: t.slice(i, i + 1900) }); return true; }
  const nhanEm = (chat, text) => nhan(chat, text).catch(e => { console.error('[zalo]', e.message); return false; });

  const phong = async id => { const s = await col('du_lieu').doc('rooms~' + id).get(); return s.exists && !s.data().x ? JSON.parse(s.data().j) : null; };
  const song = s => s.docs.filter(d => !d.data().x).map(d => JSON.parse(d.data().j));
  const cacPhong = async () => song(await col('du_lieu').where('k', '==', 'rooms').get());
  /** Liên kết còn hiệu lực của 1 phòng */
  async function noiCua(r) { if (!r || !r.ma) return null; const s = await col('zalo').doc(r.id).get(); return s.exists && s.data().ma === r.ma ? s.data() : null; }
  const baoPhong = async (r, text) => { const l = await noiCua(r); return l ? nhanEm(l.chat, text) : false; };
  const baoChu = async text => { const s = await col('zalo').doc('_chu').get(); return s.exists ? nhanEm(s.data().chat, text) : false; };

  async function quaLan(khoa, max, phut) { const r = col('sai').doc(bam('zalo|' + khoa)); return db.runTransaction(async t => { const s = await t.get(r), x = s.exists && s.data().den > Date.now() ? s.data() : { n: 0, den: Date.now() + phut * 6e4 }; if (x.n >= max) return true; t.set(r, { n: x.n + 1, den: x.den }); return false; }); }
  async function noi(r, uid, chat, ten) {
    if (!(r.tenants || []).length) return 'Mã này chưa dùng được vì phòng chưa có khách. Bạn nhắn chủ nhà giúp nhé.';
    const cu = await col('zalo').where('uid', '==', uid).get();
    for (const d of cu.docs) if (d.id !== r.id && d.id !== '_chu') { const k = await phong(d.id); if (k && k.ma === d.data().ma) return `Zalo này đang nối với phòng ${k.name}. Mỗi Zalo chỉ nối một phòng. Muốn đổi phòng, bạn nhắn chủ nhà gỡ phòng cũ trước.`; await d.ref.delete(); }
    const co = await db.runTransaction(async t => { const ref = col('zalo').doc(r.id), s = await t.get(ref), x = s.exists && s.data().ma === r.ma ? s.data() : null; if (x) return x.uid === uid ? 'DA' : 'KHAC'; t.set(ref, { uid, chat, ten, ma: r.ma, luc: nay() }); return 'XONG'; });
    if (co === 'KHAC') return `Phòng ${r.name} đã nối với một Zalo khác. Nếu đó không phải bạn, nhắn chủ nhà để gỡ.`;
    return co === 'DA' ? `Zalo này đã nối với phòng ${r.name} rồi. Hóa đơn sẽ gửi tại đây.` : `Chào ${tenGoi(r)}, Zalo này đã nối với phòng ${r.name}. Hóa đơn mỗi tháng sẽ gửi tại đây.`;
  }
  async function traLoi(u) {
    const g = u && u.result && u.result.message ? u.result : u, m = g && g.message; if (!m || !m.from || m.from.is_bot || (m.chat && m.chat.chat_type && m.chat.chat_type !== 'PRIVATE')) return 'BO_QUA';
    const uid = String(m.from.id || ''), chat = String((m.chat && m.chat.id) || uid); if (!uid || uid.length > 200) return 'BO_QUA';
    if (m.message_id) { try { await col('zalo_tin').doc(bam(m.message_id)).create({ luc: Date.now() }); } catch (e) { if (e.code === 6) return 'TRUNG'; throw e; } }
    const text = String(m.text || '').slice(0, 500), ten = String(m.from.display_name || '').slice(0, 80), c = await cai();
    const ma = [...new Set(khongDau(text).toUpperCase().split(/[^A-Z0-9]+/).filter(w => w.length === 6 && /\d/.test(w)))].slice(0, 5);
    if (ma.length) {
      if (await quaLan('ma|' + uid, 10, 60)) { await nhanEm(chat, 'Bạn đã nhắn mã nhiều lần. Thử lại sau 1 giờ nhé.'); return 'KHOA'; }
      if (c.maChu && ma.includes(c.maChu)) { await col('zalo').doc('_chu').set({ uid, chat, ten, luc: nay() }); await col('_he').doc('cai').set({ maChu: maMoi() }, { merge: true }); quenCai(); await nhanEm(chat, 'Đã nối Zalo của chủ nhà. Tin thử và tin báo tiền lệch sẽ gửi tại đây.'); return 'CHU'; }
      const r = (await cacPhong()).find(x => x.ma && ma.includes(x.ma)); await nhanEm(chat, r ? await noi(r, uid, chat, ten) : 'Mã này không đúng hoặc đã đổi. Bạn xem lại mã chủ nhà gửi nhé.'); return r ? 'NOI' : 'SAI_MA';
    }
    let r = null; for (const d of (await col('zalo').where('uid', '==', uid).get()).docs) if (d.id !== '_chu') { const k = await phong(d.id); if (k && k.ma === d.data().ma) r = k; }
    if (!r) { if ((await col('zalo').doc('_chu').get()).data()?.uid === uid) return 'CHU'; if (!await quaLan('nhac|' + uid, 3, 60)) await nhanEm(chat, 'Bạn nhắn mã 6 ký tự mà chủ nhà gửi để nhận hóa đơn phòng tại đây nhé.'); return 'CHUA_NOI'; }
    const k = khongDau(text).toLowerCase(), anh = /image|photo/.test(String(g.event_name || '')) || !!m.photo;
    if (anh || /chuyen khoan|\bck\b|da chuyen|chuyen roi|thanh toan|da tra|da dong|hoa don/.test(k)) {
      if (await quaLan('tien|' + uid, 8, 60)) return 'KHOA'; // mỗi lần hỏi phải đọc toàn bộ hóa đơn
      const ds = song(await col('du_lieu').where('k', '==', 'invoices').get()).filter(i => i.roomId === r.id && i.status === 'unpaid' && !i.khCu).sort((a, b) => a.month < b.month ? -1 : 1), con = i => i.total - (i.nhan || []).reduce((a, b) => a + b.n, 0);
      await nhanEm(chat, !ds.length ? `Phòng ${r.name} không còn hóa đơn nào chưa thanh toán. Cảm ơn bạn!` : `Chưa nhận đủ tiền phòng ${r.name}:\n${ds.map(i => `Tháng ${thangVN(i.month)}: còn ${tien(con(i))}`).join('\n')}\nNếu bạn vừa chuyển khoản, khi tiền vào hệ thống sẽ tự báo tại đây.`); return 'HOI_TIEN';
    }
    if (!await quaLan('chung|' + uid, 1, 720)) await nhanEm(chat, `Đây là bot gửi hóa đơn phòng ${r.name}. Cần trao đổi việc khác, bạn nhắn trực tiếp chủ nhà nhé.`); return 'CHUNG';
  }
  async function nhanZalo(req, res) {
    const c = await cai(), k = String(req.headers['x-bot-api-secret-token'] || ''); if (!c.bot || !k || !trung(k, c.bot.khoa)) return res.status(401).json({ ok: false });
    try { return res.status(200).json({ ok: true, kq: await traLoi(req.body || {}) }); } catch (e) { console.error('[zalo]', e && e.message); return res.status(200).json({ ok: false }); } // luôn 200 để Zalo không gửi lại dồn dập
  }
  const LENH = {
    async botXem(q, p) { chiChu(p); const c = await cai(true); let maChu = c.maChu; if (!maChu) { maChu = maMoi(); await col('_he').doc('cai').set({ maChu }, { merge: true }); quenCai(); } const s = await col('zalo').doc('_chu').get(); return { bot: c.bot ? { ten: c.bot.ten || '', link: c.bot.link || '' } : null, maChu, chu: s.exists ? s.data().ten || 'Đã nối' : '', sepay: c.sepay || '' }; },
    async botLuu(q, p) {
      chiChu(p); const c = await cai(true), token = String(q.token || '').trim() || (c.bot && c.bot.token) || ''; if (!/^[\w-]+:[\w-]{8,200}$/.test(token)) throw new Loi('SAI', 'Mã bot không đúng dạng. Chép cả dòng, gồm phần số, dấu hai chấm và phần sau');
      const goc = String(q.goc || ''), link = String(q.link || '').trim().slice(0, 300); if (!/^https:\/\/[a-z0-9.-]+\.cloudfunctions\.net\/api$/.test(goc)) throw new Loi('SAI', 'Sai địa chỉ máy chủ'); if (link && !/^https:\/\/\S+$/.test(link)) throw new Loi('SAI', 'Link bot phải bắt đầu bằng https://');
      const me = await goi(token, 'getMe'), khoa = crypto.randomBytes(24).toString('hex'); await col('_he').doc('cai').set({ bot: { token, khoa, ten: String(me.account_name || me.display_name || ''), link } }, { merge: true }); quenCai();
      try { await goi(token, 'setWebhook', { url: goc + '/zalo', secret_token: khoa }); } catch (e) { await col('_he').doc('cai').set({ bot: c.bot || null }, { merge: true }); quenCai(); throw e; }
      await refV().set({ bot: true }, { merge: true }); return LENH.botXem(q, p);
    },
    async botGo(q, p) { chiChu(p); const c = await cai(true); if (c.bot) await goi(c.bot.token, 'deleteWebhook').catch(() => {}); await col('_he').doc('cai').set({ bot: null }, { merge: true }); await refV().set({ bot: false }, { merge: true }); quenCai(); return {}; },
    async sepayDoi(q, p) { chiChu(p); const sepay = 'logimi_' + crypto.randomBytes(24).toString('hex'); await col('_he').doc('cai').set({ sepay }, { merge: true }); quenCai(); return { sepay }; },
    async guiThu(q, p) { chiChu(p); const s = await col('zalo').doc('_chu').get(); if (!s.exists) throw new Loi('CHUA_NOI', 'Zalo của bạn chưa nối với bot. Nhắn mã của chủ cho bot trước'); if (!await nhan(s.data().chat, 'Logimi gửi thử thành công.')) throw new Loi('CHUA_CAI', 'Chưa nối bot'); return {}; },
    async zaloDs() { return { ds: (await col('zalo').get()).docs.filter(d => d.id !== '_chu').map(d => ({ room: d.id, ma: d.data().ma, ten: d.data().ten || '' })), link: ((await cai()).bot || {}).link || '', ten: ((await cai()).bot || {}).ten || '' }; },
    async zaloGo(q) { if (!idOk(q.room)) throw new Loi('SAI', 'Sai phòng'); await col('zalo').doc(q.room).delete(); return {}; },
    async guiZalo(q) {
      if (!idOk(q.room) || q.room === '_chu') throw new Loi('SAI', 'Sai phòng'); const c = await cai(); if (!c.bot) throw new Loi('CHUA_CAI', 'Chưa nối bot Zalo'); const text = String(q.text || '').trim().slice(0, 6000); if (!text) throw new Loi('SAI', 'Tin nhắn trống');
      const r = await phong(q.room), l = await noiCua(r); if (!l) throw new Loi('CHUA_NOI', `Khách phòng ${r ? r.name : ''} chưa nối Zalo với bot`);
      if (q.inv) { const s = idOk(q.inv) ? await col('du_lieu').doc('invoices~' + q.inv).get() : null, i = s && s.exists && !s.data().x ? JSON.parse(s.data().j) : null; if (i && (i.roomId !== q.room || i.khCu)) throw new Loi('KHACH_CU', 'Hóa đơn này của khách cũ, không gửi cho khách đang ở'); }
      const anh = String(q.anh || ''); let canhBao = ''; if (anh) { if (!/^https:\/\/[a-z0-9.-]+\.cloudfunctions\.net\/api\/hd\/[^\s?#]+\.(png|jpg)$/.test(anh)) throw new Loi('SAI', 'Ảnh hóa đơn không hợp lệ'); try { await goi(c.bot.token, 'sendPhoto', { chat_id: l.chat, photo: anh }); } catch (e) { canhBao = 'Đã gửi tin nhắn nhưng chưa gửi được ảnh. ' + e.message; } }
      await nhan(l.chat, text); return { canhBao };
    }
  };
  return { LENH, nhanZalo, baoPhong, baoChu, noiCua, tien, thangVN };
};
