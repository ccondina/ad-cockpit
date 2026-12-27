/* AD-Cockpit – Offline-Speicher. Online immer die neueste Version, ohne Netz die zuletzt geladene. */
const CACHE="adc-v1", PAGE="./";
self.addEventListener("install",e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.add(new Request(PAGE,{cache:"reload"}))).then(()=>self.skipWaiting())); });
self.addEventListener("activate",e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith("adc-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener("fetch",e=>{
  if(e.request.mode!=="navigate"||new URL(e.request.url).origin!==self.location.origin)return;
  /* Nur die echte App speichern, keine WLAN-Anmeldeseite oder Fehlerseite */
  const net=fetch(PAGE,{cache:"no-cache"}).then(async r=>{ const good=r.ok&&!r.redirected&&(await r.clone().text()).includes("const APP_VERSION="); if(good){ const c=await caches.open(CACHE); await c.put(PAGE,r.clone()); } return {r,good}; });
  e.waitUntil(net.catch(()=>{}));
  e.respondWith((async()=>{
    const hit=await (await caches.open(CACHE)).match(PAGE);
    if(!hit)return (await net).r;
    const slow=new Promise(r=>setTimeout(()=>r(null),4000));
    try{ const x=await Promise.race([net,slow]); return x&&x.good?x.r:hit; }catch(_){ return hit; }
  })());
});
