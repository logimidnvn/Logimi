// Chia phần tiền của 1 hóa đơn. Phải cho kết quả giống payParts() trong nguon/a1.js (thu/may-chu.js có so hai bên)
'use strict';
const accs = s => (s && s.accounts) || [], timAcc = (s, id) => accs(s).find(a => a.id === id);
const accGoc = (s, p) => timAcc(s, p && p.accId) || timAcc(s, s && s.defAcc) || accs(s)[0] || { id: '', acc: '' };
const accCua = (inv, r, p, s) => timAcc(s, inv.accId) || timAcc(s, r && r.accId) || accGoc(s, p);
const accSinh = s => { const d = timAcc(s, s && s.defAcc); return d && d.loai === 'cn' ? d : accs(s).find(a => a.loai === 'cn'); };
const tienPhong = inv => (inv.items || []).filter(i => i.name === 'Tiền phòng').reduce((a, b) => a + b.amount, 0);
/** Tài khoản hộ kinh doanh: tách 2 phần P (tiền phòng) và D (điện, nước, dịch vụ -> tài khoản cá nhân). Còn lại: 1 phần */
function phanTra(inv, r, p, s) {
  const a = accCua(inv, r, p, s), c = accSinh(s), tp = tienPhong(inv), tong = Math.round(inv.total), ph = Math.round(tp);
  if (a.loai === 'hkd' && c && ph > 0 && tong - ph > 0) return [{ k: 'P', ten: 'Tiền phòng', acc: a, tien: ph }, { k: 'D', ten: 'Điện, nước, dịch vụ', acc: c, tien: tong - ph }];
  return [{ k: '', ten: '', acc: a, tien: tong }];
}
/** Phần còn phải trả. Đổi từ 2 phần sang 1 phần khi đã nhận 1 phần: trừ số đã nhận */
const conLai = (inv, ps) => { const nh = inv.nhan || [], co = new Set(nh.map(n => n.k)); if (co.has('')) return []; if (nh.length && ps.length === 1 && !ps[0].k) { const t = ps[0].tien - nh.reduce((a, b) => a + b.n, 0); return t > 0 ? [Object.assign({}, ps[0], { tien: t })] : []; } return ps.filter(x => !co.has(x.k)); };
module.exports = { phanTra, conLai, accs };
