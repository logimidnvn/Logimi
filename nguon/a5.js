
/* ================= Trợ lý AI v2: quy tắc tự động · mẫu tin · thông báo ================= */
(function(){const T0={...TONES};Object.keys(TONES).forEach(k=>delete TONES[k]);Object.assign(TONES,{auto:'Tự động theo mức độ'},T0)})();
Object.assign(MTYPE,{invoice:['Hóa đơn mới chưa gửi','invoice_issued','--o2','bill'],thanks:['Xác nhận đã thanh toán','payment_received','--g','check']});
const SENT=['ok','opened','manual'];
const AUTO_DEF={on:true,newInv:true,preDays:3,dueDay0:true,steps:'1,3,7,15',repeat:7,thanks:true,contract:true,quiet:true,qFrom:21,qTo:7,max:30,autoSend:false};
const autoCfg=()=>Object.assign({},AUTO_DEF,(st&&st.settings.ai.auto)||{});
const hookOk=()=>!window.claude&&(botOn()||/^https:\/\//i.test((sec.webhook||'').trim()));
/* AUTO khai báo ở a1.js */

/* ---------- Tông giọng thông minh ---------- */
function toneFor(it,tone){if(tone&&tone!=='auto')return tone;
 if(it.type==='overdue'){const l=it.late||0;return l<=3?'gentle':l<=10?'pro':'firm'}
 if(it.type==='due'||it.type==='thanks')return 'gentle';return 'pro'}

/* ---------- Biến mẫu & soạn tin ---------- */
const VARS=[['ten','Tên gọi'],['ho_ten','Họ tên'],['phong','Phòng'],['coso','Cơ sở'],['thang','Tháng'],['tien','Số tiền'],['tongno','Tổng nợ'],['han','Hạn'],['tre','Số ngày trễ'],['stk','STK'],['noidung','Nội dung CK'],['hethan','HĐ hết hạn'],['conlai','Ngày còn lại'],['chitiet','Chi tiết khoản thu'],['tong','Tổng cộng'],['songay','Số ngày đến hạn'],['ck','Thông tin chuyển khoản']];
function tvars(it){const r=Rm(it.roomId),p=P(r?.propId)||{},inv=it.invId?Iv(it.invId):null,c=r?.contract||{};
 const invs=(it.invs||[]).map(Iv).filter(Boolean),tong=invs.length?sum(invs,i=>i.total):(inv?inv.total:(it.amount||0));
 return {ten:given(it.tenant)||'bạn',ho_ten:it.tenant||'',phong:r?.name||'',coso:p.name||'',thang:inv?mShort(inv.month):'',tien:inv?fmt(inv.total):fmt(it.amount||0),tongno:fmt(tong),han:it.due?dLbl(it.due):'',tre:it.late||0,stk:inv&&partsShow(inv)[0].k?partsShow(inv).map((x,i)=>`\n${i+1}. ${x.ten} ${fmt(x.tien)}: ${bankLine(x.acc)}`).join(''):bankLine(inv?invAcc(inv):defAcc(r?.propId)),noidung:inv?(partsShow(inv)[0].k?partsShow(inv).map((x,i)=>`\n${i+1}. ${qrContent(inv,x.k)}`).join(''):qrContent(inv)):'',hethan:c.end?dLbl(c.end):'',conlai:it.days??'',chitiet:inv?invDetail(inv):'',tong:inv?fmt(inv.total):fmt(it.amount||0),songay:inv?String(Math.max(0,dayDiff(inv.created||today(),it.due||inv.due||inv.created))):'',ck:inv&&invTransfer(inv)?partsShow(inv)[0].k?'Chuyển khoản thành 2 khoản:'.replace('2',partsShow(inv).length)+payLines(inv)+'\n':`Chuyển khoản: ${bankLine(invAcc(inv))}\nNội dung: ${qrContent(inv)}\n`:''}}
function dayDiff(a,b){return Math.round((new Date(b)-new Date(a))/864e5)}
function invDetail(inv){const its=inv.items.filter(x=>x.amount),isE=x=>/điện/i.test(x.name),isW=x=>/nước/i.test(x.name),isO=x=>/khác/i.test(x.name),isR=x=>/phòng/i.test(x.name)&&!x.meter;
 const ord=[...its.filter(isR),...its.filter(isE),...its.filter(isW),...its.filter(x=>!isR(x)&&!isE(x)&&!isW(x)&&!isO(x)),...its.filter(isO)],ppl=+inv.people||0;
 return ord.map((x,i)=>{let nm=x.name;if(!x.meter&&ppl&&(isW(x)||/dịch vụ/i.test(x.name)))nm+=` (${ppl} người)`;let l=`${i+1}. ${nm}: ${fmt(x.amount)}`;if(x.meter)l+=`\n(Đầu kỳ: ${x.meter[1]}   Cuối kỳ: ${x.meter[0]}   Sử dụng: ${x.meter[2]}${x.unit?' '+x.unit:''})`;return l}).join('\n')}
const fillTpl=(tp,it)=>{const v=tvars(it);return String(tp).replace(/\{(\w+)\}/g,(m,k)=>k in v?v[k]:m)};
const DEFTPL={
 due:'Chào {ten}, {coso} gửi {ten} hóa đơn phòng {phong} tháng {thang}: {tien}. Hạn thanh toán: {han}.\nChuyển khoản: {stk}\nNội dung: {noidung}\nCảm ơn bạn!',
 overdue:'Chào {ten}, hóa đơn phòng {phong} tháng {thang} đã quá hạn {tre} ngày (hạn {han}). Tổng cần thanh toán: {tongno}.\nChuyển khoản: {stk}\n{ten} sắp xếp giúp mình sớm nhé.',
 invoice:'Chào {ho_ten},\nGửi bạn thanh toán hóa đơn phòng {phong} tại {coso} tháng {thang} với số tiền {tien}\n\nChi tiết:\n{chitiet}\n\nTỔNG CỘNG: {tong}\n\nHạn thanh toán là: {han} ({songay} ngày kể từ ngày thông báo)\n\n{ck}\nCảm ơn bạn!',
 thanks:'Chào {ten}, {coso} đã nhận {tien} tiền phòng {phong} tháng {thang}. Cảm ơn {ten} đã thanh toán đúng hẹn!',
 contract:'Chào {ten}, hợp đồng thuê phòng {phong} tại {coso} sẽ hết hạn ngày {hethan}. {ten} cho mình biết kế hoạch ở tiếp hoặc trả phòng nhé.'};
function cInvoice(it,tone){return fillTpl(DEFTPL.invoice,it).replace(/\n{3,}/g,'\n\n').trim()}
function cThanks(it,tone){const v=tvars(it),inv=Iv(it.invId),ng=inv?.paidDate?' (ngày '+dLbl(inv.paidDate)+')':'';
 if(tone==='gentle')return `Chào ${v.ten}, ${v.coso} đã nhận ${v.tien} tiền phòng ${v.phong} tháng ${v.thang}${ng} rồi nha. Cảm ơn ${v.ten} đã thanh toán đúng hẹn!`;
 return `Kính gửi anh/chị ${v.ho_ten},\n${v.coso} xác nhận đã nhận đủ ${v.tien} tiền phòng ${v.phong} tháng ${v.thang}${ng}.\nCảm ơn anh/chị. Trân trọng.`}
function cOverdueMulti(it,tone){const v=tvars(it),L=it.invs.map(Iv).filter(Boolean).map(i=>`• Tháng ${mShort(i.month)}: ${fmt(i.total)} (hạn ${dLbl(i.due||dueFor(Rm(i.roomId),i.month,i.created))})`).join('\n'),n=it.invs.length,pay=`\nChuyển khoản: ${v.stk}`;
 if(tone==='gentle')return `Chào ${v.ten}, phòng ${v.phong} hiện còn ${n} khoản chưa thanh toán:\n${L}\nTổng cộng ${v.tongno}. ${v.ten} sắp xếp giúp mình sớm nha, nếu đang kẹt thì nhắn mình để mình hỗ trợ.${pay}`;
 if(tone==='pro')return `Kính gửi anh/chị ${v.ho_ten},\nHệ thống ghi nhận phòng ${v.phong} còn ${n} khoản quá hạn:\n${L}\nTổng nợ: ${v.tongno}.\nAnh/chị vui lòng thanh toán trong 2 ngày tới hoặc phản hồi nếu đã chuyển khoản.${pay}\nTrân trọng.`;
 return `THÔNG BÁO NỢ QUÁ HẠN – Phòng ${v.phong}\n${L}\nTổng nợ: ${v.tongno}.\nĐề nghị thanh toán trong 24 giờ. Sau thời hạn này, ${v.coso} sẽ áp dụng điều khoản trễ hạn theo hợp đồng.${pay}`}
function compose(it,tone){const A=st.settings.ai;tone=toneFor(it,tone||ui.tone||A.tone);
 const tp=(A.tpl||{})[it.type];let t;
 if(tp&&tp.trim()&&it.type!=='notice')t=fillTpl(tp,it);
 else if(it.type==='invoice'&&it.invId&&Iv(it.invId))t=cInvoice(it,tone);
 else if(it.type==='thanks'&&it.invId&&Iv(it.invId))t=cThanks(it,tone);
 else if(it.type==='overdue'&&it.invs&&it.invs.length>1)t=cOverdueMulti(it,tone);
 else t=compose_base(it,tone);
 const so=(A.signoff||'').trim();return so?t+'\n'+so:t}

/* ---------- Hàng đợi (gộp hóa đơn theo phòng) ---------- */
function payRisk(rid){const l=st.invoices.filter(i=>i.roomId===rid&&i.status==='paid'&&i.paidDate),r=Rm(rid);const late=l.filter(i=>i.paidDate>(i.due||dueFor(r||{},i.month,i.created))).length;return {late,n:l.length}}
function buildQueue(){const td=today(),A=st.settings.ai,q={invoice:[],overdue:[],due:[],thanks:[],contract:[],notice:[]},by={};
 const hdr=r=>{const t=firstTenant(r);return {roomId:r.id,tenant:t?.name||'Khách phòng '+r.name,phone:t?.phone||''}};
 for(const inv of st.invoices){if(!inP(inv.propId))continue;const r=Rm(inv.roomId);if(!r)continue;
  if(inv.status==='unpaid'){(by[r.id]=by[r.id]||[]).push(inv);
   if(r.status!=='family'&&inv.created>=addD(td,-10)&&!st.remind.some(h=>h.invId===inv.id&&h.type==='invoice'&&SENT.includes(h.status)))q.invoice.push({...hdr(r),key:'iv:'+inv.id,type:'invoice',invId:inv.id,amount:inv.total,due:inv.due||dueFor(r,inv.month,inv.created),reason:`Hóa đơn ${mShort(inv.month)} · lập ${dLbl(inv.created)}`})}
  else if(inv.status==='paid'&&inv.paidDate&&inv.paidDate>=addD(td,-3)&&!inv.cam&&r.status!=='family'&&!st.remind.some(h=>h.invId===inv.id&&h.type==='thanks'&&SENT.includes(h.status)))q.thanks.push({...hdr(r),key:'th:'+inv.id,type:'thanks',invId:inv.id,amount:inv.total,reason:`Đã thu ${mShort(inv.month)} · ${dLbl(inv.paidDate)}`})}
 for(const rid in by){const r=Rm(rid),L=by[rid].map(i=>({i,due:i.due||dueFor(r,i.month,i.created)})).sort((a,b)=>a.due<b.due?-1:1),od=L.filter(x=>days(td,x.due)<0);
  if(od.length){const o=od[0],late=-days(td,o.due),tot=sum(od,x=>x.i.total),rk=payRisk(rid);q.overdue.push({...hdr(r),key:'od:'+rid,type:'overdue',invId:o.i.id,invs:od.map(x=>x.i.id),late,due:o.due,amount:tot,risk:rk,reason:od.length>1?`${od.length} hóa đơn quá hạn · tổng ${fmt(tot)}`:`Hóa đơn ${mShort(o.i.month)} quá hạn ${late} ngày`})}
  L.filter(x=>days(td,x.due)>=0).forEach(x=>{const d=days(td,x.due);q.due.push({...hdr(r),key:'inv:'+x.i.id,type:'due',invId:x.i.id,amount:x.i.total,due:x.due,soon:d<=(+A.upDays||3),dd:d,reason:d===0?'Hạn thanh toán hôm nay':`Còn ${d} ngày đến hạn (${dLbl(x.due)})`})})}
 for(const r of st.rooms){if(!inP(r.propId))continue;const cs=cState(r);
  if(cs&&cs.k!=='ok'&&['rented','leaving'].includes(r.status))q.contract.push({...hdr(r),key:'ct:'+r.id+':'+r.contract.end,type:'contract',days:cs.d,reason:cs.d<0?`Hợp đồng đã hết hạn ${-cs.d} ngày`:`Hợp đồng còn ${cs.d} ngày (${dLbl(r.contract.end)})`});
  for(const m of openMt(r))if(occ(r)&&r.status!=='family')q.notice.push({...hdr(r),key:'mt:'+m.id,type:'notice',text:`Phòng ${r.name} sẽ được ${m.desc.toLowerCase()}${m.date?' vào ngày '+dLbl(m.date):''}. Người thợ có thể cần vào phòng khoảng 1–2 giờ.`,reason:'Bảo trì: '+m.desc+(m.date?' · '+dLbl(m.date):'')})}
 for(const n of st.notices||[])if(!n.sent&&n.sendOn&&n.sendOn<=td)noticeItems(n).forEach(it=>{if(inP(Rm(it.roomId)?.propId))q.notice.push(it)});
 q.overdue.sort((a,b)=>b.late-a.late);q.due.sort((a,b)=>a.due<b.due?-1:1);q.contract.sort((a,b)=>a.days-b.days);return q}
function noticeItems(n){const out=[];st.rooms.filter(r=>n.propIds.includes(r.propId)&&['rented','leaving'].includes(r.status)).sort(byRoom).forEach(r=>{const t=firstTenant(r);if(!t)return;const it={key:'nt:'+n.id+':'+r.id,type:'notice',noticeId:n.id,roomId:r.id,tenant:t.name,phone:t.phone,reason:'Thông báo: '+n.title};it.text=fillTpl(n.text,it);out.push(it)});return out}

/* ---------- Lịch tự động ---------- */
const stepsOf=C=>String(C.steps||'').split(/[,\s]+/).map(Number).filter(n=>n>0).sort((a,b)=>a-b);
function stageOf(late,C){const S=stepsOf(C);let n=S.filter(s=>late>=s).length;const last=S[S.length-1];if(last&&late>last&&C.repeat>0)n+=Math.floor((late-last)/C.repeat);return n}
const day0=()=>new Date(today()+'T00:00:00').getTime();
const quietNow=C=>{if(!C.quiet)return false;const h=new Date().getHours();return h>=(+C.qFrom||21)||h<(+C.qTo||7)};
const sentToday=()=>st.remind.filter(h=>SENT.includes(h.status)&&h.channel==='webhook'&&h.ts>=day0()).length;
function autoPlan(){const C=autoCfg(),td=today(),sv=ui.pid;let q;ui.pid='all';try{q=buildQueue()}finally{ui.pid=sv}const out=[];
 const cnt=(f)=>st.remind.filter(h=>SENT.includes(h.status)&&f(h)).length;
 if(C.newInv)out.push(...q.invoice);
 for(const it of q.due){const d=it.dd,need=(d>0&&d<=C.preDays?1:0)+(d===0&&C.dueDay0?1:0);if(need&&cnt(h=>h.type==='due'&&h.invId===it.invId)<need)out.push(it)}
 for(const it of q.overdue){const stg=stageOf(it.late,C);if(!stg)continue;const since=new Date(it.due+'T00:00:00').getTime();
  if(cnt(h=>h.roomId===it.roomId&&h.type==='overdue'&&h.ts>=since)<stg&&!cnt(h=>h.roomId===it.roomId&&h.type==='overdue'&&h.ts>=day0()))out.push(it)}
 if(C.thanks)out.push(...q.thanks);
 if(C.contract)for(const it of q.contract)if(!cnt(h=>h.roomId===it.roomId&&h.type==='contract'&&h.ts>=Date.now()-7*864e5))out.push(it);
 out.push(...q.notice.filter(it=>it.noticeId));
 const seen=new Set();return {items:out.filter(it=>it.phone&&!seen.has(it.key)&&seen.add(it.key)),quiet:quietNow(C)}}
function autoRefresh(){if(!st)return;const C=autoCfg();AUTO.items=C.on?autoPlan().items:[];const n=AUTO.n;AUTO.n=AUTO.items.length;if(n!==AUTO.n&&typeof hdr==='function')try{hdr()}catch(e){}}
async function autoTick(){autoRefresh();const C=autoCfg(),A=st.settings.ai;
 if(!C.on||!C.autoSend||A.mode!=='B'||!hookOk()||AUTO.running||AUTO.blocked||!AUTO.n||quietNow(C))return;
 AUTO.running=true;let ok=0;const room=Math.max(0,(+C.max||30)-sentToday());
 for(const it of AUTO.items.slice(0,room)){const r=await autoSend(it,compose(it,A.tone),toneFor(it,A.tone),true);if(r.ok)ok++;else{if(r.cfg)AUTO.blocked=true;break}await sleep(400)}
 AUTO.running=false;if(ok)toast(`Trợ lý đã tự gửi ${ok} tin`);autoRefresh();render()}
setInterval(()=>{try{autoTick()}catch(e){}},60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)try{autoRefresh()}catch(e){}});

/* ---------- Gửi hàng loạt: tự chuyển sang gửi lần lượt khi Webhook chưa dùng được ---------- */
function bulkStart(items,tone){items=items.filter(Boolean);if(!items.length)return toast('Không có mục nào');tone=tone||ui.tone||st.settings.ai.tone;BULK={items,i:0,tone,res:{}};
 const nid=new Set(items.map(i=>i.noticeId).filter(Boolean));nid.forEach(id=>{const n=(st.notices||[]).find(x=>x.id===id);if(n)n.sent=true});if(nid.size)save();
 const B=st.settings.ai.mode==='B'&&hookOk();BULK.guided=st.settings.ai.mode==='B'&&!B;
 if(B)openSheet(bulkB,'Gửi hàng loạt · Webhook');else openSheet(bulkA,'Gửi lần lượt · Zalo')}

/* ---------- Màn hình Trợ lý ---------- */
function qItem(it){const r=Rm(it.roomId),A=st.settings.ai,tone=ui.tone||A.tone,tf=toneFor(it,tone),lr=lastRemind(it.roomId,it.type),n=st.remind.filter(h=>h.roomId===it.roomId&&h.type===it.type&&SENT.includes(h.status)).length,inv=it.invId?Iv(it.invId):null,rk=it.risk;
 return `<div class="qi"><div class="hd"><div style="flex:1"><div class="b7">${esc(r?.name||'')} · ${esc(it.tenant)}${zb(it.roomId)} ${it.phone?'':'<span class="pill c-r">Thiếu SĐT</span>'}</div><div class="sm mut">${esc(pName(r?.propId))}${it.phone?' · '+esc(it.phone):''}</div><div class="sm b6" style="color:var(${MTYPE[it.type][2]})">${esc(it.reason)}</div>${rk&&rk.n>=2&&rk.late/rk.n>=.5?`<span class="tg">Hay trễ hạn (${rk.late}/${rk.n} tháng)</span>`:''}</div>${it.amount&&['overdue','due','invoice','thanks'].includes(it.type)?`<div class="b7 nw ${it.type==='overdue'?'rd':''}">${fmt(it.amount)}</div>`:''}</div>
 <div class="msg">${esc(compose(it,tone))}</div>
 ${lr&&SENT.includes(lr.status)?`<div class="xs mut" style="margin-bottom:8px">${ic('history','ic')} Đã nhắc ${n} lần · gần nhất ${tsLbl(lr.ts)} · <span class="pill ${HST[lr.status]?.[1]||''}">${HST[lr.status]?.[0]||lr.status}</span></div>`:''}
 <div class="btns"><button class="btn sm ol" data-act="qPreview" data-id="${esc(it.key)}">${ic('edit')} Xem & sửa</button><button class="btn sm pri" data-act="qSend" data-id="${esc(it.key)}">${A.mode==='B'&&hookOk()?ic('send')+' Gửi Zalo':ic('chat')+' Gửi Zalo'}</button></div></div>`}
const mny=n=>n>=1e6?(Math.round(n/1e5)/10).toString().replace('.',',')+' tr':fmt(n);
function vAI(){const A=st.settings.ai,q=buildQueue();QCACHE={};Object.values(q).flat().forEach(it=>QCACHE[it.key]=it);autoRefresh();AUTO.items.forEach(it=>QCACHE[it.key]=it);
 const unp=st.invoices.filter(i=>i.status==='unpaid'&&inP(i.propId)),od=q.overdue,odT=sum(od,x=>x.amount),pl=autoPlan(),B=A.mode==='B'&&hookOk(),F0=ui.aiF||'all';
 const order=['invoice','overdue','due','thanks','contract','notice'],all=order.flatMap(k=>q[k].map(it=>[k,it])),shown=all.filter(([k])=>F0==='all'||k===F0);
 const hist=st.remind.filter(h=>{const r=Rm(h.roomId);return r&&inP(r.propId)}).sort((a,b)=>b.ts-a.ts).slice(0,25);
 return `<section class="card aitop"><div class="row" style="margin-bottom:10px"><div class="f"><div class="b7">Nhắc khách qua Zalo</div><div class="sm mut">${B?'Tự động qua Webhook':'Gửi từng khách, 1 chạm'}${A.mode==='B'&&!hookOk()?' · chưa có URL Webhook':''}</div></div><button class="btn sm" data-act="aiSet">${ic('wrench')} Cài đặt</button></div>
 <div class="aist"><div><span>Chưa thu</span><b>${mny(sum(unp,i=>i.total))}</b><i>${unp.length} hóa đơn</i></div><div><span>Quá hạn</span><b class="${od.length?'rd':''}">${mny(odT)}</b><i>${od.length} phòng</i></div><div><span>Đến lịch gửi</span><b>${pl.items.length}</b><i>tin nhắn</i></div></div>
 ${pl.items.length?`<button class="btn pri w" style="min-height:50px;margin-top:12px" data-act="autoSendAll">${ic('send')} ${B?'Gửi':'Gửi lần lượt'} ${pl.items.length} tin theo kế hoạch</button>`:'<div class="xs mut" style="margin-top:10px">Hôm nay chưa có tin nào đến lịch gửi.</div>'}${B?`<button class="btn sm ol w" style="margin-top:8px" data-act="claimOpen">${ic('check')} Khách báo đã chuyển khoản</button>`:''}</section>
 <div class="aifl"><button class="chip ${F0==='all'?'on':''}" data-act="aiF" data-v="all">Tất cả · ${all.length}</button>${order.filter(k=>q[k].length).map(k=>`<button class="chip ${F0===k?'on':''}" data-act="aiF" data-v="${k}">${esc(k==='invoice'?'Hóa đơn mới':MTYPE[k][0].replace(' thanh toán','').replace('Thông báo dịch vụ / bảo trì','Thông báo'))} · ${q[k].length}</button>`).join('')}</div>
 ${shown.length?shown.map(([k,it])=>qItem(it)).join(''):'<div class="card empty" style="padding:18px">Không có tin nào cần gửi.</div>'}
 <details class="card" style="padding:12px 14px;margin-top:14px"><summary class="b7" style="cursor:pointer">${ic('history','ic')} Lịch sử đã nhắc${hist.length?' · '+hist.length:''}</summary>${hist.length?hist.map(h=>{const r=Rm(h.roomId);return `<div class="hist"><div style="flex:1"><div class="b6">${esc(r?.name||'')} · ${esc(MTYPE[h.type]?.[0]||h.type)}</div><div class="xs mut">${tsLbl(h.ts)} · ${h.channel==='webhook'?'Webhook':'Zalo'}${h.err?' · '+esc(h.err):''}${h.code?' · HTTP '+h.code:''}</div></div><span class="pill ${HST[h.status]?.[1]||''}">${HST[h.status]?.[0]||esc(h.status)}</span></div>`}).join(''):'<div class="xs mut" style="margin-top:8px">Chưa có.</div>'}</details>`}
VIEWS.ai=vAI;

/* ---------- Quy tắc tự động ---------- */
function autoForm(){const C=autoCfg(),A=st.settings.ai,ck=(n,l)=>`<label class="chk"><input type="checkbox" name="${n}" ${C[n]?'checked':''}> ${l}</label>`;
 openSheet(()=>`<form data-f="saveAuto"><div class="note">Trợ lý đối chiếu hóa đơn, hạn thanh toán và lịch sử đã nhắc để <b>chỉ đề xuất đúng tin cần gửi hôm nay</b>, không nhắc trùng. ${A.mode==='B'?'':'Ở chế độ A, bạn bấm “Gửi … tin” một lần rồi đi lần lượt từng khách.'}</div>
 ${ck('on','<b>Bật trợ lý tự động</b>')}
 <div class="lbl b6" style="margin:12px 0 4px">Khi nào gửi</div>${ck('newInv','Gửi hóa đơn ngay khi vừa lập (kèm ảnh VietQR)')}
 <div class="g2">${F('Nhắc trước hạn (ngày)',I('preDays',C.preDays,{type:'number',min:0}))}<div class="fld" style="align-self:end">${ck('dueDay0','Nhắc thêm đúng ngày hạn')}</div></div>
 ${F('Nhắc quá hạn sau (ngày, cách nhau dấu phẩy)',I('steps',C.steps,{ph:'1,3,7,15'}))}${F('Sau mốc cuối, nhắc lặp mỗi (ngày, 0 = không)',I('repeat',C.repeat,{type:'number',min:0}))}
 ${ck('thanks','Gửi xác nhận “đã nhận tiền” sau khi thu')}${ck('contract','Nhắc hợp đồng sắp hết hạn (theo số ngày trong Trợ lý Zalo)')}
 <div class="lbl b6" style="margin:12px 0 4px">An toàn & tự gửi</div>${ck('quiet','Giờ yên tĩnh — không tự gửi')}<div class="g2">${F('Từ (giờ)',I('qFrom',C.qFrom,{type:'number',min:0,max:23}))}${F('Đến (giờ)',I('qTo',C.qTo,{type:'number',min:0,max:23}))}</div>
 ${F('Tối đa tự gửi mỗi ngày',I('max',C.max,{type:'number',min:1}))}${ck('autoSend','Tự gửi nền qua Webhook (chế độ B, khi đang mở Logimi)')}
 ${window.claude?'<div class="note w">Trong khung xem của Claude, trang không gọi ra ngoài được nên “tự gửi nền” chưa chạy. Tải file Logimi về tự host để dùng; ở đây trợ lý vẫn lên kế hoạch sẵn cho bạn.</div>':''}
 <div class="lbl b6" style="margin:12px 0 4px">Chữ ký cuối tin</div>${F('Chữ ký (để trống = không thêm)',I('signoff',A.signoff||'',{ph:'— Chị Hoa, quản lý Nhà trọ Hoa Mai · 09xx xxx xxx'}))}
 <button class="btn pri w">${ic('check')} Lưu quy tắc</button><p class="xs mut">Trợ lý chỉ hoạt động khi Logimi đang mở (ứng dụng web không chạy nền khi đã đóng).</p></form>`,'Quy tắc nhắc tự động')}
Object.assign(FORMS,{saveAuto(d){const A=st.settings.ai;A.auto={on:!!d.on,newInv:!!d.newInv,preDays:Math.max(0,+d.preDays||0),dueDay0:!!d.dueDay0,steps:String(d.steps||'').replace(/[^\d,\s]/g,'').trim()||'1,3,7,15',repeat:Math.max(0,+d.repeat||0),thanks:!!d.thanks,contract:!!d.contract,quiet:!!d.quiet,qFrom:Math.min(23,Math.max(0,+d.qFrom||21)),qTo:Math.min(23,Math.max(0,+d.qTo||7)),max:Math.max(1,+d.max||30),autoSend:!!d.autoSend};A.signoff=(d.signoff||'').trim();AUTO.blocked=false;SH.pop();autoRefresh();done('Đã lưu quy tắc tự động')}});

/* ---------- Mẫu tin nhắn ---------- */
function tplForm(type){type=type||'invoice';const A=st.settings.ai,cus=(A.customTpl||[]),cc=cus.find(c=>c.id===type),cur=cc?cc.text:((A.tpl||{})[type]||'');
 const opts=[['invoice','Gửi hóa đơn thanh toán'],['due','Sắp đến hạn thanh toán'],['overdue','Quá hạn thanh toán'],['thanks','Xác nhận đã thanh toán'],['contract','Sắp hết hạn hợp đồng']];
 openSheet(()=>`<form data-f="saveTpl" data-id="${esc(type)}"><p class="sm mut" style="margin-top:0">Mỗi loại tin có mẫu soạn sẵn. Bạn chỉnh rồi lưu, hoặc để trống để dùng mẫu thông minh. Cần loại tin khác (thông báo, nhắc việc…) thì chọn “＋ Tạo loại tin mới”.</p>
 ${F('Loại tin',`<select class="in" data-chg="tplType">${opts.map(([k,l])=>`<option value="${k}" ${k===type?'selected':''}>${l}</option>`).join('')}${cus.length?'<optgroup label="Loại tin của bạn">'+cus.map(c=>`<option value="${esc(c.id)}" ${c.id===type?'selected':''}>★ ${esc(c.name)}</option>`).join('')+'</optgroup>':''}<option value="__new">＋ Tạo loại tin mới…</option></select>`)}
 ${cc?F('Tên loại tin',I('cname',cc.name,{req:1})):''}
 <div class="lbl b6">Chèn biến (chạm để thêm)</div><div class="vch">${VARS.map(([k,l])=>`<button type="button" data-act="tplVar" data-id="{${k}}" title="${l}">{${k}}</button>`).join('')}</div>
 <textarea class="in" id="tplTxt" name="tpl" style="min-height:190px" placeholder="${esc(DEFTPL[type]||'Nhập nội dung tin. Dùng {ten}, {phong}, {coso}… để cá nhân hóa.')}">${esc(cur)}</textarea>
 <div class="btns" style="margin-top:8px">${cc?'':'<button type="button" class="btn" data-act="tplDef">Dùng mẫu gợi ý</button>'}<button type="button" class="btn" data-act="tplPrev">Xem thử</button>${cc?`<button type="button" class="btn dan" data-act="tplDel" data-id="${esc(cc.id)}">${ic('trash')} Xóa loại tin</button>`:''}</div><div id="tplPrev"></div>
 <button class="btn pri w" style="margin-top:10px">${ic('check')} Lưu mẫu</button>${cc?'<p class="xs mut">Loại tin của bạn dùng được ở “Soạn thông báo” (chọn trong ô Mẫu có sẵn) và nút “Chèn mẫu” khi xem & sửa tin.</p>':''}</form>`,'Mẫu tin nhắn')}
const sampleItem=type=>{const q=buildQueue(),it=(q[type]||[])[0]||Object.values(q).flat().find(x=>x.invId)||{roomId:st.rooms[0]?.id,tenant:'Nguyễn Văn An',invId:st.invoices[0]?.id,amount:3500000,late:5,due:today()};return it};
Object.assign(FORMS,{saveTpl(d,f){const A=st.settings.ai,id=f.dataset.id,cc=(A.customTpl||[]).find(c=>c.id===id);const v=(d.tpl||'').trim();
  if(cc){if(!v)return toast('Nhập nội dung tin');cc.text=v;cc.name=(d.cname||'').trim()||cc.name;SH.pop();return done('Đã lưu loại tin')}
  A.tpl=A.tpl||{};if(v)A.tpl[id]=v;else delete A.tpl[id];SH.pop();done(v?'Đã lưu mẫu':'Đã quay về mẫu thông minh')},
 newTpl(d){const A=st.settings.ai,n=(d.name||'').trim();if(!n)return toast('Nhập tên loại tin');A.customTpl=A.customTpl||[];const c={id:'c'+uid(),name:n.slice(0,40),text:''};A.customTpl.push(c);save();SH.pop();tplForm(c.id)}});
Object.assign(A,{aiF:e=>{ui.aiF=e.dataset.v;saveUi();render()},
 aiSet:()=>openSheet(()=>{const a=st.settings.ai,B=a.mode==='B';return `<div class="lbl b6">Cách gửi</div><div class="seg" style="box-shadow:none;background:var(--soft);margin:0 0 6px"><button class="${!B?'on':''}" data-act="aiModeSet" data-v="A">1 chạm (tự copy, mở Zalo)</button><button class="${B?'on':''}" data-act="aiModeSet" data-v="B">Tự động qua Webhook</button></div>
  <div class="list" style="margin-top:8px">${[['zaloForm','chat','Zalo & Webhook','URL Make, Gửi thử, đồng bộ phòng'],['autoForm','clock','Quy tắc tự động','Khi nào nhắc, giờ yên tĩnh, chữ ký'],['tplForm','edit','Mẫu tin nhắn','Mẫu hóa đơn thanh toán và loại tin riêng'],['noticeForm','wrench','Soạn thông báo','Cắt điện, bảo trì… gửi cả cơ sở']].concat(B?[['zaloStatus','chat','Ai đã đăng ký bot?','Khách nào đã nhắn bot thành công'],['claimOpen','check','Khách báo đã chuyển khoản','Ảnh CK khách gửi bot, xác nhận 1 chạm']]:[]).map(([act,i,t,s])=>`<div class="it" role="button" tabindex="0" data-act="${act}"><span class="ti">${ic(i)}</span><div class="f"><div class="b6">${t}</div><div class="xs mut">${s}</div></div>${ic('right','ic')}</div>`).join('')}</div>`},'Cài đặt nhắc khách'),
 aiModeSet:e=>{st.settings.ai.mode=e.dataset.v;save();refreshSheet();render()},
 autoForm:()=>autoForm(),tplForm:()=>tplForm(),tplType:e=>{SH.pop();if(e.value==='__new')return openSheet(()=>`<form data-f="newTpl">${F('Tên loại tin',I('name','',{req:1,ph:'VD: Nhắc đổ rác, Thông báo tăng giá…'}))}<button class="btn pri w">${ic('plus')} Tạo và soạn nội dung</button></form>`,'Loại tin mới');tplForm(e.value)},
 tplDel:e=>confirmBox('Xóa loại tin này?',()=>{const A=st.settings.ai;A.customTpl=(A.customTpl||[]).filter(c=>c.id!==e.dataset.id);save();SH.pop();tplForm('invoice')},'Xóa',true),
 tplVar:e=>{const t=$('#tplTxt');if(!t)return;const v=e.dataset.id,s=t.selectionStart??t.value.length,en=t.selectionEnd??s;t.value=t.value.slice(0,s)+v+t.value.slice(en);t.focus();t.setSelectionRange(s+v.length,s+v.length);return 'keep'},
 tplDef:()=>{const f=$('#tplTxt').closest('form');$('#tplTxt').value=DEFTPL[f.dataset.id]||'';return 'keep'},
 tplPrev:()=>{const f=$('#tplTxt').closest('form'),type=f.dataset.id,t=$('#tplTxt').value.trim()||DEFTPL[type]||'',it=sampleItem(type);$('#tplPrev').innerHTML=`<div class="note" style="white-space:pre-wrap;margin-top:8px"><b>Xem thử</b> (phòng ${esc(Rm(it.roomId)?.name||'')})\n${esc(fillTpl(t,it))}</div>`;return 'keep'},
 autoSendAll:()=>{autoRefresh();bulkStart(AUTO.items,ui.tone||st.settings.ai.tone)},
});

/* ---------- Soạn thông báo dịch vụ ---------- */
const NT_PRESETS={
 cutdien:['Cắt điện bảo trì',()=>`Ngày ${dLbl(addD(today(),3))}, khu trọ {coso} sẽ ngưng cấp điện từ 8h đến 11h để bảo trì hệ thống điện. {ten} vui lòng sạc đầy thiết bị và tắt các thiết bị điện trước giờ cắt. Mong {ten} thông cảm.`],
 cutnuoc:['Cắt nước vệ sinh bồn',()=>`Ngày ${dLbl(addD(today(),3))}, {coso} sẽ ngưng cấp nước từ 8h đến 11h để vệ sinh bồn chứa. {ten} vui lòng trữ nước sinh hoạt trước giờ cắt. Xin cảm ơn.`],
 diet:['Phun thuốc diệt côn trùng',()=>`Ngày ${dLbl(addD(today(),3))} từ 8h đến 10h, {coso} sẽ phun thuốc diệt muỗi và côn trùng. {ten} vui lòng đóng cửa sổ, cất thực phẩm và để thú cưng ra ngoài trong thời gian này.`],
 giatang:['Điều chỉnh giá dịch vụ',()=>`Từ tháng ${mShort(addM(today().slice(0,7),1))}, {coso} điều chỉnh đơn giá điện/nước/phí dịch vụ theo thông báo mới của nhà cung cấp. Chi tiết sẽ thể hiện rõ trên hóa đơn của phòng {phong}. {ten} có thắc mắc vui lòng liên hệ quản lý.`],
 quydinh:['Nhắc quy định chung',()=>`{coso} xin nhắc quy định chung: giữ yên tĩnh sau 22h, đậu xe đúng nơi quy định, không để rác trước cửa phòng và khóa cổng khi ra vào. Cảm ơn {ten} đã cùng giữ nếp sống văn minh.`],
 pccc:['Kiểm tra PCCC / an toàn điện',()=>`Ngày ${dLbl(addD(today(),5))}, quản lý sẽ kiểm tra thiết bị PCCC và an toàn điện tại {coso}. {ten} vui lòng hỗ trợ mở cửa phòng {phong} khi được báo trước. Xin cảm ơn.`],
 hop:['Họp cư dân',()=>`{coso} tổ chức họp cư dân vào 19h ngày ${dLbl(addD(today(),4))} để trao đổi về an ninh và nội quy. {ten} sắp xếp tham gia giúp, nếu bận vui lòng nhắn lại để được cập nhật nội dung.`],
 doistk:['Đổi tài khoản nhận tiền',()=>`{coso} thông báo thay đổi tài khoản nhận tiền phòng. Từ nay {ten} chỉ chuyển khoản theo thông tin ghi trên hóa đơn mới nhất. Nếu có nghi ngờ, vui lòng gọi trực tiếp quản lý để xác nhận trước khi chuyển.`],
 noel:['Chúc mừng Giáng sinh',()=>`{coso} chúc {ten} và gia đình một mùa Giáng sinh an lành, ấm áp. Cảm ơn {ten} đã đồng hành cùng khu trọ trong năm qua!`],
 tet:['Chúc Tết & lịch thanh toán',()=>`{coso} kính chúc {ten} và gia đình năm mới Bính Ngọ an khang, thịnh vượng. Để tiện chuẩn bị Tết, {ten} vui lòng thanh toán tiền phòng tháng này trước ngày nghỉ lễ. Nếu về quê, {ten} báo giúp quản lý để khóa điện nước an toàn. Xin cảm ơn!`]};
function noticeForm(){const pids=ui.pid!=='all'?[ui.pid]:st.props.map(p=>p.id),A=st.settings.ai,rec=(st.notices||[]).slice(-5).reverse();
 openSheet(()=>`<form data-f="saveNotice">${F('Mẫu có sẵn',`<select class="in" data-chg="ntPreset"><option value="">— Tự soạn —</option>${Object.entries(NT_PRESETS).map(([k,v])=>`<option value="${k}">${v[0]}</option>`).join('')}${(A.customTpl||[]).map(c=>`<option value="c:${esc(c.id)}">★ ${esc(c.name)}</option>`).join('')}</select>`)}
 ${F('Tiêu đề (để lưu lịch sử)',I('title','',{id:'ntTit',ph:'VD: Cắt điện ngày 15/12'}))}
 ${F('Nội dung (dùng {ten}, {phong}, {coso} để cá nhân hóa)',`<textarea class="in" id="ntTxt" name="text" required style="min-height:150px" placeholder="Nhập ý chính rồi bấm “AI soạn / viết lại”, hoặc chọn mẫu có sẵn.">${esc(NT_PRESETS.diet[1]())}</textarea>`)}
 <button type="button" class="btn ol w" data-act="ntAI">${ic('spark')} AI soạn / viết lại chuyên nghiệp</button><div id="ntAiRes"></div>
 <div class="lbl b6" style="margin:12px 0 4px">Gửi tới cơ sở (chỉ phòng đang có khách)</div>${st.props.map(p=>`<label class="chk"><input type="checkbox" name="np_${p.id}" ${pids.includes(p.id)?'checked':''}> ${esc(p.name)}</label>`).join('')}
 ${F('Gửi vào ngày (trống = ngay)',I('sendOn','',{type:'date'}))}
 <p class="xs mut">${st.settings.ai.mode==='B'&&hookOk()?'Gửi hàng loạt qua Webhook.':'Gửi lần lượt qua Zalo — mỗi khách 1 chạm.'} Chọn ngày gửi để trợ lý tự đưa vào kế hoạch hôm đó.</p><button class="btn pri w">${ic('send')} Soạn & gửi</button>
 ${rec.length?`<div class="lbl b6" style="margin:14px 0 4px">Thông báo gần đây</div>${rec.map(n=>`<div class="hist"><div style="flex:1"><div class="b6">${esc(n.title)}</div><div class="xs mut">${n.sent?'Đã gửi':'Hẹn '+dLbl(n.sendOn)} · ${n.propIds.map(pName).map(esc).join(', ')}</div></div>${n.sent?'':`<button type="button" class="btn sm" data-act="ntDel" data-id="${n.id}">${ic('trash')}</button>`}</div>`).join('')}`:''}</form>`,'Soạn thông báo dịch vụ')}
Object.assign(FORMS,{saveNotice(d){const text=(d.text||'').trim();if(!text)return toast('Nhập nội dung thông báo');const pids=st.props.filter(p=>d['np_'+p.id]).map(p=>p.id);if(!pids.length)return toast('Chọn ít nhất 1 cơ sở');
 const n={id:'n'+uid(),title:(d.title||'').trim()||text.slice(0,40),text,propIds:pids,tone:'pro',sendOn:d.sendOn||'',created:today(),sent:false};st.notices=st.notices||[];
 if(n.sendOn&&n.sendOn>today()){st.notices.push(n);SH.pop();return done('Đã hẹn gửi ngày '+dLbl(n.sendOn))}
 const items=noticeItems(n);if(!items.length)return toast('Không có khách nào ở cơ sở đã chọn');n.sent=true;st.notices.push(n);ui.tone=ui.tone;save();SH.pop();items.forEach(it=>QCACHE[it.key]=it);bulkStart(items,n.tone)}});
Object.assign(A,{noticeForm:()=>noticeForm(),
 ntPreset:e=>{if(e.value.startsWith('c:')){const c=(st.settings.ai.customTpl||[]).find(x=>x.id===e.value.slice(2));if(c){$('#ntTxt').value=c.text;$('#ntTit').value=c.name}return}const p=NT_PRESETS[e.value];if(!p)return;$('#ntTxt').value=p[1]();$('#ntTit').value=p[0]},
 ntDel:e=>{st.notices=(st.notices||[]).filter(n=>n.id!==e.dataset.id);save();SH.pop();noticeForm()},
 ntAI:async e=>{const box=$('#ntAiRes'),ta=$('#ntTxt');if(engine(false)==='demo'){box.innerHTML='<div class="note w" style="margin-top:8px">Chưa có AI (chế độ Demo). Bạn có thể dùng các mẫu có sẵn ở trên rồi chỉnh tay.</div>';return}
  e.disabled=true;box.innerHTML='<div class="note" style="margin-top:8px"><span class="row"><span class="spin"></span> Claude đang soạn…</span></div>';
  try{const t=await aiText(`Bạn là quản lý nhà trọ chuyên nghiệp tại Việt Nam. Hãy viết thông báo gửi khách thuê qua Zalo từ ý chính/nháp dưới đây: lịch sự, rõ ràng, đủ thông tin (thời gian, việc cần làm, lời cảm ơn), dưới 110 từ, không emoji, không tiêu đề. Giữ nguyên các biến trong ngoặc nhọn như {ten}, {phong}, {coso} và mọi con số, ngày giờ. Chỉ trả về nội dung thông báo.\n\n---\n${ta.value}`);
   if(t){ta.value=t;box.innerHTML='<div class="note ok" style="margin-top:8px">Đã soạn xong. Kiểm tra ngày giờ trước khi gửi.</div>'}}catch(x){box.innerHTML=`<div class="note e" style="margin-top:8px">${esc(x.message)}</div>`}finally{e.disabled=false}}});

/* ---------- Khởi động trợ lý ---------- */
(function(){const A=st.settings.ai;if(!A.v2){A.v2=1;A.tone='auto';ui.tone='auto';save();saveUi()}setTimeout(()=>{try{autoRefresh();autoTick()}catch(e){console.error(e)}},1200)})();
