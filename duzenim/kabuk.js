// Opens the encrypted app. The key that opens it stands in the owner's Notion, so this public address shows nothing of its own.
(async()=>{const AN="listelerim-anahtar",AC="duzenim-ac",K=document.getElementById("k"),al=k=>{try{return localStorage.getItem(k)||""}catch{return""}};
if(!location.pathname.endsWith("/")&&!/\.html$/.test(location.pathname))return location.replace(location.pathname+"/");
navigator.serviceWorker?.register("/duzenim/sw.js",{scope:"/duzenim/"}).catch(()=>{});
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
const git=async(an,yol,b)=>{let r;try{r=await fetch("https://api.notion.com/v1/"+yol,{method:b?"POST":"GET",credentials:"omit",cache:"no-store",headers:{Authorization:"Bearer "+an,"Notion-Version":"2025-09-03",...(b?{"Content-Type":"application/json"}:{})},body:b&&JSON.stringify(b)})}catch{throw"ag"}if(r.ok)return r.json();throw r.status===401?"izin":r.status===404||r.status===403?"yok":"ag"};
const metin=a=>(a||[]).map(t=>t.plain_text).join("").trim();
const bul=async an=>{const s=await git(an,"search",{query:"Listelerim uygulama ayarları",filter:{property:"object",value:"data_source"},page_size:20}),d=s.results.find(q=>metin(q.title)==="Listelerim uygulama ayarları"&&!q.in_trash);if(!d)throw"yok";
  const q=await git(an,"data_sources/"+d.id+"/query",{page_size:5,filter:{property:"Kimlik",rich_text:{equals:"duzenim"}}});try{return JSON.parse(metin(q.results[0].properties.Veri.rich_text)).k}catch{throw"yok"}};
const ac=async k=>{let b;try{const r=await fetch("/duzenim/uygulama.bin");if(!r.ok)throw 0;b=new Uint8Array(await r.arrayBuffer())}catch{throw"ag"}
  try{const c=await crypto.subtle.importKey("raw",Uint8Array.from(k.match(/../g),x=>parseInt(x,16)),"AES-GCM",false,["decrypt"]);
    const d=await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},c,b.slice(12));return JSON.parse(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}catch{throw"kod"}};
const goster=p=>{document.open();document.write(p.h);document.close()};
const NE={izin:"Notion bu anahtarı kabul etmedi. Baştan kopyalayıp yeniden dene.",yok:"Anahtar doğru ama gereken sayfayı göremiyor. Notion'da “Check Listlerim” sayfasını bu bağlantıya aç.",ag:"Bağlanılamadı. İnternetini kontrol edip yeniden dene.",kod:"Uygulama açılamadı. Kapatıp yeniden aç."};
const sor=(ilk="")=>{const a=el("input",{id:"an",type:"password",placeholder:"Notion anahtarı",autocomplete:"off",ariaLabel:"Notion anahtarı",value:""}),m=el("p",{id:"m",textContent:ilk}),b=el("button",{id:"bagla",textContent:"Bağla"});m.setAttribute("role","status");
  const is=async()=>{const an=a.value.trim();if(!an){m.textContent="Önce anahtarı yapıştır.";return}b.disabled=true;m.textContent="Bağlanıyor…";try{const k=await bul(an),p=await ac(k);localStorage.setItem(AN,an);localStorage.setItem(AC,k);navigator.storage?.persist?.().catch(()=>{});m.textContent="Sayfalar kontrol ediliyor…";await bak(p,an)}catch(e){m.textContent=NE[e]||NE.ag}b.disabled=false};
  b.onclick=is;a.onkeydown=e=>{if(e.key==="Enter")is()};K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Notion anahtarını bir kere yapıştır. Yalnız bu telefonda saklanır ve yalnız Notion'a gönderilir."}),a,b,m);K.hidden=false};
// after a new key: says which Notion pages the key cannot see yet
const bak=async(p,an)=>{const yok=[];for(const[ad,ids]of p.s){try{await Promise.all(ids.map(i=>git(an,"data_sources/"+i)))}catch(e){if(e==="yok")yok.push(ad);else throw e}}
  if(!yok.length)return goster(p);const y=el("button",{textContent:"Açtım, yeniden bak"}),m=el("p",{id:"m"});y.onclick=async()=>{y.disabled=true;m.textContent="Bakılıyor…";try{await bak(p,an)}catch(e){m.textContent=NE[e]||NE.ag}y.disabled=false};
  K.replaceChildren(el("h1",{textContent:"Az kaldı"}),el("p",{textContent:"Anahtar çalışıyor. Notion'da şu sayfaları da bu bağlantıya aç:"}),el("ul",{},...yok.map(t=>el("li",{textContent:t}))),y,el("button",{className:"y",textContent:"Şimdilik böyle aç",onclick:()=>goster(p)}),m)};
let an=al(AN),k=al(AC);if(!an)return sor();
try{if(!k){k=await bul(an);const p=await ac(k);localStorage.setItem(AC,k);K.hidden=false;return await bak(p,an)}goster(await ac(k))}
catch(e){if(e==="kod"){try{k=await bul(an);const p=await ac(k);localStorage.setItem(AC,k);return goster(p)}catch{}}sor(NE[e]||NE.ag)}})();
