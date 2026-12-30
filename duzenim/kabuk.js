// Opens the encrypted app. The key that opens it stands in the owner's Notion, so this public address shows nothing of its own.
(async()=>{const AN="duzenim-anahtar",AC="duzenim-ac",K=document.getElementById("k"),al=k=>{try{return localStorage.getItem(k)||""}catch{return""}};
if(!location.pathname.endsWith("/")&&!/\.html$/.test(location.pathname))return location.replace(location.pathname+"/");
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
// In a browser tab it shows nothing and keeps nothing: only the home screen icon opens the app. Expenses not yet sent are left alone.
if(!(navigator.standalone||matchMedia("(display-mode:standalone)").matches)){
  try{for(const x of Object.keys(localStorage))if(!x.startsWith("listelerim")&&!(x==="bekleyen"&&al(x)!=="[]"))localStorage.removeItem(x)}catch{}
  navigator.serviceWorker?.getRegistrations().then(l=>l.filter(r=>new URL(r.scope).pathname==="/duzenim/").forEach(r=>r.unregister())).catch(()=>{});
  self.caches?.keys().then(l=>l.filter(x=>x.startsWith("duzenim-")).forEach(x=>caches.delete(x))).catch(()=>{});
  K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Tarayıcıda açılmaz. Ana ekrandaki simgesinden aç. Simge yoksa Paylaş'a, sonra Ana Ekrana Ekle'ye bas."}));K.hidden=false;return}
navigator.serviceWorker?.register("/duzenim/sw.js",{scope:"/duzenim/"}).catch(()=>{});
// Opening lock: the Notion key lies on the phone only encrypted with the 4 digits, and the app covers itself when it is left
const KL="duzenim-kilit",DN="duzenim-deneme";let sir=null,pin="",acikD=null;
const hx=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join(""),xh=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const turet=async(p,tuz)=>crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:300000,salt:tuz},await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveKey"]),{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
const kilitle=async(p,s)=>{const t=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),c=await crypto.subtle.encrypt({name:"AES-GCM",iv},await turet(p,t),new TextEncoder().encode(JSON.stringify(s)));localStorage.setItem(KL,JSON.stringify([hx(t),hx(iv),hx(c)]));localStorage.removeItem(AN);localStorage.removeItem(AC);sir=s;pin=p};
const coz=async p=>{try{const[t,iv,c]=JSON.parse(al(KL)).map(xh);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await turet(p,t),c)))}catch{return null}};
const unut=()=>{for(const k of[KL,DN,AN,AC])localStorage.removeItem(k);location.reload()};
const CSS="#dzKilit{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:max(40px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));box-sizing:border-box;color-scheme:light dark;background:light-dark(#EEF1EB,#0A1311);color:light-dark(#10201C,#EEF4F0);font:17px/1.4 Manrope,-apple-system,system-ui,sans-serif;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:auto;touch-action:manipulation;-webkit-user-select:none;user-select:none}#dzKilit[open]{display:flex}#dzKilit::backdrop{background:light-dark(#EEF1EB,#0A1311)}#dzKilit h1{font-size:24px;margin:0 0 6px;letter-spacing:-.01em}#dzKilit p{margin:0;min-height:48px;max-width:300px;color:light-dark(#50605A,#A8B8B1)}#dzKilit .n{display:flex;gap:18px;margin:14px 0 30px}#dzKilit .n i{width:15px;height:15px;border-radius:50%;box-sizing:border-box;border:2px solid light-dark(#14473C,#BFE8D2)}#dzKilit .n i.d{background:light-dark(#14473C,#BFE8D2)}#dzKilit .t{display:grid;grid-template-columns:repeat(3,76px);gap:14px 22px}#dzKilit button{font:inherit;color:inherit;border:0;cursor:pointer;background:none}#dzKilit .t button{height:76px;border-radius:50%;font-size:28px;font-weight:600;background:light-dark(#fff,#14211D)}#dzKilit .t button:active{background:light-dark(#D5E2DA,#28403A)}#dzKilit .t .b{background:none;font-size:16px}#dzKilit .a{min-height:48px;margin-top:18px;padding:0 16px;color:light-dark(#50605A,#A8B8B1)}#dzKilit button:focus-visible{outline:3px solid light-dark(#14473C,#BFE8D2);outline-offset:2px}@media(max-height:640px){#dzKilit .t{grid-template-columns:repeat(3,62px);gap:8px 22px}#dzKilit .t button{height:62px}#dzKilit .n{margin:6px 0 16px}}";
const perde=()=>{acikD?.remove();const d=el("dialog",{id:"dzKilit",ariaLabel:"Kilit"});d.oncancel=e=>e.preventDefault();d.append(el("style",{textContent:CSS}));document.body.append(d);d.showModal();return acikD=d};
// four digits; is(code) gives an error text, or nothing when it is right
const tus=(bas,alt,is,son)=>new Promise(bit=>{const d=perde();let s="",mes=false;const p=el("p",{textContent:alt}),n=el("div",{className:"n"},...[0,1,2,3].map(()=>el("i")));p.setAttribute("role","status");
  const ciz=()=>[...n.children].forEach((e,i)=>e.classList.toggle("d",i<s.length));
  const bas1=async x=>{if(mes)return;if(x==="s")s=s.slice(0,-1);else if(s.length<4)s+=x;ciz();if(s.length<4)return;mes=true;await new Promise(o=>setTimeout(o,60));let h;try{h=await is(s)}catch{h="Olmadı, yeniden dene."}if(h){p.textContent=h;s="";ciz();mes=false;return}bit(s)};
  const dug=(t,x,o={})=>el("button",{type:"button",textContent:t,onclick:()=>bas1(x),...o});
  d.append(el("h1",{textContent:bas}),p,n,el("div",{className:"t"},...[1,2,3,4,5,6,7,8,9].map(x=>dug(x,""+x)),el("span"),dug("0","0"),dug("Sil","s",{className:"b"})));if(son)d.append(son);
  d.onkeydown=e=>{if(/^[0-9]$/.test(e.key))bas1(e.key);else if(e.key==="Backspace")bas1("s")}});
const belirle=async()=>{let alt="Düzenim'i her açışında bunu soracak.";for(;;){const a=await tus("4 haneli şifre belirle",alt,()=>"");let ok=true;await tus("Bir kere daha gir","Aynı 4 rakamı yeniden yaz.",b=>{ok=a===b;return""});if(ok){acikD.remove();return a}alt="İki şifre aynı değildi. Baştan belirle."}};
const sorPin=async()=>{let g=null,z=0;const u=el("button",{type:"button",className:"a",textContent:"Şifremi unuttum",onclick:()=>{if(!z){z=1;u.textContent="Sıfırla ve Notion anahtarını yeniden iste";setTimeout(()=>{z=0;u.textContent="Şifremi unuttum"},6000);return}unut()}});
  const p=await tus("Düzenim","Şifreni gir.",async s=>{let[n,son]=JSON.parse(al(DN)||"[0,0]");const k=n>=5?Math.ceil((son+6e4*Math.min(30,n-4)-Date.now())/6e4):0;if(k>0)return"Çok fazla yanlış deneme. "+k+" dakika sonra yeniden dene.";
    localStorage.setItem(DN,JSON.stringify([n+1,Date.now()]));g=await coz(s);if(!g)return"Şifre yanlış.";localStorage.removeItem(DN);return""},u);acikD.remove();sir=g;pin=p;return g};
// covers the screen at once when the app is left; after a minute away it asks for the code again
const nobet=()=>{let git1=0,soran=false;document.addEventListener("visibilitychange",async()=>{if(soran)return;if(document.hidden){git1=Date.now();perde();return}if(Date.now()-git1<6e4){acikD?.remove();return}soran=true;await sorPin();soran=false});
  window.duzKilit={unut,degis:async()=>{const p=await belirle();await kilitle(p,sir)}}};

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
const goster=p=>{window.duzAn=sir.an;document.open();document.write(p.h);document.close();nobet()};
const NE={izin:"Notion bu anahtarı kabul etmedi. Baştan kopyalayıp yeniden dene.",yok:"Notion'daki ayar sayfası bulunamadı.",satir:"Notion'daki “Düzenim uygulaması (silme)” sayfası boşalmış. Bana yaz, yeniden koyayım.",yetki:"Anahtar doğru ama okuma izni kapalı. Notion'da bağlantının Configuration sekmesinde okuma, güncelleme ve ekleme izinlerini aç.",ag:"Bağlanılamadı. İnternetini kontrol edip yeniden dene.",kod:"Uygulama açılamadı. Kapatıp yeniden aç."};
const sor=(ilk="")=>{const a=el("input",{id:"an",type:"password",placeholder:"Notion anahtarı",autocomplete:"off",ariaLabel:"Notion anahtarı",value:""}),m=el("p",{id:"m",textContent:ilk}),b=el("button",{id:"bagla",textContent:"Bağla"});m.setAttribute("role","status");
  const is=async()=>{const an=a.value.trim();if(!an){m.textContent="Önce anahtarı yapıştır.";return}b.disabled=true;m.textContent="Bağlanıyor…";const son=Date.now()+3e5;for(;;)try{const k=await bul(an),p=await ac(k);await kilitle(await belirle(),{an,k});navigator.storage?.persist?.().catch(()=>{});m.textContent="Sayfalar kontrol ediliyor…";await bak(p,an);break}catch(e){m.textContent=ne(e);if(!e?.gor||Date.now()>son)break;b.disabled=false;const t=sor.t={};await new Promise(o=>setTimeout(o,8000));if(t!==sor.t||!m.isConnected||a.value.trim()!==an)return}b.disabled=false};
  b.onclick=is;a.onkeydown=e=>{if(e.key==="Enter")is()};K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Düzenim'in kendi Notion anahtarını bir kere yapıştır. Yalnız bu telefonda saklanır ve yalnız Notion'a gönderilir."}),a,b,m);K.hidden=false};
// after a new key: says which Notion pages the key cannot see yet
const bak=async(p,an)=>{const yok=[];for(const[ad,ids]of p.s){try{await Promise.all(ids.map(i=>git(an,"data_sources/"+i)))}catch(e){if(e==="yok")yok.push(ad);else throw e}}
  if(!yok.length)return goster(p);const y=el("button",{textContent:"Açtım, yeniden bak"}),m=el("p",{id:"m"});y.onclick=async()=>{y.disabled=true;m.textContent="Bakılıyor…";try{await bak(p,an)}catch(e){m.textContent=ne(e)}y.disabled=false};
  K.replaceChildren(el("h1",{textContent:"Az kaldı"}),el("p",{textContent:"Anahtar çalışıyor. Notion'da şu sayfaları da bu bağlantıya aç:"}),el("ul",{},...yok.map(t=>el("li",{textContent:t}))),y,el("button",{className:"y",textContent:"Şimdilik böyle aç",onclick:()=>goster(p)}),m)};
let g;const an=al(AN);
if(al(KL))g=await sorPin();else if(an){g={an,k:al(AC)};await kilitle(await belirle(),g)}else return sor();
try{if(!g.k)throw"kod";goster(await ac(g.k))}
catch(e){if(e==="kod")try{const k=await bul(g.an),p=await ac(k);await kilitle(pin,{an:g.an,k});K.hidden=false;return await bak(p,g.an)}catch(x){e=x}
  K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:ne(e)}),el("button",{textContent:"Yeniden dene",onclick:()=>location.reload()}),el("button",{className:"y",textContent:"Anahtarı yeniden gir",onclick:unut}));K.hidden=false}})();
