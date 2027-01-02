let AUTO={n:0,items:[],running:false,blocked:false};
/* ===== Logimi — phần 1: tiện ích, QR, Excel, lưu trữ, dữ liệu mẫu, tính tiền ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=n=>Math.round(+n||0).toLocaleString('vi-VN');
const fmt=n=>num(n)+'đ';
const uid=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const parseD=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,(m||1)-1,d||1)};
const days=(a,b)=>Math.round((parseD(b)-parseD(a))/864e5);
const addD=(s,k)=>{const d=parseD(s);d.setDate(d.getDate()+k);return dstr(d)};
const addM=(m,k)=>{let [y,mo]=m.split('-').map(Number);mo+=k;while(mo>12){mo-=12;y++}while(mo<1){mo+=12;y--}return y+'-'+pad(mo)};
const endM=m=>{const [y,mo]=m.split('-').map(Number);return m+'-'+pad(new Date(y,mo,0).getDate())};
const mLbl=m=>'Tháng '+m.slice(5)+'/'+m.slice(0,4);
const mShort=m=>m.slice(5)+'/'+m.slice(0,4);
const dLbl=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const tsLbl=t=>{const d=new Date(t);return pad(d.getDate())+'/'+pad(d.getMonth()+1)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const noDia=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D');
const sum=(a,f)=>a.reduce((s,x)=>s+(+f(x)||0),0);
const given=n=>{const p=String(n||'').trim().split(/\s+/);return p[p.length-1]||''};
const telOk=p=>String(p||'').replace(/\D/g,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

const IC={
grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
bill:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
chart:'<path d="M3 17l5-5 4 4 8-9"/><path d="M15 7h5v5"/>',
dots:'<circle cx="12" cy="5" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="12" cy="19" r="1.3"/>',
wrench:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
plus:'<path d="M12 5v14M5 12h14"/>',left:'<path d="M15 18l-6-6 6-6"/>',right:'<path d="M9 18l6-6-6-6"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
bike:'<circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-7h5l3 7M10 10 8 6H6M15 10l1-3h2"/>',
phone:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
trash:'<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
doc:'<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
list:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
down:'<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
up:'<path d="M12 21V9M7 14l5-5 5 5M5 3h14"/>',
alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
cam:'<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1"/><circle cx="12" cy="13.5" r="3.5"/>',
bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',drop:'<path d="M12 3s7 7.5 7 12a7 7 0 0 1-14 0c0-4.5 7-12 7-12"/>',
spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
send:'<path d="M22 2 11 13M22 2l-7 20-4-9-9-4z"/>',
chat:'<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12"/>',
id:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16c.6-1.6 2-2.4 3.5-2.4s2.9.8 3.5 2.4M15 10h3M15 13h3"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
link:'<path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>',
key:'<circle cx="7.5" cy="15.5" r="4.5"/><path d="M10.7 12.3 21 2M17 6l3 3M15 8l2 2"/>',
qr:'<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4"/>',
house:'<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>',
history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
};
const ic=(n,c='ic')=>`<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;

/* ---------- QR Code (byte mode, mức sửa lỗi M, phiên bản 1–20) ---------- */
const QR=(()=>{
 const ECC=[-1,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26];
 const BLK=[-1,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16];
 const raw=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r};
 const dcw=v=>Math.floor(raw(v)/8)-ECC[v]*BLK[v];
 const mul=(x,y)=>{let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z};
 const div=d=>{const r=new Array(d).fill(0);r[d-1]=1;let root=1;for(let i=0;i<d;i++){for(let j=0;j<d;j++){r[j]=mul(r[j],root);if(j+1<d)r[j]^=r[j+1]}root=mul(root,2)}return r};
 const rem=(data,dv)=>{const r=dv.map(()=>0);for(const b of data){const f=b^r.shift();r.push(0);dv.forEach((c,i)=>r[i]^=mul(c,f))}return r};
 const bit=(x,i)=>((x>>>i)&1)!==0;
 return function(text){
  const bytes=Array.from(new TextEncoder().encode(text));
  let v=1;for(;v<=20;v++){if(4+(v<=9?8:16)+bytes.length*8<=dcw(v)*8)break}
  if(v>20)throw new Error('Nội dung QR quá dài');
  const bb=[];const app=(val,len)=>{for(let i=len-1;i>=0;i--)bb.push((val>>>i)&1)};
  app(4,4);app(bytes.length,v<=9?8:16);bytes.forEach(b=>app(b,8));
  const cap=dcw(v)*8;app(0,Math.min(4,cap-bb.length));app(0,(8-bb.length%8)%8);
  for(let p=0xEC;bb.length<cap;p^=0xEC^0x11)app(p,8);
  const data=[];for(let i=0;i<bb.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bb[i+j];data.push(b)}
  const nb=BLK[v],el=ECC[v],rc=Math.floor(raw(v)/8),ns=nb-rc%nb,sl=Math.floor(rc/nb),dv=div(el),blocks=[];
  for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+sl-el+(i<ns?0:1));k+=d.length;const e=rem(d,dv);if(i<ns)d.push(0);blocks.push(d.concat(e))}
  const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==sl-el||j>=ns)cw.push(b[i])});
  const N=v*4+17,M=Array.from({length:N},()=>new Array(N).fill(false)),F=Array.from({length:N},()=>new Array(N).fill(false));
  const sf=(x,y,d)=>{M[y][x]=d;F[y][x]=true};
  for(let i=0;i<N;i++){sf(6,i,i%2===0);sf(i,6,i%2===0)}
  const fin=(x,y)=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<N&&yy>=0&&yy<N)sf(xx,yy,d!==2&&d!==4)}};
  fin(3,3);fin(N-4,3);fin(3,N-4);
  if(v>1){const na=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(na*2-2))*2,pos=[6];for(let p=N-7;pos.length<na;p-=step)pos.splice(1,0,p);
   for(let i=0;i<na;i++)for(let j=0;j<na;j++){if((i===0&&j===0)||(i===0&&j===na-1)||(i===na-1&&j===0))continue;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)sf(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)}}
  const fmtB=mask=>{const d=(0<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412;
   for(let i=0;i<=5;i++)sf(8,i,bit(b,i));sf(8,7,bit(b,6));sf(8,8,bit(b,7));sf(7,8,bit(b,8));for(let i=9;i<15;i++)sf(14-i,8,bit(b,i));
   for(let i=0;i<8;i++)sf(N-1-i,8,bit(b,i));for(let i=8;i<15;i++)sf(8,N-15+i,bit(b,i));sf(8,N-8,true)};
  fmtB(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=v<<12|r;for(let i=0;i<18;i++){const t=bit(b,i),a=N-11+i%3,c=Math.floor(i/3);sf(a,c,t);sf(c,a,t)}}
  let idx=0;for(let right=N-1;right>=1;right-=2){if(right===6)right=5;for(let vt=0;vt<N;vt++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?N-1-vt:vt;if(!F[y][x]&&idx<cw.length*8){M[y][x]=bit(cw[idx>>>3],7-(idx&7));idx++}}}
  const mk=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,(x)=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,(x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(!F[y][x]&&mk[m](x,y))M[y][x]=!M[y][x]};
  const pen=()=>{let p=0,dark=0;for(let y=0;y<N;y++){let rc=1,cc=1;for(let x=0;x<N;x++){if(M[y][x])dark++;if(x>0){if(M[y][x]===M[y][x-1]){rc++;if(rc===5)p+=3;else if(rc>5)p++}else rc=1;if(M[x][y]===M[x-1][y]){cc++;if(cc===5)p+=3;else if(cc>5)p++}else cc=1}
   if(x<N-1&&y<N-1){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}}}
   return p+Math.floor(Math.abs(dark*20-N*N*10)/(N*N))*10};
  let best=0,bp=1e9;for(let m=0;m<8;m++){apply(m);fmtB(m);const p=pen();if(p<bp){bp=p;best=m}apply(m)}
  apply(best);fmtB(best);return M;
 };
})();
function qrSvg(text,q=2){let M;try{M=QR(text)}catch(e){return '<svg viewBox="0 0 10 10"></svg>'}const n=M.length+q*2;let d='';M.forEach((row,y)=>row.forEach((v,x)=>{if(v)d+=`M${x+q} ${y+q}h1v1h-1z`}));return `<svg viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="Mã VietQR"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#111"/></svg>`}

/* ---------- VietQR (chuẩn EMVCo / NAPAS) ---------- */
const BANKS=[['MB','970422','MB Bank'],['VCB','970436','Vietcombank'],['TCB','970407','Techcombank'],['ACB','970416','ACB'],['BIDV','970418','BIDV'],['CTG','970415','VietinBank'],['VBA','970405','Agribank'],['TPB','970423','TPBank'],['VPB','970432','VPBank'],['STB','970403','Sacombank'],['VIB','970441','VIB'],['OCB','970448','OCB'],['SHB','970443','SHB'],['HDB','970437','HDBank'],['MSB','970426','MSB'],['SEAB','970440','SeABank'],['EIB','970431','Eximbank'],['LPB','970449','LPBank'],['NAB','970428','Nam A Bank'],['BAB','970409','Bac A Bank'],['ABB','970425','ABBANK'],['VCCB','970454','Bản Việt'],['KLB','970452','KienlongBank'],['PVCB','970412','PVcomBank'],['CAKE','546034','CAKE by VPBank'],['TIMO','963388','Timo']];
const bankOf=c=>BANKS.find(b=>b[0]===c)||BANKS[0];
function crc16(s){let c=0xFFFF;for(let i=0;i<s.length;i++){c^=s.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021)&0xFFFF:(c<<1)&0xFFFF}return c.toString(16).toUpperCase().padStart(4,'0')}
const tlv=(id,v)=>id+String(v.length).padStart(2,'0')+v;
function vietqr(amount,content,a){a=a||defAcc();const b=bankOf(a.bank);const acc=String(a.acc||'').replace(/\s/g,'');
 const info=noDia(content).replace(/[^A-Za-z0-9 \-]/g,'').trim().slice(0,25);
 let p=tlv('00','01')+tlv('01',amount?'12':'11')+tlv('38',tlv('00','A000000727')+tlv('01',tlv('00',b[1])+tlv('01',acc))+tlv('02','QRIBFTTA'))+tlv('53','704')+(amount?tlv('54',String(Math.round(amount))):'')+tlv('58','VN')+(info?tlv('62',tlv('08',info)):'')+'6304';
 return p+crc16(p)}

/* ---------- Tải tệp: capability downloads, nếu không có thì sheet sao chép ---------- */
let DL=null,SAMPLE=null,SAMPLE_IMG=false;
async function saveFile(filename,data,type){
 const blob=data instanceof Blob?data:new Blob([data],{type:type||'text/plain;charset=utf-8'});
 if(DL){try{await DL.save({filename,data:blob});toast('Đã gửi tệp '+filename);return true}catch(e){if(e&&/declin|cancel/i.test(String(e.code||e.message)))return false}}
 try{if(!window.claude){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Đã tải '+filename);return true}}catch(e){}
 if(typeof data==='string'){openSheet(()=>`<p class="sm mut">Trình xem này không cho tải tệp trực tiếp. Hãy sao chép nội dung dưới đây và lưu thành tệp <b>${esc(filename)}</b>.</p><textarea class="in" id="cpTxt" style="min-height:260px" readonly>${esc(data)}</textarea><button class="btn pri w" data-act="copyEl" data-el="cpTxt" style="margin-top:10px">${ic('copy')} Sao chép</button>`,'Lưu '+filename);}
 else toast('Không thể tải tệp trong trình xem này');
 return false}

/* ---------- Xuất Excel .xlsx thật (zip không nén) ---------- */
const CRCT=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=0xFFFFFFFF;for(let i=0;i<u.length;i++)c=CRCT[(c^u[i])&255]^(c>>>8);return (c^0xFFFFFFFF)>>>0};
function zip(files){const enc=new TextEncoder(),parts=[],cen=[];let off=0;
 for(const f of files){const name=enc.encode(f.name),data=enc.encode(f.data),crc=crc32(data);
  const h=new DataView(new ArrayBuffer(30));h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,data.length,true);h.setUint32(22,data.length,true);h.setUint16(26,name.length,true);
  parts.push(new Uint8Array(h.buffer),name,data);
  const c=new DataView(new ArrayBuffer(46));c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,data.length,true);c.setUint32(24,data.length,true);c.setUint16(28,name.length,true);c.setUint32(42,off,true);
  cen.push(new Uint8Array(c.buffer),name);off+=30+name.length+data.length}
 const cs=cen.reduce((a,b)=>a+b.length,0),e=new DataView(new ArrayBuffer(22));e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cs,true);e.setUint32(16,off,true);
 return new Blob([...parts,...cen,new Uint8Array(e.buffer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
function xlsx(sheets){const x=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,'');
 const col=i=>{let s='';i++;while(i){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
 const used=new Set();sheets=sheets.map((s,i)=>{let n=String(s.name||'Sheet'+(i+1)).replace(/[\[\]:*?\/\\]/g,' ').slice(0,31)||'Sheet';while(used.has(n))n=(n.slice(0,28)+' '+i);used.add(n);return {...s,name:n}});
 const sx=s=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="${s.freeze||1}" topLeftCell="A${(s.freeze||1)+1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>${s.cols?'<cols>'+s.cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')+'</cols>':''}<sheetData>${s.rows.map((r,ri)=>`<row r="${ri+1}">${r.map((v,ci)=>{const ref=col(ci)+(ri+1);const st2=ri<(s.freeze||1)?' s="1"':(typeof v==='number'?' s="2"':'');return typeof v==='number'&&isFinite(v)?`<c r="${ref}"${st2}><v>${v}</v></c>`:`<c r="${ref}" t="inlineStr"${st2}><is><t xml:space="preserve">${x(v)}</t></is></c>`}).join('')}</row>`).join('')}</sheetData></worksheet>`;
 const files=[{name:'[Content_Types].xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`},
 {name:'_rels/.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
 {name:'xl/workbook.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${x(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
 {name:'xl/_rels/workbook.xml.rels',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
 {name:'xl/styles.xml',data:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF26B1D"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`},
 ...sheets.map((s,i)=>({name:`xl/worksheets/sheet${i+1}.xml`,data:sx(s)}))];
 return zip(files)}
const csv=rows=>'﻿'+rows.map(r=>r.map(v=>{const s=String(v??'');return /[",\n;]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n');

/* ---------- Kho ảnh (IndexedDB, dự phòng bộ nhớ tạm) ---------- */
const PH=(()=>{let db=null;const mem=new Map();
 const open=()=>new Promise(res=>{try{const r=indexedDB.open('logimi-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('p');r.onsuccess=()=>{db=r.result;res()};r.onerror=()=>res()}catch(e){res()}});
 const ready=open();
 const tx=(mode,fn)=>ready.then(()=>new Promise(res=>{if(!db)return res(fn(null));try{const t=db.transaction('p',mode),s=t.objectStore('p');const out=fn(s);t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out);t.onerror=()=>res(null)}catch(e){res(fn(null))}}));
 return{
  put:(id,url)=>{mem.set(id,url);return tx('readwrite',s=>s&&s.put(url,id))},
  get:async id=>{if(mem.has(id))return mem.get(id);const r=await tx('readonly',s=>s&&s.get(id));if(r&&typeof r==='string'){mem.set(id,r);return r}return null},
  del:id=>{mem.delete(id);return tx('readwrite',s=>s&&s.delete(id))},
  all:async()=>{const out={};const keys=await tx('readonly',s=>s&&s.getAllKeys());for(const k of (Array.isArray(keys)?keys:[]))out[k]=await PH.get(k);for(const [k,v] of mem)out[k]=v;return out},
  keys:async()=>{const k=await tx('readonly',s=>s&&s.getAllKeys());return [...new Set([...(Array.isArray(k)?k:[]),...mem.keys()])]},
  clear:()=>{mem.clear();return tx('readwrite',s=>s&&s.clear())}
 }})();
async function fillPhotos(root=document){for(const im of root.querySelectorAll('img[data-ph]')){if(im.src&&im.src.startsWith('data:'))continue;const u=await PH.get(im.dataset.ph);if(u)im.src=u;else im.alt='Ảnh không còn trên máy này'}}

/* ---------- Trạng thái ---------- */
const KEY='logimi.v1',UIK='logimi.ui',SECK='logimi.secrets';
let st,ui,sec;
const STAT={rented:['Đang thuê','c-rent','--s-rent'],leaving:['Sắp trống','c-leave','--s-leave'],incoming:['Sắp vào','c-in','--s-in'],vacant:['Trống','c-vac','--s-vac'],family:['Phòng gia đình','c-fam','--s-fam']};
const CATS={elec:'Bill điện',water:'Bill nước',internet:'Internet',rent:'Thuê nhà trả chủ',trash:'Rác',support:'Hỗ trợ / giảm trừ',repair:'Sửa chữa, bảo trì',other:'Chi phí khác'};
const RTYPE={collect:['Thu tiền nhà','--g'],maint:['Bảo trì','--s-mt'],service:['Thanh toán dịch vụ','--mut'],contract:['Hợp đồng','--s-in']};
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
let saveWarned=false;
var GDQ=0,GDSIG='',GDREADY=0;const gdSigOf=()=>JSON.stringify(st,(k,v)=>k==='rev'?undefined:v);
function save(){if(!GDQ){const sg=gdSigOf();if(GDSIG===''){GDSIG=sg;if(!st.rev)st.rev=Date.now()}else if(sg!==GDSIG){GDSIG=sg;st.rev=Date.now();if(GDREADY)gdChanged()}}
 if(!lsSet(KEY,st)&&!saveWarned){saveWarned=true;toast('Không lưu được vào trình duyệt (bộ nhớ đầy hoặc bị chặn). Hãy xuất sao lưu JSON.')}}
const saveUi=()=>lsSet(UIK,ui),saveSec=()=>lsSet(SECK,sec);

function defSettings(){return {accounts:[{id:'a1',label:'Tài khoản chính',bank:'MB',acc:'0987654321',holder:'NGUYEN GIA BAO'}],defAcc:'a1',transferDefault:true,elec:4000,elecMode:'flat',tiers:'50:1984,100:2050,200:2380,300:2998,400:3350,:3460',water:100000,waterMode:'person',waterM3:18000,svc:0,veh:100000,freeVeh:1,dueDay:5,thanks:'Cảm ơn bạn!',spike:150,
 ai:{mode:'A',tone:'gentle',zaloName:'Zalo phụ – Quản lý Logimi',zaloPhone:'0987654321',webhook:'',sign:true,upDays:3,contractDays:30}}}
function hash(s){let h=0;for(const c of s)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)}

function seed(){
 const S={ver:2,settings:defSettings(),props:[],rooms:[],invoices:[],deposits:[],expenses:[],reminders:[],done:{},remind:[]};
 const F=(cat,name,amount,day)=>({id:uid(),cat,name,amount,day});
 S.props=[
  {id:'cb',name:'Nhà nguyên căn Cô Ba',addr:'28 Trần Quang Diệu, P.14, Q.3, TP.HCM',floors:['Trệt','Lầu 1'],since:'2026-09',invest:60000000,fixed:[F('rent','Thuê nhà trả chủ',9000000,20),F('internet','Internet',330000,15),F('support','Chủ nhà hỗ trợ giảm (6 tháng đầu)',1000000,0)]},
  {id:'ba',name:'Trọ Bình An',addr:'45/7 Nơ Trang Long, P.7, Bình Thạnh, TP.HCM',floors:['Trệt','Lầu 1'],since:'2026-09',invest:180000000,fixed:[F('internet','Internet',220000,12),F('trash','Rác',100000,1)]},
  {id:'hm',name:'Nhà trọ Hoa Mai',addr:'112 Lê Đức Thọ, P.6, Gò Vấp, TP.HCM',floors:['Trệt','Tầng 1'],since:'2026-09',invest:420000000,fixed:[F('internet','Internet',770000,18),F('trash','Rác',200000,1)]}];
 const R=(propId,name,floor,price,status,o={})=>{const r={id:'r'+uid(),propId,name,floor,price,status,note:o.note||'',elecStart:o.e||1200,waterStart:o.w||100,
  tenants:(o.t||[]).map(t=>({id:uid(),name:t[0],phone:t[1]||'',plate:t[2]||'',idNo:t[3]||'',dob:t[4]||'',gender:t[5]||'',address:t[6]||'',idIssue:t[7]||'',idExpiry:t[8]||'',idPlace:t[3]?'Cục CS QLHC về TTXH':'',nation:'Việt Nam',from:o.c?o.c[0]:'',photos:[]})),
  vehicles:(o.v||[]).map(v=>({id:uid(),type:v[0],brand:v[1],color:v[2],plate:v[3],owner:v[4]})),
  contract:o.c?{start:o.c[0],end:o.c[1],deposit:o.c[2]??price,dueDay:5,freeVeh:'',vehPrice:'',elecPrice:'',waterPrice:'',svcPrice:'',services:[{name:'Rác & wifi',price:100000},...(o.sv||[])],note:o.cn||'',files:o.cf||0}:null,
  maint:(o.m||[]).map(m=>({id:uid(),desc:m[0],date:m[1],cost:m[2]||0,done:!!m[3]})),incoming:o.in?{name:o.in[0],date:o.in[1],phone:o.in[2]||''}:null};S.rooms.push(r);return r};
 R('hm','L1','Tầng 1',3600000,'rented',{note:'Phòng tiêu chuẩn, có cửa sổ',e:6560,t:[['Trần Tuấn Phát','0912555840','52-N2 226.92','079095001234','1995-03-14','Nam','25 Nguyễn Trãi, P. Bến Thành, Q.1, TP.HCM','2021-06-10','2035-03-14'],['Dương Quốc Khoa','0944555585','50-G7 113.33','083096004567','1996-11-02','Nam','Ấp 3, xã Tân Thạch, Châu Thành, Bến Tre','2022-01-20','2036-11-02']],v:[['Xe máy','Yamaha Janus','Xanh dương','52-N2 226.92','Trần Tuấn Phát'],['Xe máy','SYM Attila','Xám','50-G7 113.33','Dương Quốc Khoa']],c:['2026-08-14','2027-08-13'],cf:2});
 R('hm','L2','Tầng 1',3600000,'rented',{note:'Có ban công',e:4210,t:[['Lê Thị Phượng','0903221477'],['Ngô Minh Tâm','0938114502']],v:[['Xe máy','Honda Vision','Trắng','59-X3 451.20','Lê Thị Phượng']],c:['2026-05-18','2027-05-17'],m:[['Thay vòi nước nhà tắm','2026-12-11',180000]]});
 R('hm','L3','Tầng 1',3800000,'rented',{note:'Khách mới vào đầu tháng 12',e:2350,t:[['Phạm Văn Bình','0977300218'],['Phạm Thị Hồng','0977300219']],v:[['Xe máy','Honda Wave','Đỏ','59-T1 220.45','Phạm Văn Bình']],c:['2026-12-01','2027-11-30']});
 R('hm','L5','Tầng 1',4000000,'rented',{note:'Phòng tiêu chuẩn, có cửa sổ',e:5120,t:[['Võ Ngọc Hạnh','0905667231'],['Trịnh Gia Huy','0905667232']],v:[['Xe máy','Honda Air Blade','Đen','59-K2 883.10','Trịnh Gia Huy'],['Xe điện','VinFast Evo200','Trắng','29-MĐ1 044.21','Võ Ngọc Hạnh']],c:['2026-05-13','2027-05-12']});
 R('hm','L6','Tầng 1',4000000,'vacant',{note:'Phòng tiêu chuẩn, có cửa sổ',e:3300,m:[['Chống thấm trần','2026-12-10',2500000]]});
 R('hm','L7','Tầng 1',4200000,'incoming',{note:'Phòng góc, rộng 28m²',e:1880,in:['Thanh Hoa','2026-12-17','0866123908']});
 R('hm','T1','Trệt',3000000,'rented',{e:3010,t:[['Đoàn Thị Uyên','0917882004']],c:['2026-03-01','2027-02-28']});
 R('hm','T2','Trệt',3200000,'rented',{e:4470,t:[['Huỳnh Thanh Sơn','0932118765'],['Huỳnh Mỹ Linh','0932118766']],v:[['Xe máy','Yamaha Sirius','Xanh','59-H1 120.88','Huỳnh Thanh Sơn']],c:['2026-07-01','2027-06-30']});
 R('hm','T3','Trệt',3200000,'rented',{e:2770,t:[['Mai Quốc Thịnh','0388442016'],['Lâm Thu Trang','0388442017']],v:[['Xe máy','Honda Lead','Hồng','59-F2 667.03','Lâm Thu Trang'],['Xe máy','Suzuki Raider','Đen','59-F2 701.55','Mai Quốc Thịnh']],c:['2026-04-15','2027-04-14']});
 R('hm','Ba mẹ','',0,'family',{note:'Phòng gia đình chủ nhà tự ở — chỉ ghi số điện',e:8900});
 R('ba','P1','Trệt',2800000,'rented',{e:1500,t:[['Nguyễn Văn Lộc','0961240115']],v:[['Xe máy','Honda Wave','Xanh','61-B1 334.12','Nguyễn Văn Lộc']],c:['2026-02-01','2027-01-31']});
 R('ba','P2','Trệt',2800000,'rented',{e:1720,t:[['Trần Thị Mai','0934550781'],['Trần Bảo Ngọc','0934550782']],c:['2026-06-10','2027-06-09']});
 R('ba','P3','Lầu 1',3000000,'rented',{e:2240,t:[['Hồ Văn Tài','0909331456']],v:[['Xe máy','Yamaha Exciter','Đen đỏ','59-P1 902.77','Hồ Văn Tài']],c:['2025-11-19','2026-11-18'],cn:'Khách xin thêm thời gian để gia hạn'});
 R('ba','P4','Lầu 1',3000000,'leaving',{e:1980,t:[['Lý Minh Đức','0918774320'],['Châu Kim Ngân','0918774321']],v:[['Xe máy','Honda SH Mode','Bạc','59-N1 551.60','Châu Kim Ngân']],c:['2026-01-02','2027-01-01'],cn:'Khách đã báo chuyển đi'});
 R('cb','A1','Trệt',3500000,'rented',{e:910,t:[['Bùi Đức Anh','0983226014'],['Bùi Thị Thu','0983226015']],v:[['Ô tô','Toyota Vios','Trắng','51K-226.15','Bùi Đức Anh']],c:['2026-06-01','2027-05-31'],sv:[{name:'Gửi ô tô',price:500000}]});
 R('cb','A2','Lầu 1',3500000,'rented',{e:640,t:[['Kiều Thanh Vy','0357221980']],c:['2026-06-05','2027-06-04']});
 R('cb','A3','Lầu 1',3300000,'incoming',{e:500,in:['Lan Phương','2026-12-20','0702335418']});
 S.reminders=[{id:uid(),title:'Tưới cây, quét sân',type:'maint',propId:'cb',date:'2026-11-29',repeat:'days',every:10},
  {id:uid(),title:'Đóng tiền điện EVN',type:'service',propId:'hm',date:'2026-11-22',repeat:'monthly',every:1},
  {id:uid(),title:'Kiểm tra bình chữa cháy',type:'maint',propId:'ba',date:'2026-12-19',repeat:'none',every:1},
  {id:uid(),title:'Gọi P3 bàn chuyện gia hạn hợp đồng',type:'contract',propId:'ba',date:'2026-12-10',repeat:'none',every:1}];
 const roomBy=n=>S.rooms.find(r=>r.name===n);
 const hist=['2026-09','2026-10','2026-11'];
 for(const m of hist)for(const r of S.rooms){if(!['rented','leaving','family'].includes(r.status))continue;if(r.contract&&r.contract.start>endM(m))continue;
  const u=r.status==='family'?95+hash(r.id+m)%30:70+hash(r.id+m)%95;const old=lastRead(S,r,m);
  const inv=buildInv(S,r,m,{elecOld:old,elecNew:old+u,people:r.tenants.length,vehicles:r.vehicles.length,waterOld:0,waterNew:0,extras:[]});
  inv.created=m+'-02';inv.due=m+'-05';
  if(r.status==='family')inv.status='family';else if(r.name==='P3'&&m==='2026-11'){inv.status='unpaid'}else{inv.status='paid';inv.paidDate=m+'-0'+(3+hash(r.id)%4);inv.method=hash(r.id+m)%3?'transfer':'cash'}
  S.invoices.push(inv)}
 const dec={L1:[135,'unpaid','2026-12-01'],L2:[118,'paid','2026-12-01'],L3:[96,'unpaid','2026-12-08'],T2:[104,'paid','2026-12-01'],T3:[121,'unpaid','2026-12-08'],'Ba mẹ':[111,'family','2026-12-01'],P3:[88,'unpaid','2026-12-01'],P4:[93,'unpaid','2026-12-01'],A1:[142,'paid','2026-12-01'],A2:[77,'unpaid','2026-12-02']};
 for(const [n,[u,s,c]] of Object.entries(dec)){const r=roomBy(n);let old=lastRead(S,r,'2026-12');if(n==='L1')old=6973;
  const inv=buildInv(S,r,'2026-12',{elecOld:old,elecNew:old+u,people:r.tenants.length,vehicles:r.vehicles.length,waterOld:0,waterNew:0,extras:[]});inv.created=c;inv.due=c>'2026-12-05'?addD(c,3):'2026-12-05';inv.status=s;
  if(s==='paid'){inv.paidDate='2026-12-0'+(4+hash(n)%3);inv.method='transfer'}S.invoices.push(inv)}
 S.deposits=[{id:uid(),roomId:roomBy('L3').id,propId:'hm',month:'2026-12',amount:3800000,type:'in',note:'Cọc L3 – Phạm Văn Bình'},{id:uid(),roomId:roomBy('L7').id,propId:'hm',month:'2026-12',amount:1900000,type:'in',note:'Giữ chỗ L7 – Thanh Hoa'}];
 const E=(propId,month,cat,name,amount)=>S.expenses.push({id:uid(),propId,month,cat,name,amount});
 for(const m of hist){E('hm',m,'elec','Tiền điện EVN',2700000+hash(m+'h')%500000);E('hm',m,'water','Tiền nước Sawaco',950000+hash(m+'hw')%200000);E('ba',m,'elec','Tiền điện EVN',1300000+hash(m+'b')%300000);E('ba',m,'water','Tiền nước',420000+hash(m+'bw')%90000);E('cb',m,'elec','Tiền điện EVN',820000+hash(m+'c')%200000);E('cb',m,'water','Tiền nước',300000+hash(m+'cw')%60000)}
 E('hm','2026-10','repair','Sơn lại phòng L3 trước khi cho thuê',2500000);
 S.remind=[{id:uid(),roomId:roomBy('P3').id,type:'overdue',tone:'pro',channel:'zalo',status:'opened',ts:new Date(2026,11,6,9,12).getTime(),content:'Nhắc hóa đơn tháng 11/2026'},{id:uid(),roomId:roomBy('P3').id,type:'contract',tone:'gentle',channel:'zalo',status:'opened',ts:new Date(2026,10,20,18,30).getTime(),content:'Nhắc gia hạn hợp đồng'}];
 return S}

/* ---------- Tính tiền ---------- */
function lastRead(S,r,m,key='elecNew',start='elecStart'){const prev=S.invoices.filter(i=>i.roomId===r.id&&i.month<m).sort((a,b)=>a.month<b.month?1:-1)[0];return prev?+prev[key]||0:+r[start]||0}
function parseTiers(t){return String(t||'').split(',').map(x=>x.split(':')).filter(x=>x.length===2&&+x[1]>0).map(([a,p])=>({to:a===''?Infinity:+a,p:+p}))}
function priceOf(S,r,k){const key={elec:'elecPrice',water:'waterPrice',svc:'svcPrice'}[k],has=v=>v!==''&&v!=null&&!isNaN(+v),c=r.contract||{};
 if(has(c[key]))return {v:+c[key],src:'contract'};const p=(S.props||[]).find(x=>x.id===r.propId);if(p&&has(p[key]))return {v:+p[key],src:'property'};
 const s=S.settings;return {v:k==='elec'?+s.elec:k==='water'?(s.waterMode==='meter'?+s.waterM3:+s.water):(+s.svc||0),src:'default'}}
function elecCost(S,r,u){const pe=priceOf(S,r,'elec');if(pe.src!=='default')return {amount:u*pe.v,detail:num(pe.v)+'đ/kWh'};
 const s=S.settings;if(s.elecMode==='tier'){const T=parseTiers(s.tiers);let left=u,prev=0,amt=0;const parts=[];for(const t of T){if(left<=0)break;const q=Math.min(left,t.to-prev);amt+=q*t.p;parts.push(q+'×'+num(t.p));left-=q;prev=t.to}return {amount:Math.round(amt),detail:'Bậc thang: '+parts.join(' + ')}}
 return {amount:u*s.elec,detail:num(s.elec)+'đ/kWh'}}
function calcInv(S,r,inp){const s=S.settings,c=r.contract||{},items=[],fam=r.status==='family',pw=priceOf(S,r,'water'),ps=priceOf(S,r,'svc');
 if(!fam&&+r.price)items.push({name:'Tiền phòng',detail:'',amount:+r.price});
 if(!fam){if(s.waterMode==='meter'){const u=Math.max(0,(+inp.waterNew||0)-(+inp.waterOld||0));const pr=pw.v;items.push({name:'Nước',meter:[+inp.waterNew||0,+inp.waterOld||0,u],unit:'m³',detail:num(pr)+'đ/m³',amount:u*pr})}
  else if(+inp.people>0){const pr=pw.v;items.push({name:'Nước',detail:`${inp.people} người × ${num(pr)}đ/người`,amount:inp.people*pr})}}
 if(!fam&&+inp.people>0&&ps.v>0)items.push({name:'Phí dịch vụ',detail:`${inp.people} người × ${num(ps.v)}đ/người`,amount:inp.people*ps.v});
 if(!fam)for(const sv of c.services||[])if(sv.name&&+sv.price)items.push({name:sv.name,detail:'',amount:+sv.price});
 if(!fam&&+inp.vehicles>0){const free=c.freeVeh!==''&&c.freeVeh!=null?+c.freeVeh:+s.freeVeh,vp=c.vehPrice!==''&&c.vehPrice!=null?+c.vehPrice:+s.veh,ex=Math.max(0,inp.vehicles-free);
  items.push({name:'Xe',detail:ex?`${inp.vehicles} xe, miễn phí ${free} → tính ${ex} xe × ${num(vp)}đ`:`${inp.vehicles} xe (miễn phí ${free} xe đầu)`,amount:ex*vp})}
 const u=Math.max(0,(+inp.elecNew||0)-(+inp.elecOld||0)),ec=elecCost(S,r,u);items.push({name:'Điện',meter:[+inp.elecNew||0,+inp.elecOld||0,u],unit:'kWh',detail:ec.detail,amount:ec.amount});
 for(const x of inp.extras||[])if(x.name&&+x.amount)items.push({name:x.name,detail:+x.amount<0?'Giảm trừ':'',amount:+x.amount});
 return {items,total:items.reduce((a,b)=>a+b.amount,0)}}
function buildInv(S,r,m,inp,old){const {items,total}=calcInv(S,r,inp);
 return Object.assign(old||{id:'i'+uid(),created:today(),status:r.status==='family'?'family':'unpaid'},{roomId:r.id,propId:r.propId,month:m,elecOld:+inp.elecOld||0,elecNew:+inp.elecNew||0,waterOld:+inp.waterOld||0,waterNew:+inp.waterNew||0,people:+inp.people||0,vehicles:+inp.vehicles||0,extras:inp.extras||[],items,total,transfer:inp.transfer??old?.transfer??(S.settings.transferDefault!==false),accId:inp.accId??old?.accId??null,meterPhoto:inp.meterPhoto??old?.meterPhoto??null,waterPhoto:inp.waterPhoto??old?.waterPhoto??null,scan:inp.scan??old?.scan??null})}
function dueFor(r,m,created){const dd=+(r.contract?.dueDay)||+st.settings.dueDay||5;let d=m+'-'+pad(Math.min(dd,28));if(created&&created>d)d=addD(created,3);return d}
function estimate(r){return calcInv(st,r,{elecOld:0,elecNew:0,people:r.tenants.length,vehicles:r.vehicles.length,extras:[]}).total}
function avgUse(r,m){const p=st.invoices.filter(i=>i.roomId===r.id&&i.month<m).sort((a,b)=>a.month<b.month?1:-1).slice(0,3).map(i=>i.elecNew-i.elecOld).filter(x=>x>0);return p.length?p.reduce((a,b)=>a+b,0)/p.length:0}

/* ---------- Truy vấn ---------- */
const P=id=>st.props.find(p=>p.id===id);
const Rm=id=>st.rooms.find(r=>r.id===id);
const Iv=id=>st.invoices.find(i=>i.id===id);
const inP=pid=>ui.pid==='all'||pid===ui.pid;
const occ=r=>['rented','leaving','family'].includes(r.status);
const openMt=r=>(r.maint||[]).filter(x=>!x.done);
const byRoom=(a,b)=>(P(a.propId)?.name||'').localeCompare(P(b.propId)?.name||'','vi')||String(a.name).localeCompare(String(b.name),'vi',{numeric:true});
const roomsF=()=>st.rooms.filter(r=>inP(r.propId)).sort(byRoom);
const needInv=(r,m)=>occ(r)&&(!r.contract||r.contract.start<=endM(m));
const invFor=(r,m)=>st.invoices.find(i=>i.roomId===r.id&&i.month===m);
function cState(r){if(!r.contract||!r.contract.end)return null;const d=days(today(),r.contract.end);return {d,k:d<0?'exp':d<=(+st.settings.ai.contractDays||30)?'soon':'ok'}}
function costOf(m){let fixed=0,support=0,bills=0,other=0;const L={fixed:[],support:[],bills:[],other:[]};
 for(const p of st.props){if(!inP(p.id)||(p.since&&p.since>m))continue;for(const f of p.fixed||[]){if(f.cat==='support'){support+=+f.amount;L.support.push({...f,propId:p.id,fx:1})}else{fixed+=+f.amount;L.fixed.push({...f,propId:p.id,fx:1})}}}
 for(const e of st.expenses){if(e.month!==m||!inP(e.propId))continue;if(e.cat==='elec'||e.cat==='water'){bills+=+e.amount;L.bills.push(e)}else if(e.cat==='support'){support+=+e.amount;L.support.push(e)}else{other+=+e.amount;L.other.push(e)}}
 for(const r of st.rooms){if(!inP(r.propId))continue;for(const x of r.maint||[])if(+x.cost&&x.date&&x.date.slice(0,7)===m){other+=+x.cost;L.other.push({name:'Bảo trì '+r.name+': '+x.desc,amount:+x.cost,propId:r.propId,mt:1,roomId:r.id})}}
 return {fixed,support,bills,other,total:fixed+bills+other-support,L}}
function mstat(m){const rooms=st.rooms.filter(r=>inP(r.propId)),inv=st.invoices.filter(i=>i.month===m&&inP(i.propId)),has=new Set(inv.map(i=>i.roomId));
 const todo=rooms.filter(r=>needInv(r,m)&&!has.has(r.id)).sort(byRoom),real=inv.filter(i=>i.status!=='family');
 const est=sum(todo.filter(r=>r.status!=='family'),estimate),billed=sum(real,i=>i.total),paid=sum(real.filter(i=>i.status==='paid'),i=>i.total);
 let depIn=0,depOut=0;for(const d of st.deposits)if(d.month===m&&inP(d.propId)){if(d.type==='out')depOut+=+d.amount;else depIn+=+d.amount}
 const collected=paid+depIn-depOut,expected=billed+est+depIn-depOut,cost=costOf(m);
 return {inv,todo,billed,est,paid,depIn,depOut,collected,expected,unpaid:expected-collected,cost,profit:collected-cost.total}}
function cumul(m){const ps=st.props.filter(p=>inP(p.id));if(!ps.length)return {sum:0,invest:0};const start=ps.map(p=>p.since||m).sort()[0];let s=0,k=0;for(let x=start;x<=m&&k<240;x=addM(x,1),k++)s+=mstat(x).profit;return {sum:s,invest:sum(ps,p=>p.invest)}}
const unpaidUpTo=m=>st.invoices.filter(i=>i.status==='unpaid'&&i.month<=m&&inP(i.propId)).sort((a,b)=>a.month<b.month?-1:a.month>b.month?1:byRoom(Rm(a.roomId)||{},Rm(b.roomId)||{}));

/* ---------- Tài khoản nhận tiền (nhiều tài khoản) ---------- */
const accs=()=>st.settings.accounts||[];
const accById=id=>accs().find(a=>a.id===id);
const defAcc=pid=>accById(P(pid)?.accId)||accById(st.settings.defAcc)||accs()[0]||{id:'',bank:'MB',acc:'',holder:''};
const roomAcc=r=>accById(r?.accId)||defAcc(r?.propId);
const invAcc=inv=>accById(inv.accId)||accById(Rm(inv.roomId)?.accId)||defAcc(inv.propId);
/* Tài khoản hộ kinh doanh: 2 mã QR (tiền phòng vào hộ kinh doanh, điện nước dịch vụ vào cá nhân). Còn lại: 1 mã QR. Phải giống may-chu/tinh.js */
const LOAI={hkd:'Hộ kinh doanh',cn:'Cá nhân'};
const accSinh=()=>{const d=accById(st.settings.defAcc);return d&&d.loai==='cn'?d:accs().find(a=>a.loai==='cn')};
const invRent=inv=>sum((inv.items||[]).filter(i=>i.name==='Tiền phòng'),i=>i.amount);
function payParts(inv){const a=invAcc(inv),c=accSinh(),tong=Math.round(inv.total),ph=Math.round(invRent(inv));
 if(a.loai==='hkd'&&c&&ph>0&&tong-ph>0)return [{k:'P',ten:'Tiền phòng',acc:a,tien:ph},{k:'D',ten:'Điện, nước, dịch vụ',acc:c,tien:tong-ph}];return [{k:'',ten:'',acc:a,tien:tong}]}
function partsLeft(inv){const ps=payParts(inv),nh=inv.nhan||[],co=new Set(nh.map(n=>n.k));if(co.has(''))return [];if(nh.length&&ps.length===1&&!ps[0].k){const t=ps[0].tien-sum(nh,n=>n.n);return t>0?[Object.assign({},ps[0],{tien:t})]:[]}return ps.filter(x=>!co.has(x.k))}
function markPaid(inv,method,date){date=date||today();inv.nhan=(inv.nhan||[]).concat(partsLeft(inv).map(x=>({k:x.k,n:x.tien,acc:x.acc.id,loai:x.acc.loai||'',ngay:date,hc:method})));inv.status='paid';inv.method=method;inv.paidDate=date}
/* Phần hiện mã QR: còn nợ thì hiện phần chưa trả, trả xong thì hiện đủ như cũ */
const partsShow=inv=>{const l=inv.status==='unpaid'?partsLeft(inv):[];return l.length?l:payParts(inv)};
const invTransfer=inv=>inv.transfer!==false;
const accLabel=a=>(a.label?a.label+' — ':'')+bankOf(a.bank)[0]+' · '+a.acc;
