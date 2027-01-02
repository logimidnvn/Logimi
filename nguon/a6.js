/* ---------- Đồng bộ Google Drive ---------- */
const GD_FILE='Logimi - dữ liệu.json',GD_PH='Logimi - ảnh.json',GD_SCOPE='https://www.googleapis.com/auth/drive.file';
const GD={tok:'',exp:0,client:null,cid:'',cb:null,eb:null,busy:false,pending:false,timer:null,state:'idle',msg:'',conflict:false,remote:null};
function gdCfg(){sec.gd=Object.assign({cid:'',on:false,base:0,fileId:'',phHash:'',last:0,who:''},sec.gd||{});return sec.gd}
function gdOn(){if(fbCo())return false;const c=gdCfg();return !!(c.on&&c.cid)}
const gdHm=t=>new Date(t).toLocaleTimeString('vi-VN',{hour:'2-digit',minute:'2-digit'});
const gdWhen=t=>{try{return new Date(t).toLocaleString('vi-VN',{hour:'2-digit',minute:'2-digit',day:'2-digit',month:'2-digit',year:'numeric'})}catch(e){return ''}};
function gdText(){const c=gdCfg();if(!gdOn())return 'Chưa kết nối';
 switch(GD.state){case 'sync':return 'Đang đồng bộ…';case 'ok':return 'Đã đồng bộ '+gdHm(c.last);case 'need':return 'Cần đăng nhập lại';case 'conflict':return 'Cần chọn bản dữ liệu';case 'err':return GD.msg||'Lỗi đồng bộ';default:return c.last?'Lần cuối '+gdHm(c.last):'Chờ đồng bộ'}}
function gdColor(){return {ok:'var(--g)',need:'var(--o2)',conflict:'var(--o2)',err:'#C0392B'}[GD.state]||'var(--mut)'}
function gdPaint(){document.querySelectorAll('[data-gd]').forEach(el=>{el.textContent=gdText();el.style.color=gdColor()})}
function gdSet(s,m){GD.state=s;GD.msg=m||'';try{gdPaint()}catch(e){}}
function gdFail(e){console.warn('Drive',e);if(e&&e.need)return gdSet('need');
 const m=String((e&&e.message)||e||'');gdSet('err',/Failed to fetch|NetworkError|Load failed/i.test(m)?'Không có mạng hoặc bị chặn':m.slice(0,80))}

function gdLoadLib(){return new Promise((res,rej)=>{if(window.google&&google.accounts&&google.accounts.oauth2)return res();
 const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=()=>res();
 s.onerror=()=>rej(new Error('Không tải được thư viện đăng nhập Google'));document.head.appendChild(s)})}
function gdToken(it){const c=gdCfg();
 if(GD.tok&&Date.now()<GD.exp-60000)return Promise.resolve(GD.tok);
 return gdLoadLib().then(()=>new Promise((res,rej)=>{
  const tm=setTimeout(()=>rej(Object.assign(new Error('Cần đăng nhập lại Google'),{need:true})),it?120000:12000);
  try{
   if(!GD.client||GD.cid!==c.cid){GD.cid=c.cid;GD.client=google.accounts.oauth2.initTokenClient({client_id:c.cid,scope:GD_SCOPE,callback:r=>GD.cb&&GD.cb(r),error_callback:e=>GD.eb&&GD.eb(e)})}
   GD.cb=r=>{clearTimeout(tm);if(r&&r.access_token){GD.tok=r.access_token;GD.exp=Date.now()+(+r.expires_in||3600)*1000;res(GD.tok)}else rej(Object.assign(new Error((r&&(r.error_description||r.error))||'Google từ chối đăng nhập'),{need:true}))};
   GD.eb=e=>{clearTimeout(tm);rej(Object.assign(new Error(e&&e.type==='popup_closed'?'Bạn đã đóng cửa sổ đăng nhập':'Không mở được cửa sổ đăng nhập Google'),{need:true}))};
   GD.client.requestAccessToken({prompt:it&&!c.who?'consent':''});
  }catch(e){clearTimeout(tm);rej(e)}}))}
async function gdApi(url,opt,it){const tk=await gdToken(it);opt=opt||{};
 const r=await fetch(url,Object.assign({},opt,{headers:Object.assign({Authorization:'Bearer '+tk},opt.headers||{})}));
 if(r.status===401){GD.tok='';GD.exp=0;throw Object.assign(new Error('Phiên Google hết hạn'),{need:true})}
 if(!r.ok){let m='';try{m=(await r.json()).error.message}catch(e){}if(r.status===403&&/not been used|disabled/i.test(m))m='Chưa bật Google Drive API trong dự án';throw new Error('Drive '+r.status+(m?': '+m:''))}
 return r}
async function gdFind(name,it){const q=encodeURIComponent(`name='${name.replace(/'/g,"\\'")}' and trashed=false`);
 const r=await gdApi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=${encodeURIComponent('files(id,modifiedTime,appProperties)')}&orderBy=${encodeURIComponent('modifiedTime desc')}&pageSize=5`,{},it);
 const j=await r.json();return (j.files||[])[0]||null}
async function gdPut(name,text,id,props,it){const b='lgm'+Math.random().toString(36).slice(2),meta=JSON.stringify({name,mimeType:'application/json',appProperties:props});
 const body=`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${text}\r\n--${b}--`;
 const url='https://www.googleapis.com/upload/drive/v3/files'+(id?'/'+id:'')+'?uploadType=multipart&fields='+encodeURIComponent('id,modifiedTime,appProperties');
 const r=await gdApi(url,{method:id?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body},it);return r.json()}
async function gdRead(id,it){const r=await gdApi(`https://www.googleapis.com/drive/v3/files/${id}?alt=media`,{},it);const o=JSON.parse(await r.text());
 if(!o||!o.data||!Array.isArray(o.data.rooms))throw new Error('File trên Drive không đúng định dạng Logimi');return o}

function gdMark(rev){const c=gdCfg();c.base=rev;c.last=Date.now();c.who='1';saveSec()}
async function gdPush(id,it){const c=gdCfg(),rev=st.rev||Date.now();st.rev=rev;
 const text=JSON.stringify({app:'logimi',ver:2,exported:new Date().toISOString(),data:st});
 const j=await gdPut(GD_FILE,text,id,{rev:String(rev)},it);c.fileId=j.id;gdMark(rev)}
async function gdApply(o,rev){GDQ=1;try{st=migrate(o.data);st.rev=rev;save()}finally{GDQ=0}GDSIG=gdSigOf();gdMark(rev);
 if(ui.pid!=='all'&&!st.props.some(p=>p.id===ui.pid)){ui.pid='all';saveUi()}render();if(SH.length)refreshSheet()}
async function gdPull(f,rr,it){const o=await gdRead(f.id,it);await gdApply(o,rr||+o.data.rev||Date.now())}

async function gdPhotos(force,it){const c=gdCfg(),keys=(await PH.keys()).sort(),lh=hash(keys.join('|')).toString(36);
 if(!force&&lh===c.phHash)return;
 const f=await gdFind(GD_PH,it),rh=f&&f.appProperties?f.appProperties.ph||'':'';
 if(f&&rh&&rh!==lh){const t=await (await gdApi(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`,{},it)).text();let rem={};try{rem=JSON.parse(t)||{}}catch(e){}
  for(const [k,v] of Object.entries(rem))if(!keys.includes(k)&&typeof v==='string'){await PH.put(k,v);keys.push(k)}keys.sort()}
 const nh=hash(keys.join('|')).toString(36);
 if(nh!==rh&&keys.length){const all=await PH.all();await gdPut(GD_PH,JSON.stringify(all),f?f.id:null,{ph:nh},it)}
 c.phHash=nh;saveSec();if(document.querySelector('img[data-ph]'))fillPhotos()}

async function gdSync(mode,it){const c=gdCfg();if(!gdOn())return;
 if(window.claude)return gdSet('err','Đang mở trong khung xem của Claude, hãy dùng bản trên GitHub');
 if(GD.conflict&&mode==='auto')return;
 if(GD.busy){GD.pending=true;return}
 GD.busy=true;clearTimeout(GD.timer);GD.timer=null;gdSet('sync');
 try{
  const f=await gdFind(GD_FILE,it),lr=st.rev||0;
  if(sec.gate){if(!f)throw new Error('Không thấy dữ liệu Logimi trong Drive của tài khoản này. Hãy đăng nhập đúng Gmail đã dùng ở máy chính.');c.fileId=f.id;await gdPull(f,+((f.appProperties||{}).rev)||0,it);await gdPhotos(true,it);gateOff();GD.conflict=false;gdSet('ok');toast('Đã tải dữ liệu từ Drive');return}
  if(!f){await gdPush(null,it)}
  else{c.fileId=f.id;const rr=+((f.appProperties||{}).rev)||0;
   if(!c.base){if(rr&&rr===lr)gdMark(rr);else{await gdConflict(f,rr,lr,it);return}}
   else if(rr===c.base){if(lr!==c.base)await gdPush(f.id,it);else gdMark(rr)}
   else if(lr===c.base){await gdPull(f,rr,it)}
   else{await gdConflict(f,rr,lr,it);return}}
  await gdPhotos(mode==='manual',it);
  GD.conflict=false;gdSet('ok');if(mode==='manual')toast('Đã đồng bộ Google Drive');
 }catch(e){gdFail(e);if(mode==='manual'&&GD.msg)toast(GD.msg)}
 finally{GD.busy=false;if(GD.pending){GD.pending=false;gdDebounce(1500)}}}
function gdDebounce(ms){clearTimeout(GD.timer);GD.timer=setTimeout(()=>{GD.timer=null;gdSync('auto',false)},ms)}
function gdChanged(){if(gdOn()&&!GD.conflict)gdDebounce(4000)}

async function gdConflict(f,rr,lr,it){GD.conflict=true;gdSet('conflict');let cnt='không đọc được',rem=null;
 try{rem=await gdRead(f.id,it);const d=rem.data;cnt=`${(d.props||[]).length} cơ sở, ${(d.rooms||[]).length} phòng`}catch(e){if(e&&e.need)throw e}
 GD.remote={o:rem,rev:rr||(rem&&+rem.data.rev)||Date.now(),id:f.id,mod:f.modifiedTime};
 openSheet(()=>`<p class="sm" style="margin-top:0">Dữ liệu trên Google Drive và dữ liệu trên máy này khác nhau. Chọn bản muốn giữ, bản còn lại sẽ bị thay thế.</p>
 <div class="note" style="margin:10px 0"><b>Trên Drive:</b> ${esc(cnt)}<br>Cập nhật ${esc(gdWhen(f.modifiedTime))}</div>
 <div class="note" style="margin:10px 0"><b>Trên máy này:</b> ${st.props.length} cơ sở, ${st.rooms.length} phòng<br>Sửa lần cuối ${esc(gdWhen(st.rev))}</div>
 <button class="btn pri w" data-act="gdUseDrive">${ic('down')} Dùng dữ liệu trên Drive</button>
 <button class="btn w" style="margin-top:8px" data-act="gdUseLocal">${ic('up')} Dùng dữ liệu trên máy này</button>
 <p class="xs mut" style="margin-top:10px">Chưa chắc thì hãy đóng lại, vào Menu › Xuất JSON để sao lưu trước.</p>`,'Chọn bản dữ liệu')}

function menuDrive(){const on=gdOn();
 return `<h2 class="sec">Đồng bộ Google Drive</h2><section class="card" style="padding:2px 14px">${line('Google Drive',`<span data-gd style="color:${gdColor()}">${esc(gdText())}</span>`,{ic:'link',col:'--o2',act:'gdForm',sub:on?'Dữ liệu tự lưu lên Drive của bạn':'Lưu dữ liệu lên Drive, máy nào cũng mở được'})}${on?line('Đồng bộ ngay','',{ic:'history',act:'gdNow',sub:'Kiểm tra và cập nhật hai chiều'}):''}</section>`}
function gdForm(){const c=gdCfg(),on=gdOn();
 openSheet(()=>`<form data-f="saveGd"><p class="sm" style="margin-top:0">Logimi lưu dữ liệu thành file trong Google Drive của bạn (${esc(GD_FILE)}, ảnh ở ${esc(GD_PH)}). Máy khác đăng nhập cùng Google sẽ thấy lại toàn bộ. Khóa API và webhook không được tải lên.</p>
 ${F('OAuth Client ID',I('cid',c.cid,{ph:'123456-abc.apps.googleusercontent.com',req:1}))}
 <details class="note" style="margin:6px 0 12px"><summary class="b6">Cách lấy Client ID (làm 1 lần, miễn phí)</summary><ol class="sm" style="padding-left:18px;margin:8px 0 0;line-height:1.5">
 <li>Mở console.cloud.google.com, đăng nhập Gmail của bạn, tạo Project mới (tên tùy ý).</li>
 <li>Vào APIs &amp; Services › Library, tìm “Google Drive API” và bấm Enable.</li>
 <li>Vào OAuth consent screen (hoặc Google Auth Platform): chọn External, điền tên app và email. Ở mục Test users, thêm chính Gmail của bạn.</li>
 <li>Vào Credentials › Create credentials › OAuth client ID › loại Web application.</li>
 <li>Ở Authorized JavaScript origins, thêm đúng địa chỉ: <b>${esc(location.origin)}</b> (không có dấu / ở cuối).</li>
 <li>Tạo xong, copy Client ID và dán vào ô trên.</li></ol>
 <p class="xs mut" style="margin:8px 0 0">Logimi chỉ xin quyền drive.file: chỉ thấy file do chính nó tạo, không đọc được file khác trong Drive của bạn.</p></details>
 <button class="btn pri w">${ic('link')} ${on?'Lưu & đồng bộ lại':'Kết nối Google Drive'}</button></form>
 ${on?`<button class="btn w" style="margin-top:8px" data-act="gdLink">${ic('link')} Sao chép link cài máy khác</button><button class="btn dan w" style="margin-top:8px" data-act="gdOff">Ngắt kết nối</button>`:''}`,'Google Drive')}

Object.assign(FORMS,{saveGd(d){const cid=(d.cid||'').trim();if(!/\.apps\.googleusercontent\.com$/.test(cid))return toast('Client ID phải kết thúc bằng .apps.googleusercontent.com');
 const c=gdCfg();if(c.cid!==cid){c.base=0;c.fileId='';c.phHash='';c.who='';GD.tok='';GD.exp=0;GD.client=null}c.cid=cid;c.on=true;saveSec();closeSheet();GD.conflict=false;gdSet('sync');render();gdSync('manual',true)}});
Object.assign(A,{zaloStatus:()=>{ZST.err='';openSheet(()=>zstView(),'Ai đã đăng ký bot Zalo')},
 zstFetch:async()=>{if(ZST.loading)return;ZST.loading=true;ZST.err='';refreshSheet();try{const res=await postHook({message_type:'zalo_status_query',source:'logimi',timestamp:new Date().toISOString()},true);ui.zst={ts:Date.now(),map:zstParse(res.body)};saveUi()}catch(x){ZST.err=x.message}finally{ZST.loading=false;refreshSheet()}},
 zstInvite:async e=>{const r=Rm(e.dataset.id),t=firstTenant(r),pn=pName(r.propId),bot=st.settings.ai.botName||'Bot Logimi',nm=t?.name||'anh/chị';
  const txt=`Chào ${nm}, mình là chủ trọ ${pn}. Để nhận thông báo và hóa đơn qua Zalo, anh/chị mở "${bot}" trên Zalo và nhắn theo mẫu:\nHọ tên hoặc SĐT - Mã phòng - Cơ sở\nVí dụ: ${nm} - ${r.name} - ${pn}\nCảm ơn anh/chị!`;
  try{await navigator.clipboard.writeText(txt);toast('Đã sao chép lời mời')}catch(x){prompt('Sao chép lời mời:',txt)}const ph=telOk(t?.phone||'');if(ph)window.open('https://zalo.me/'+ph,'_blank','noopener')},
 bulkOne:async e=>{const b=BULK,k=+e.dataset.k;if(!b||b.running||b.one)return;const it=b.items[k];if(!it)return;b.one=1;b.res[k]={run:1};refreshSheet();const r=await autoSend(it,compose(it,b.tone),b.tone,true);b.res[k]=r;b.one=0;if(b.items.every((x,i)=>b.res[i]&&b.res[i].ok))b.fin=true;refreshSheet();render();toast(r.ok?'Đã gửi':'Gửi thất bại: '+(r.err||''))},
 gateGo:()=>{const v=(($('#gateCid')||{}).value||'').trim(),w=(($('#gateHook')||{}).value||'').trim();if(!/^https:\/\/\S+$/i.test(w))return toast('Nhập Webhook URL (bắt đầu bằng https://)');if(!/\.apps\.googleusercontent\.com$/i.test(v))return toast('Nhập OAuth Client ID của Google Drive');sec.webhook=w;saveSec();FORMS.saveGd({cid:v})},gateImp:()=>jsonImport(),gateSample:()=>confirmBox('Dùng dữ liệu mẫu? Bạn vẫn có thể nhập dữ liệu thật sau trong Menu.',()=>{st=seed();ui.pid='all';saveUi();gateOff()},'Dùng mẫu'),
 gdLink:async()=>{const u=location.origin+location.pathname+'#cid='+encodeURIComponent(gdCfg().cid);try{await navigator.clipboard.writeText(u);toast('Đã sao chép link. Gửi cho máy khác mở')}catch(e){prompt('Sao chép link này:',u)}},gdForm:()=>gdForm(),gdNow:()=>{GD.conflict=false;gdSync('manual',true)},
 gdOff:()=>confirmBox('Ngắt kết nối Google Drive? Dữ liệu trên máy giữ nguyên, file trên Drive không bị xóa.',()=>{const c=gdCfg();c.on=false;c.base=0;c.who='';c.phHash='';saveSec();GD.tok='';GD.exp=0;GD.conflict=false;closeSheet();gdSet('idle');done('Đã ngắt kết nối Google Drive')},'Ngắt kết nối'),
 gdUseDrive:async()=>{const r=GD.remote;if(!r||!r.o)return toast('Không đọc được dữ liệu trên Drive');closeSheet();GD.conflict=false;gdSet('sync');
  try{await gdApply(r.o,r.rev);await gdPhotos(true,true);gdSet('ok');toast('Đã tải dữ liệu từ Drive')}catch(e){gdFail(e)}},
 gdUseLocal:async()=>{const r=GD.remote;if(!r)return;closeSheet();GD.conflict=false;gdSet('sync');
  try{st.rev=Date.now();save();await gdPush(r.id,true);await gdPhotos(true,true);gdSet('ok');toast('Đã ghi dữ liệu lên Drive')}catch(e){gdFail(e)}}});

document.addEventListener('visibilitychange',()=>{if(!gdOn())return;if(document.hidden){if(GD.timer){clearTimeout(GD.timer);GD.timer=null;gdSync('auto',false)}}else gdDebounce(1000)});
window.addEventListener('online',()=>{if(gdOn())gdDebounce(1500)});
setInterval(()=>{if(gdOn()&&!document.hidden)gdSync('auto',false)},300000);
setTimeout(()=>{if(gdOn())gdSync('auto',false)},2500);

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
function gateShow(){if(!sec.gate||document.getElementById('gate'))return;let cid=gdCfg().cid||'';try{const m=/[#&]cid=([^&]+)/.exec(location.hash);if(m)cid=decodeURIComponent(m[1])}catch(e){}
 const g=document.createElement('div');g.id='gate';g.innerHTML=`<div class="gbox"><div class="glogo">${ic('home')}</div><h1>Chào mừng đến Logimi</h1><p>Máy này chưa có dữ liệu. Nhập Webhook URL và OAuth Client ID, rồi đăng nhập Google Drive (cùng Gmail với máy chính) để tải toàn bộ dữ liệu về.</p><label class="fld"><span>Webhook URL (Make)</span><input class="in" id="gateHook" value="${esc(sec.webhook||'')}" placeholder="https://hook.eu1.make.com/..." autocapitalize="off" autocorrect="off" inputmode="url"></label><label class="fld"><span>OAuth Client ID (Google Drive)</span><input class="in" id="gateCid" value="${esc(cid)}" placeholder="123456-abc.apps.googleusercontent.com" autocapitalize="off" autocorrect="off"></label><button class="btn pri w" data-act="gateGo">${ic('link')} Kết nối Google Drive</button><div class="gst" data-gd>${esc(gdText())}</div><button class="btn w" data-act="gateImp">${ic('up')} Nhập từ file JSON</button><button class="gl" data-act="gateSample">Xem thử bằng dữ liệu mẫu</button><p class="xs mut">Mẹo: ở máy chính, vào Menu › Đồng bộ Google Drive › Sao chép link cài máy khác, gửi link cho máy mới là xong, không cần gõ Client ID.</p></div>`;document.body.appendChild(g)}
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
function claimRoom(c){const l=st.rooms.filter(x=>claimMa(x.name)===claimMa(c.room)&&occ(x));return l.find(r=>c.amount&&Math.round(claimInv(r,c.amount)?.total)===c.amount)||l.find(r=>claimInv(r,c.amount))||l[0]}
function claimInv(r,amount){const l=st.invoices.filter(i=>i.roomId===r.id&&i.status==='unpaid').sort((a,b)=>String(a.month).localeCompare(b.month));return (amount&&l.find(i=>Math.round(i.total)===amount))||l[0]||null}
function claimView(){const L=CLM.list;
 const rows=(L||[]).map((c,k)=>{const r=claimRoom(c),inv=r?claimInv(r,c.amount):null,t=r&&firstTenant(r);
  const st2=!r?'<span class="pill c-r">Không thấy phòng</span>':!inv?'<span class="pill c-o">Không có HĐ chưa thu</span>':c.amount?(Math.round(inv.total)===c.amount?'<span class="pill c-g">Khớp số tiền</span>':'<span class="pill c-r">Lệch số tiền</span>'):'<span class="pill c-o">Chưa rõ số tiền</span>';
  return `<div class="card" style="padding:12px;margin-bottom:8px"><div class="row" style="gap:8px"><div class="f"><div class="b6">${esc(r?r.name:c.room)} · ${esc(t?.name||'—')}</div><div class="xs mut">${esc(c.at||'')}${r?' · '+esc(pName(r.propId)):''}</div></div>${st2}</div>
  <div class="sm" style="margin:6px 0">${inv?`HĐ tháng ${esc(mShort(inv.month))}: <b>${fmt(inv.total)}</b>`:''}${c.amount?` · khách ghi: <b>${fmt(c.amount)}</b>`:''}</div>
  <div class="btns">${c.url?`<a class="btn sm ol" href="${esc(c.url)}" target="_blank" rel="noopener">${ic('doc')} Xem ảnh CK</a>`:''}<button class="btn sm pri" data-act="claimOk" data-k="${k}" ${inv?'':'disabled'}>${ic('check')} Đã nhận tiền</button><button class="btn sm ol" data-act="claimSkip" data-k="${k}">Bỏ qua</button></div></div>`}).join('');
 return `<p class="sm mut">${fbOn()?'Tiền SePay nhận được nhưng chưa khớp hóa đơn sẽ hiện ở đây. Kiểm tra rồi bấm “Đã nhận tiền” để ghi hóa đơn đã thanh toán.':'Khách gửi ảnh chuyển khoản vào bot sẽ hiện ở đây. Anh đối chiếu ảnh rồi bấm “Đã nhận tiền” để hóa đơn chuyển sang đã thanh toán.'}</p>${CLM.err?`<div class="note e">${esc(CLM.err)}</div>`:''}
 <button class="btn pri w" data-act="claimFetch" ${CLM.loading?'disabled':''}>${fbOn()?(CLM.loading?'Đang tải…':ic('history')+' Cập nhật'):CLM.loading?'Đang hỏi Make…':ic('send')+' Cập nhật từ Make'}</button><div style="height:8px"></div>${L?(rows||'<div class="empty">Chưa có khách nào báo chuyển khoản.</div>'):''}`}
Object.assign(A,{claimOpen:()=>openSheet(()=>claimView(),'Khách báo đã chuyển khoản'),
 claimFetch:async()=>{if(CLM.loading)return;CLM.loading=true;CLM.err='';refreshSheet();try{const res=await postHook({message_type:'zalo_paid_query',source:'logimi',timestamp:new Date().toISOString()},true);CLM.list=claimParse(res.body);CLM.ts=Date.now()}catch(x){CLM.err=x.message}finally{CLM.loading=false;refreshSheet()}},
 claimSkip:async e=>{const c=CLM.list[+e.dataset.k];if(!c)return;CLM.list.splice(+e.dataset.k,1);refreshSheet();try{await postHook({message_type:'payment_ack',source:'logimi',room_key:c.room,confirmed:false,timestamp:new Date().toISOString()})}catch(x){}},
 claimOk:async e=>{const c=CLM.list[+e.dataset.k];if(!c)return;const r=claimRoom(c),inv=r&&claimInv(r,c.amount);if(!inv)return toast('Không có hóa đơn chưa thu');
  markPaid(inv,'transfer');save();CLM.list.splice(+e.dataset.k,1);render();refreshSheet();toast('Đã ghi nhận thanh toán '+r.name);
  try{await postHook({message_type:'payment_ack',source:'logimi',confirmed:true,room_key:c.room,month:inv.month,amount:Math.round(inv.total),tenant_name:firstTenant(r)?.name||'',content:`Đã nhận ${fmt(inv.total)} tiền phòng ${r.name} tháng ${mShort(inv.month)}. Cảm ơn bạn!`,timestamp:new Date().toISOString()})}catch(x){toast('Đã ghi nhận, nhưng chưa nhắn cảm ơn được: '+x.message)}},
 zstUnlink:e=>{const r=Rm(e.dataset.id);confirmBox('Gỡ liên kết Zalo của phòng '+esc(r.name)+'? Khách phải đăng ký lại với bot.',async()=>{try{await postHook({message_type:'zalo_unlink',source:'logimi',room_key:zstKey(r),timestamp:new Date().toISOString()});if(ui.zst){delete ui.zst.map[zstKey(r)];saveUi()}toast('Đã gỡ liên kết')}catch(x){toast('Lỗi: '+x.message)}render()},'Gỡ liên kết')}});

/* ---------- Ảnh hóa đơn lên Drive (link công khai cho bot Zalo) ---------- */
const GD_INVDIR='Logimi - hóa đơn';
async function gdInvFolder(it){const c=gdCfg();if(c.invDir)return c.invDir;
 const q=encodeURIComponent(`name='${GD_INVDIR}' and mimeType='application/vnd.google-apps.folder' and trashed=false`);
 let j=await (await gdApi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1`,{},it)).json(),id=(j.files||[])[0]?.id;
 if(!id){const r=await gdApi('https://www.googleapis.com/drive/v3/files?fields=id',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:GD_INVDIR,mimeType:'application/vnd.google-apps.folder'})},it);id=(await r.json()).id}
 c.invDir=id;saveSec();return id}
async function gdInvoiceUrl(inv,it){
 const cv=invCanvas(inv),blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)throw new Error('Không tạo được ảnh hóa đơn');
 const rm=Rm(inv.roomId),ten=noDia(firstTenant(rm)?.name||'').replace(/[^A-Za-z0-9]+/g,''),mm=String(inv.month||'').slice(5,7),yy=String(inv.month||'').slice(2,4),name=`HD${noDia(rm?.name||'').replace(/[^A-Za-z0-9]+/g,'')}_${mm}${yy}_${ten||'Khach'}.png`;
 let dir;try{dir=await gdInvFolder(it)}catch(e){const c=gdCfg();c.invDir='';throw e}
 const q=encodeURIComponent(`appProperties has { key='inv' and value='${inv.id}' } and '${dir}' in parents and trashed=false`);
 const f=((await (await gdApi(`https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id)&pageSize=1`,{},it)).json()).files||[])[0];
 const b='lgi'+Math.random().toString(36).slice(2),meta=JSON.stringify(f?{name,appProperties:{inv:String(inv.id)}}:{name,parents:[dir],mimeType:'image/png',appProperties:{inv:String(inv.id)}});
 const body=new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: image/png\r\n\r\n`,blob,`\r\n--${b}--`]);
 const r=await gdApi('https://www.googleapis.com/upload/drive/v3/files'+(f?'/'+f.id:'')+'?uploadType=multipart&fields=id',{method:f?'PATCH':'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body},it);
 const id=(await r.json()).id;
 if(!f)await gdApi(`https://www.googleapis.com/drive/v3/files/${id}/permissions`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({role:'reader',type:'anyone'})},it);
 return `https://lh3.googleusercontent.com/d/${id}=w1080?f=hoadon.png`}
