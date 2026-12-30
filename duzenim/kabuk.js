// Opens the encrypted app. The key that opens it stands in the owner's Notion, so this public address shows nothing of its own.
(async()=>{const AN="duzenim-anahtar",AC="duzenim-ac",K=document.getElementById("k"),al=k=>{try{return localStorage.getItem(k)||""}catch{return""}};
if(!location.pathname.endsWith("/")&&!/\.html$/.test(location.pathname))return location.replace(location.pathname+"/");
navigator.serviceWorker?.register("/duzenim/sw.js",{scope:"/duzenim/"}).catch(()=>{});
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
const git=async(an,yol,b)=>{let r;try{r=await fetch("https://api.notion.com/v1/"+yol,{method:b?"POST":"GET",credentials:"omit",cache:"no-store",headers:{Authorization:"Bearer "+an,"Notion-Version":"2025-09-03",...(b?{"Content-Type":"application/json"}:{})},body:b&&JSON.stringify(b)})}catch{throw"ag"}if(r.ok)return r.json();throw r.status===401?"izin":r.status===403?"yetki":r.status===404?"yok":"ag"};
const metin=a=>(a||[]).map(t=>t.plain_text).join("").trim();
const AD="Düzenim uygulaması (silme)",YER="Rutin İşlerim",cocuk=async(an,id)=>(await git(an,"blocks/"+id+"/children?page_size=100")).results;
// Notion's search lags behind a new permission, so the page that holds the app's own row is looked through as well
const bul=async an=>{const s=[];let c;for(let i=0;i<3;i++){const r=await git(an,"search",{page_size:100,filter:{property:"object",value:"page"},...(c?{start_cursor:c}:{})});s.push(...r.results.filter(q=>!q.in_trash));if(!r.has_more)break;c=r.next_cursor}
  const ad=q=>metin(Object.values(q.properties||{}).find(x=>x.type==="title")?.title),no=new Set(s.map(q=>q.id));let id=s.find(q=>ad(q)===AD)?.id;
  if(!id)for(const q of s.filter(q=>ad(q).startsWith(YER))){id=(await cocuk(an,q.id)).find(b=>b.type==="child_page"&&b.child_page.title.trim()===AD)?.id;if(id)break}
  if(!id)throw{gor:[...new Set(s.filter(q=>!["page_id","data_source_id","database_id","block_id"].some(k=>no.has(q.parent?.[k]))).map(ad).filter(Boolean))].slice(0,6)};
  const k=(await cocuk(an,id)).map(b=>metin(b[b.type]?.rich_text)).find(t=>/^[0-9a-f]{64}$/.test(t));if(!k)throw"satir";return k};
const gorYazi=a=>(a.length?"Anahtar doğru. Şu an yalnız şunları görüyor: "+a.join(", ")+". ":"Anahtar doğru ama hiçbir sayfayı göremiyor. ")+"Notion'da “"+YER+"” sayfasını seçip kaydet. Bu ekran açık kalsın, kendisi yeniden bakıyor.";
const ac=async k=>{let b;try{const r=await fetch("/duzenim/uygulama.bin");if(!r.ok)throw 0;b=new Uint8Array(await r.arrayBuffer())}catch{throw"ag"}
  try{const c=await crypto.subtle.importKey("raw",Uint8Array.from(k.match(/../g),x=>parseInt(x,16)),"AES-GCM",false,["decrypt"]);
    const d=await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},c,b.slice(12));return JSON.parse(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}catch{throw"kod"}};
const ne=e=>e?.gor?gorYazi(e.gor):NE[e]||NE.ag;
const goster=p=>{document.open();document.write(p.h);document.close()};
const NE={izin:"Notion bu anahtarı kabul etmedi. Baştan kopyalayıp yeniden dene.",yok:"Notion'daki ayar sayfası bulunamadı.",satir:"Notion'daki “Düzenim uygulaması (silme)” sayfası boşalmış. Bana yaz, yeniden koyayım.",yetki:"Anahtar doğru ama okuma izni kapalı. Notion'da bağlantının Configuration sekmesinde okuma, güncelleme ve ekleme izinlerini aç.",ag:"Bağlanılamadı. İnternetini kontrol edip yeniden dene.",kod:"Uygulama açılamadı. Kapatıp yeniden aç."};
const sor=(ilk="")=>{const a=el("input",{id:"an",type:"password",placeholder:"Notion anahtarı",autocomplete:"off",ariaLabel:"Notion anahtarı",value:""}),m=el("p",{id:"m",textContent:ilk}),b=el("button",{id:"bagla",textContent:"Bağla"});m.setAttribute("role","status");
  const is=async()=>{const an=a.value.trim();if(!an){m.textContent="Önce anahtarı yapıştır.";return}b.disabled=true;m.textContent="Bağlanıyor…";const son=Date.now()+3e5;for(;;)try{const k=await bul(an),p=await ac(k);localStorage.setItem(AN,an);localStorage.setItem(AC,k);navigator.storage?.persist?.().catch(()=>{});m.textContent="Sayfalar kontrol ediliyor…";await bak(p,an);break}catch(e){m.textContent=ne(e);if(!e?.gor||Date.now()>son)break;b.disabled=false;const t=sor.t={};await new Promise(o=>setTimeout(o,8000));if(t!==sor.t||!m.isConnected||a.value.trim()!==an)return}b.disabled=false};
  b.onclick=is;a.onkeydown=e=>{if(e.key==="Enter")is()};K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Düzenim'in kendi Notion anahtarını bir kere yapıştır. Yalnız bu telefonda saklanır ve yalnız Notion'a gönderilir."}),a,b,m);K.hidden=false};
// after a new key: says which Notion pages the key cannot see yet
const bak=async(p,an)=>{const yok=[];for(const[ad,ids]of p.s){try{await Promise.all(ids.map(i=>git(an,"data_sources/"+i)))}catch(e){if(e==="yok")yok.push(ad);else throw e}}
  if(!yok.length)return goster(p);const y=el("button",{textContent:"Açtım, yeniden bak"}),m=el("p",{id:"m"});y.onclick=async()=>{y.disabled=true;m.textContent="Bakılıyor…";try{await bak(p,an)}catch(e){m.textContent=ne(e)}y.disabled=false};
  K.replaceChildren(el("h1",{textContent:"Az kaldı"}),el("p",{textContent:"Anahtar çalışıyor. Notion'da şu sayfaları da bu bağlantıya aç:"}),el("ul",{},...yok.map(t=>el("li",{textContent:t}))),y,el("button",{className:"y",textContent:"Şimdilik böyle aç",onclick:()=>goster(p)}),m)};
let an=al(AN),k=al(AC);if(!an)return sor();
try{if(!k){k=await bul(an);const p=await ac(k);localStorage.setItem(AC,k);K.hidden=false;return await bak(p,an)}goster(await ac(k))}
catch(e){if(e==="kod"){try{k=await bul(an);const p=await ac(k);localStorage.setItem(AC,k);return goster(p)}catch{}}sor(ne(e))}})();
