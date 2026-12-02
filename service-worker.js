const SW_VERSION='A7.0.86';
const CACHE_NAME='pep-enterprise-static-v502a7085';
const STATIC_ASSETS=['/manifest.webmanifest','/icons/pep-192.png','/icons/pep-512.png','/icons/psi-institucional.jpg'];

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    try{const cache=await caches.open(CACHE_NAME);await cache.addAll(STATIC_ASSETS)}catch{}
    // Las actualizaciones esperan confirmación o cierre de las ventanas anteriores.
  })());
});

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k.startsWith('pep-enterprise-')&&k!==CACHE_NAME).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin)return;
  // La app y su JS siempre consultan red para detectar despliegues nuevos.
  if(event.request.mode==='navigate'||url.pathname==='/'||url.pathname.endsWith('/index.html')||url.pathname.endsWith('.js')||url.pathname==='/VERSION.txt'||url.pathname==='/service-worker.js'){
    event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>caches.match(event.request)));
    return;
  }
  if(url.pathname==='/manifest.webmanifest'||url.pathname.startsWith('/icons/')){
    event.respondWith(caches.match(event.request).then(hit=>hit||fetch(event.request).then(response=>{
      const copy=response.clone();
      caches.open(CACHE_NAME).then(c=>c.put(event.request,copy)).catch(()=>{});
      return response;
    })));
    return;
  }
  event.respondWith(fetch(event.request));
});

self.addEventListener('message',event=>{
  if(event.data?.type==='SKIP_WAITING')self.skipWaiting();
  if(event.data?.type==='GET_VERSION')event.source?.postMessage?.({type:'PEP_SW_VERSION',version:SW_VERSION});
});
