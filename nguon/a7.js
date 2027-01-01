/* ---------- Kho dữ liệu Firebase (qua máy chủ riêng, trình duyệt không chạm trực tiếp cơ sở dữ liệu) ---------- */
const FB_P='__DU_AN__',FBK='logimi.fb',FB_LIST=['props','rooms','invoices','deposits','expenses','reminders','remind','notices'];
const FB={busy:null,timer:null,cho:null,S:null,nho:new Map(),dang:new Map(),noi:false};
const FB_MD={p:FB_P,ma:'',tk:'',ten:'',vai:'',tam:false,on:false,last:0,rv:0,rh:''};
function fbCfg(){const c=sec.fb||(sec.fb={});for(const k in FB_MD)if(c[k]===undefined)c[k]=FB_MD[k];if(FB_P)c.p=FB_P;return c}
const fbCo=()=>!!fbCfg().p,fbOn=()=>{const c=fbCfg();return !!(c.p&&c.on)};
const fbUrl=()=>`https://asia-southeast1-${fbCfg().p}.cloudfunctions.net/api`;
const fbShadow=()=>FB.S||(FB.S=lsGet(FBK)||{v:0,m:{}}),fbGhiShadow=()=>{lsSet(KEY,st);lsSet(FBK,FB.S)}; // luôn ghi thành cặp, để 2 tab trên cùng máy không lẫn bản của nhau
async function fbApi(lam,o){const c=fbCfg(),ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),45000);let r,j={};
 try{r=await fetch(fbUrl(),{method:'POST',headers:Object.assign({'Content-Type':'application/json'},c.tk?{Authorization:'Bearer '+c.tk}:{}),body:JSON.stringify(Object.assign({},o,{lam})),signal:ctl.signal});try{j=await r.json()}catch(e){}}
 catch(e){throw new Error(e.name==='AbortError'?'Máy chủ không phản hồi':'Không có mạng hoặc bị chặn')}finally{clearTimeout(to)}
 if(!r.ok||!j.ok)throw Object.assign(new Error(j.tin||'Máy chủ lỗi '+r.status),{need:j.ma==='DANG_NHAP',ma:j.ma});return j}

/* ----- tách dữ liệu thành từng mục, gộp theo từng mục ----- */
function fbMuc(S){const m=new Map();for(const k of Object.keys(S)){if(k==='rev'||S[k]===undefined)continue;
  if(FB_LIST.includes(k)&&Array.isArray(S[k])){S[k].forEach(o=>{if(!o||typeof o!=='object')return;if(!o.id)o.id=uid();m.set(k+'~'+o.id,JSON.stringify(o))})}else m.set('meta~'+k,JSON.stringify(S[k]))}return m}
function fbThuTu(S,m){const out={};for(const k of FB_LIST){const ids=(S[k]||[]).filter(o=>o&&o.id).map(o=>k+'~'+o.id);let pr=0;
  ids.forEach((id,n)=>{const cu=m[id]&&m[id][1]!==null?m[id][0]:null;if(cu!==null&&cu>pr){out[id]=pr=cu;return}
   let sau=null;if(cu===null)for(let t=n+1;t<ids.length;t++){const x=m[ids[t]];if(x&&x[1]!==null){if(x[0]>pr)sau=x[0];break}}out[id]=pr=sau!==null?(pr+sau)/2:Math.floor(pr)+1})}return out}
function fbKhac(){const s=fbShadow(),cur=fbMuc(st),tt=fbThuTu(st,s.m),ds=[];
 cur.forEach((j,id)=>{const b=s.m[id],i=tt[id]||0;if(!b||b[1]!==j||(b[0]||0)!==i)ds.push({id,j,i,v:b?b[2]:0})});
 for(const id in s.m)if(s.m[id][1]!==null&&!cur.has(id))ds.push({id,x:1,v:s.m[id][2]});return ds}
const fbObj=x=>x&&typeof x==='object'&&!Array.isArray(x),fbDs=x=>Array.isArray(x)&&x.every(o=>fbObj(o)&&o.id),fbS=x=>JSON.stringify(x);
/** gốc, máy này, máy kia: phần nào chỉ 1 bên sửa thì lấy bên đó; cả 2 cùng sửa 1 ô thì giữ của máy này */
function fbGop(b,l,r){if(fbS(l)===fbS(b))return r;if(fbS(r)===fbS(b)||fbS(l)===fbS(r))return l;
 if(fbObj(l)&&fbObj(r)){const B=fbObj(b)?b:{},o={};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=fbGop(B[k],l[k],r[k]);if(v!==undefined)o[k]=v}return o}
 if(fbDs(l)&&fbDs(r)){const B=new Map((fbDs(b)?b:[]).map(o=>[o.id,o])),R=new Map(r.map(o=>[o.id,o])),o=[];
  l.forEach(x=>{if(R.has(x.id))o.push(fbGop(B.get(x.id),x,R.get(x.id)));else if(!B.has(x.id)||fbS(B.get(x.id))!==fbS(x))o.push(x)});
  const L=new Set(l.map(x=>x.id));r.forEach(x=>{if(!L.has(x.id)&&(!B.has(x.id)||fbS(B.get(x.id))!==fbS(x)))o.push(x)});return o}
 return l}
function fbNhan(r,thay){const s=fbShadow(),tt=fbThuTu(st,s.m),cur=new Map();if(!thay)fbMuc(st).forEach((j,id)=>cur.set(id,{j,i:tt[id]||0}));
 const ds=r.doi.slice();if(r.lui){const co=new Set(ds.map(d=>d.id));for(const id in s.m)if(!co.has(id)){if(s.m[id][1]!==null)ds.push({id,x:1,v:0});else delete s.m[id]}}
 if(thay)s.m={};
 ds.forEach(d=>{const b=s.m[d.id]&&s.m[d.id][1]!==null?s.m[d.id][1]:undefined,c=cur.get(d.id),l=c&&c.j,re=d.x?undefined:d.j;
  if(l===b||l===re||l===undefined){if(re===undefined)cur.delete(d.id);else cur.set(d.id,{j:re,i:d.i})}
  else if(re!==undefined&&re!==b)cur.set(d.id,{j:JSON.stringify(fbGop(b&&JSON.parse(b),JSON.parse(l),JSON.parse(re))),i:d.i});
  if(d.x&&!d.v)delete s.m[d.id];else s.m[d.id]=[d.x?0:d.i,d.x?null:d.j,d.v]});
 const S={};FB_LIST.forEach(k=>{S[k]=[]});[...cur].map(([id,x])=>[id.split('~')[0],id.slice(id.indexOf('~')+1),x]).sort((a,b)=>a[2].i-b[2].i).forEach(([k,id,x])=>{if(k==='meta')S[id]=JSON.parse(x.j);else(S[k]=S[k]||[]).push(JSON.parse(x.j))});
 GDQ=1;try{st=migrate(S)||S;st.rev=Date.now();save()}finally{GDQ=0}GDSIG=gdSigOf();s.v=r.v;fbGhiShadow();
 if(ui.pid!=='all'&&!st.props.some(p=>p.id===ui.pid)){ui.pid='all';saveUi()}render();if(SH.length)refreshSheet()}
const fbMau=()=>['cb','ba'].every(i=>st.props.some(p=>p.id===i)),fbBan=()=>SH.length>0||/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||'');

/* ----- webhook Make lưu chung: máy chủ có bản mới thì lấy về, máy này vừa sửa thì đẩy lên ----- */
const fbRH=()=>hash([sec.webhook,sec.hookKey,sec.hookSecret].map(x=>x||'').join('\n')).toString(36);
async function fbRieng(rv){const c=fbCfg();
 if(rv!==null&&rv!==c.rv&&rv>0){const r=await fbApi('layRieng');if(r.r)Object.assign(sec,{webhook:r.r.webhook||'',hookKey:r.r.hookKey||'',hookSecret:r.r.hookSecret||''});c.rv=r.rv;c.rh=fbRH();saveSec();return}
 if((sec.webhook||c.rv)&&fbRH()!==c.rh){const h=fbRH(),r=await fbApi('luuRieng',{r:{webhook:sec.webhook||'',hookKey:sec.hookKey||'',hookSecret:sec.hookSecret||''}});c.rv=r.rv;c.rh=h;saveSec()}}

/* ----- đồng bộ ----- */
function fbHen(ms){clearTimeout(FB.timer);FB.timer=setTimeout(()=>{FB.timer=null;fbSync()},ms)}
function fbSync(tay){if(!fbOn()||FB.noi)return Promise.resolve();if(window.claude){gdSet('err','Đang mở trong khung xem của Claude, hãy dùng bản trên GitHub');return Promise.resolve()}
 if(FB.busy){FB.cho=1;return FB.busy}
 return FB.busy=(async()=>{clearTimeout(FB.timer);FB.timer=null;if(tay||GD.state!=='ok')gdSet('sync');
  try{const s=fbShadow();let rv=null;const hoi=async v=>{const r=await fbApi('tai',{v});rv=r.rv||0;return r};
   if(!s.v||(fbMau()&&!s.m['props~cb'])){const r=await hoi(0);if(r.v)fbNhan(r,true)}
   for(let n=0;n<6;n++){const ds=s.v?fbKhac():[];
    if(ds.length){const r=await fbApi('luu',{doi:ds});
     if(!r.xung){ds.forEach(d=>{s.m[d.id]=d.x?[0,null,r.v]:[d.i,d.j,r.v]});if(r.truoc===s.v)s.v=r.v;fbGhiShadow();if(s.v===r.v){if(!fbKhac().length)break;continue}}}
    const r=await hoi(s.v);
    if(r.doi.length||r.v!==s.v){if(!tay&&fbBan()){fbHen(4000);break}fbNhan(r)}
    if(!fbKhac().length)break}
   await fbRieng(rv);await fbDayAnh();fbCfg().last=Date.now();gdCfg().last=Date.now();saveSec();gdSet('ok');if(tay)toast('Đã đồng bộ Firebase')}
  catch(e){gdFail(e);if(e.need)fbCong('lai');else if(tay)toast(String(e.message||e))}
  finally{FB.busy=null;if(FB.cho){FB.cho=null;fbHen(800)}}})()}

/* ----- ảnh: đẩy lên rồi xóa khỏi máy, khi cần mới tải về ----- */
const PHM=Object.assign({},PH);
async function fbDayAnh(){const ks=await PHM.keys();if(!ks.length)return 0;const t=JSON.stringify(st);let n=0;
 for(const k of ks){if(!t.includes('"'+k+'"'))continue;const u=await PHM.get(k);if(!u)continue;await fbApi('luuAnh',{id:k,url:u});FB.nho.set(k,u);await PHM.del(k);n++}return n}
PH.put=(id,u)=>PHM.put(id,u);
PH.get=async id=>{if(!fbOn())return PHM.get(id);if(FB.nho.has(id))return FB.nho.get(id);const u=await PHM.get(id);if(u)return u;
 if(!FB.dang.has(id))FB.dang.set(id,fbApi('layAnh',{id}).then(r=>{if(r.url)FB.nho.set(id,r.url);return r.url||null},()=>null).finally(()=>FB.dang.delete(id)));return FB.dang.get(id)};
PH.del=async id=>{FB.nho.delete(id);await PHM.del(id);if(fbOn())fbApi('xoaAnh',{id}).catch(()=>{})};
PH.keys=async()=>{const k=await PHM.keys();return fbOn()?[...new Set([...k,...(await fbApi('dsAnh')).ds])]:k};
PH.all=async()=>{const o={};for(const k of await PH.keys()){const u=await PH.get(k);if(u)o[k]=u}return o};
PH.clear=async()=>{FB.nho.clear();await PHM.clear();if(fbOn())try{for(const id of (await fbApi('dsAnh')).ds)await fbApi('xoaAnh',{id})}catch(e){}};

/* ----- đăng nhập bằng tài khoản riêng ----- */
const fbO=(id,ten,loai,ac,v)=>`<label class="fld"><span>${ten}</span>${loai==='mk'?`<span style="position:relative;display:block"><input class="in" type="password" name="${id}" autocomplete="${ac}" autocapitalize="off" autocorrect="off" spellcheck="false" required style="padding-right:48px"><button type="button" data-act="fbMat" aria-label="Hiện mật khẩu" style="position:absolute;right:2px;top:50%;transform:translateY(-50%);width:44px;height:40px;border:0;background:none;color:var(--mut);display:grid;place-items:center;cursor:pointer">${FB_MAT}</button></span>`:`<input class="in" name="${id}" value="${esc(v||'')}" autocomplete="${ac}" autocapitalize="off" autocorrect="off" spellcheck="false" required>`}</label>`;
const FB_MAT='<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
function fbForm(tao){const c=fbCfg();return `<form data-f="${tao?'fbTao':'fbVao'}">${fbO('ten','Tên đăng nhập','','username',c.ten)}${fbO('mk',tao?'Mật khẩu (từ 6 ký tự)':'Mật khẩu','mk',tao?'new-password':'current-password')}${tao?'':`<label class="chk" style="margin:2px 0 14px"><input type="checkbox" name="nho" checked> Ghi nhớ máy này, lần sau vào thẳng</label>`}<div class="note e" data-loi hidden style="margin:0 0 12px"></div><button class="btn pri w">${tao?ic('up')+(sec.gate||fbOn()?' Lưu tài khoản':' Tạo và chuyển dữ liệu'):ic('check')+' Đăng nhập'}</button>${tao?'<button type="button" class="btn w" style="margin-top:8px" data-act="fbCoTK">Đã có tài khoản? Đăng nhập</button>':''}</form>`}
/** Màn hình chặn cả trang: máy mới, hết phiên, đã đăng xuất */
function fbCong(kieu){if(window.claude)return;let g=document.getElementById('gate');if(g&&g.dataset.fb===kieu)return;if(g)g.remove();g=document.createElement('div');g.id='gate';g.dataset.fb=kieu;const tao=kieu==='tao';
 g.innerHTML=`<div class="gbox"><div class="glogo">${ic('home')}</div><h1>${tao?'Tạo tài khoản chủ':'Chào mừng đến Logimi'}</h1><p>${tao?'Nhập tên và mật khẩu cho tài khoản chủ. Nếu đã có tài khoản chủ, nhập đúng tên cũ để đặt lại mật khẩu.':kieu==='lai'?'Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục, dữ liệu trên máy vẫn còn.':'Đăng nhập để tải toàn bộ dữ liệu về máy này.'}</p>${fbForm(tao)}<div class="gst" data-gd></div></div>`;document.body.appendChild(g);if(kieu==='lai')return;gdPaint()}
const fbMo=()=>{const g=document.getElementById('gate');if(g)g.remove()};
const fbLoi=m=>{const e=[...document.querySelectorAll('[data-loi]')].pop();if(e){e.textContent=m;e.hidden=!m}else if(m)toast(m)};
function fbPhien(r,nho){const c=fbCfg();c.tk=r.phien;c.ten=r.ten;c.vai=r.vai;c.ma='';c.tam=nho===false;try{c.tam?sessionStorage.setItem('logimi.tam','1'):sessionStorage.removeItem('logimi.tam')}catch(e){}saveSec()}
function fbBat(){const c=fbCfg(),g=gdCfg();c.on=true;c.last=g.last=Date.now();g.on=false;saveSec();GD.conflict=false;gdSet('ok')}
/** Link tạo tài khoản đã dùng rồi, hoặc người dùng đã có tài khoản: đổi sang màn hình đăng nhập */
function fbBoMa(){const c=fbCfg();c.ma='';saveSec();if(document.getElementById('gate')){if(!sec.gate&&fbOn()&&c.tk)return fbMo();fbCong(sec.gate?'moi':'lai')}else if(SH.length){SH.pop();gdForm()}}
/** lam: taoChu | dangNhap. boDrive: bỏ qua bước lấy bản mới nhất trên Drive */
async function fbVao(lam,d,boDrive){if(FB.noi)return;if(window.claude)return toast('Hãy dùng bản trên GitHub');FB.noi=true;fbLoi('');gdSet('sync');const gate=!!sec.gate,nut=[...document.querySelectorAll('form[data-f=fbTao] .pri,form[data-f=fbVao] .pri')];nut.forEach(b=>{b.disabled=true});
 try{if(!gate&&!fbOn()&&gdOn()&&!boDrive){await gdSync('manual',true);while(GD.busy)await new Promise(r=>setTimeout(r,200));
   if(GD.state==='conflict')return;
   if(GD.state!=='ok'){FB.noi=false;gdSet('idle');return confirmBox('Chưa lấy được bản mới nhất trên Google Drive. Nếu máy khác vừa sửa gì thì phần đó có thể thiếu. Vẫn chuyển dữ liệu đang có trên máy này?',()=>{closeSheet();fbVao(lam,d,true)},'Vẫn chuyển',false)}gdSet('sync')}
  fbPhien(await fbApi(lam,lam==='taoChu'?{ma:fbCfg().ma,ten:d.ten,mk:d.mk}:{ten:d.ten,mk:d.mk,nho:d.nho!==false}),d.nho);
  if(fbOn()){fbMo();closeSheet();FB.noi=false;render();return await fbSync(true)}
  let r=await fbApi('tai',{v:0});
  if(gate){if(!r.v)throw new Error('Tài khoản đã dùng được, nhưng Firebase chưa có dữ liệu. Hãy mở Logimi trên máy đang có dữ liệu, vào Menu › Đồng bộ Firebase để chuyển lên.');FB.S={v:0,m:{}};fbNhan(r,true);fbBat();gateOff();fbMo();fbHen(200);toast('Đã tải dữ liệu từ Firebase');return}
  if(!r.v){if(fbMau())throw new Error('Máy này đang là dữ liệu mẫu. Hãy chuyển từ máy có dữ liệu thật.');if(!await fbDayHet(true))r=await fbApi('tai',{v:0});else return}
  const cur=fbMuc(st),ho=new Map(r.doi.filter(d=>!d.x).map(d=>[d.id,d.j]));
  if(fbMau()||(cur.size===ho.size&&[...cur].every(([k,j])=>ho.get(k)===j))){FB.S={v:0,m:{}};fbNhan(r,true);fbBat();closeSheet();fbHen(300);toast('Đã kết nối Firebase');return}
  FB.xa=r;gdSet('conflict');const dem=k=>[...ho.keys()].filter(x=>x.startsWith(k+'~')).length;
  openSheet(()=>`<p class="sm" style="margin-top:0">Dữ liệu trên Firebase và dữ liệu trên máy này khác nhau. Chọn bản muốn giữ, bản còn lại sẽ bị thay thế.</p>
 <div class="note" style="margin:10px 0"><b>Trên Firebase:</b> ${dem('props')} cơ sở, ${dem('rooms')} phòng, ${dem('invoices')} hóa đơn</div>
 <div class="note" style="margin:10px 0"><b>Trên máy này:</b> ${st.props.length} cơ sở, ${st.rooms.length} phòng, ${st.invoices.length} hóa đơn<br>Sửa lần cuối ${esc(gdWhen(st.rev))}</div>
 <button class="btn pri w" data-act="fbLayVe">${ic('down')} Dùng dữ liệu trên Firebase</button>
 <button class="btn w" style="margin-top:8px" data-act="fbDayLen">${ic('up')} Dùng dữ liệu trên máy này</button>
 <p class="xs mut" style="margin-top:10px">Chưa chắc thì hãy đóng lại, vào Menu › Xuất JSON để sao lưu trước.</p>`,'Chọn bản dữ liệu')}
 catch(e){gdFail(e);if(!fbOn()&&GD.state==='need')gdSet('err',String(e.message||e));if(e.ma==='SAI_MA')fbBoMa();fbLoi(String(e.message||e))}finally{FB.noi=false;nut.forEach(b=>{b.disabled=false})}}
/** Đẩy toàn bộ trong 1 giao dịch, tải lại và so từng mục; khớp hết mới chuyển hẳn. Trả false nếu máy chủ vừa có dữ liệu */
async function fbDayHet(dauTien,xa){FB.S={v:0,m:{}};const v={};if(xa)xa.doi.forEach(d=>{v[d.id]=d.v;FB.S.m[d.id]=[d.x?0:d.i,d.x?null:d.j,d.v]});
 const ds=fbKhac(),chup=fbMuc(st);if(ds.length){const r=await fbApi('luu',{doi:ds,dauTien});if(r.xung){if(dauTien)return false;throw new Error('Máy khác vừa sửa, hãy thử lại')}}
 const t=await fbApi('tai',{v:0}),co=new Map(t.doi.filter(d=>!d.x).map(d=>[d.id,d.j]));
 if(co.size!==chup.size||[...chup].some(([k,j])=>co.get(k)!==j))throw new Error('Kiểm tra lại chưa khớp, dữ liệu cũ vẫn giữ nguyên. Hãy thử lại');
 FB.S={v:t.v,m:{}};t.doi.forEach(d=>{FB.S.m[d.id]=[d.x?0:d.i,d.x?null:d.j,d.v]});fbGhiShadow();fbBat();closeSheet();render();
 toast(`Đã chuyển lên Firebase, kiểm tra khớp ${chup.size} mục`);FB.noi=false;fbSync();return true}

/* ----- nối vào các chỗ đang dùng Drive, giữ nguyên bố cục ----- */
const fbGoc={menuDrive,gdForm,gdText,gdChanged,gdInvoiceUrl,gateShow,act:Object.assign({},A)};
gdText=function(){if(!fbOn())return !gdOn()&&GD.state!=='idle'&&fbCo()?({sync:'Đang kết nối…',err:GD.msg||'Lỗi kết nối',need:'Cần đăng nhập Google',conflict:'Cần chọn bản dữ liệu'}[GD.state]||fbGoc.gdText()):fbGoc.gdText();
 const c=fbCfg();return {sync:'Đang đồng bộ…',ok:'Đã đồng bộ '+gdHm(c.last),need:'Cần đăng nhập lại',err:GD.msg||'Lỗi đồng bộ'}[GD.state]||(c.last?'Lần cuối '+gdHm(c.last):'Chờ đồng bộ')};
gdChanged=function(){if(fbOn()){lsSet(FBK,fbShadow());fbHen(1200)}else fbGoc.gdChanged()};
menuDrive=function(){if(!fbCo())return fbGoc.menuDrive();const on=fbOn();
 return `<h2 class="sec">Đồng bộ Firebase</h2><section class="card" style="padding:2px 14px">${line('Firebase',`<span data-gd style="color:${gdColor()}">${esc(gdText())}</span>`,{ic:'link',col:'--o2',act:'gdForm',sub:on?'Dữ liệu tự lưu lên Firebase của bạn':'Lưu dữ liệu lên Firebase, máy nào cũng mở được'})}${on?line('Đồng bộ ngay','',{ic:'history',act:'gdNow',sub:'Kiểm tra và cập nhật hai chiều'})+line('Tài khoản','',{ic:'id',act:'fbTK',sub:fbCfg().vai==='chu'?'Thêm người dùng, đặt lại mật khẩu, khóa':'Đổi mật khẩu'}):''}</section>`};
gdForm=function(){if(!fbCo())return fbGoc.gdForm();const c=fbCfg();
 if(!fbOn()){const tao=!!c.ma;return openSheet(()=>`<p class="sm" style="margin-top:0">${tao?'Tạo xong, Logimi chép toàn bộ dữ liệu lên Firebase, kiểm tra khớp từng mục rồi mới chuyển hẳn.':'Đăng nhập để lưu dữ liệu máy này lên Firebase.'} Dự án: <b>${esc(c.p)}</b>. Chỉ tiếp tục nếu đây đúng là dự án của bạn. Dữ liệu cũ trên Drive được giữ nguyên.</p>${fbForm(tao)}`,tao?'Tạo tài khoản chủ':'Đăng nhập Logimi')}
 openSheet(()=>`<p class="sm" style="margin-top:0">Dữ liệu, ảnh và webhook lưu trong dự án Firebase <b>${esc(c.p)}</b>. Máy này đang dùng tài khoản <b>${esc(c.ten)}</b>.</p>
 <button class="btn pri w" data-act="gdNow">${ic('history')} Đồng bộ ngay</button><button class="btn w" style="margin-top:8px" data-act="gdLink">${ic('link')} Sao chép link cài máy khác</button><button class="btn dan w" style="margin-top:8px" data-act="gdOff">Đăng xuất máy này</button>`,'Firebase')};
gdInvoiceUrl=async function(inv,it){if(!fbOn())return fbGoc.gdInvoiceUrl(inv,it);
 const cv=invCanvas(inv),anh=(t,q)=>new Promise(r=>cv.toBlob(r,t,q));let b=await anh('image/png');if(b&&b.size>950000)b=await anh('image/jpeg',.9);if(!b)throw new Error('Không tạo được ảnh hóa đơn');
 const png=await new Promise((r,x)=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.onerror=x;f.readAsDataURL(b)}),sach=s=>noDia(s||'').replace(/[^A-Za-z0-9]+/g,''),rm=Rm(inv.roomId),m=String(inv.month||'');
 return fbUrl()+(await fbApi('luuHD',{inv:inv.id,png,ten:`HD${sach(rm?.name)}_${m.slice(5,7)}${m.slice(2,4)}_${sach(firstTenant(rm)?.name)||'Khach'}`})).duong};
gateShow=function(){if(!fbCo())return fbGoc.gateShow();if(sec.gate)fbCong(fbCfg().ma?'tao':'moi')};
const fbKT=d=>{d={ten:String(d.ten||'').trim().toLowerCase(),mk:String(d.mk||''),nho:d.nho};return d};
Object.assign(FORMS,{fbTao(d){d=fbKT(d);if(!/^[a-z0-9][a-z0-9._-]{1,29}$/.test(d.ten))return fbLoi('Tên đăng nhập gồm 2-30 chữ thường không dấu hoặc số');if(d.mk.length<6)return fbLoi('Mật khẩu cần từ 6 ký tự');d.nho=true;fbVao('taoChu',d)},
 fbVao(d){d=fbKT(d);if(!d.ten||!d.mk)return fbLoi('Nhập tên đăng nhập và mật khẩu');fbVao('dangNhap',d)},
 fbThem(d){d=fbKT(d);fbTKLam('themTK',d,'Đã thêm tài khoản '+d.ten)},fbDat(d,f){fbTKLam('datLaiMK',{ten:f.dataset.id,mk:d.mk},'Đã đặt lại mật khẩu cho '+f.dataset.id)},
 fbDoi(d){fbTKLam('doiMK',{cu:d.cu,mk:d.mk},'Đã đổi mật khẩu')}});

/* ----- Menu › Tài khoản ----- */
var TKS=null;
async function fbTKTai(){try{TKS=await fbApi('dsTK');const c=fbCfg();if(c.vai!==TKS.vai){c.vai=TKS.vai;saveSec()}}catch(e){if(e.need)return fbCong('lai');TKS={loi:e.message,ds:[]}}refreshSheet()}
async function fbTKLam(lam,o,xong){fbLoi('');try{await fbApi(lam,o);SH.pop();toast(xong);TKS=null;if(SH.length){refreshSheet();fbTKTai()}else closeSheet()}catch(e){if(e.need)return fbCong('lai');fbLoi(e.message)}}
function fbTKXem(){const nut=(a,t,id)=>`<button class="btn sm ol nw" data-act="${a}" data-id="${esc(id)}">${t}</button>`;if(!TKS)return '<div class="empty">Đang tải…</div>';if(TKS.loi)return `<div class="note e">${esc(TKS.loi)}</div>`;const chu=TKS.vai==='chu';
 return `<section class="card" style="padding:2px 14px;margin:0 0 12px">${TKS.ds.map(x=>`<div class="hist"><div style="flex:1"><div class="b6">${esc(x.ten)}</div><div class="xs mut">${x.vai==='chu'?'Chủ':'Quản lý'} · ${x.khoa?'<span class="rd">đang khóa</span>':x.may?'đang dùng '+x.may+' máy':'chưa đăng nhập'}</div></div>${x.ten===TKS.toi?nut('fbDoiMo','Đổi mật khẩu',x.ten):chu?nut('fbDatMo','Đặt lại',x.ten)+nut('fbKhoa',x.khoa?'Mở khóa':'Khóa',x.ten):''}</div>`).join('')}</section>
 ${chu?`<button class="btn pri w" data-act="fbThemMo">${ic('plus')} Thêm tài khoản</button><button class="btn w" style="margin-top:8px" data-act="fbXuatHet">Đăng xuất mọi máy khác</button>`:''}`}
const fbBang=(f,id,o,nut,tt)=>openSheet(()=>`<form data-f="${f}" data-id="${esc(id||'')}">${o}<div class="note e" data-loi hidden style="margin:0 0 12px"></div><button class="btn pri w">${ic('check')} ${nut}</button></form>`,tt);
Object.assign(A,{fbCoTK:()=>fbBoMa(),fbTK:()=>{TKS=null;openSheet(()=>fbTKXem(),'Tài khoản');fbTKTai()},
 fbMat:e=>{const i=e.parentNode.querySelector('input'),h=i.type==='password';i.type=h?'text':'password';e.setAttribute('aria-label',h?'Ẩn mật khẩu':'Hiện mật khẩu');e.style.color=h?'var(--o2)':'var(--mut)'},
 fbThemMo:()=>fbBang('fbThem','',fbO('ten','Tên đăng nhập','','off')+fbO('mk','Mật khẩu (từ 6 ký tự)','mk','new-password')+'<p class="xs mut" style="margin:0 0 12px">Tài khoản này dùng được mọi chức năng, trừ quản lý tài khoản.</p>','Thêm tài khoản','Thêm tài khoản'),
 fbDatMo:e=>fbBang('fbDat',e.dataset.id,fbO('mk','Mật khẩu mới (từ 6 ký tự)','mk','new-password')+'<p class="xs mut" style="margin:0 0 12px">Các máy đang dùng tài khoản này sẽ phải đăng nhập lại.</p>','Đặt lại mật khẩu','Đặt lại · '+e.dataset.id),
 fbDoiMo:()=>fbBang('fbDoi','',fbO('cu','Mật khẩu hiện tại','mk','current-password')+fbO('mk','Mật khẩu mới (từ 6 ký tự)','mk','new-password'),'Đổi mật khẩu','Đổi mật khẩu'),
 fbKhoa:e=>{const id=e.dataset.id,x=(TKS&&TKS.ds||[]).find(t=>t.ten===id);if(!x)return;if(x.khoa)return fbApi('khoaTK',{ten:id,khoa:false}).then(fbTKTai,er=>toast(er.message));confirmBox('Khóa tài khoản '+esc(id)+'? Mọi máy đang dùng tài khoản này bị đăng xuất trong vòng 1 phút.',()=>fbTKLam('khoaTK',{ten:id,khoa:true},'Đã khóa '+id),'Khóa')},
 fbXuatHet:()=>confirmBox('Đăng xuất tất cả máy khác, của mọi tài khoản? Máy này vẫn dùng bình thường.',()=>fbTKLam('dangXuatKhac',{},'Đã đăng xuất các máy khác'),'Đăng xuất')});
Object.assign(A,{gdForm:()=>gdForm(),
 gdNow:e=>{if(!fbOn())return fbGoc.act.gdNow(e);return GD.state==='need'?fbCong('lai'):fbSync(true)},
 gdLink:async e=>{if(!fbOn())return fbGoc.act.gdLink(e);const c=fbCfg(),u=location.origin+location.pathname+(FB_P?'':'#fb='+encodeURIComponent(c.p));try{await navigator.clipboard.writeText(u);toast('Đã sao chép link. Gửi cho máy khác mở')}catch(x){prompt('Sao chép link này:',u)}},
 gdOff:e=>{if(!fbOn())return fbGoc.act.gdOff(e);confirmBox('Đăng xuất máy này? Dữ liệu trên Firebase vẫn còn, bản lưu trên máy này sẽ được xóa.',async()=>{closeSheet();while(FB.busy)await FB.busy;await fbSync();if(GD.state!=='ok'||fbKhac().length)return toast('Còn phần chưa lên được Firebase, chưa đăng xuất. Kiểm tra mạng rồi thử lại');await fbApi('dangXuat').catch(()=>{});fbXoaMay()},'Đăng xuất')},
 fbLayVe:()=>{const r=FB.xa;if(!r)return;closeSheet();FB.S={v:0,m:{}};fbNhan(r,true);fbBat();fbHen(300);toast('Đã tải dữ liệu từ Firebase')},
 fbDayLen:async()=>{const r=FB.xa;if(!r)return;closeSheet();FB.noi=true;gdSet('sync');try{await fbDayHet(false,r)}catch(e){gdFail(e);toast(String(e.message||e))}finally{FB.noi=false}},
 claimFetch:async e=>{await fbGoc.act.claimFetch(e);if(!fbOn())return;try{const r=await fbApi('tienCho');CLM.list=r.ds.map(x=>({room:x.phong,amount:x.tien,at:'SePay '+gdWhen(x.luc),url:'',sp:x.id})).concat(CLM.list||[])}catch(x){CLM.err=CLM.err||x.message}refreshSheet()},
 claimOk:async e=>{const c=(CLM.list||[])[+e.dataset.k];const p=fbGoc.act.claimOk(e);if(c&&c.sp&&!CLM.list.includes(c))fbApi('tienXong',{id:c.sp}).catch(()=>{});return p},
 claimSkip:async e=>{const c=(CLM.list||[])[+e.dataset.k];if(c&&c.sp){CLM.list.splice(+e.dataset.k,1);refreshSheet();return fbApi('tienXong',{id:c.sp}).catch(()=>{})}return fbGoc.act.claimSkip(e)}});

/** Xóa bản lưu trên máy này (đã có đủ trên Firebase) rồi về màn hình đăng nhập */
function fbXoaMay(){const c=fbCfg();clearTimeout(FB.timer);Object.assign(c,{on:false,tk:'',vai:'',tam:false,rv:0,rh:''});sec.webhook=sec.hookKey=sec.hookSecret='';sec.gate=true;sec.gateDone=false;saveSec();FB.S=null;FB.nho.clear();PHM.clear();try{localStorage.removeItem(FBK);localStorage.removeItem(KEY)}catch(e){}location.reload()}
window.addEventListener('hashchange',()=>{if(/[#&](fb|ma)=/.test(location.hash))location.reload()}); // dán link cài vào tab đang mở: trình duyệt không tự tải lại
document.addEventListener('visibilitychange',()=>{if(fbOn()){if(document.hidden){if(FB.timer)fbSync()}else fbHen(300)}});
window.addEventListener('online',()=>{if(fbOn())fbHen(500)});
setInterval(()=>{if(fbOn()&&!document.hidden&&GD.state!=='need')fbSync()},60000);
(function(){const h=location.hash,m=/[#&]fb=([a-z][a-z0-9-]{4,28}[a-z0-9])(?:&|$)/.exec(h),k=/[#&]ma=([a-f0-9]{32,64})(?:&|$)/.exec(h),c=fbCfg();let moi=false;
 if(m&&!c.p){c.p=m[1];moi=true}if(m&&k&&c.p===m[1]){c.ma=k[1];moi=true}if(moi)saveSec();
 if(m)try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
 if(!fbCo()||window.claude)return;
 let het=false;try{het=c.on&&c.tam&&!sessionStorage.getItem('logimi.tam')}catch(e){} // máy không ghi nhớ: đóng trình duyệt là hết
 if(het){fbShadow();if(!fbKhac().length)return fbXoaMay();c.tk='';saveSec()}
 const g=document.getElementById('gate');if(g)g.remove();
 if(c.ma&&(sec.gate||fbOn()))fbCong('tao');else if(sec.gate)gateShow();else if((moi||FB_P)&&!fbOn())setTimeout(()=>gdForm(),400);render();
 if(fbOn()){fbShadow();if(het)fbCong('lai');else if(!c.ma)setTimeout(()=>fbSync(),400)}})();
