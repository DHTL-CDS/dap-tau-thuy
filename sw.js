/* © Trường Đại học Thủy lợi 2026. Mở khóa từng tệp của trang trình chiếu ngay trong trình duyệt, sau khi đã đăng nhập đúng. */
const GOC=new URL('./',self.location).pathname,XEM=GOC+'xem/',CAT='dap-1',BAN=1,NGOAI=['./','khoa.json','logo.png','chu.css'];
const LOAI={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json',webp:'image/webp',jpg:'image/jpeg',png:'image/png',svg:'image/svg+xml',mp4:'video/mp4',bin:'application/octet-stream'};
let K=null,D=null;const cho=ms=>new Promise((_,no)=>setTimeout(()=>no(new Error('chờ lâu')),ms)),chu=b=>new TextDecoder().decode(b),b64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const mo=(k,b)=>crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12)},k,b.subarray(12)),nhap=s=>crypto.subtle.importKey('raw',b64(s),'AES-GCM',false,['decrypt']);
/* trình duyệt chỉ cất chìa của tài khoản, ở dạng không đọc ra được. Mỗi lần mở trang, chìa ấy mở bản ghi của tài khoản trong khoa.json để lấy danh sách tệp được xem */
const kho=()=>new Promise((ok,no)=>{const q=indexedDB.open('xem_dap',1);q.onupgradeneeded=()=>q.result.createObjectStore('k');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function khoa(){if(!K){const d=await kho();K=await new Promise((ok,no)=>{const q=d.transaction('k').objectStore('k').get('c');q.onsuccess=()=>ok(q.result||null);q.onerror=()=>no(q.error)});d.close()}return K&&K.kk&&K.het>Date.now()?K:null}
async function boKhoa(){const d=await kho();await new Promise((ok,no)=>{const t=d.transaction('k','readwrite');t.objectStore('k').delete('c');t.oncomplete=ok;t.onerror=()=>no(t.error)});d.close();K=D=null;giu.clear();chia.clear()}
/* tệp đã mã hóa: lấy bản cất trong máy trước, chưa có mới tải */
const dang=new Map();
function lay(n){if(dang.has(n))return dang.get(n);const p=(async()=>{const u=GOC+'d/'+n,c=await caches.open(CAT),r=await c.match(u);if(r)return r.arrayBuffer();const q=await fetch(u);if(!q.ok)throw new Error('tải '+q.status);const b=await q.arrayBuffer();await c.put(u,new Response(b)).catch(()=>0);return b})();dang.set(n,p);p.catch(()=>0).finally(()=>dang.delete(n));return p}
const bung=r=>new Response(new Blob([r]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),chia=new Map();
/* e: [tên, có nén, cỡ, chìa của tệp] */
async function giai(e){let k=chia.get(e[0]);if(!k){k=await nhap(e[3]);chia.set(e[0],k)}const r=await mo(k,new Uint8Array(await lay(e[0])));return e[1]?bung(r):r}
/* đọc khoa.json: tìm bản ghi mở được bằng chìa của tài khoản; không có thì tài khoản đã đổi mật khẩu hoặc bị thu hồi.
   Bản ghi cho biết tên và chìa của danh sách tệp riêng của tài khoản đó */
async function doc(j){const a=await khoa();let o=null;for(const c of j.b||[])try{o=JSON.parse(chu(await mo(a.kk,b64(c))));break}catch(e){}if(!o)throw Object.assign(new Error('hết quyền'),{het:1});
  const d=JSON.parse(chu(await bung(await mo(await nhap(o.k),new Uint8Array(await lay(o.m))))));return{m:o.m,f:d.f,ma:o.ma||'',vai:o.vai}}
/* danh sách tệp: mở trang thì hỏi mạng xem có bản mới, còn lại dùng bản đang có; danh sách mới chưa tải về được thì vẫn dùng bản cũ */
async function danhSach(moi){if(D&&!moi)return D;const c=await caches.open(CAT),u=GOC+'khoa.json',cu=await c.match(u);let t=null;
  if(moi||!cu)try{const r=await Promise.race([fetch(u+'?'+Date.now(),{cache:'no-store'}),cho(3000)]);if(r.ok)t=await r.text()}catch(e){}
  if(t)try{D=await doc(JSON.parse(t));await c.put(u,new Response(t,{headers:{'Content-Type':'application/json'}}))}catch(e){if(e.het||!cu)throw e;t=null}
  if(!t){if(!cu)throw new Error('chưa có danh sách');if(!D||moi)D=await doc(await cu.json())}
  if(moi){const con=new Set([D.m,...Object.values(D.f).map(x=>x[0])]);for(const k of await c.keys()){const m=/\/d\/([\w-]+)$/.exec(new URL(k.url).pathname);if(m&&!con.has(m[1]))c.delete(k)}}return D}
/* phim được hỏi nhiều lần theo từng đoạn nên giữ lại bản đã mở */
const giu=new Map();async function noiDung(p,e){if(!p.endsWith('.mp4'))return giai(e);let x=giu.get(p);if(x&&x.n===e[0]){giu.delete(p);giu.set(p,x);return x.b}x={n:e[0],b:await giai(e)};giu.set(p,x);let s=0;for(const v of giu.values())s+=v.b.byteLength;for(const k of[...giu.keys()]){if(s<6e7||giu.size<2)break;s-=giu.get(k).b.byteLength;giu.delete(k)}return x.b}
async function tra(p,q){const k=await khoa(),trang=q.mode==='navigate';if(!k)return trang?Response.redirect(GOC,302):new Response('',{status:403});
  /* tài khoản đã đổi mật khẩu hoặc bị thu hồi: bỏ chìa cũ, quay về trang đăng nhập */
  let d;try{d=await danhSach(trang&&q.destination==='document')}catch(e){if(!e.het)throw e;await boKhoa();return trang?Response.redirect(GOC,302):new Response('',{status:403})}
  /* đường dẫn trong trang có tên phiên bản (~ và 8 ký tự), nên đăng bản mới thì trình duyệt không dùng lẫn tệp cũ còn trong bộ nhớ tạm */
  const u=new URL(q.url);p=p.replace(/^~[0-9a-f]{8}\//,'');
  if(p==='~ds'){const c=await caches.open(CAT),co=new Set((await c.keys()).map(x=>new URL(x.url).pathname.split('/').pop()));return Response.json(Object.entries(d.f).map(([f,e])=>[f,e[2],co.has(e[0])?1:0]))}
  if(p==='~tai'){const e=d.f[u.searchParams.get('p')];if(e)await lay(e[0]);return new Response(null,{status:e?204:404})}
  if(p===''||p.endsWith('/'))p+='index.html';const e=Object.prototype.hasOwnProperty.call(d.f,p)&&d.f[p];if(!e)return new Response('Không có tệp này',{status:404,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  let b=await noiDung(p,e);const loai=LOAI[p.split('.').pop()]||LOAI.bin,h={'Content-Type':loai,'Accept-Ranges':'bytes','Cache-Control':p.endsWith('.html')?'no-store':'max-age=3600'};
  if(p==='index.html')b=new TextEncoder().encode(chu(b).replace('<!--KHOA-->',()=>`<script>window.KHOA=${JSON.stringify({ma:d.ma,vai:d.vai}).replace(/</g,'\\u003c')};if(!localStorage.getItem('dap_giu')&&!sessionStorage.getItem('dap_phien'))location.replace('../'+location.hash)<\/script><base href="${XEM}~${d.m.slice(0,8)}/">`)).buffer;
  const s=b.byteLength,m=/bytes=(\d*)-(\d*)/.exec(q.headers.get('range')||'');
  if(m&&(m[1]||m[2])){const a=m[1]?+m[1]:Math.max(0,s-m[2]),z=m[1]&&m[2]?Math.min(+m[2],s-1):s-1;if(a>=s)return new Response('',{status:416,headers:{'Content-Range':`bytes */${s}`}});return new Response(new Uint8Array(b,a,z+1-a),{status:206,headers:{...h,'Content-Range':`bytes ${a}-${z}/${s}`,'Content-Length':z+1-a}})}
  return new Response(b,{headers:{...h,'Content-Length':s}})}
/* trang đăng nhập và vài tệp ngoài: mạng trước, luôn hỏi lại máy chủ xem trang đăng nhập có đổi không, mất mạng thì dùng bản cất. khoa.json không cất ở đây: danhSach cất, sau khi đã có đủ danh sách tệp đi kèm */
async function ngoai(q){const c=await caches.open(CAT),u=GOC+(new URL(q.url).pathname.slice(GOC.length)||'');try{const r=await Promise.race([fetch(q.mode==='navigate'?new Request(q.url,{cache:'no-cache'}):q),cho(4000)]);if(r.ok&&!u.endsWith('khoa.json'))c.put(u,r.clone()).catch(()=>0);return r}catch(e){return await c.match(u)||new Response('Chưa có mạng. Hãy nối mạng rồi mở lại trang.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})}}
addEventListener('install',ev=>ev.waitUntil(caches.open(CAT).then(c=>Promise.all(NGOAI.filter(f=>f!=='khoa.json').map(f=>c.add(new Request(new URL(f,self.location),{cache:'no-cache'})).catch(()=>0)))).then(()=>self.skipWaiting())));
addEventListener('activate',ev=>ev.waitUntil(self.clients.claim()));
/* 'moi': chìa vừa đổi, trả lời bằng số bản của phần mở khóa này; 'dangmo': có thẻ nào khác đang chiếu không */
addEventListener('message',ev=>{if(ev.data==='moi'){K=D=null;giu.clear();chia.clear();ev.ports[0]?.postMessage(BAN)}
  if(ev.data==='dangmo')ev.waitUntil(self.clients.matchAll({type:'window'}).then(l=>ev.ports[0]?.postMessage(l.filter(c=>c.id!==ev.source?.id&&new URL(c.url).pathname.startsWith(XEM)).length)))});
addEventListener('fetch',ev=>{const u=new URL(ev.request.url);if(u.origin!==self.location.origin||ev.request.method!=='GET')return;const p=decodeURIComponent(u.pathname);
  if(p===XEM.slice(0,-1))ev.respondWith(Response.redirect(XEM,302));
  else if(p.startsWith(XEM))ev.respondWith(tra(p.slice(XEM.length),ev.request).catch(e=>new Response('Chưa tải được: '+e.message,{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}})));
  else if(p===GOC||NGOAI.includes(p.slice(GOC.length)))ev.respondWith(ngoai(ev.request))});
