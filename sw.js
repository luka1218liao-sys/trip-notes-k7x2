/* 離線功能：先用手機裡存好的版本，連得上網時在背景更新。 */
const PREFIX='familytrip-', CACHE=PREFIX+'v2';
const FILES=['./','index.html','trip.js','voice.js','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable.png'];
/* 避免瀏覽器自己的快取蓋過更新後的行程 */
const noStore=r=>{const h=new Headers(r.headers);h.set('Cache-Control','no-store');return new Response(r.body,{status:r.status,statusText:r.statusText,headers:h})};
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  const key=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:u.origin+u.pathname;
  const cached=caches.open(CACHE).then(c=>c.match(key));
  const fresh=(async()=>{
    const r=await fetch(key,{cache:'no-cache'});
    if(!r.ok)return r;
    const old=await cached, c=await caches.open(CACHE), copy=r.clone();
    if(old&&/\.(js|html)$/.test(key)){
      const [a,b]=await Promise.all([old.clone().text(),copy.clone().text()]);
      if(a!==b){await c.put(key,copy);for(const w of await self.clients.matchAll())w.postMessage('updated')}
    }else await c.put(key,copy);
    return r;
  })();
  e.waitUntil(fresh.catch(()=>{}));
  e.respondWith(cached.then(async r=>noStore(r?r.clone():(await fresh).clone())));
});
