/* ---------- Trạng thái đồng bộ (dùng chung cho Firebase). Logimi không kết nối Google Drive ---------- */
const GD={state:'idle',msg:'',conflict:false};
function gdCfg(){sec.gd={last:(sec.gd&&sec.gd.last)||0};return sec.gd}
const gdHm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const gdWhen=t=>{try{return new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})}catch(e){return ''}};
function gdText(){return 'Chưa kết nối'}
function gdColor(){return {ok:'var(--g)',need:'var(--o2)',conflict:'var(--o2)',err:'#C0392B'}[GD.state]||'var(--mut)'}
function gdPaint(){document.querySelectorAll('[data-gd]').forEach(el=>{el.textContent=gdText();el.style.color=gdColor()})}
function gdSet(s,m){GD.state=s;GD.msg=m||'';try{gdPaint()}catch(e){}}
function gdFail(e){console.warn('Đồng bộ',e);if(e&&e.need)return gdSet('need');
 const m=String((e&&e.message)||e||'');gdSet('err',/Failed to fetch|NetworkError|Load failed/i.test(m)?'Không có mạng hoặc bị chặn':m.slice(0,80))}

function gdChanged(){}
function menuDrive(){return ''}
function gdForm(){}
async function gdInvoiceUrl(){throw new Error('Đăng nhập Logimi để gửi ảnh hóa đơn')}
Object.assign(A,{zaloStatus:()=>{ZST.err='';openSheet(()=>zstView(),'Ai đã đăng ký bot Zalo')},
 zstFetch:async()=>{if(ZST.loading)return;ZST.loading=true;ZST.err='';refreshSheet();try{const res=await postHook({message_type:'zalo_status_query',source:'logimi',timestamp:new Date().toISOString()},true);ui.zst={ts:Date.now(),map:zstParse(res.body)};saveUi()}catch(x){ZST.err=x.message}finally{ZST.loading=false;refreshSheet()}},
 zstInvite:async e=>{const r=Rm(e.dataset.id),t=firstTenant(r),pn=pName(r.propId),bot=st.settings.ai.botName||'Bot Logimi',nm=t?.name||'anh/chị';
  const txt=`Chào ${nm}, mình là chủ trọ ${pn}. Để nhận thông báo và hóa đơn qua Zalo, anh/chị mở "${bot}" trên Zalo và nhắn theo mẫu:\nHọ tên hoặc SĐT - Mã phòng - Cơ sở\nVí dụ: ${nm} - ${r.name} - ${pn}\nCảm ơn anh/chị!`;
  try{await navigator.clipboard.writeText(txt);toast('Đã sao chép lời mời')}catch(x){prompt('Sao chép lời mời:',txt)}const ph=telOk(t?.phone||'');if(ph)window.open('https://zalo.me/'+ph,'_blank','noopener')},
 bulkOne:async e=>{const b=BULK,k=+e.dataset.k;if(!b||b.running||b.one)return;const it=b.items[k];if(!it)return;b.one=1;b.res[k]={run:1};refreshSheet();const r=await autoSend(it,compose(it,b.tone),b.tone,true);b.res[k]=r;b.one=0;if(b.items.every((x,i)=>b.res[i]&&b.res[i].ok))b.fin=true;refreshSheet();render();toast(r.ok?'Đã gửi':'Gửi thất bại: '+(r.err||''))},
 gateImp:()=>jsonImport(),gateSample:()=>confirmBox('Dùng dữ liệu mẫu? Bạn vẫn có thể nhập dữ liệu thật sau trong Menu.',()=>{st=seed();ui.pid='all';saveUi();gateOff()},'Dùng mẫu')});

/* ---- Trạng thái đăng ký bot Zalo ---- */
var ZST={loading:false,err:''};
const zstKey=r=>String(r.name||'').trim().toUpperCase();
function zstParse(txt){let o;try{o=JSON.parse(txt)}catch(e){throw new Error('Make chưa trả đúng định dạng. Hãy thêm nhánh zalo_status_query theo hướng dẫn.')}
 const m={};String(o.registered||'').split('|').filter(Boolean).forEach(p=>{const i=p.indexOf('~');m[(i<0?p:p.slice(0,i)).trim().toUpperCase()]=i<0?'':p.slice(i+1).trim()});return m}
function zstOf(r,map){const k=zstKey(r);if(!(k in map))return 'none';const reg=noDia(map[k]).toLowerCase().trim(),cur=noDia(firstTenant(r)?.name||'').toLowerCase().trim();return !reg||reg===cur?'ok':'changed'}
function zstView(){const z=ui.zst,rooms=st.rooms.filter(r=>occ(r)&&inP(r.propId)).sort((a,b)=>String(a.name).localeCompare(String(b.name),'vi',{numeric:true}));
 let ok=0,ch=0;const rows=rooms.map(r=>{const s=z?zstOf(r,z.map):'';if(s==='ok')ok++;if(s==='changed')ch++;const t=firstTenant(r),ph=telOk(t?.phone||'');
  const pill=!z?'<span class="pill">Chưa kiểm tra</span>':s==='ok'?'<span class="pill c-g">Đã đăng ký</span>':s==='changed'?'<span class="pill c-r">Người ở đã đổi</span>':'<span class="pill c-o">Chưa đăng ký</span>';
  return `<div class="hist"><div style="flex:1"><div class="b6">${esc(r.name)} · ${esc(t?.name||'—')}</div><div class="xs mut">${esc(pName(r.propId))}${ph?' · '+esc(t.phone):' · thiếu SĐT'}</div></div>${pill}${z&&s!=='ok'?`<button class="btn sm ol nw" data-act="zstInvite" data-id="${r.id}">Mời</button>`:''}${z&&s!=='none'?`<button class="btn sm ol nw" data-act="zstUnlink" data-id="${r.id}">Gỡ</button>`:''}</div>`}).join('');
 return `<p class="sm mut">${z?`Cập nhật ${tsLbl(z.ts)} · <b>${ok}/${rooms.length}</b> phòng đã đăng ký${ch?` · <b class="rd">${ch}</b> phòng đổi người ở (khách mới cần đăng ký lại, khách cũ sẽ không nhận tin)`:''}`:'Bấm “Cập nhật từ Make” để xem khách nào đã nhắn bot thành công.'}</p>${ZST.err?`<div class="note e">${esc(ZST.err)}</div>`:''}
 <button class="btn pri w" data-act="zstFetch" ${ZST.loading?'disabled':''}>${ZST.loading?'Đang hỏi Make…':ic('send')+' Cập nhật từ Make'}</button><div style="height:8px"></div>${rows||'<div class="empty">Không có phòng đang ở.</div>'}`}
function gateOff(){if(!sec.gate&&sec.gateDone)return;sec.gate=false;sec.gateDone=true;saveSec();const g=document.getElementById('gate');if(g)g.remove();try{render()}catch(e){}}
function gateShow(){}
GDREADY=1;try{render()}catch(e){console.error(e)}gateShow();

/* ---- Tự đồng bộ phòng lên Make khi đổi khách/hợp đồng ---- */
function roomsPayload(){const V=a=>[...new Set(a.flatMap(x=>{x=String(x||'').trim().toLowerCase().replace(/\s+/g,' ');return x?[x,noDia(x)]:[]}))].join('|');
 return st.rooms.filter(r=>occ(r)).map(r=>{const t=firstTenant(r),ph=telOk(t?.phone||''),pr=P(r.propId)||{},ts=(r.tenants||[]).filter(x=>x&&x.name&&!/chưa ghi tên/i.test(x.name));
  const phs=[...new Set((r.tenants||[]).map(x=>telOk(x.phone||'')).filter(Boolean).flatMap(x=>[x,'84'+x.slice(1),x.slice(1)]))].join('|');
  return {room_key:String(r.name||'').trim().toUpperCase(),room_name:r.name,property_name:pr.name||'',tenant_name:t?.name||'',phone_last4:ph?ph.slice(-4):'',names:V(ts.map(x=>x.name)),phones:phs,locs:V([pr.name,pr.addr])}})}
var RSYNC={busy:false,fail:0};
async function autoSyncRooms(force){try{if(!st||RSYNC.busy||window.claude)return;const a=st.settings.ai;if(a.mode!=='B'||!hookOk())return;if(!force&&Date.now()-RSYNC.fail<300000)return;
 const rooms=roomsPayload(),h=JSON.stringify(rooms);if(!force&&sec.roomsHash===h)return;RSYNC.busy=true;
 try{await postHook({message_type:'rooms_sync',source:'logimi',auto:true,count:rooms.length,rooms,timestamp:new Date().toISOString()});sec.roomsHash=h;saveSec();RSYNC.fail=0;if(force)toast('Đã đồng bộ '+rooms.length+' phòng')}catch(e){RSYNC.fail=Date.now()}finally{RSYNC.busy=false}}catch(e){RSYNC.busy=false}}
setInterval(()=>{if(!document.hidden)autoSyncRooms()},30000);setTimeout(()=>autoSyncRooms(),5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)autoSyncRooms()});

/* ---- Khách báo đã chuyển khoản (ảnh) → xác nhận 1 chạm ---- */
var CLM={loading:false,err:'',list:null,ts:0};
function claimParse(txt){let o;try{o=JSON.parse(txt)}catch(e){throw new Error('Make chưa trả đúng định dạng. Hãy thêm nhánh zalo_paid_query theo hướng dẫn.')}
 return String(o.claims||'').split('|').filter(Boolean).map(p=>{const a=p.split('~');return {room:(a[0]||'').trim().toUpperCase(),amount:+String(a[1]||'').replace(/\D/g,'')||0,at:a[2]||'',url:a[3]||''}})}
const claimMa=s=>noDia(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
/* 2 cơ sở có thể trùng mã phòng: ưu tiên phòng có hóa đơn đúng số tiền */
function claimRoom(c){if(c.rid){const r=Rm(c.rid);if(r)return r}const l=st.rooms.filter(x=>claimMa(x.name)===claimMa(c.room)&&occ(x));return l.find(r=>c.amount&&Math.round(claimInv(r,c.amount,c.thang)?.total)===c.amount)||l.find(r=>claimInv(r,c.amount,c.thang))||l[0]}
function claimInv(r,amount,thang){const l=st.invoices.filter(i=>i.roomId===r.id&&i.status==='unpaid').sort((a,b)=>String(a.month).localeCompare(b.month));return (thang&&l.find(i=>i.month===thang))||(amount&&l.find(i=>Math.round(i.total)===amount))||l[0]||null}
function claimView(){const L=CLM.list;
 const rows=(L||[]).map((c,k)=>{const r=claimRoom(c),inv=r?claimInv(r,c.amount,c.thang):null,t=r&&firstTenant(r);
  const st2=!r?'<span class="pill c-r">Không thấy phòng</span>':!inv?'<span class="pill c-o">Không có HĐ chưa thu</span>':c.amount?(Math.round(inv.total)===c.amount?'<span class="pill c-g">Khớp số tiền</span>':'<span class="pill c-r">Lệch số tiền</span>'):'<span class="pill c-o">Chưa rõ số tiền</span>';
  return `<div class="card" style="padding:12px;margin-bottom:8px"><div class="row" style="gap:8px"><div class="f"><div class="b6">${esc(r?r.name:c.room)} · ${esc(t?.name||'—')}</div><div class="xs mut">${esc(c.at||'')}${r?' · '+esc(pName(r.propId)):''}</div></div>${st2}</div>
  <div class="sm" style="margin:6px 0">${inv?`HĐ tháng ${esc(mShort(inv.month))}: <b>${fmt(inv.total)}</b>`:''}${c.amount?` · khách ghi: <b>${fmt(c.amount)}</b>`:''}</div>
  <div class="btns">${c.url?`<a class="btn sm ol" href="${esc(c.url)}" target="_blank" rel="noopener">${ic('doc')} Xem ảnh CK</a>`:''}<button class="btn sm pri" data-act="claimOk" data-k="${k}" ${inv?'':'disabled'}>${ic('check')} Đã nhận tiền</button><button class="btn sm ol" data-act="claimSkip" data-k="${k}">Bỏ qua</button></div></div>`}).join('');
 return `<p class="sm mut">${fbOn()?'Tiền SePay nhận được nhưng chưa khớp hóa đơn sẽ hiện ở đây. Kiểm tra rồi bấm “Đã nhận tiền” để ghi hóa đơn đã thanh toán.':'Khách gửi ảnh chuyển khoản vào bot sẽ hiện ở đây. Anh đối chiếu ảnh rồi bấm “Đã nhận tiền” để hóa đơn chuyển sang đã thanh toán.'}</p>${CLM.err?`<div class="note e">${esc(CLM.err)}</div>`:''}
 <button class="btn pri w" data-act="claimFetch" ${CLM.loading?'disabled':''}>${fbOn()?(CLM.loading?'Đang tải…':ic('history')+' Cập nhật'):CLM.loading?'Đang hỏi Make…':ic('send')+' Cập nhật từ Make'}</button><div style="height:8px"></div>${L?(rows||'<div class="empty">Chưa có khách nào báo chuyển khoản.</div>'):''}`}
Object.assign(A,{claimOpen:()=>openSheet(()=>claimView(),'Khách báo đã chuyển khoản'),
 claimFetch:async()=>{if(CLM.loading)return;CLM.loading=true;CLM.err='';refreshSheet();try{const res=await postHook({message_type:'zalo_paid_query',source:'logimi',timestamp:new Date().toISOString()},true);CLM.list=claimParse(res.body);CLM.ts=Date.now()}catch(x){CLM.err=x.message}finally{CLM.loading=false;refreshSheet()}},
 claimSkip:async e=>{const c=CLM.list[+e.dataset.k];if(!c)return;CLM.list.splice(+e.dataset.k,1);refreshSheet();try{await postHook({message_type:'payment_ack',source:'logimi',room_key:c.room,confirmed:false,timestamp:new Date().toISOString()})}catch(x){}},
 claimOk:async e=>{const c=CLM.list[+e.dataset.k];if(!c)return;const r=claimRoom(c),inv=r&&claimInv(r,c.amount,c.thang);if(!inv)return toast('Không có hóa đơn chưa thu');
  markPaid(inv,'transfer');save();CLM.list.splice(+e.dataset.k,1);render();refreshSheet();toast('Đã ghi nhận thanh toán '+r.name);
  try{await postHook({message_type:'payment_ack',source:'logimi',confirmed:true,room_id:r.id,invoice_id:inv.id,room_key:c.room,month:inv.month,amount:Math.round(inv.total),tenant_name:firstTenant(r)?.name||'',content:`Đã nhận ${fmt(inv.total)} tiền phòng ${r.name} tháng ${mShort(inv.month)}. Cảm ơn bạn!`,timestamp:new Date().toISOString()})}catch(x){toast('Đã ghi nhận, nhưng chưa nhắn cảm ơn được: '+x.message)}},
 zstUnlink:e=>{const r=Rm(e.dataset.id);confirmBox('Gỡ liên kết Zalo của phòng '+esc(r.name)+'? Khách phải đăng ký lại với bot.',async()=>{try{await postHook({message_type:'zalo_unlink',source:'logimi',room_key:zstKey(r),timestamp:new Date().toISOString()});if(ui.zst){delete ui.zst.map[zstKey(r)];saveUi()}toast('Đã gỡ liên kết')}catch(x){toast('Lỗi: '+x.message)}render()},'Gỡ liên kết')}});

