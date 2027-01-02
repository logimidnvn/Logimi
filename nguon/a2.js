/* ===== Logimi — phần 2: AI (Vision + soạn tin), Webhook, hàng đợi nhắc ===== */
/* Ảnh: nén về JPEG để gửi AI và để lưu làm bằng chứng */
function loadImg(file){return new Promise((res,rej)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{res(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};im.onerror=()=>{URL.revokeObjectURL(u);rej(new Error('Không đọc được ảnh này. Hãy chọn ảnh JPG hoặc PNG.'))};im.src=u})}
async function shrink(file,max,q){const im=await loadImg(file);const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
 const url=c.toDataURL('image/jpeg',q);const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));return {url,blob,b64:url.split(',')[1]}}
async function prepImg(file){const send=await shrink(file,1568,.85),keep=await shrink(file,900,.6);return {send,keep}}
let DEMO_RUN=false,DEMO_N=3289;
function demoImg(kind){return new Promise(ok=>{const c=document.createElement('canvas'),g=c.getContext('2d');
 if(kind==='id'){c.width=856;c.height=540;g.fillStyle='#e9f3ff';g.fillRect(0,0,856,540);g.fillStyle='#c0392b';g.font='bold 26px sans-serif';g.textAlign='center';g.fillText('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',428,52);g.fillStyle='#1f3a5f';g.font='bold 30px sans-serif';g.fillText('CĂN CƯỚC CÔNG DÂN (MẪU DEMO)',428,100);g.textAlign='left';g.fillStyle='#222';g.font='24px sans-serif';
  ['Số: 079 090 001 234','Họ và tên: NGUYỄN VĂN AN','Ngày sinh: 01/02/1990','Giới tính: Nam','Quê quán: Long An','Thường trú: 12 Lê Lợi, Q.1, TP.HCM'].forEach((t,i)=>g.fillText(t,250,170+i*52));g.fillStyle='#9db4d0';g.fillRect(40,150,170,220);g.fillStyle='#fff';g.font='20px sans-serif';g.fillText('ẢNH',100,265)}
 else{c.width=640;c.height=360;g.fillStyle='#2b2f36';g.fillRect(0,0,640,360);g.fillStyle='#b9c7a3';g.fillRect(70,90,500,150);g.fillStyle='#1c2416';g.font='bold 110px monospace';g.textAlign='center';g.fillText(String(DEMO_N).padStart(5,'0'),320,205);g.font='22px sans-serif';g.fillStyle='#ddd';g.fillText('kWh · CÔNG TƠ ĐIỆN TỬ (MẪU DEMO)',320,290)}
 c.toBlob(b=>ok(new File([b],'demo-'+kind+'.jpg',{type:'image/jpeg'})),'image/jpeg',.9)})}
function pickFiles(opts={}){if(DEMO_RUN)return demoImg(opts.capture?'meter':'id').then(f=>[f]);return new Promise(res=>{const f=$('#fileIn');f.value='';f.multiple=!!opts.multiple;f.accept='image/*';if(opts.capture)f.setAttribute('capture','environment');else f.removeAttribute('capture');
 f.onchange=()=>res(Array.from(f.files||[]));f.click()})}

/* Bộ máy AI: Claude tích hợp (trong trình xem Claude) → API Key riêng → Demo */
function engine(needImg=true){const m=sec.engine||'auto';
 if(m==='demo')return 'demo';if(m==='api')return sec.apiKey?'api':'demo';if(m==='claude')return SAMPLE&&(!needImg||SAMPLE_IMG)?'claude':'demo';
 if(SAMPLE&&(!needImg||SAMPLE_IMG))return 'claude';if(sec.apiKey)return 'api';return 'demo'}
const ENG={claude:'Claude trong ứng dụng',api:'Claude API (key riêng)',demo:'Demo giả lập',ocr:'OCR trên máy (miễn phí)',gemini:'Gemini (miễn phí)'};
const engTen=()=>gemOn()?ENG.gemini:fbOn()&&engine(true)==='demo'?ENG.ocr:ENG[engine(true)];
/* ---- Đọc ảnh không dùng AI: QR của CCCD + OCR chữ số công tơ ---- */
const TESS_URL='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
const loadScript=(u,g)=>window[g]?Promise.resolve(window[g]):new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;if(u===TESS_URL){s.integrity='sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';s.crossOrigin='anonymous'}s.onload=()=>window[g]?ok(window[g]):no(new Error('Không tải được thư viện đọc ảnh'));s.onerror=()=>no(new Error('Không tải được thư viện đọc ảnh (cần có mạng lần đầu)'));document.head.appendChild(s)});
function fileCanvas(file,max){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c)};im.onerror=()=>no(new Error('Không mở được ảnh'));im.src=u})}
function otsuT(g){const h=new Array(256).fill(0);for(let i=0;i<g.length;i++)h[g[i]]++;let tot=g.length,sum=0;for(let i=0;i<256;i++)sum+=i*h[i];let sB=0,wB=0,mx=0,t=127;for(let i=0;i<256;i++){wB+=h[i];if(!wB)continue;const wF=tot-wB;if(!wF)break;sB+=i*h[i];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>mx){mx=v;t=i}}return t}
function findLcd(src){const k=360/src.width,w=360,h=Math.round(src.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(src,0,0,w,h);const d=g.getImageData(0,0,w,h).data;
 let m=new Uint8Array(w*h);for(let p=0,i=0;p<m.length;p++,i+=4)m[p]=(.299*d[i]+.587*d[i+1]+.114*d[i+2])<80?1:0;
 const R=7,t=new Uint8Array(w*h),o=new Uint8Array(w*h);const dil=(a,b,hr,vr)=>{for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let dx=-hr;dx<=hr&&!v;dx++){const xx=x+dx;if(xx>=0&&xx<w&&a[y*w+xx])v=1}b[y*w+x]=v}};
 dil(m,t,R,0);for(let x=0;x<w;x++)for(let y=0;y<h;y++){let v=1;for(let dx=-R;dx<=R&&v;dx++){const xx=x+dx;if(xx<0||xx>=w||!t[y*w+xx])v=0}o[y*w+x]=v}
 const seen=new Uint8Array(w*h),res=[];for(let s0=0;s0<o.length;s0++){if(!o[s0]||seen[s0])continue;let x0=w,y0=h,x1=0,y1=0,a=0;const st=[s0];seen[s0]=1;while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const q of [p-1,p+1,p-w,p+w]){if(q<0||q>=o.length||seen[q]||!o[q])continue;if((q===p-1&&x===0)||(q===p+1&&x===w-1))continue;seen[q]=1;st.push(q)}}
  const bw=x1-x0+1,bh=y1-y0+1,ar=bw/bh;if(bw>=w*.18&&ar>=2.3&&ar<=9&&a>=bw*bh*.45)res.push({x:x0/k,y:y0/k,w:bw/k,h:bh/k,a})}
 return res.sort((p,q)=>q.a-p.a).slice(0,2)}
function blurBox(a,w,h,r){const t=new Float32Array(w*h),o=new Float32Array(w*h);for(let y=0;y<h;y++){let s=0,n=0;for(let x=0;x<w+r;x++){if(x<w){s+=a[y*w+x];n++}const xo=x-2*r-1;if(xo>=0){s-=a[y*w+xo];n--}const xc=x-r;if(xc>=0&&xc<w)t[y*w+xc]=s/n}}
 for(let x=0;x<w;x++){let s=0,n=0;for(let y=0;y<h+r;y++){if(y<h){s+=t[y*w+x];n++}const yo=y-2*r-1;if(yo>=0){s-=t[yo*w+x];n--}const yc=y-r;if(yc>=0&&yc<h)o[yc*w+x]=s/n}}return o}
function lcdVariants(src,b){const px=Math.round(b.w*.03),py=Math.round(b.h*.06),x=Math.max(0,b.x-px),y=Math.max(0,b.y-py),w=Math.min(src.width-x,b.w+2*px),h=Math.min(src.height-y,b.h+2*py),k=Math.min(3,260/h),cw=Math.round(w*k),ch=Math.round(h*k),c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x,y,w,h,0,0,cw,ch);
 const d=g.getImageData(0,0,cw,ch).data,gr=new Float32Array(cw*ch);for(let p=0,i=0;p<gr.length;p++,i+=4)gr[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];
 const mk=a=>{const c2=document.createElement('canvas');c2.width=cw;c2.height=ch;const g2=c2.getContext('2d'),o=g2.createImageData(cw,ch);for(let p=0,i=0;p<a.length;p++,i+=4){const v=Math.max(0,Math.min(255,a[p]));o.data[i]=o.data[i+1]=o.data[i+2]=v;o.data[i+3]=255}g2.putImageData(o,0,0);return c2},out=[];
 const mx=new Float32Array(gr.length);for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){let v=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const X=xx+dx,Y=yy+dy;if(X>=0&&X<cw&&Y>=0&&Y<ch&&gr[Y*cw+X]>v)v=gr[Y*cw+X]}mx[yy*cw+xx]=v}out.push(mk(mx));
 const bl=blurBox(gr,cw,ch,Math.max(8,Math.round(ch/6))),nz=new Float32Array(gr.length);let lo=1e9,hi=-1e9;for(let p=0;p<gr.length;p++){nz[p]=gr[p]-bl[p];if(nz[p]<lo)lo=nz[p];if(nz[p]>hi)hi=nz[p]}const rg=(hi-lo)||1,n8=new Uint8Array(gr.length);for(let p=0;p<gr.length;p++)n8[p]=(nz[p]-lo)/rg*255;const t=otsuT(n8),bin=new Float32Array(gr.length);for(let p=0;p<gr.length;p++)bin[p]=n8[p]>t?255:0;out.push(mk(bin));
 return out}
function meterVariants(src){const out=[],boxes=findLcd(src);for(const b of boxes)out.push(...lcdVariants(src,b));out.lcd=boxes.length;if(boxes.length)return out;
 const crops=[[0,0,1,1],[0,.2,1,.6],[0,.25,1,.35],[.1,.3,.8,.4]];
 for(const [cx,cy,cw,ch] of crops){const w=Math.round(src.width*cw),h=Math.round(src.height*ch),k=Math.max(1,Math.min(3,900/h)),c=document.createElement('canvas');c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,src.width*cx,src.height*cy,w,h,0,0,c.width,c.height);
  const im=g.getImageData(0,0,c.width,c.height),d=im.data,gr=new Uint8Array(c.width*c.height);for(let p=0,i=0;i<d.length;i+=4,p++)gr[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];const t=otsuT(gr);
  for(const inv of [0,1]){const c2=document.createElement('canvas');c2.width=c.width;c2.height=c.height;const g2=c2.getContext('2d'),o=g2.createImageData(c.width,c.height);for(let p=0,i=0;p<gr.length;p++,i+=4){const v=(gr[p]>t)^inv?255:0;o.data[i]=o.data[i+1]=o.data[i+2]=v;o.data[i+3]=255}g2.putImageData(o,0,0);out.push(c2)}}
 return out}
const SEG7={'1110111':0,'0010010':1,'1011101':2,'1011011':3,'0111010':4,'1101011':5,'1101111':6,'1010010':7,'1111111':8,'1111011':9,'1110010':7,'0100100':1};
function lcdBinary(src,b){const x=Math.max(0,b.x+b.w*.04),y=Math.max(0,b.y+b.h*.14),w=b.w*.93,h=b.h*.74,k=Math.min(3,200/h),cw=Math.round(w*k),ch=Math.round(h*k),c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x,y,w,h,0,0,cw,ch);
 const d=g.getImageData(0,0,cw,ch).data,gr=new Float32Array(cw*ch);for(let p=0,i=0;p<gr.length;p++,i+=4)gr[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];
 const bl=blurBox(gr,cw,ch,Math.max(8,Math.round(ch/5))),n8=new Uint8Array(gr.length);let lo=1e9,hi=-1e9;const nz=new Float32Array(gr.length);for(let p=0;p<gr.length;p++){nz[p]=gr[p]-bl[p];if(nz[p]<lo)lo=nz[p];if(nz[p]>hi)hi=nz[p]}for(let p=0;p<gr.length;p++)n8[p]=(nz[p]-lo)/((hi-lo)||1)*255;
 const t=otsuT(n8),bin=new Uint8Array(gr.length);for(let p=0;p<gr.length;p++)bin[p]=n8[p]<=t?1:0;
 const m=Math.round(ch*.03);for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++)if(yy<m||yy>=ch-m||xx<m||xx>=cw-m)bin[yy*cw+xx]=0;return {bin,w:cw,h:ch}}
function segDecode(L){const {bin,w,h}=L;let best=null;
 for(const sh of [-.3,-.2,-.15,-.1,0,.1,.15,.2,.3]){const o=new Uint8Array(w*h),cols=new Int32Array(w+Math.ceil(h*.6)+2);const off=Math.ceil(h*.3);
  for(let y=0;y<h;y++){const dx=Math.round(sh*(y-h/2));for(let x=0;x<w;x++)if(bin[y*w+x]){const X=x+dx+off;if(X>=0&&X<w+2*off){o[y*w+Math.min(w-1,Math.max(0,X-off))]=1}}}
  const cp=new Int32Array(w);for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(o[y*w+x])cp[x]++;let empty=0;for(let x=0;x<w;x++)if(cp[x]<h*.04)empty++;
  if(!best||empty>best.empty)best={empty,o,cp,sh}}
 const {o,cp}=best,runs=[];let st=-1;for(let x=0;x<=w;x++){const on=x<w&&cp[x]>=h*.04;if(on&&st<0)st=x;if(!on&&st>=0){runs.push([st,x-1]);st=-1}}
 const boxes=runs.map(([a,b2])=>{let y0=h,y1=0;const bw=b2-a+1;for(let y=0;y<h;y++){let c=0;for(let x=a;x<=b2;x++)if(o[y*w+x])c++;if(c>=Math.max(2,bw*.3)){if(y<y0)y0=y;if(y>y1)y1=y}}return {x0:a,x1:b2,y0,y1,w:bw,h:y1-y0+1}}).filter(b=>b.w>=h*.07&&b.w<=h*.9&&b.h>=h*.25);
 if(!boxes.length)return null;const mh=Math.max(...boxes.map(b=>b.h)),dig=boxes.filter(b=>b.h>=mh*.8);if(dig.length<3||dig.length>8)return null;
 let txt='',okc=0;for(const b of dig){const fill=(xa,xb,ya,yb)=>{let c=0,n=0;const X0=b.x0+Math.round(b.w*xa),X1=b.x0+Math.round(b.w*xb),Y0=b.y0+Math.round(b.h*ya),Y1=b.y0+Math.round(b.h*yb);for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){n++;if(o[y*w+x])c++}return n?c/n:0};
  if(b.w<b.h*.38){txt+='1';okc++;continue}
  const v=[fill(.2,.8,0,.17),fill(0,.3,.12,.45),fill(.7,1,.12,.45),fill(.2,.8,.42,.58),fill(0,.3,.55,.88),fill(.7,1,.55,.88),fill(.2,.8,.83,1)].map(f=>f>.5?1:0);
  const key=[v[0],v[1],v[2],v[3],v[4],v[5],v[6]].join('');const mp={'1110111':0,'0010010':1,'1011101':2,'1011011':3,'0111010':4,'1101011':5,'1101111':6,'1010010':7,'1111111':8,'1111011':9};
  if(key in mp){txt+=mp[key];okc++}else txt+='?'}
 return {text:txt,ok:okc,total:dig.length,shear:best.sh}}
function findBars(src){const W=480,k=W/src.width,w=W,h=Math.round(src.height*k),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.drawImage(src,0,0,w,h);const d=g.getImageData(0,0,w,h).data,gr=new Uint8Array(w*h);for(let p=0,i=0;p<gr.length;p++,i+=4)gr[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];
 const all=[];for(const T of [80,100,120,140]){const m=new Uint8Array(w*h),t=new Uint8Array(w*h),o=new Uint8Array(w*h),R=6;for(let p=0;p<m.length;p++)m[p]=gr[p]<T?1:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=0;for(let dx=-R;dx<=R&&!v;dx++){const xx=x+dx;if(xx>=0&&xx<w&&m[y*w+xx])v=1}t[y*w+x]=v}
  for(let x=0;x<w;x++)for(let y=0;y<h;y++){let v=1;for(let dx=-R;dx<=R&&v;dx++){const xx=x+dx;if(xx<0||xx>=w||!t[y*w+xx])v=0}o[y*w+x]=v}
  const seen=new Uint8Array(w*h);for(let s0=0;s0<o.length;s0++){if(!o[s0]||seen[s0])continue;let x0=w,y0=h,x1=0,y1=0,a=0;const st=[s0];seen[s0]=1;while(st.length){const p=st.pop(),x=p%w,y=(p/w)|0;a++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;for(const q of [p-1,p+1,p-w,p+w]){if(q<0||q>=o.length||seen[q]||!o[q])continue;if((q===p-1&&x===0)||(q===p+1&&x===w-1))continue;seen[q]=1;st.push(q)}}
   const bw=x1-x0+1,bh=y1-y0+1,ar=bw/bh;if(bw>=w*.07&&bw<=w*.9&&ar>=2.3&&ar<=14&&a>=bw*bh*.35)all.push({x:x0/k,y:y0/k,w:bw/k,h:bh/k,a:a/(k*k)})}}
 const out=[];for(const b of all.sort((p,q)=>q.a-p.a)){if(out.some(o=>{const ix=Math.max(0,Math.min(o.x+o.w,b.x+b.w)-Math.max(o.x,b.x)),iy=Math.max(0,Math.min(o.y+o.h,b.y+b.h)-Math.max(o.y,b.y));return ix*iy>.4*Math.min(o.w*o.h,b.w*b.h)}))continue;out.push(b);if(out.length>=2)break}return out}
function barVariants(src,b){const out=[];for(const [a,z] of (b.w/b.h>5?[[.2,.8],[0,.65],[.3,.75]]:[[0,1]]))for(const th of [150,300])out.push(...barVar1(src,{x:b.x+b.w*a,y:b.y,w:b.w*(z-a),h:b.h},th));return out}
function barVar1(src,b,th){const px=b.w*.04,py=b.h*.12,x=Math.max(0,b.x-px),y=Math.max(0,b.y-py),w=Math.min(src.width-x,b.w+2*px),h=Math.min(src.height-y,b.h+2*py),k=Math.min(8,th/h),cw=Math.round(w*k),ch=Math.round(h*k),c=document.createElement('canvas');c.width=cw;c.height=ch;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(src,x,y,w,h,0,0,cw,ch);
 const im=g.getImageData(0,0,cw,ch),d=im.data;let lo=255,hi=0;const gr=new Float32Array(cw*ch);for(let p=0,i=0;p<gr.length;p++,i+=4){gr[p]=.299*d[i]+.587*d[i+1]+.114*d[i+2];if(gr[p]<lo)lo=gr[p];if(gr[p]>hi)hi=gr[p]}
 const mk=f=>{const c2=document.createElement('canvas');c2.width=cw+40;c2.height=ch+40;const g2=c2.getContext('2d');const o=g2.createImageData(cw+40,ch+40);const bg=f(gr[0]);for(let i=0;i<o.data.length;i+=4){o.data[i]=o.data[i+1]=o.data[i+2]=bg;o.data[i+3]=255}for(let yy=0;yy<ch;yy++)for(let xx=0;xx<cw;xx++){const v=f(gr[yy*cw+xx]),i=((yy+20)*(cw+40)+xx+20)*4;o.data[i]=o.data[i+1]=o.data[i+2]=v}g2.putImageData(o,0,0);return c2},rg=(hi-lo)||1;
 return [mk(v=>v),mk(v=>(v-lo)/rg*255)]}
function pickReading(strs,old){const L=old>0?String(Math.floor(old)).length:0,cand=[],votes={};
 for(const t of strs){const dg=t.replace(/\D/g,'');if(dg.length<3)continue;const ws=new Set();if(L){for(let i=0;i+L<=dg.length;i++)ws.add(dg.slice(i,i+L))}else if(dg.length>=4){ws.add(dg.length>=6?dg.slice(0,5):dg)}
  ws.forEach(x=>{const n=parseInt(x,10);if(!Number.isFinite(n))return;if(old>0&&(n<old||n-old>Math.max(800,old*.5)))return;votes[n]=(votes[n]||0)+1;cand.push(n)})}
 if(!cand.length)return null;const best=cand.sort((a,b)=>(votes[b]-votes[a])||(old>0?(a-b):0))[0];return {reading:best,confidence:Math.min(.8,.35+.15*votes[best])}}
function segClean(r,old){if(!r)return null;let t=r.text.replace(/\?+$/,'');if(!t||t.includes('?'))return null;const L=old>0?String(Math.floor(old)).length:0;if(L&&t.length===L+1&&/\?$/.test(r.text)===false)t=t.slice(0,-1);if(L&&t.length>L+1)return null;if(t.length<3||t.length>7)return null;
 const n=parseInt(t,10);if(old>0&&(n<old||n-old>Math.max(800,old*.5)))return null;return {reading:n,confidence:L?.88:.7}}
async function ocrMeter(file,hint){const src=await fileCanvas(file,1400),old0=+hint?.old||0;
 try{for(const b of findLcd(src)){const o=segClean(segDecode(lcdBinary(src,b)),old0);if(o)return o}}catch(e){}
 const T=await loadScript(TESS_URL,'Tesseract');
 {const bx=findBars(src);if(bx.length){const w0=await T.createWorker('eng'),strs=[];try{await w0.setParameters({tessedit_char_whitelist:'0123456789'});for(const b of bx)for(const v of barVariants(src,b)){await w0.setParameters({tessedit_pageseg_mode:'7'});const {data}=await w0.recognize(v);strs.push(String(data.text||''))}}finally{try{await w0.terminate()}catch(e){}}
  const pr=pickReading(strs,old0);if(pr)return pr}}
 const vars=meterVariants(src);
 const w=await T.createWorker('eng'),cand=[];
 try{for(const psm of ['7','6']){await w.setParameters({tessedit_char_whitelist:'0123456789',tessedit_pageseg_mode:psm});
   for(const v of vars){const {data}=await w.recognize(v);const ws=(data.words&&data.words.length)?data.words:[{text:data.text,confidence:data.confidence}];
    for(const x of ws){const dg=(x.text||'').replace(/\D/g,'');if(dg.length>=3&&dg.length<=7)cand.push({n:parseInt(dg,10),len:dg.length,cf:(x.confidence||0)/100})}}}}
 finally{try{await w.terminate()}catch(e){}}
 if(!cand.length)return {reading:null,confidence:0};
 const old=+hint?.old||0,lim=Math.max(600,(+hint?.avg||100)*6),votes={};cand.forEach(x=>{votes[x.n]=(votes[x.n]||0)+1});
 const ok=cand.filter(x=>x.n>=old&&(!old||x.n-old<=lim)),pool=ok.length?ok:cand;
 const sc=x=>x.cf+Math.min(.3,.1*(votes[x.n]-1))+(x.len>=4?.1:0)+(old&&x.len===String(old).length?.15:0);const best=pool.sort((a,b)=>sc(b)-sc(a))[0];
 return {reading:best.n,confidence:Math.min(.95,Math.max(0,sc(best)*(ok.length?1:.6)))}}
async function scanMeter(file,kind,hint){const img=await prepImg(file);
 if(!DEMO_RUN&&gemOn()){const g=await gemDoc(img.send.url,kind);if(g&&g.reading!=null)return {reading:g.reading,confidence:g.confidence,room_label:g.room_label||null,meter_type:g.meter_type,note:'Đọc bằng Gemini, hãy đối chiếu với ảnh trước khi lưu.',img,engine:'gemini'}}
 const e=DEMO_RUN?'demo':engine(true);
 if(!DEMO_RUN&&!(e==='demo'&&window.claude)&&(e==='demo'||!sec.camAI)){let o;try{o=await ocrMeter(file,hint)}catch(x){if(e==='demo')throw x;o=null}
  if(o&&o.reading!=null&&(o.confidence>=.5||e==='demo'))return {reading:o.reading,confidence:o.confidence,room_label:null,meter_type:kind==='water'?'water':'electric',note:'Đọc bằng OCR miễn phí trên máy — hãy đối chiếu với ảnh trước khi lưu.',img,engine:'ocr'};
  if(e==='demo')throw new Error('OCR chưa đọc được số. Chụp gần, thẳng và đủ sáng hơn, hoặc nhập tay.')}
 if(e==='demo'){await sleep(900);const old=+hint?.old||0,avg=+hint?.avg||110;const u=Math.max(15,Math.round(avg*(.8+Math.random()*.45)));return {reading:DEMO_RUN?DEMO_N:old+u,confidence:+(0.86+Math.random()*.1).toFixed(2),room_label:hint?.room||null,meter_type:kind==='water'?'water':'electric',note:'Kết quả giả lập (chế độ Demo) — hãy kiểm tra lại với ảnh.',img,engine:e}}
 const j=await aiJson(METER_PROMPT(kind),[img.send]);if(!j||typeof j!=='object')throw new Error('AI không trả về kết quả');
 const rd=j.reading==null||j.reading===''?null:parseInt(String(j.reading).replace(/\D/g,''),10);
 return {reading:Number.isFinite(rd)?rd:null,confidence:Math.max(0,Math.min(1,+j.confidence||0)),room_label:j.room_label||null,meter_type:j.meter_type||'unknown',note:j.note||'',img,engine:e}}
async function scanId(files){const imgs=[];for(const f of files.slice(0,2))imgs.push(await prepImg(f));
 const e=DEMO_RUN?'demo':engine(true);if(!DEMO_RUN&&fbOn())return {data:{tay:1},imgs,engine:e};if(!DEMO_RUN&&e==='demo'&&!window.claude)throw new Error('Quét CCCD cần bật AI Vision (Cài đặt AI). Hoặc bạn nhập tay các ô bên dưới.');
 if(e==='demo'){await sleep(1100);const fam=['Nguyễn','Trần','Lê','Phạm','Hoàng','Võ'],mid=['Văn','Thị','Minh','Ngọc','Quốc','Thu'],gv=['An','Bảo','Chi','Dũng','Hà','Khánh','Linh','Nam'];const r=n=>Math.floor(Math.random()*n);
  if(DEMO_RUN)return {data:{doc_type:'CCCD',full_name:'Nguyễn Văn An',id_number:'079090001234',dob:'1990-02-01',gender:'Nam',nationality:'Việt Nam',hometown:'Long An',permanent_address:'12 Lê Lợi, Q.1, TP.HCM',issue_date:'2021-03-15',expiry_date:'2030-02-01',issued_by:'Cục CS QLHC về TTXH',confidence:.95,note:'Ảnh mẫu demo — không phải giấy tờ thật.'},imgs,engine:e};
  const g=r(2)?'Nam':'Nữ',y=1985+r(18);return {data:{doc_type:'CCCD',full_name:fam[r(6)]+' '+mid[r(6)]+' '+gv[r(8)],id_number:'0'+(79+r(10))+String(r(2))+String(y).slice(2)+String(r(1e6)).padStart(6,'0'),dob:y+'-'+pad(1+r(12))+'-'+pad(1+r(28)),gender:g,nationality:'Việt Nam',hometown:'Xã Mỹ Hòa, huyện Mỹ Đức, tỉnh Long An',permanent_address:r(2)?'123 Nguyễn Văn Cừ, P.4, Q.5, TP.HCM':'Ấp Bình Thạnh, xã Bình Hòa, Châu Thành, An Giang',issue_date:'2022-0'+(1+r(8))+'-1'+r(9),expiry_date:(y+40)+'-01-01',issued_by:'Cục CS QLHC về TTXH',confidence:.9,note:'Dữ liệu giả lập (Demo) — không phải thông tin thật.'},imgs,engine:e}}
 const j=await aiJson(ID_PROMPT,imgs.map(i=>i.send));if(!j||typeof j!=='object')throw new Error('AI không trả về kết quả');return {data:j,imgs,engine:e}}

/* ---------- Tin nhắn nhắc khách ---------- */
const MTYPE={due:['Sắp đến hạn thanh toán','payment_due','--s-leave','clock'],overdue:['Quá hạn thanh toán','payment_overdue','--r','alert'],contract:['Sắp hết hạn hợp đồng','contract_expiring','--s-in','doc'],notice:['Thông báo dịch vụ / bảo trì','service_notice','--b','wrench']};
const TONES={gentle:'Nhẹ nhàng',pro:'Chuyên nghiệp',firm:'Nghiêm túc'};
function bankLine(a){a=a||defAcc();return `${bankOf(a.bank)[2]} – STK ${a.acc} – ${a.holder}`}
function compose_base(it,tone){const s=st.settings,r=Rm(it.roomId),p=P(r?.propId)||{},ten=given(it.tenant)||'bạn',phong=r?.name||'',cs=p.name||'';
 const inv=it.invId?Iv(it.invId):null,th=inv?mShort(inv.month):'',tien=inv?fmt(inv.total):'',han=it.due?dLbl(it.due):'',nd=inv?qrContent(inv):'';
 const two=inv&&partsShow(inv),pay=(inv&&!invTransfer(inv))?'':two&&(two.length>1||two[0].k)?payLines(inv):`\nChuyển khoản: ${bankLine(inv?invAcc(inv):defAcc(r?.propId))}\nNội dung: ${nd}`;
 if(it.type==='due'){
  if(tone==='gentle')return `Chào ${ten} ơi, ${cs} gửi ${ten} hóa đơn phòng ${phong} tháng ${th} là ${tien} nhé. Hạn đóng là ngày ${han}, ${ten} sắp xếp giúp mình nha. Có gì cần hỏi cứ nhắn mình.${pay}\n${s.thanks||'Cảm ơn bạn!'}`;
  if(tone==='pro')return `Kính gửi anh/chị ${it.tenant},\n${cs} xin thông báo tiền phòng ${phong} tháng ${th}: ${tien}.\nHạn thanh toán: ${han}.${pay}\nAnh/chị vui lòng kiểm tra hóa đơn đính kèm. Trân trọng.`;
  return `Anh/chị ${it.tenant} – phòng ${phong}: tiền phòng tháng ${th} là ${tien}, hạn chót ${han}. Vui lòng thanh toán đúng hạn để tránh phát sinh phí trễ hạn.${pay}`}
 if(it.type==='overdue'){const q=it.late?` (đã quá hạn ${it.late} ngày)`:'';
  if(tone==='gentle')return `Chào ${ten}, hóa đơn phòng ${phong} tháng ${th} (${tien}) đã qua hạn ngày ${han}${q} rồi nè. ${ten} xem đóng giúp mình sớm nha, nếu đang kẹt thì nhắn mình để hai bên sắp xếp nhé.${pay}`;
  if(tone==='pro')return `Kính gửi anh/chị ${it.tenant},\nHệ thống ghi nhận hóa đơn phòng ${phong} tháng ${th} với số tiền ${tien} chưa được thanh toán, hạn ${han}${q}.\nAnh/chị vui lòng thanh toán trong 2 ngày tới hoặc phản hồi nếu đã chuyển khoản.${pay}\nTrân trọng.`;
  return `THÔNG BÁO QUÁ HẠN – Phòng ${phong}\nAnh/chị ${it.tenant} chưa thanh toán ${tien} tiền phòng tháng ${th}, hạn ${han}${q}.\nĐề nghị thanh toán ngay trong 24 giờ. Sau thời hạn này, ${cs} sẽ áp dụng điều khoản trễ hạn theo hợp đồng.${pay}`}
 if(it.type==='contract'){const c=r?.contract||{},kq=it.days<0?`đã hết hạn từ ngày ${dLbl(c.end)}`:`sẽ hết hạn vào ngày ${dLbl(c.end)} (còn ${it.days} ngày)`;
  if(tone==='gentle')return `Chào ${ten}, hợp đồng thuê phòng ${phong} ${kq} nè. ${ten} có muốn ở tiếp không, nhắn mình để mình chuẩn bị gia hạn nhé. Cảm ơn ${ten} đã ở cùng ${cs}!`;
  if(tone==='pro')return `Kính gửi anh/chị ${it.tenant},\nHợp đồng thuê phòng ${phong} tại ${cs} ${kq}.\nAnh/chị vui lòng phản hồi nhu cầu gia hạn hoặc kế hoạch trả phòng trước 7 ngày để hai bên làm thủ tục. Trân trọng.`;
  return `Anh/chị ${it.tenant} – phòng ${phong}: hợp đồng ${kq}. Đề nghị phản hồi gia hạn hoặc trả phòng trong 3 ngày. Nếu không có phản hồi, ${cs} sẽ chủ động sắp xếp cho thuê lại theo hợp đồng.`}
 const body=it.text||'';
 if(tone==='gentle')return `Chào ${ten}, ${cs} xin báo: ${body} Mong ${ten} thông cảm nha, cảm ơn nhiều!`;
 if(tone==='pro')return `Kính gửi anh/chị ${it.tenant} (phòng ${phong}),\n${cs} xin thông báo: ${body}\nMọi thắc mắc vui lòng liên hệ quản lý. Trân trọng.`;
 return `THÔNG BÁO – ${cs}\nPhòng ${phong}: ${body}\nĐề nghị anh/chị chủ động sắp xếp và tuân thủ.`}
const qrContent=(inv,k)=>{const r=Rm(inv.roomId);if(r?.ma&&fbOn())return `${r.ma}${k?' '+k:''} T${inv.month.slice(5)} ${inv.month.slice(0,4)}`;return noDia(`Phong ${r?.name||''} T${inv.month.slice(5)} ${inv.month.slice(0,4)}`).slice(0,25)};
function invText(inv){const r=Rm(inv.roomId),p=P(inv.propId)||{},s=st.settings;let t=`THÔNG BÁO TIỀN PHÒNG ${mLbl(inv.month).toUpperCase()}\n${p.name} – Phòng ${r?.name||''}\n`;
 inv.items.forEach((it,k)=>{t+=`${k+1}. ${it.name}${it.meter?`: ${num(it.meter[0])} - ${num(it.meter[1])} = ${num(it.meter[2])} ${it.unit}`:it.detail?` (${it.detail})`:''}: ${fmt(it.amount)}\n`});
 t+=`TỔNG CỘNG: ${fmt(inv.total)}\nHạn thanh toán: ${dLbl(inv.due||dueFor(r||{},inv.month,inv.created))}${invTransfer(inv)?(partsShow(inv)[0].k?payLines(inv):`\nChuyển khoản: ${bankLine(invAcc(inv))}\nNội dung: ${qrContent(inv)}`):''}\n${s.thanks||''}`;return t}
const payLines=inv=>partsShow(inv).map((x,i)=>`\n${i+1}. ${x.ten}: ${fmt(x.tien)}\n${bankLine(x.acc)}\nNội dung: ${qrContent(inv,x.k)}`).join('');

/* Hàng đợi nhắc việc tự phân nhóm */
function repTenant(r){const a=(r?.tenants||[]).filter(t=>t&&t.name&&!/chưa ghi tên/i.test(t.name));return a[0]||null}
function roomTitle(r){const t=repTenant(r);return (r?.name||'')+(t?': '+t.name:'')}
function zb(rid){try{const z=ui.zst,r=Rm(rid);if(!z||!r||!z.map)return '';const k=String(r.name||'').trim().toUpperCase();if(!(k in z.map))return '';const reg=noDia(z.map[k]).toLowerCase().trim(),cur=noDia(firstTenant(r)?.name||'').toLowerCase().trim();return !reg||reg===cur?'<span class="zb" title="Đã đăng ký bot Zalo">Zalo</span>':''}catch(e){return ''}}
function firstTenant(r){return (r?.tenants||[]).find(t=>t.phone)||(r?.tenants||[])[0]||null}
function lastRemind(roomId,type){return st.remind.filter(h=>h.roomId===roomId&&(!type||h.type===type)).sort((a,b)=>b.ts-a.ts)[0]}
function buildQueue(){const td=today(),A=st.settings.ai,q={due:[],overdue:[],contract:[],notice:[]};
 for(const inv of st.invoices){if(inv.status!=='unpaid'||!inP(inv.propId))continue;const r=Rm(inv.roomId);if(!r)continue;const t=firstTenant(r);const due=inv.due||dueFor(r,inv.month,inv.created),d=days(td,due);
  const base={key:'inv:'+inv.id,roomId:r.id,invId:inv.id,tenant:t?.name||'Khách phòng '+r.name,phone:t?.phone||'',amount:inv.total,due};
  if(d<0)q.overdue.push({...base,type:'overdue',late:-d,reason:`Hóa đơn ${mShort(inv.month)} quá hạn ${-d} ngày`});else q.due.push({...base,type:'due',reason:d===0?'Hạn thanh toán hôm nay':`Còn ${d} ngày đến hạn (${dLbl(due)})`,soon:d<=(+A.upDays||3)})}
 for(const r of st.rooms){if(!inP(r.propId))continue;const cs=cState(r),t=firstTenant(r);
  if(cs&&cs.k!=='ok'&&['rented','leaving'].includes(r.status))q.contract.push({key:'ct:'+r.id+':'+r.contract.end,type:'contract',roomId:r.id,tenant:t?.name||'Khách phòng '+r.name,phone:t?.phone||'',days:cs.d,reason:cs.d<0?`Hợp đồng đã hết hạn ${-cs.d} ngày`:`Hợp đồng còn ${cs.d} ngày (${dLbl(r.contract.end)})`});
  for(const m of openMt(r))if(occ(r)&&r.status!=='family')q.notice.push({key:'mt:'+m.id,type:'notice',roomId:r.id,tenant:t?.name||'Khách phòng '+r.name,phone:t?.phone||'',text:`Phòng ${r.name} sẽ được ${m.desc.toLowerCase()}${m.date?' vào ngày '+dLbl(m.date):''}. Người thợ có thể cần vào phòng khoảng 1–2 giờ.`,reason:'Bảo trì: '+m.desc+(m.date?' · '+dLbl(m.date):'')})}
 q.overdue.sort((a,b)=>b.late-a.late);q.due.sort((a,b)=>a.due<b.due?-1:1);q.contract.sort((a,b)=>a.days-b.days);
 return q}

/* ---------- Webhook (n8n / Make / Zalo OA) ---------- */
async function hmac(secret,body){try{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);const s=await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(body));return Array.from(new Uint8Array(s)).map(b=>b.toString(16).padStart(2,'0')).join('')}catch(e){return ''}}
function payloadOf(it,content,tone){const r=Rm(it.roomId),p=P(r?.propId)||{},inv=it.invId?Iv(it.invId):null;
 return {room_id:r?.id||'',room_name:r?.name||'',property_id:p.id||'',property_name:p.name||'',tenant_name:it.tenant||'',phone:telOk(it.phone),message_type:MTYPE[it.type][1],tone,content,amount:inv?inv.total:(it.amount||0),
  qr_data:inv&&invTransfer(inv)?vietqr(inv.total,qrContent(inv),invAcc(inv)):'',qr_image_url:(()=>{try{if(!inv||!invTransfer(inv))return '';const a=invAcc(inv),acc=String(a.acc||'').replace(/\s/g,'');if(!acc||!inv.total)return '';return 'https://img.vietqr.io/image/'+bankOf(a.bank)[1]+'-'+acc+'-compact2.png?amount='+inv.total+'&addInfo='+encodeURIComponent(qrContent(inv))+'&accountName='+encodeURIComponent(noDia(a.holder||'').toUpperCase())+'&f=qr.png'}catch(e){return ''}})(),invoice_id:inv?.id||null,invoice_month:inv?.month||null,due_date:it.due||null,bank:inv&&invTransfer(inv)?{bin:bankOf(invAcc(inv).bank)[1],account:invAcc(inv).acc,holder:invAcc(inv).holder}:null,sender:{name:st.settings.ai.zaloName,phone:st.settings.ai.zaloPhone},source:'logimi',timestamp:new Date().toISOString()}}
async function postHook(payload,full){const url=(sec.webhook||'').trim();if(!/^https:\/\//i.test(url)){const e=new Error('Chưa có Webhook URL hợp lệ (phải bắt đầu bằng https://). Vào Menu › Trợ lý Zalo để nhập.');e.cfg=true;throw e}
 if(typeof payload.content==='string')payload=Object.assign({},payload,{content_json:JSON.stringify(payload.content).slice(1,-1)});
 const body=JSON.stringify(payload),h={'Content-Type':'application/json','X-Logimi-Event':payload.message_type||'test'};
 if(sec.hookKey)h['Authorization']='Bearer '+sec.hookKey;if(sec.hookSecret){const sig=await hmac(sec.hookSecret,body);if(sig)h['X-Logimi-Signature']='sha256='+sig}
 const ctl=new AbortController(),to=setTimeout(()=>ctl.abort(),15000);let res;
 try{res=await fetch(url,{method:'POST',headers:h,body,signal:ctl.signal})}
 catch(e){clearTimeout(to);if(e.name==='AbortError')throw new Error('Webhook không phản hồi sau 15 giây');
  {const er=new Error(window.claude?'Bị chặn: trang artifact trong Claude không được gọi ra ngoài. Hãy tải file Logimi về và tự host (hoặc mở bằng trình duyệt) để dùng Webhook.':'Không gửi được (mạng, CORS hoặc URL sai). Với n8n/Make, bật CORS cho domain này.');er.cfg=!!window.claude;throw er}}
 clearTimeout(to);let txt='';try{txt=(await res.text()).slice(0,full?20000:300)}catch(e){}
 if(!res.ok)throw new Error(`Webhook trả lỗi HTTP ${res.status}${txt?': '+txt:''}`);return {code:res.status,body:txt}}
function logRemind(it,o){st.remind.push({id:uid(),roomId:it.roomId,invId:it.invId||null,type:it.type,tone:o.tone,channel:o.channel,status:o.status,code:o.code||null,err:o.err||null,ts:Date.now(),content:o.content});if(st.remind.length>600)st.remind=st.remind.slice(-600);save()}
const HST={ok:['Thành công','c-g'],fail:['Thất bại','c-r'],opened:['Đã mở Zalo','c-o'],copied:['Đã sao chép','c-b'],manual:['Đã nhắc trực tiếp','c-b']};

/* Ảnh hóa đơn (canvas) để gửi Zalo */
function invCanvas(inv){const r=Rm(inv.roomId),p=P(inv.propId)||{},s=st.settings,W=720,ff='"Be Vietnam Pro",Arial,sans-serif';
 const rows=inv.items.length,tr=invTransfer(inv),PT=partsShow(inv),H=330+rows*46+(tr?300+(PT.length-1)*250:40);const c=document.createElement('canvas');c.width=W*2;c.height=H*2;const g=c.getContext('2d');g.scale(2,2);
 g.fillStyle='#fff';g.fillRect(0,0,W,H);g.fillStyle=skinC();g.fillRect(0,0,W,86);g.fillStyle='#fff';g.font='800 26px '+ff;g.fillText('THÔNG BÁO TIỀN PHÒNG '+mShort(inv.month),28,52);
 g.fillStyle='#1f1a17';g.font='600 17px '+ff;g.fillText(p.name+' · Phòng '+(r?.name||''),28,122);g.font='15px '+ff;g.fillStyle='#6c635c';
 g.fillText('Hạn thanh toán: '+dLbl(inv.due||dueFor(r||{},inv.month,inv.created))+(r?.contract?'  ·  HĐ: '+dLbl(r.contract.start)+' – '+dLbl(r.contract.end):''),28,148);
 let y=176;g.fillStyle=skinT();g.fillRect(20,y,W-40,36);g.fillStyle='#1f1a17';g.font='700 14px '+ff;g.fillText('KHOẢN',32,y+23);g.fillText('CHI TIẾT',220,y+23);g.textAlign='right';g.fillText('THÀNH TIỀN',W-32,y+23);g.textAlign='left';y+=36;
 inv.items.forEach(it=>{g.strokeStyle='#ebe4dd';g.beginPath();g.moveTo(20,y+46);g.lineTo(W-20,y+46);g.stroke();g.font='600 15px '+ff;g.fillStyle='#1f1a17';g.fillText(it.name,32,y+28);g.font='13px '+ff;g.fillStyle='#6c635c';
  const d=it.meter?`${num(it.meter[0])} − ${num(it.meter[1])} = ${num(it.meter[2])} ${it.unit}`:(it.detail||'');g.fillText(d.slice(0,46),220,y+28);g.textAlign='right';g.font='700 15px '+ff;g.fillStyle='#1f1a17';g.fillText(fmt(it.amount),W-32,y+28);g.textAlign='left';y+=46});
 g.fillStyle=skinT();g.fillRect(20,y+8,W-40,50);g.fillStyle='#1f1a17';g.font='800 17px '+ff;g.fillText('SỐ TIỀN PHẢI THANH TOÁN',32,y+40);g.textAlign='right';g.fillStyle='#cf3727';g.font='800 22px '+ff;g.fillText(fmt(inv.total),W-32,y+41);g.textAlign='left';y+=80;
 if(!tr){g.fillStyle='#6c635c';g.font='italic 14px '+ff;g.fillText(s.thanks||'',28,y+10);return c}
 PT.forEach((pt,pi)=>{const a=pt.acc,nd=qrContent(inv,pt.k);if(pi)y+=250;const M=QR(vietqr(pt.tien,nd,a)),qs=200,cell=qs/(M.length+4);g.fillStyle='#fff';g.fillRect(W-qs-28,y,qs,qs);g.fillStyle='#111';M.forEach((row,yy)=>row.forEach((v,x)=>{if(v)g.fillRect(W-qs-28+(x+2)*cell,y+(yy+2)*cell,cell+.4,cell+.4)}));
 g.fillStyle='#1f1a17';g.font='700 15px '+ff;g.fillText(pt.k?`${pi+1}. ${pt.ten.toUpperCase()}`:'THÔNG TIN CHUYỂN KHOẢN',28,y+22);g.font='15px '+ff;[['Ngân hàng',bankOf(a.bank)[2]],['Số tài khoản',a.acc],['Chủ tài khoản',a.holder],['Số tiền',fmt(pt.tien)],['Nội dung',nd]].forEach(([k,v],i)=>{g.fillStyle='#6c635c';g.fillText(k,28,y+56+i*28);g.fillStyle='#1f1a17';g.font='600 15px '+ff;g.fillText(String(v),150,y+56+i*28);g.font='15px '+ff});
 g.fillStyle='#6c635c';if(pi===PT.length-1){g.font='italic 14px '+ff;g.fillText(s.thanks||'',28,y+215)}g.font='12px '+ff;g.textAlign='right';g.fillText(pt.k?'Quét mã '+(pi+1)+': '+pt.ten.toLowerCase():'Quét mã VietQR để thanh toán',W-28,y+qs+18);g.textAlign='left'});
 return c}
