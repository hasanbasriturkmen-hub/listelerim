// Opens the encrypted app. The key that opens it stands in the owner's Notion, so this public address shows nothing of its own.
(async()=>{const AN="duzenim-anahtar",AC="duzenim-ac",K=document.getElementById("k"),al=k=>{try{return localStorage.getItem(k)||""}catch{return""}};
if(!location.pathname.endsWith("/")&&!/\.html$/.test(location.pathname))return location.replace(location.pathname+"/");
const el=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
// In a browser tab it shows nothing and keeps nothing: only the home screen icon opens the app. Expenses not yet sent are left alone.
if(!("standalone"in navigator?navigator.standalone===true:matchMedia("(display-mode:standalone)").matches)){
  try{for(const x of Object.keys(localStorage))if(!/^(listelerim|keyfim)/.test(x)&&!(x==="bekleyen"&&al(x)!=="[]"))localStorage.removeItem(x)}catch{}
  navigator.serviceWorker?.getRegistrations().then(l=>l.filter(r=>new URL(r.scope).pathname==="/duzenim/").forEach(r=>r.unregister())).catch(()=>{});
  self.caches?.keys().then(l=>l.filter(x=>x.startsWith("duzenim-")).forEach(x=>caches.delete(x))).catch(()=>{});
  K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Tarayıcıda açılmaz. Ana ekrandaki simgesinden aç. Simge yoksa Paylaş'a, sonra Ana Ekrana Ekle'ye bas."}));K.hidden=false;return}
navigator.serviceWorker?.register("/duzenim/sw.js",{scope:"/duzenim/"}).catch(()=>{});
const git=async(an,yol,b,m)=>{let r;try{r=await fetch("https://api.notion.com/v1/"+yol,{method:m||(b?"POST":"GET"),credentials:"omit",cache:"no-store",headers:{Authorization:"Bearer "+an,"Notion-Version":"2025-09-03",...(b?{"Content-Type":"application/json"}:{})},body:b&&JSON.stringify(b)})}catch{throw"ag"}if(r.ok)return r.json();throw r.status===401?"izin":r.status===403?"yetki":r.status===404?"yok":"ag"};
const metin=a=>(a||[]).map(t=>t.plain_text).join("").trim();
const AD="Düzenim uygulaması (silme)",YER="Rutin İşlerim",cocuk=async(an,id)=>(await git(an,"blocks/"+id+"/children?page_size=100")).results;
// Notion's search lags behind a new permission, so the page that holds the app's own row is looked through as well
const bul=async an=>{const s=[];let c;for(let i=0;i<3;i++){const r=await git(an,"search",{page_size:100,filter:{property:"object",value:"page"},...(c?{start_cursor:c}:{})});s.push(...r.results.filter(q=>!q.in_trash));if(!r.has_more)break;c=r.next_cursor}
  const ad=q=>metin(Object.values(q.properties||{}).find(x=>x.type==="title")?.title),no=new Set(s.map(q=>q.id));let id=s.find(q=>ad(q)===AD)?.id;
  if(!id)for(const q of s.filter(q=>ad(q).startsWith(YER))){id=(await cocuk(an,q.id)).find(b=>b.type==="child_page"&&b.child_page.title.trim()===AD)?.id;if(id)break}
  if(!id)throw{gor:[...new Set(s.filter(q=>!["page_id","data_source_id","database_id","block_id"].some(k=>no.has(q.parent?.[k]))).map(ad).filter(Boolean))].slice(0,6)};
  const k=(await cocuk(an,id)).map(b=>metin(b[b.type]?.rich_text)).find(t=>/^[0-9a-f]{64}$/.test(t));if(!k)throw"satir";return{k,s:id}};
const gorYazi=a=>(a.length?"Anahtar doğru. Şu an yalnız şunları görüyor: "+a.join(", ")+". ":"Anahtar doğru ama hiçbir sayfayı göremiyor. ")+"Notion'da “"+YER+"” sayfasını seçip kaydet. Bu ekran açık kalsın, kendisi yeniden bakıyor.";
const ac=async k=>{let b;try{const r=await fetch("/duzenim/uygulama.bin");if(!r.ok)throw 0;b=new Uint8Array(await r.arrayBuffer())}catch{throw"ag"}
  try{const c=await crypto.subtle.importKey("raw",Uint8Array.from(k.match(/../g),x=>parseInt(x,16)),"AES-GCM",false,["decrypt"]);
    const d=await crypto.subtle.decrypt({name:"AES-GCM",iv:b.slice(0,12)},c,b.slice(12));return JSON.parse(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("gzip"))).text())}catch{throw"kod"}};
const ne=e=>e?.gor?gorYazi(e.gor):NE[e]||NE.ag;
// Opening lock. One 4-digit code for every device: its salted hash stands on the app's own page in Notion, a copy on the phone for when there is no internet.
// The Notion key lies on the phone encrypted with a key that this browser store does not give out.
const KL="duzenim-kilit",DN="duzenim-deneme",KS="duzenim-kasa",SF="sifre",YZ="duzenim-yuz";let sir=null,acikD=null,mesgul=false;
const hx=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join(""),xh=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16));
const turet=async(p,tuz)=>crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",iterations:300000,salt:tuz},await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveKey"]),{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
const coz=async p=>{try{const[t,iv,c]=JSON.parse(al(KL)).map(xh);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await turet(p,t),c)))}catch{return null}};
const kasaKod=async()=>{for(let i=0;;i++)try{const b=await new Promise((ok,no)=>{const r=indexedDB.open("duzenim",1);r.onupgradeneeded=()=>r.result.createObjectStore("a");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  const is=(m,f)=>new Promise((ok,no)=>{const r=f(b.transaction("a",m).objectStore("a"));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});let k=await is("readonly",o=>o.get("k"));if(!k){k=await crypto.subtle.generateKey({name:"AES-GCM",length:256},false,["encrypt","decrypt"]);await is("readwrite",o=>o.put(k,"k"))}b.close();return k}catch(e){if(i)throw e}};
const kasaYaz=async o=>{sir=o;const iv=crypto.getRandomValues(new Uint8Array(12));localStorage.setItem(KS,JSON.stringify([hx(iv),hx(await crypto.subtle.encrypt({name:"AES-GCM",iv},await kasaKod(),new TextEncoder().encode(JSON.stringify(o))))]));for(const k of[KL,AN,AC])localStorage.removeItem(k)};
const kasaOku=async()=>{try{const[iv,c]=JSON.parse(al(KS)).map(xh);return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:"AES-GCM",iv},await kasaKod(),c)))}catch{return null}};
const unut=()=>{for(const k of[KL,DN,KS,SF,YZ,AN,AC,SU,SN])localStorage.removeItem(k);location.reload()};

// ---- the code: the same record the app itself uses for its hidden screens
const ozet=async(p,tuz)=>hx(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:new TextEncoder().encode(tuz),iterations:200000},await crypto.subtle.importKey("raw",new TextEncoder().encode(p),"PBKDF2",false,["deriveBits"]),256));
const kayit=async p=>{const salt=hx(crypto.getRandomValues(new Uint8Array(16)));return{salt,hash:await ozet(p,salt),giris:false,reset:1}};
const dogru=async(p,r)=>!!r&&await ozet(p,r.salt)===r.hash;
const yerel=()=>{try{const r=JSON.parse(al(SF));return r?.hash&&r.reset===1?r:null}catch{return null}},yerelYaz=r=>localStorage.setItem(SF,JSON.stringify(r));
const uzakBlok=async()=>(await cocuk(sir.an,sir.s)).map(b=>[b,metin(b[b.type]?.rich_text)]).find(q=>q[1].startsWith("sifre:"));
const uzakOku=async()=>{const q=await uzakBlok();if(!q)return null;const[,salt,hash]=q[1].split(":");return hash?{salt,hash,giris:false,reset:1}:null};
const uzakYaz=async r=>{const code={language:"plain text",rich_text:[{type:"text",text:{content:"sifre:"+r.salt+":"+r.hash}}]},q=await uzakBlok();if(q)await git(sir.an,"blocks/"+q[0].id,{code},"PATCH");else await git(sir.an,"blocks/"+sir.s+"/children",{children:[{object:"block",type:"code",code}]},"PATCH")};
// what the app's own passcode screens call: wrong tries stay on the phone, only a new code goes to Notion
window.duzSifre={get:async()=>{const l=yerel(),r=await uzakOku();return{exists:!!r,data:()=>l&&l.hash===r.hash?{...r,bad:l.bad,until:l.until}:r,metadata:{}}},set:async v=>{const r=await uzakOku();if(r?.hash!==v.hash)await uzakYaz(v)}};

// ---- Face ID (WebAuthn on the device itself). It only opens the lock; the code always works too
const APPLE=/iPhone|iPad|Mac/.test(navigator.userAgent),YAD=/iPhone|iPad/.test(navigator.userAgent)?"Face ID":APPLE?"Touch ID":"Yüz ya da parmak izi",rast=n=>crypto.getRandomValues(new Uint8Array(n));
const yuzVar=async()=>{try{return!!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable()}catch{return false}},yuzNo=()=>{const y=al(YZ);return y&&y!=="hayir"?y:""};
const yuzKur=async()=>{mesgul=true;try{const c=await navigator.credentials.create({publicKey:{rp:{name:"Düzenim"},user:{id:rast(16),name:"Düzenim",displayName:"Düzenim"},challenge:rast(32),pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],authenticatorSelection:{authenticatorAttachment:"platform",userVerification:"required",residentKey:"preferred"},attestation:"none",timeout:60000}});if(!c)return false;localStorage.setItem(YZ,hx(c.rawId));return true}catch{return false}finally{mesgul=false}};
const yuzBak=async()=>{if(!yuzNo()||mesgul)return false;mesgul=true;try{const c=await navigator.credentials.get({publicKey:{challenge:rast(32),allowCredentials:[{type:"public-key",id:xh(yuzNo()),transports:["internal"]}],userVerification:"required",hints:["client-device"],timeout:60000}});return!!(new Uint8Array(c.response.authenticatorData)[32]&4)}catch{return false}finally{mesgul=false}};
window.duzYuz=yuzBak;
// how long after leaving it opens without asking; the hidden screens ask every time
const SU="duzenim-sure",SN="duzenim-son",SURE=[[1,"Her açılışta"],[15,"15 dakika sonra"],[60,"1 saat sonra"]],sure=()=>SURE.find(q=>q[0]===+al(SU))||SURE[0],taze=()=>{const g=Date.now()-+(al(SN)||0);return sure()[0]>1&&g>=0&&g<sure()[0]*6e4},damga=()=>localStorage.setItem(SN,Date.now());

const CSS="#dzKilit{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;border:0;padding:max(40px,env(safe-area-inset-top)) 20px max(24px,env(safe-area-inset-bottom));box-sizing:border-box;color-scheme:light dark;background:light-dark(#EEF1EB,#0A1311);color:light-dark(#10201C,#EEF4F0);font:17px/1.4 Manrope,-apple-system,system-ui,sans-serif;flex-direction:column;align-items:center;justify-content:center;text-align:center;overflow:auto;touch-action:manipulation;-webkit-user-select:none;user-select:none}#dzKilit[open]{display:flex}#dzKilit::backdrop{background:light-dark(#EEF1EB,#0A1311)}#dzKilit h1{font-size:24px;margin:0 0 6px;letter-spacing:-.01em}#dzKilit p{margin:0;min-height:48px;max-width:300px;color:light-dark(#50605A,#A8B8B1)}#dzKilit .n{display:flex;gap:18px;margin:14px 0 30px}#dzKilit .n i{width:15px;height:15px;border-radius:50%;box-sizing:border-box;border:2px solid light-dark(#14473C,#BFE8D2)}#dzKilit .n i.d{background:light-dark(#14473C,#BFE8D2)}#dzKilit .t{display:grid;grid-template-columns:repeat(3,76px);gap:14px 22px}#dzKilit button{font:inherit;color:inherit;border:0;cursor:pointer;background:none}#dzKilit .t button{height:76px;border-radius:50%;font-size:28px;font-weight:600;background:light-dark(#fff,#14211D)}#dzKilit .t button:active{background:light-dark(#D5E2DA,#28403A)}#dzKilit .t .b{background:none;font-size:16px}#dzKilit .y{min-height:52px;margin-top:22px;padding:0 24px;border-radius:16px;font-weight:700;background:light-dark(#14473C,#BFE8D2);color:light-dark(#fff,#0B1F19)}#dzKilit .a{min-height:48px;margin-top:10px;padding:0 16px;color:light-dark(#50605A,#A8B8B1)}#dzKilit.yz .n,#dzKilit.yz .t,#dzKilit.yz .a:not(.g),#dzKilit:not(.yz) .g{display:none}#dzKilit button:focus-visible{outline:3px solid light-dark(#14473C,#BFE8D2);outline-offset:2px}@media(max-height:640px){#dzKilit .t{grid-template-columns:repeat(3,62px);gap:8px 22px}#dzKilit .t button{height:62px}#dzKilit .n{margin:6px 0 16px}}";
const perde=()=>{acikD?.remove();const d=el("dialog",{id:"dzKilit",ariaLabel:"Kilit"});d.oncancel=e=>e.preventDefault();d.append(el("style",{textContent:CSS}));document.body.append(d);d.showModal();return acikD=d};
// four digits; is(code) gives an error text, or nothing when it is right
const tus=(bas,alt,is,son)=>new Promise(bit=>{const d=perde();let s="",mes=false;const p=el("p",{textContent:alt}),n=el("div",{className:"n"},...[0,1,2,3].map(()=>el("i")));p.setAttribute("role","status");
  const ciz=()=>[...n.children].forEach((e,i)=>e.classList.toggle("d",i<s.length));
  const bas1=async x=>{if(mes)return;if(x==="s")s=s.slice(0,-1);else if(s.length<4)s+=x;ciz();if(s.length<4)return;mes=true;await new Promise(o=>setTimeout(o,60));let h;try{h=await is(s)}catch{h="Olmadı, yeniden dene."}if(h){p.textContent=h;s="";ciz();mes=false;return}bit(s)};
  const dug=(t,x,o={})=>el("button",{type:"button",textContent:t,onclick:()=>bas1(x),...o});
  d.append(el("h1",{textContent:bas}),p,n,el("div",{className:"t"},...[1,2,3,4,5,6,7,8,9].map(x=>dug(x,""+x)),el("span"),dug("0","0"),dug("Sil","s",{className:"b"})));d.append(...(son||[]));d.bit=bit;
  d.onkeydown=e=>{if(/^[0-9]$/.test(e.key))bas1(e.key);else if(e.key==="Backspace")bas1("s")}});
const belirle=async()=>{let alt="Bir kere belirliyorsun, bütün cihazlarında aynı şifre geçerli olacak.";for(;;){const a=await tus("4 haneli şifre belirle",alt,()=>"");let ok=true;await tus("Bir kere daha gir","Aynı 4 rakamı yeniden yaz.",b=>{ok=a===b;return""});if(ok){acikD.remove();return a}alt="İki şifre aynı değildi. Baştan belirle."}};
const dgm=(t,cls,f)=>el("button",{type:"button",textContent:t,className:cls,onclick:f});
const iki=(t1,t2,is)=>{let z=0;const u=dgm(t1,"a",()=>{if(!z){z=1;u.textContent=t2;setTimeout(()=>{z=0;u.textContent=t1},6000);return}is()});return u};
const bekle=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n("ag"),ms))]);
const deneme=async(s,kontrol)=>{const[n,son]=JSON.parse(al(DN)||"[0,0]"),k=n>=5?Math.ceil((son+6e4*Math.min(30,n-4)-Date.now())/6e4):0;if(k>0)return"Çok fazla yanlış deneme. "+k+" dakika sonra yeniden dene.";
  localStorage.setItem(DN,JSON.stringify([n+1,Date.now()]));if(!await kontrol(s))return"Şifre yanlış.";localStorage.removeItem(DN);return""};
// opens with the face or with the code. A code changed on another device is looked up when the typed one does not fit
const sorPin=async ilk=>{const uzak=bekle(uzakOku(),8000).then(r=>{if(r&&r.hash!==yerel()?.hash)yerelYaz(r);return r}).catch(()=>null);
  const d=async()=>{if(await yuzBak()&&acikD?.bit){localStorage.removeItem(DN);acikD.bit("")}},yuz=!!yuzNo();
  const t=tus("Düzenim","Şifreni gir.",s=>deneme(s,async x=>await dogru(x,yerel())||(await uzak,await dogru(x,yerel()))),[...(yuz?[dgm(YAD+" ile aç","y",d)]:[]),iki("Şifremi unuttum","Sıfırla ve Notion anahtarını yeniden iste",unut)]);
  if(yuz){acikD.classList.add("yz");acikD.querySelector("p").textContent="Açmak için ekrana dokun.";const D=acikD;D.append(dgm("Şifreyle gir","a g",e=>{e.stopPropagation();D.classList.remove("yz");D.querySelector("p").textContent="Şifreni gir."}));D.addEventListener("click",()=>{if(D.classList.contains("yz"))d()})}
  if(yuz&&ilk)d();await t;acikD.remove()};
// after the key is known: the one code is set here, or the one set on another device is asked once
const tekSifre=async pin=>{const r=await uzakOku(),yeni=async p=>{const k=await kayit(p);await uzakYaz(k);yerelYaz(k)};
  if(!r)return yeni(pin||await belirle());if(pin&&await dogru(pin,r))return yerelYaz(r);
  let bas=false;await tus("Şifreni gir","Öbür cihazında belirlediğin 4 haneli şifre.",s=>deneme(s,x=>dogru(x,r)),[iki("Hatırlamıyorum","Bütün cihazlar için yenisini belirle",()=>{bas=true;acikD.bit("")})]);acikD.remove();if(bas){localStorage.removeItem(DN);await yeni(await belirle())}else yerelYaz(r)};
const yuzSor=async()=>{if(al(YZ)||!await yuzVar())return;const d=perde(),p=el("p",{textContent:"Şifre yazmadan açarsın. Olmazsa 4 haneli şifren her zaman çalışır."});p.style.marginBottom="10px";
  await new Promise(bit=>d.append(el("h1",{textContent:YAD+" ile açılsın mı?"}),p,dgm(YAD+"'yi aç".replace("'yi",YAD==="Face ID"||YAD==="Touch ID"?"'yi":"ni"),"y",async()=>{if(await yuzKur())bit();else p.textContent="Olmadı. Yeniden dene ya da şimdilik geç."}),dgm("Şimdi değil","a",()=>{localStorage.setItem(YZ,"hayir");bit()})));d.remove()};
// covers the screen at once when the app is left; after a minute away it is locked again
const nobet=()=>{damga();let git1=0,soran=false;const u=document.getElementById("aSure");if(u){const y=()=>u.lastElementChild.textContent=sure()[1];y();u.onclick=()=>{localStorage.setItem(SU,SURE[(SURE.indexOf(sure())+1)%SURE.length][0]);y()}}
  document.addEventListener("visibilitychange",async()=>{if(soran||mesgul)return;if(document.hidden){git1=Date.now();damga();perde();return}if(Date.now()-git1<sure()[0]*6e4){acikD?.remove();return}soran=true;await sorPin(false);soran=false});
  const b=document.getElementById("aYuz");if(!b)return;const g=()=>b.setAttribute("aria-checked",!!yuzNo());b.firstElementChild.textContent=YAD+" ile aç";g();yuzVar().then(v=>b.hidden=!v);b.onclick=async()=>{if(yuzNo())localStorage.setItem(YZ,"hayir");else await yuzKur();g()};window.duzKilit={unut}};

const goster=p=>{window.duzAn=sir.an;document.open();document.write(p.h);document.close();nobet()};
const NE={izin:"Notion bu anahtarı kabul etmedi. Baştan kopyalayıp yeniden dene.",yok:"Notion'daki ayar sayfası bulunamadı.",satir:"Notion'daki “Düzenim uygulaması (silme)” sayfası boşalmış. Bana yaz, yeniden koyayım.",yetki:"Anahtar doğru ama okuma izni kapalı. Notion'da bağlantının Configuration sekmesinde okuma, güncelleme ve ekleme izinlerini aç.",ag:"Bağlanılamadı. İnternetini kontrol edip yeniden dene.",kod:"Uygulama açılamadı. Kapatıp yeniden aç."};
const sor=(ilk="")=>{const a=el("input",{id:"an",type:"password",placeholder:"Notion anahtarı",autocomplete:"off",ariaLabel:"Notion anahtarı",value:""}),m=el("p",{id:"m",textContent:ilk}),b=el("button",{id:"bagla",textContent:"Bağla"});m.setAttribute("role","status");
  const is=async()=>{const an=a.value.trim();if(!an){m.textContent="Önce anahtarı yapıştır.";return}b.disabled=true;m.textContent="Bağlanıyor…";const son=Date.now()+3e5;for(;;)try{const{k,s}=await bul(an),p=await ac(k);await kasaYaz({an,k,s});await tekSifre();await yuzSor();navigator.storage?.persist?.().catch(()=>{});m.textContent="Sayfalar kontrol ediliyor…";await bak(p,an);break}catch(e){m.textContent=ne(e);if(!e?.gor||Date.now()>son)break;b.disabled=false;const t=sor.t={};await new Promise(o=>setTimeout(o,8000));if(t!==sor.t||!m.isConnected||a.value.trim()!==an)return}b.disabled=false};
  b.onclick=is;a.onkeydown=e=>{if(e.key==="Enter")is()};K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:"Düzenim'in kendi Notion anahtarını bir kere yapıştır. Yalnız bu telefonda saklanır ve yalnız Notion'a gönderilir."}),a,b,m);K.hidden=false};
// after a new key: says which Notion pages the key cannot see yet
const bak=async(p,an)=>{const yok=[];for(const[ad,ids]of p.s){try{await Promise.all(ids.map(i=>git(an,"data_sources/"+i)))}catch(e){if(e==="yok")yok.push(ad);else throw e}}
  if(!yok.length)return goster(p);const y=el("button",{textContent:"Açtım, yeniden bak"}),m=el("p",{id:"m"});y.onclick=async()=>{y.disabled=true;m.textContent="Bakılıyor…";try{await bak(p,an)}catch(e){m.textContent=ne(e)}y.disabled=false};
  K.replaceChildren(el("h1",{textContent:"Az kaldı"}),el("p",{textContent:"Anahtar çalışıyor. Notion'da şu sayfaları da bu bağlantıya aç:"}),el("ul",{},...yok.map(t=>el("li",{textContent:t}))),y,el("button",{className:"y",textContent:"Şimdilik böyle aç",onclick:()=>goster(p)}),m)};
// opens with what lies on the phone; an older version kept the key in another way, that one is taken over once
const baslat=async()=>{let g=await kasaOku();if(g&&!yerel()){sir=g;await tekSifre()}else if(g){sir=g;if(!taze())await sorPin(true)}
  else{let pin="",an=al(AN);if(al(KL)){await tus("Düzenim","Şifreni gir.",s=>deneme(s,async x=>{const o=await coz(x);if(o)an=(g=o).an;return!!o}).then(h=>{if(!h)pin=s;return h}),[iki("Şifremi unuttum","Sıfırla ve Notion anahtarını yeniden iste",unut)]);acikD.remove()}
    if(!an)return sor();const y=await bul(an);sir={an,...y};await tekSifre(pin);await kasaYaz(sir);g=sir}
  await yuzSor();let p;try{p=await ac(g.k)}catch(e){if(e!=="kod")throw e;const y=await bul(g.an);await kasaYaz({an:g.an,...y});p=await ac(y.k)}goster(p)};
try{await baslat()}catch(e){acikD?.remove();K.replaceChildren(el("h1",{textContent:"Düzenim"}),el("p",{textContent:ne(e)}),el("button",{textContent:"Yeniden dene",onclick:()=>location.reload()}),el("button",{className:"y",textContent:"Anahtarı yeniden gir",onclick:unut}));K.hidden=false}})();
