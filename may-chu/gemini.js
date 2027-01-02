// Đọc số công tơ bằng Gemini gói miễn phí. Gói này Google được dùng dữ liệu gửi lên, nên CHỈ nhận ảnh công tơ, không bao giờ gửi CCCD hay tên khách.
'use strict';
module.exports = ({ col, refV, cai, quenCai, Loi, chiChu }) => {
  const API = process.env.GEMINI_API || 'https://generativelanguage.googleapis.com', MAY = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; // mỗi model có hạn mức miễn phí riêng
  const LENH = loai => `Đây là ảnh ${loai === 'water' ? 'đồng hồ nước' : 'công tơ điện'} của nhà trọ ở Việt Nam. Đọc chỉ số đang hiển thị.
- reading: chỉ số nguyên, dạng chuỗi chữ số. Bỏ phần thập phân: chữ số màu đỏ, trong ô viền đỏ, hoặc sau dấu chấm/phẩy. Không lấy số sê-ri, điện áp, năm sản xuất.
- room_label: nhãn phòng viết hoặc dán gần công tơ (ví dụ A01, S02, P.3). Không có thì để chuỗi rỗng.
- meter_type: electric, water hoặc unknown.
- confidence: 0 đến 1. Ảnh mờ, che khuất hoặc không phải công tơ thì để dưới 0.5 và reading rỗng nếu không đọc được. Không đoán.`;
  const SCHEMA = { type: 'OBJECT', properties: { reading: { type: 'STRING' }, room_label: { type: 'STRING' }, meter_type: { type: 'STRING' }, confidence: { type: 'NUMBER' } }, required: ['reading', 'room_label', 'meter_type', 'confidence'] };
  async function goi(khoa, model, parts, cfg) {
    let r, j = {}; try { r = await fetch(`${API}/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': khoa }, body: JSON.stringify({ contents: [{ parts }], generationConfig: cfg }), signal: AbortSignal.timeout(35000) }); } catch (e) { throw new Loi('GEMINI', 'Gemini không phản hồi', 502); }
    try { j = await r.json(); } catch (e) { /* không phải JSON */ }
    if (r.ok) return ((((j.candidates || [])[0] || {}).content || {}).parts || []).filter(p => !p.thought).map(p => p.text || '').join('');
    const tin = String((j.error && j.error.message) || ''); if (r.status === 429 || r.status === 503) throw new Loi('QUA_TAI', 'Gemini miễn phí đang hết lượt, thử lại sau ít phút', 429);
    if (/api key/i.test(tin) || r.status === 401 || r.status === 403) throw new Loi('SAI_KHOA', 'Khóa Gemini không đúng hoặc đã bị tắt', 400);
    throw Object.assign(new Loi('GEMINI', 'Gemini báo lỗi ' + r.status, 502), { doi: r.status === 404 });
  }
  async function hoi(khoa, parts, cfg) { let loi; for (const m of MAY) try { return await goi(khoa, m, parts, cfg); } catch (e) { loi = e; if (e.ma !== 'QUA_TAI' && !e.doi) throw e; } throw loi; }
  return {
    async gemXem(q, p) { chiChu(p); return { co: !!(await cai(true)).gemini }; },
    async gemLuu(q, p) { chiChu(p); const k = String(q.khoa || '').trim(); if (!/^[\w.-]{20,300}$/.test(k)) throw new Loi('SAI', 'Khóa Gemini không đúng dạng'); await hoi(k, [{ text: 'Trả lời đúng một chữ: OK' }], { maxOutputTokens: 200 }); await col('_he').doc('cai').set({ gemini: k }, { merge: true }); await refV().set({ gem: true }, { merge: true }); quenCai(); return { co: true }; },
    async gemXoa(q, p) { chiChu(p); await col('_he').doc('cai').set({ gemini: '' }, { merge: true }); await refV().set({ gem: false }, { merge: true }); quenCai(); return { co: false }; },
    async docCongTo(q) {
      const k = (await cai()).gemini; if (!k) throw new Loi('CHUA_CAI', 'Chưa nối Gemini');
      const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(q.anh || '')); if (!m || m[2].length > 5e6) throw new Loi('SAI', 'Ảnh sai định dạng hoặc quá lớn');
      const t = await hoi(k, [{ inline_data: { mime_type: m[1], data: m[2] } }, { text: LENH(q.loai) }], { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0, maxOutputTokens: 2000 });
      let j; try { j = JSON.parse(t.replace(/^```(?:json)?|```$/g, '').trim()); } catch (e) { throw new Loi('GEMINI', 'Gemini trả lời không đọc được', 502); }
      const so = String(j.reading == null ? '' : j.reading).split(/[.,]/)[0].replace(/\D/g, '').slice(0, 8);
      return { reading: so ? parseInt(so, 10) : null, room_label: String(j.room_label || '').slice(0, 30), meter_type: ['electric', 'water'].includes(j.meter_type) ? j.meter_type : 'unknown', confidence: Math.max(0, Math.min(1, Number(j.confidence) || 0)) };
    }
  };
};
