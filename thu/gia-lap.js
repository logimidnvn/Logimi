const { FirestoreServer } = require('./node_modules/@firestore-emulator/server');
const http = require('http'); const s = new FirestoreServer(); s.start(8085);
const { Firestore } = require('../may-chu/node_modules/@google-cloud/firestore'), { createHash } = require('crypto');
setTimeout(async () => { process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8085'; const db = new Firestore({ projectId: 'demo' }); const ma = m => db.doc('_he/cai').set({ ma: createHash('sha256').update(m).digest('hex'), sepay: 'khoa' }, { merge: true }); await ma('a'.repeat(48));
  const GUI=[]; // cổng 8086 cũng giả làm máy chủ Zalo: /bot<token>/<lệnh>; GET /gui trả các lệnh đã nhận
  http.createServer(async (q, r) => {
    const js = o => { r.setHeader('content-type', 'application/json'); r.end(JSON.stringify(o)); };
    if (q.url === '/gui') return js(GUI.splice(0));
    const gm = /^\/v1beta\/models\/([\w.-]+):generateContent$/.exec(q.url); if (gm) { let b = ''; for await (const c of q) b += c; b = JSON.parse(b); const k = q.headers['x-goog-api-key'], anh = !!b.contents[0].parts[0].inline_data; GUI.push({ lam: 'gemini', model: gm[1], anh }); const er = (s, m) => { r.statusCode = s; js({ error: { message: m } }); };
      if (!k.startsWith('AIzaDUNG')) return er(400, 'API key not valid'); if (k.includes('HET') || (k.includes('MOT') && gm[1].includes('3.5'))) return er(429, 'quota'); const o = anh ? JSON.stringify({ reading: '04321.7', room_label: 'S02', meter_type: 'electric', confidence: 0.93 }) : 'OK'; return js({ candidates: [{ content: { parts: [{ text: 'nghĩ', thought: true }, { text: o }] } }] }); }
    const z = /^\/bot([^/]+)\/(\w+)$/.exec(q.url); if (z) { let b = ''; for await (const c of q) b += c; GUI.push({ lam: z[2], ...JSON.parse(b || '{}') }); if (!z[1].startsWith('111:')) return js({ ok: false, description: 'Unauthorized' }); return js({ ok: true, result: z[2] === 'getMe' ? { id: 'b', account_name: 'Bot Logimi' } : {} }); } await ma(q.url.slice(1)); r.end('ok'); }).listen(8086); }, 500); // cổng 8086: giả như chạy lại lệnh cài, ra mã mới
