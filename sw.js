// 離線快取：有網路時一律抓最新版（並更新快取），沒網路或 4 秒沒回應才用快取
const CACHE='menuscan-v40';
const CORE=['./','index.html','order.html','menu.js','shops/shifangke.js','lib/qrcode.js','lib/jsQR.js','manifest.json','icon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return; // Gemini 等外部請求不經過快取
  e.respondWith((async()=>{
    const c=await caches.open(CACHE);
    const key=u.origin+u.pathname; // 忽略 ?v= ?shop= 這類參數
    try{
      const r=await Promise.race([fetch(e.request),new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),4000))]);
      if(r.ok)c.put(key,r.clone());
      return r;
    }catch(err){
      const hit=await c.match(key)||await c.match(e.request,{ignoreSearch:true});
      if(hit)return hit;
      throw err;
    }
  })());
});
