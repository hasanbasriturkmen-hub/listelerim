const V="duzenim-b52a8b4b55",D=["./","kabuk.js","uygulama.bin","manifest.webmanifest","manrope.woff2","manrope-ext.woff2","kemer-180.png","kemer-192.png","kemer-512.png"];
addEventListener("install",e=>e.waitUntil(caches.open(V).then(c=>c.addAll(D.map(u=>new Request(u,{cache:"reload"})))).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(async k=>{const o=k.filter(x=>x.startsWith("duzenim-")&&x!==V);await Promise.all(o.map(x=>caches.delete(x)));await clients.claim();
  // the first two versions still opened in a browser tab: a tab showing one of them is loaded again at once
  if(o.some(x=>/7693b15d1c|27121547c9/.test(x)))for(const c of await clients.matchAll({type:"window"}))c.navigate(c.url).catch(()=>{})})));
addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin)return;e.respondWith(caches.open(V).then(c=>c.match(e.request.mode==="navigate"?"./":e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
