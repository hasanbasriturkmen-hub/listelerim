const V="keyfim-433e8d264a",R="keyfim-kapak",D=["./","uygulama.js","manifest.webmanifest","manrope.woff2","manrope-ext.woff2","simge-180.png","simge-192.png","simge-512.png"];
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(D.map(u=>new Request(u,{cache:"reload"})))).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("keyfim-")&&x!==V&&x!==R).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{const q=e.request,u=new URL(q.url);if(q.method!=="GET")return;
  if(u.origin===location.origin)return e.respondWith(caches.open(V).then(c=>c.match(q.mode==="navigate"?"./":q,{ignoreSearch:true})).then(r=>r||fetch(q)));
  // Notion's photo links change every hour, the file behind them does not
  if(q.destination==="image"&&/amazonaws\.com$|notion/.test(u.hostname))e.respondWith(caches.open(R).then(async c=>{const k=u.origin+u.pathname,v=await c.match(k);if(v)return v;try{const r=await fetch(u.href,{mode:"cors",credentials:"omit"});if(r.ok)c.put(k,r.clone());return r}catch{return fetch(q)}}))});
