const { FirestoreServer } = require('./node_modules/@firestore-emulator/server');
const http = require('http'); const s = new FirestoreServer(); s.start(8085);
const { Firestore } = require('../may-chu/node_modules/@google-cloud/firestore'), { createHash } = require('crypto');
setTimeout(async () => { process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8085'; const db = new Firestore({ projectId: 'demo' }); const ma = m => db.doc('_he/cai').set({ ma: createHash('sha256').update(m).digest('hex'), sepay: 'khoa' }, { merge: true }); await ma('a'.repeat(48));
  http.createServer(async (q, r) => { await ma(q.url.slice(1)); r.end('ok'); }).listen(8086); }, 500); // cổng 8086: giả như chạy lại lệnh cài, ra mã mới
