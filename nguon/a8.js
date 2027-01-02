/* ---------- Mã phòng, bot Zalo và SePay qua máy chủ Firebase (không cần Make) ---------- */
function botOn(){return fbOn()&&!!fbCfg().bot}
const MA_CHU='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function maMoi(){const co=new Set(st.rooms.flatMap(r=>[r.ma,...(r.maCu||[])]));for(;;){const a=crypto.getRandomValues(new Uint32Array(6));const s=[...a].map(x=>MA_CHU[x%MA_CHU.length]).join('');if(/\d/.test(s)&&/[A-Z]/.test(s)&&!co.has(s))return s}}
function doiMa(r){if(r.ma)r.maCu=[r.ma,...(r.maCu||[])].slice(0,5);r.ma=maMoi()}
/** Phòng chưa có mã thì cấp. Đổi người đứng đầu phòng hoặc trả phòng thì đổi mã: Zalo của khách cũ tự hết hiệu lực */
function fbCapMa(){let n=0;st.rooms.forEach(r=>{const k=(r.tenants||[])[0]?.id||'';if(!r.ma){doiMa(r);r.maK=k;n++}else if((r.maK||'')!==k){if(r.maK)doiMa(r);r.maK=k;n++}});return n}

/* Mọi chỗ đang gửi qua Webhook tự chuyển sang bot khi bot đã nối */
const hookGoc=postHook;
postHook=async function(p,full){if(!botOn())return hookGoc(p,full);const t=p.message_type;
 if(t==='rooms_sync')return {code:200,body:''};if(t==='zalo_paid_query')return {code:200,body:'{"claims":""}'};
 if(t==='zalo_status_query'||t==='zalo_unlink'||(t==='payment_ack'&&!p.confirmed))return {code:200,body:'{"registered":""}'};
 let room=p.room_id;if(t==='payment_ack'){const r=claimRoom({room:p.room_key});room=p.room_id||r?.id}
 if(!room)throw new Error('Mục này không gắn với phòng nào');
 const r=await fbApi('guiZalo',{room,text:p.content,anh:p.invoice_image_url||''});return {code:200,body:'',canhBao:r.canhBao}};
function botLoi(it,e){const chua=e.ma==='CHUA_NOI';openSheet(()=>`<div class="note e"><b>${chua?'Khách chưa nối Zalo':'Chưa gửi được'}</b><br>${esc(e.message)}</div>${chua?`<p class="sm mut">Gửi lời mời để khách nhắn mã phòng cho bot, chỉ cần một lần.</p><button class="btn pri w" data-act="zkMoi" data-id="${esc(it.roomId)}">${ic('copy')} Sao chép lời mời</button>`:''}<button class="btn w" style="margin-top:8px" data-act="sendA" data-id="${esc(it.key)}">${ic('chat')} Tự gửi bằng Zalo của bạn</button>`,'Gửi Zalo')}

/* ----- Menu › Bot Zalo & SePay ----- */
function menuBot(){if(!fbOn())return '';const chu=fbCfg().vai==='chu',o=st.rooms.filter(r=>occ(r)),n=ZK?o.filter(zkNoi).length+'/'+o.length+' phòng':'';
 return `<h2 class="sec">Bot Zalo & SePay</h2><section class="card" style="padding:2px 14px">${line('Zalo của khách',n,{ic:'chat',col:'--o2',act:'zkMo',sub:'Mã phòng, lời mời, khách nào đã nối'})}${line('Khách báo đã chuyển khoản','',{ic:'bill',col:'--o2',act:'claimMo',sub:'Khoản SePay nhận được nhưng chưa khớp'})}${chu?line('Kết nối bot và SePay',botOn()?'Đã nối':'Chưa nối',{ic:'link',col:'--o2',act:'botMo',sub:'Cài một lần'}):''}</section>`}
var ZK=null,BOT=null;
const zkNoi=r=>!!(ZK&&ZK.ds&&r.ma&&ZK.ds.some(z=>z.room===r.id&&z.ma===r.ma));
const zkLoiMoi=r=>{const t=firstTenant(r),l=ZK&&ZK.link,b=(ZK&&ZK.ten)||'Bot Logimi';return `Chào ${t?.name||'bạn'}, để nhận hóa đơn phòng ${r.name} (${pName(r.propId)}) qua Zalo, bạn mở ${l?l:'bot "'+b+'" trên Zalo'} rồi nhắn đúng mã này, chỉ một lần:\n${r.ma}`};
async function zkChep(txt,ok){try{await navigator.clipboard.writeText(txt);toast(ok)}catch(e){prompt('Sao chép:',txt)}}
async function zkTai(){try{ZK=await fbApi('zaloDs')}catch(e){if(e.need)return fbCong('lai');ZK={ds:[],loi:e.message}}refreshSheet()}
function zkXem(){if(!ZK)return '<div class="empty">Đang tải…</div>';const rs=st.rooms.filter(r=>occ(r)&&inP(r.propId)&&r.ma).sort(byRoom),n=rs.filter(zkNoi).length;
 return `${ZK.loi?`<div class="note e">${esc(ZK.loi)}</div>`:''}${botOn()?'':'<div class="note w">Chưa nối bot Zalo. Vào Menu › Kết nối bot và SePay trước.</div>'}<p class="sm mut" style="margin-top:0">${n}/${rs.length} phòng đã nối. Mã phòng cũng là nội dung chuyển khoản.</p>
 <section class="card" style="padding:2px 14px;margin:0 0 12px">${rs.map(r=>{const z=zkNoi(r)&&ZK.ds.find(x=>x.room===r.id);return `<div class="hist"><div style="flex:1;min-width:0"><div class="b6">${esc(r.name)} · ${esc(pName(r.propId))}</div><div class="xs mut">${z?`<span class="gr">Đã nối</span>${z.ten?' · '+esc(z.ten):''}`:esc(firstTenant(r)?.name||'')} · <span style="letter-spacing:.06em">${esc(r.ma)}</span></div></div>${z?`<button class="btn sm ol nw" data-act="zkGo" data-id="${r.id}">Gỡ</button>`:`<button class="btn sm ol nw" data-act="zkMoi" data-id="${r.id}">Lời mời</button>`}</div>`}).join('')||'<div class="empty">Không có phòng đang ở.</div>'}</section>
 ${rs.length>n?`<button class="btn pri w" data-act="zkMoiHet">${ic('copy')} Sao chép lời mời tất cả phòng chưa nối</button>`:''}`}
async function botTai(lam,o,ok){fbLoi('');try{const r=await fbApi(lam,o);if(lam==='botXem'||lam==='botLuu')BOT=r;if(lam==='botLuu'||lam==='botGo'){const c=fbCfg();c.bot=lam==='botLuu';if(c.bot)st.settings.ai.mode='B';saveSec();save();render()}if(ok)toast(ok);refreshSheet();return r}catch(e){if(e.need)return fbCong('lai');if(BOT)fbLoi(e.message);else{BOT={loi:e.message};refreshSheet()}}}
function botXem(){const b=BOT;if(!b)return '<div class="empty">Đang tải…</div>';if(b.loi)return `<div class="note e">${esc(b.loi)}</div>`;const o=(t,v,k)=>`<div class="fld"><span class="lbl">${t}</span><div class="row" style="gap:8px"><input class="in" readonly value="${esc(v)}" type="${k==='khoa'?'password':'text'}" style="flex:1;min-width:0"><button type="button" class="btn sm ol nw" data-act="botChep" data-v="${k}">Sao chép</button></div></div>`;
 return `<form data-f="botLuu">${F('Mã bot Zalo (token)',I('token','',{ph:b.bot?'Đã lưu, chỉ nhập khi đổi':'123456789:abc…',type:'password'}))}${F('Link mở bot (không bắt buộc)',I('link',b.bot?.link||'',{ph:'https://zalo.me/…',type:'url'}))}<div class="note e" data-loi hidden style="margin:0 0 12px"></div><button class="btn pri w">${ic('check')} Lưu và kiểm tra</button></form>
 ${b.bot?`<div class="note ok" style="margin-top:10px">Đã nối bot ${esc(b.bot.ten||'')}.</div>${b.chu?`<button class="btn w" style="margin-top:8px" data-act="botThu">${ic('send')} Gửi thử cho tôi</button>`:`<div class="note" style="margin-top:8px">Nhắn mã <b>${esc(b.maChu)}</b> cho bot từ Zalo của bạn để gửi thử và nhận tin báo tiền lệch.</div><button class="btn w" style="margin-top:8px" data-act="botMo2">Tôi đã nhắn mã</button>`}<button class="btn dan w" style="margin-top:8px" data-act="botGoHoi">Ngắt bot</button>`:''}
 <h2 class="sec" style="margin-top:18px">SePay</h2><p class="sm mut" style="margin:0 0 8px">Trong SePay › Webhooks, thêm webhook cho từng tài khoản ngân hàng, chọn kiểu xác thực API Key.</p>${o('Địa chỉ',fbUrl()+'/sepay','url')}${o('Khóa API',b.sepay||'','khoa')}<button class="btn sm ol" data-act="sepayDoi">Đổi khóa</button>`}
Object.assign(FORMS,{botLuu(d){botTai('botLuu',{token:d.token,link:d.link,goc:fbUrl()},'Đã nối bot Zalo')}});
Object.assign(A,{zkMo:()=>{ZK=null;openSheet(()=>zkXem(),'Zalo của khách');zkTai()},zaloStatus:(g=>e=>fbOn()?A.zkMo(e):g(e))(A.zaloStatus),claimMo:()=>{A.claimOpen();A.claimFetch()},
 zkMoi:e=>{const r=Rm(e.dataset.id);if(r)zkChep(zkLoiMoi(r),'Đã sao chép lời mời '+r.name)},zkMoiHet:()=>zkChep(st.rooms.filter(r=>occ(r)&&inP(r.propId)&&r.ma&&!zkNoi(r)).sort(byRoom).map(zkLoiMoi).join('\n\n'),'Đã sao chép tất cả lời mời'),
 zkGo:e=>{const r=Rm(e.dataset.id);confirmBox('Gỡ Zalo khỏi phòng '+esc(r.name)+'? Phòng sẽ có mã mới, khách phải nhắn lại mã để nhận hóa đơn.',()=>{const x=Rm(r.id);doiMa(x);save();fbApi('zaloGo',{room:x.id}).catch(()=>{});toast('Đã gỡ, mã mới: '+x.ma);refreshSheet()},'Gỡ')},
 botMo:()=>{BOT=null;openSheet(()=>botXem(),'Kết nối bot và SePay');botTai('botXem')},botMo2:()=>botTai('botXem').then(()=>{if(BOT&&!BOT.chu)toast('Chưa thấy tin của bạn, thử lại sau vài giây')}),
 botThu:()=>botTai('guiThu',{},'Đã gửi, kiểm tra Zalo'),botGoHoi:()=>confirmBox('Ngắt bot Zalo? Khách không nhận được tin nhắn từ bot nữa.',()=>botTai('botGo').then(()=>botTai('botXem')),'Ngắt'),
 botChep:e=>zkChep(e.dataset.v==='url'?fbUrl()+'/sepay':BOT.sepay,'Đã sao chép'),sepayDoi:()=>confirmBox('Đổi khóa SePay? Khóa cũ hết dùng ngay, bạn phải dán khóa mới vào SePay.',()=>botTai('sepayDoi').then(r=>{if(r&&r.sepay){BOT.sepay=r.sepay;toast('Đã đổi khóa');refreshSheet()}}),'Đổi'),
 tkLoc:e=>{ui.tk=e.dataset.v;saveUi();render()},tkKy:e=>{ui.tkY=e.dataset.v;saveUi();render()},tkGan:()=>{const l=tienDs().filter(x=>!x.loai);openSheet(()=>`<form data-f="tkGan"><p class="sm" style="margin-top:0">${l.length} khoản đang xem chưa rõ vào tài khoản nào. Chọn tài khoản đã nhận:</p>${SEL('acc',accs().filter(a=>a.loai).map(a=>[a.id,accLabel(a)+' · '+LOAI[a.loai]]),'')}<button class="btn pri w" style="margin-top:12px">${ic('check')} Gán</button></form>`,'Gán tài khoản')}});
Object.assign(FORMS,{tkGan(d){const a=accById(d.acc);if(!a)return toast('Hãy đặt loại cho tài khoản trước: Menu › Tài khoản nhận tiền');tienDs().filter(x=>!x.loai).forEach(x=>{const i=x.inv;if(!i.nhan?.length)i.nhan=[{k:'',n:x.n,acc:a.id,loai:a.loai,ngay:x.ngay,hc:'transfer'}];else if(x.e){x.e.acc=a.id;x.e.loai=a.loai}});SH.pop();done('Đã gán tài khoản')}});

/* ----- Báo cáo › Tiền chuyển khoản đã nhận ----- */
/** Mỗi khoản chuyển khoản đã nhận trong kỳ đang xem. Hóa đơn cũ không ghi tài khoản: để "chưa rõ", không đoán */
function tienDs(){const nam=ui.tkY==='nam',ky=nam?ui.month.slice(0,4):ui.month,ra=[];
 st.invoices.forEach(i=>{if(!inP(i.propId)||i.status==='family')return;const ph=Math.round(invRent(i));
  const them=(n,k,ngay,acc,loai,e)=>{if(!String(ngay).startsWith(ky))return;const p=k==='P'?n:k==='D'?0:Math.min(n,ph);ra.push({inv:i,e,n,ngay,phong:p,sinh:n-p,loai:accById(acc)?.loai||loai||''})};
  if(i.nhan?.length)i.nhan.forEach(e=>{if(e.hc!=='cash')them(e.n,e.k,e.ngay,e.acc,e.loai,e)});else if(i.status==='paid'&&i.method!=='cash')them(Math.round(i.total),'',i.paidDate||i.month,i.accId,'')});return ra}
function vTien(){const all=tienDs(),f=ui.tk||'all',nam=ui.tkY==='nam',l=f==='all'?all:all.filter(x=>x.loai===f),chua=all.filter(x=>!x.loai),nut=(a,v,t,on)=>`<button class="${on?'on':''}" data-act="${a}" data-v="${v}">${t}</button>`,dong=(t,v,b)=>`<div class="row" style="padding:7px 0${b?';border-top:1px solid var(--line)':''}"><span class="f ${b?'b6':''}">${t}</span><span class="nw ${b?'b7':''}">${fmt(v)}</span></div>`;
 const thang=nam?[...new Set(l.map(x=>x.ngay.slice(0,7)))].sort():[];
 return `<h2 class="sec">Tiền chuyển khoản đã nhận</h2><section class="card"><div class="seg" style="box-shadow:none;background:var(--soft);margin:0 0 8px">${nut('tkLoc','all','Tất cả',f==='all')}${nut('tkLoc','hkd','Hộ kinh doanh',f==='hkd')}${nut('tkLoc','cn','Cá nhân',f==='cn')}</div><div class="seg" style="box-shadow:none;background:var(--soft);margin:0 0 8px">${nut('tkKy','thang',mLbl(ui.month),!nam)}${nut('tkKy','nam','Cả năm '+ui.month.slice(0,4),nam)}</div>
 ${dong('Tiền phòng',sum(l,x=>x.phong))}${dong('Điện, nước, dịch vụ',sum(l,x=>x.sinh))}${dong(`Tổng · ${l.length} khoản`,sum(l,x=>x.n),1)}
 ${thang.length>1?`<details style="margin-top:6px"><summary class="sm b6">Từng tháng</summary>${thang.map(m=>dong(mLbl(m),sum(l.filter(x=>x.ngay.startsWith(m)),x=>x.n))).join('')}</details>`:''}
 ${chua.length?`<div class="note w" style="margin-top:8px">${fmt(sum(chua,x=>x.n))} (${chua.length} khoản) chưa rõ vào tài khoản nào${f==='all'?'':', chưa tính ở trên'}. <button class="btn sm ol" style="margin-top:6px" data-act="tkGan">Gán tài khoản</button></div>`:''}</section>`}
try{render()}catch(e){console.error(e)}
