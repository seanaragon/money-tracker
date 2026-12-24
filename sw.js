const CACHE='moneytracker-2026-12-25e';
const CORE=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png'];
// the Excel report maker, kept on the phone so reports work offline too
const LIB='https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(async c=>{
    await Promise.all(CORE.map(u=>fetch(new Request(u,{cache:'reload'})).then(r=>{if(r&&r.ok)return c.put(u,r);}).catch(()=>{})));
    await c.add(LIB).catch(()=>{});
  }).then(()=>{if(!self.registration.active)return self.skipWaiting();}));
});
self.addEventListener('message',e=>{
  if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request; if(req.method!=='GET')return;
  if(req.mode==='navigate'){
    e.respondWith(caches.open(CACHE).then(async c=>{
      const hit=await c.match('index.html')||await c.match('./');
      if(hit)return hit;
      try{
        const res=await fetch(req);
        if(res&&res.ok)c.put('index.html',res.clone());
        return res;
      }catch(err){
        return new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
      }
    }));
    return;
  }
  // icons, manifest and fonts: answer from the phone first, refresh in the background when online
  e.respondWith(caches.open(CACHE).then(async c=>{
    const hit=await c.match(req);
    const net=fetch(req).then(res=>{if(res&&(res.ok||res.type==='opaque'))c.put(req,res.clone());return res;}).catch(()=>null);
    if(hit){e.waitUntil(net);return hit;}
    const res=await net; return res||new Response('Offline',{status:503,headers:{'Content-Type':'text/plain'}});
  }));
});
