// Lets the installed app open without a connection. Prices are never cached here.
const FILES=__FILES__,CACHE='harbour-'+__VERSION__;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('harbour-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const {request}=e,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==location.origin||url.pathname.startsWith('/api/'))return;
 if(request.mode==='navigate'){e.respondWith(fetch(request).catch(()=>caches.match('/')));return;}
 e.respondWith(caches.match(request).then(hit=>hit||fetch(request).then(r=>{
  // The screenshot reader is large, so it is kept only once it has been used.
  if(r.ok&&url.pathname.startsWith('/ocr/')){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(request,copy)));}
  return r;
 })));
});
