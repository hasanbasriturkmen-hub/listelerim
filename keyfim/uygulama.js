// Runs the Keyfim screens outside Claude: answers the page's connector calls with Notion's own REST API and the key kept on this device
{const AN="keyfim-anahtar",TB="keyfim-tablo",al=k=>{try{return localStorage.getItem(k)||""}catch{return""}},duz=s=>String(s).replace(/-/g,""),bek=ms=>new Promise(r=>setTimeout(r,ms));
const unut=()=>{localStorage.removeItem(AN);localStorage.removeItem(TB);location.reload()};
const git=async(yol,o={},an=al(AN))=>{const son=Date.now()+24000;for(let n=0;;n++){let r,j;const c=new AbortController,z=setTimeout(()=>c.abort(),Math.max(1000,son-Date.now()));
  try{r=await fetch("https://api.notion.com/v1/"+yol,{method:o.m||"GET",signal:c.signal,credentials:"omit",cache:"no-store",headers:{Authorization:"Bearer "+an,"Notion-Version":"2025-09-03",...(o.b?{"Content-Type":"application/json"}:{})},body:o.f||(o.b&&JSON.stringify(o.b))});j=await r.json().catch(()=>({}))}
  catch{throw{code:"timeout"}}finally{clearTimeout(z)}
  if(r.ok)return j;const w=Math.max(+r.headers.get("retry-after")||0,1)*1000;
  if((r.status===429||r.status===409)&&n<4&&Date.now()+w<son-3000){await bek(w+Math.random()*400);continue}
  throw r.status===429||r.status===409?{code:"rate_limited"}:r.status===401?{code:"needs_reauth",status:401}:r.status>=500?{code:"upstream"}:{code:"tool_error",status:r.status,message:r.status===404||r.status===403?"bu sayfa anahtarına açık değil ya da silinmiş.":String(j.message||r.status)}}};
const tablo=()=>{try{return JSON.parse(al(TB))||{}}catch{return{}}};
const tipler={},resimler={};
const yazi=a=>(a||[]).map(t=>t.href&&/^https?:/.test(t.href)?"["+t.plain_text+"]("+t.href+")":t.plain_text).join("");
const satir=r=>{const id=duz(r.id),o={url:"https://www.notion.so/"+id},t=tipler[id]={};for(const[k,x]of Object.entries(r.properties||{})){const y=x.type,v=x[y];t[k]=y;
  if(y==="title"||y==="rich_text")o[k]=yazi(v);else if(y==="select"||y==="status")o[k]=v?.name??null;else if(y==="number"||y==="url")o[k]=v;
  else if(y==="date"){o["date:"+k+":start"]=v?.start??null}
  else if(y==="files"){o[k]=JSON.stringify((v||[]).map(f=>{const u=f.file?.url||f.external?.url;if(!u)return null;const ref="notion-file-block://"+id+"/"+encodeURIComponent(u.split("?")[0].split("/").slice(-2).join("/"))+"?name="+encodeURIComponent(f.name||"");resimler[ref]=u;return ref}).filter(Boolean))}}return o};
const liste=x=>[].concat(x??[]).filter(Boolean);
const cevir=(t,p)=>{const o={};for(const[k,x]of Object.entries(p)){const d=/^date:(.*):(start|end|is_datetime)$/.exec(k);if(d){if(d[2]==="start")o[d[1]]={date:x?{start:x}:null};continue}
  const y=t[k];if(!y)throw{code:"tool_error",message:"“"+k+"” sütunu bulunamadı."};
  if(y==="title"||y==="rich_text"){const s=String(x??""),l=[];for(let i=0;i<s.length;i+=1900)l.push({text:{content:s.slice(i,i+1900)}});o[k]={[y]:l}}
  else if(y==="select"||y==="status"){const n=liste(x)[0];o[k]={[y]:n?{name:n}:null}}
  else if(y==="files")o[k]={files:liste(x).map(f=>({...f,name:"kapak"}))};else o[k]={[y]:x??null}}return o};
// files the page asked to make: web answers it wants to read, and covers on their way to Notion
const metinler={};let sira=0;
const yuklendi=async id=>{for(let i=0;i<30;i++){const f=await git("file_uploads/"+id);if(f.status==="uploaded")return id;if(f.status!=="pending")break;await bek(1000)}throw{code:"tool_error",message:"fotoğraf Notion'a alınamadı."}};
const ek=async i=>{
  if(i.filename==="ara.json"){const u=new URL(i.source_url);if(u.hostname.endsWith(".wikipedia.org"))u.searchParams.set("origin","*");let r;try{r=await fetch(u,{credentials:"omit"})}catch{throw{code:"timeout"}}if(!r.ok)throw{code:"upstream",message:"HTTP "+r.status};const id="ara"+ ++sira;metinler[id]=await r.text();return{file_upload_id:id}}
  if(i.content){const m=/data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)/.exec(i.content);if(!m)throw{code:"tool_error",message:"fotoğraf okunamadı."};
    const tur="image/"+m[1],ad="kapak."+(m[1]==="jpeg"?"jpg":m[1]),y=await git("file_uploads",{m:"POST",b:{filename:ad,content_type:tur}}),f=new FormData;f.append("file",new Blob([Uint8Array.from(atob(m[2]),c=>c.charCodeAt(0))],{type:tur}),ad);
    await git("file_uploads/"+y.id+"/send",{m:"POST",f});return{file_upload_id:y.id}}
  const y=await git("file_uploads",{m:"POST",b:{mode:"external_url",external_url:i.source_url,filename:i.filename}});return{file_upload_id:await yuklendi(y.id)}};
const ARAC={
  "notion-query-data-sources":async({data:d})=>{const s=tablo()[d.view_url.replace("view://","")];const p=await git("data_sources/"+s+"/query",{m:"POST",b:{page_size:d.page_size||100,sorts:[{timestamp:"created_time",direction:"ascending"}],...(d.start_cursor?{start_cursor:d.start_cursor}:{})}});return{results:p.results.filter(r=>r.properties&&!r.in_trash).map(satir),has_more:p.has_more,next_cursor:p.next_cursor}},
  "notion-create-pages":async i=>{const k=i.parent.data_source_id,s=tablo()[k],t=Object.fromEntries(Object.entries((await git("data_sources/"+s)).properties).map(([n,x])=>[n,x.type])),out=[];
    for(const q of i.pages){const p={...q.properties};for(const n in p)if(p[n]===null)delete p[n];const r=await git("pages",{m:"POST",b:{parent:{type:"data_source_id",data_source_id:s},properties:cevir(t,p)}});tipler[duz(r.id)]=t;out.push({url:"https://www.notion.so/"+duz(r.id)})}return{pages:out}},
  "notion-update-page":async i=>{const id=duz(i.page_id);if(!tipler[id])satir(await git("pages/"+id));await git("pages/"+id,{m:"PATCH",b:{properties:cevir(tipler[id],i.properties)}});return{page_id:id}},
  "notion-delete-pages":async i=>{for(const id of i.page_ids)await git("pages/"+id,{m:"PATCH",b:{in_trash:true}});return{}},
  "notion-restore-pages":async i=>{for(const id of i.page_ids)await git("pages/"+id,{m:"PATCH",b:{in_trash:false}});return{}},
  "notion-create-attachment":ek,
  "notion-download-attachment":async i=>{const c=metinler[i.file_upload_id];delete metinler[i.file_upload_id];return{content:c}}};
const mcp={callTool:async(_,t,i)=>{try{return{payload:await ARAC[t](i)}}catch(e){if(e?.status===401)unut();throw e}}};
// what Claude kept for the page (the last rows, for a quick start and for no internet) stays on this device
const D="keyfim-db:",db={collection:()=>({get:async()=>({docs:[]})}),doc:k=>({get:async()=>{const j=al(D+k);return{exists:!!j,data:()=>JSON.parse(j)}},set:async v=>localStorage.setItem(D+k,JSON.stringify(v))})};
window.claude={use:async n=>n==="mcp"?mcp:n==="db"?db:null};
window.KF={kurulu:!!(al(AN)&&tablo().w&&tablo().u),resim:r=>resimler[r]||null};

// ---- first start: the key is asked once, the two tables are found by their columns
const bul=async an=>{const l=[];let c;do{const r=await git("search",{m:"POST",b:{page_size:100,filter:{property:"object",value:"data_source"},...(c?{start_cursor:c}:{})}},an);l.push(...r.results.filter(q=>!q.in_trash));c=r.has_more?r.next_cursor:null}while(c);
  const var_=(...k)=>l.find(q=>k.every(n=>q.properties?.[n]))?.id;return{w:var_("DİZİ/FİLM/KİTAP","Sezon Bölümleri"),u:var_("Fiyat Kaynağı","Ortalama Fiyat")}};
if(!window.KF.kurulu)addEventListener("DOMContentLoaded",()=>{const el=(t,o={},...k)=>{const e=Object.assign(document.createElement(t),o);e.append(...k);return e};
  const a=el("input",{type:"password",placeholder:"Notion anahtarı",autocomplete:"off",ariaLabel:"Notion anahtarı"}),m=el("p",{className:"durum"}),b=el("button",{type:"button",textContent:"Bağla"});m.setAttribute("role","status");let deneme=0;
  const is=async()=>{const an=a.value.trim(),ben=++deneme;if(!an){m.textContent="Önce anahtarı yapıştır.";return}b.disabled=true;const son=Date.now()+3e5;
    for(;ben===deneme;){m.textContent="Bağlanıyor…";try{const t=await bul(an);if(t.w&&t.u){localStorage.setItem(AN,an);localStorage.setItem(TB,JSON.stringify(t));navigator.storage?.persist?.().catch(()=>{});return location.reload()}
        m.textContent="Anahtar doğru ama "+[!t.w&&"“İzleme Listem”",!t.u&&"“Beğendiğim Ürünler”"].filter(Boolean).join(" ve ")+" henüz görünmüyor. Notion'da bağlantıya bu sayfayı ekle. Ekran açık kalsın, kendisi yeniden bakıyor."}
      catch(e){m.textContent=e.status===401?"Notion bu anahtarı kabul etmedi. Baştan kopyalayıp yeniden dene.":"Bağlanılamadı. İnternetini kontrol edip yeniden dene.";break}
      b.disabled=false;if(Date.now()>son)break;await bek(8000)}b.disabled=false};
  b.onclick=is;a.onkeydown=e=>{if(e.key==="Enter")is()};
  document.body.replaceChildren(el("div",{id:"kur"},el("h1",{textContent:"Keyfim"}),el("p",{textContent:"Notion anahtarını bir kere yapıştır. Anahtar yalnız bu cihazda durur."}),a,b,m))})}
if(window.KF.kurulu){
const W={src:"w",view:"w"},U={src:"u",view:"u"};
const IC={"tv":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"m17 2-5 5-5-5\" /> \u003crect width=\"20\" height=\"15\" x=\"2\" y=\"7\" rx=\"2\" /> \u003c/svg>","clapperboard":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"m12.296 3.464 3.02 3.956\" /> \u003cpath d=\"M20.2 6 3 11l-.9-2.4c-.3-1.1.3-2.2 1.3-2.5l13.5-4c1.1-.3 2.2.3 2.5 1.3z\" /> \u003cpath d=\"M3 11h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" /> \u003cpath d=\"m6.18 5.276 3.1 3.899\" /> \u003c/svg>","book-open":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M12 5v16\" /> \u003cpath d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" /> \u003c/svg>","shopping-bag":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M16 10a4 4 0 0 1-8 0\" /> \u003cpath d=\"M3.103 6.034h17.794\" /> \u003cpath d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" /> \u003c/svg>","plus":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M5 12h14\" /> \u003cpath d=\"M12 5v14\" /> \u003c/svg>","search":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"m21 21-4.34-4.34\" /> \u003ccircle cx=\"11\" cy=\"11\" r=\"8\" /> \u003c/svg>","x":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M18 6 6 18\" /> \u003cpath d=\"m6 6 12 12\" /> \u003c/svg>","chevron-left":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"m15 18-6-6 6-6\" /> \u003c/svg>","camera":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" /> \u003ccircle cx=\"12\" cy=\"13\" r=\"3\" /> \u003c/svg>","image-plus":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M16 5h6\" /> \u003cpath d=\"M19 2v6\" /> \u003cpath d=\"M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5\" /> \u003cpath d=\"m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21\" /> \u003ccircle cx=\"9\" cy=\"9\" r=\"2\" /> \u003c/svg>","spray-can":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"m12 19 8-3\" /> \u003cpath d=\"M14 6h-2\" /> \u003cpath d=\"M18 8.172V5a1 1 0 0 0-1-1h-2a1 1 0 0 0-1 1v3.172\" /> \u003cpath d=\"m20 11-8 3\" /> \u003cpath d=\"M20 20a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-9a3 3 0 0 1 3-3h2a3 3 0 0 1 3 3z\" /> \u003cpath d=\"M4 10h.01\" /> \u003cpath d=\"M4 2h.01\" /> \u003cpath d=\"M4 6h.01\" /> \u003cpath d=\"M8 4h.01\" /> \u003cpath d=\"M8 8h.01\" /> \u003c/svg>","droplets":"\u003csvg xmlns=\"http://www.w3.org/2000/svg\" width=\"24\" height=\"24\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" > \u003cpath d=\"M7 16.3c2.2 0 4-1.83 4-4.05 0-1.16-.57-2.26-1.71-3.19S7.29 6.75 7 5.3c-.29 1.45-1.14 2.84-2.29 3.76S3 11.1 3 12.25c0 2.22 1.8 4.05 4 4.05\" /> \u003cpath d=\"M12.56 6.6A11 11 0 0 0 14 3.02c.5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a6.98 6.98 0 0 1-11.91 4.97\" /> \u003c/svg>"};
const $=i=>document.getElementById(i),ic=(n,s=20)=>{const t=document.createElement("template");t.innerHTML=IC[n];const v=t.content.firstChild;v.setAttribute("width",s);v.setAttribute("height",s);v.setAttribute("aria-hidden","true");return v};
const el=(tag,o={},...k)=>{const {cls,...r}=o,e=Object.assign(document.createElement(tag),r);if(cls)e.className=cls;if(tag==="button"&&!r.type)e.type="button";e.append(...k.filter(x=>x!==null&&x!==undefined&&x!==false));return e};
const press=(e,on)=>{e.setAttribute("aria-pressed",!!on);return e};
const pad=n=>String(n).padStart(2,"0"),today=()=>{const d=new Date();return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
const gun=s=>{const d=new Date(+s.slice(0,4),s.slice(5,7)-1,+s.slice(8,10));return d.toLocaleDateString("tr-TR",{day:"numeric",month:"long",...(d.getFullYear()===new Date().getFullYear()?{}:{year:"numeric"})})};
const plain=s=>String(s??"").replace(/<br\s*\/?>/gi,"\n").replace(/\[([^\]]*)\]\([^)]*\)/g,"$1").replace(/<[^>]+>/g,"").replace(/\\([*_`~[\]\\$<>{}|^#])/g,"$1").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&amp;/g,"&").trim();
// old rows are typed in capitals; I and İ need the right alphabet
const OZEL={};
const guzel=s=>{if(s!==s.toLocaleUpperCase("tr")&&s!==s.toUpperCase())return s;if(OZEL[s])return OZEL[s];const l=/[İĞŞÇÖÜ]/.test(s)?"tr":"en";return s.toLocaleLowerCase(l).replace(/(^|[\s\-:(])(\p{L})/gu,(m,a,b)=>a+b.toLocaleUpperCase(l))};
const yalin=s=>s.toLocaleLowerCase("tr").replace(/ı/g,"i").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g," ").trim();
const RENK=["#3f5a6b","#7a3b3b","#4d5b45","#5b4a72","#80592f","#2f5559","#6d3a55","#4a4d5c"],renk=s=>RENK[[...s].reduce((a,c)=>(a*31+c.codePointAt(0))>>>0,7)%8];

// ---- Notion ----
const sure=(p,ms,code)=>Promise.race([p,new Promise((_,no)=>setTimeout(()=>no({code}),ms))]);
const ham=async(tool,input)=>{if(navigator.onLine===false)throw{code:"offline"};const mcp=await sure(Promise.resolve(window.claude?.use("mcp")),15000,"slow");if(!mcp)throw{code:"none"};
  for(let i=0;;i++)try{return await sure(mcp.callTool("Notion",tool,input),60000,"timeout")}catch(e){const m=/rate.?limit/i.test(String(e?.message)+e?.code)&&/at least (\d+) sec/.exec(String(e.message));if(!m||i>1||m[1]>70)throw e;await new Promise(o=>setTimeout(o,(+m[1]+1)*1000))}};
const cagir=async(tool,input)=>{const r=await ham(tool,input);let p=r?.payload;if(p===undefined)p=(r?.content||[]).map(c=>c.text||"").join("");if(typeof p==="string")try{p=JSON.parse(p)}catch{}return p};
const neden=e=>{const c=e?.code||"";return /^(consent|approval)_required/.test(c)?"Notion izni gerekiyor. Yeniden dene ve izin ver.":c==="offline"||c==="slow"?"İnternet yok ya da çok yavaş.":c==="none"?"Notion'a ulaşılamıyor.":/not_connected|reauth/.test(c)?"Notion anahtarı artık geçmiyor.":c==="rate_limited"?"Çok hızlı gittik, biraz sonra yeniden dene.":c==="tool_error"?"Notion kabul etmedi: "+String(e.message||"").slice(0,140):"Yanıt gelmedi. Biraz sonra yeniden dene."};
const idOf=u=>(/([0-9a-f]{32})(?:[?#]|$)/.exec(String(u).replace(/-/g,""))||[])[1];
const dosyaRef=(v,html)=>{try{const a=Array.isArray(v)?v:JSON.parse(v||"[]"),f=a[0];if(!f)return null;if(f.startsWith("notion-file-block://"))return f;const o=JSON.parse(decodeURIComponent(f.replace("file://",""))),[,id,...n]=o.source.split(":");if(!html&&/\.html?$/i.test(n.join(":")))return null;return`notion-file-block://${o.permissionRecord.id}/${id}?space_id=${o.permissionRecord.spaceId}&name=${encodeURIComponent(n.join(":"))}`}catch{return null}};
const sayi=v=>parseInt(v)||0;
const satirW=r=>({id:idOf(r.url),tab:"w",ham:String(r.Name||"").trim(),ad:guzel(plain(r.Name)),tur:r["DİZİ/FİLM/KİTAP"]||"FİLM",durum:r.Durum||"İZLENECEK",s:sayi(r.SEZON),b:sayi(r["BÖLÜM"]),say:String(r["Sezon Bölümleri"]||"").split(",").map(sayi).filter(Boolean),yazar:plain(r.Yazar),sayfa:r.Sayfa||0,kal:r["Kaldığım Sayfa"]||0,not:plain(r["Yorumum / Düşüncelerim"]),bas:String(r["date:İzlenme Tarihi:start"]||"").slice(0,10),son:String(r["date:Bitme Tarihi:start"]||"").slice(0,10),ref:dosyaRef(r["Kapak Resmi"])});
const satirU=r=>({id:idOf(r.url),tab:"u",ad:guzel(plain(r.Name)),tur:"ÜRÜN",say:[],kat:r.Kategori||"",durum:r.Durum||"",not:plain(r.Text),bas:String(r["date:Alış Tarihi:start"]||"").slice(0,10),ref:dosyaRef(r["Kapak Resmi"]),sayfaRef:dosyaRef(r["Kapak Resmi"],true),notalar:plain(r.Notalar),ozel:plain(r["Özellikler"]),fiyat:r["Ortalama Fiyat"]||0,fiyatT:String(r["date:Fiyat Tarihi:start"]||"").slice(0,10),kaynak:r["Fiyat Kaynağı"]||""});
const oku=async(t,f)=>{const out=[];let cur;do{const p=await cagir("notion-query-data-sources",{data:{mode:"view",view_url:"view://"+t.view,page_size:100,...(cur?{start_cursor:cur}:{})}});if(!Array.isArray(p?.results))throw{code:"shape"};out.push(...p.results);cur=p.has_more?p.next_cursor:null}while(cur);return out.map(f).filter(r=>r.id&&r.ad)};

// ---- what the page remembers: covers (assets) and a copy of the rows for a fast start ----
let db=null,assets=null,kapak={},w=[],u=[],hazir=false,hata="",v={tab:"dizi",film:"",kitap:"",urun:"Hepsi",ac:null};
const url=r=>kapak[r.id]?.u||window.KF.resim(r.ref);
const sakla=(id,o)=>{kapak[id]=o;if(db&&o.a)db.doc("kapak/"+id).set({k:o.k,a:o.a}).catch(()=>{})};
let aynaZ;const ayna=()=>{clearTimeout(aynaZ);aynaZ=setTimeout(()=>{if(db&&hazir)db.doc("ayna/satirlar").set({j:JSON.stringify({w,u})}).catch(()=>{})},1500)};
const kucult=async blob=>{let im,src;try{im=await createImageBitmap(blob)}catch{src=URL.createObjectURL(blob);im=new Image();im.src=src;await im.decode()}
  const g=im.width||im.naturalWidth||600,y=im.height||im.naturalHeight||900,k=Math.min(1,600/g,1000/y),c=el("canvas",{width:Math.round(g*k),height:Math.round(y*k)}),x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);if(src)URL.revokeObjectURL(src);
  let q=.84,b;do{b=await new Promise(o=>c.toBlob(o,"image/jpeg",q));q-=.12}while(b&&b.size>125000&&q>.2);if(!b)throw{code:"resim"};return b};
const bin=s=>{const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a};
const yukle=async(id,k,blob)=>{const o={k,u:URL.createObjectURL(blob)};kapak[id]=o;resim(id);if(assets)try{o.a=(await assets.upload(blob)).id;sakla(id,o)}catch{}};
const cek=async r=>{delete kapak[r.id];resim(r.id);return;const res=await ham("notion-get-file-content",{file:r.ref});let blob;
  for(const c of res?.content||[]){if(c.type==="image")blob=new Blob([bin(c.data)],{type:c.mimeType});else if(c.resource?.blob)blob=new Blob([bin(c.resource.blob)],{type:c.resource.mimeType||"image/jpeg"});else{const t=c.text||c.resource?.text||"";const m=/data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)/.exec(t);if(m)blob=new Blob([bin(m[1])],{type:"image/jpeg"});else if(/^[A-Za-z0-9+/=\s]{200,}$/.test(t))blob=new Blob([bin(t.replace(/\s/g,""))])}if(blob)break}
  if(!blob)throw{code:"resim"};await yukle(r.id,r.ref,await kucult(blob))};
let sira=[],calisan=0;const denendi=new Set();
const kapaklar=()=>{return;for(const r of[...w,...u]){const k=kapak[r.id];if(!r.ref||denendi.has(r.id+r.ref))continue;if(k?.k===r.ref)continue;if(k?.k==="*"){sakla(r.id,{...k,k:r.ref});continue}denendi.add(r.id+r.ref);sira.push(r)}
  while(calisan<3&&sira.length){calisan++;(async()=>{while(sira.length){const r=sira.shift();try{await cek(r)}catch{}}calisan--})()}};
const resim=id=>{for(const e of document.querySelectorAll(`[data-k="${id}"]`)){const r=bul(id);if(r)e.replaceWith(kpk(r,e.dataset.i))}};
const kpk=(r,i)=>{const e=el("span",{cls:"kpk"}),s=url(r);e.dataset.k=r.id;if(i)e.dataset.i=i;e.style.setProperty("--r",renk(r.ad));if(s){const m=el("img",{src:s,alt:"",loading:"lazy"});m.onerror=()=>m.remove();e.append(i?ic(i,26):el("b",{textContent:r.ad}),m)}else e.append(i?ic(i,26):el("b",{textContent:r.ad}));return e};
const bul=id=>w.find(r=>r.id===id)||u.find(r=>r.id===id);

// ---- writing ----
const soz={};let tosZ;
const tosE=$("tos"),tos=(t,dugme,is,ms=6000)=>{const e=tosE;e.replaceChildren(el("span",{textContent:t}));if(dugme)e.append(el("button",{textContent:dugme,onclick:()=>{e.hidden=true;is()}}));e.hidden=false;const d=$("ek");(d.open?d:document.body).append(e);clearTimeout(tosZ);tosZ=setTimeout(()=>e.hidden=true,ms)};
const COL={s:x=>["SEZON",x?x+".":null],b:x=>["BÖLÜM",x?(x<13?x+".":String(x)):null],durum:x=>["Durum",x],tur:x=>["DİZİ/FİLM/KİTAP",x],say:x=>["Sezon Bölümleri",x.join(",")],yazar:x=>["Yazar",x],sayfa:x=>["Sayfa",x||null],kal:x=>["Kaldığım Sayfa",x||null],kat:x=>["Kategori",x||null],ad:x=>["Name",kacis(x)],notalar:x=>["Notalar",x],ozel:x=>["Özellikler",x],fiyat:x=>["Ortalama Fiyat",x||null],kaynak:x=>["Fiyat Kaynağı",x||null]};
const ozellik=(d,tab)=>{const p={};for(const[k,x]of Object.entries(d)){if(k==="not")p[tab==="u"?"Text":"Yorumum / Düşüncelerim"]=x;else if(k==="tur"&&tab==="u")continue;else if(/^(bas|son|fiyatT)$/.test(k)){const n="date:"+(k==="fiyatT"?"Fiyat Tarihi":tab==="u"?"Alış Tarihi":k==="bas"?"İzlenme Tarihi":"Bitme Tarihi");p[n+":start"]=x||null;if(x)p[n+":is_datetime"]=0}else if(COL[k]){const[a,b]=COL[k](x);p[a]=b}}return p};
const yaz=(r,d,mesaj)=>{const once={};for(const k in d)once[k]=r[k];Object.assign(r,d);ciz();ayna();
  const p=(soz[r.id]||Promise.resolve()).catch(()=>{}).then(()=>cagir("notion-update-page",{page_id:r.id,command:"update_properties",properties:ozellik(d,r.tab)}));soz[r.id]=p;
  return p.then(()=>{if(mesaj)tos(mesaj,"Geri al",()=>yaz(r,once))},e=>{for(const k in d)if(r[k]===d[k])r[k]=once[k];ciz();ayna();tos("Kaydedilemedi. "+neden(e),"Yeniden dene",()=>yaz(r,d,mesaj),12000);throw e}).catch(()=>false)};
const ileri=r=>{const c=r.say[r.s-1],s=r.s||1,b=r.b||0;if(!b)return{yazi:"1. bölümden başla",d:{s,b:1}};if(!c||b<c)return b<50?{yazi:b+1+". bölüme geç",d:{s,b:b+1}}:null;if(s<r.say.length)return{yazi:s+1+". sezona geç",d:{s:s+1,b:1}};return{yazi:"Diziyi bitirdim",d:{durum:"İZLENDİ",son:today()}}};
const durumYap=(r,durum)=>{const d={durum};if(r.tab==="w"){if((durum==="İZLENİYOR"||(durum==="İZLENDİ"&&/FİLM|BELGESEL/.test(r.tur)))&&!r.bas)d.bas=today();if(durum==="İZLENDİ"&&/DİZİ|KİTAP/.test(r.tur)&&!r.son)d.son=today();if(durum==="İZLENİYOR"&&r.tur==="DİZİ"&&!r.b){d.s=r.s||1;d.b=1}}else if(durum==="Mevcut"&&!r.bas)d.bas=today();return d};
const bekleOku=async t=>{const l=await oku(t==="u"?U:W,t==="u"?satirU:satirW);t==="u"?u=l:w=l;return l};
const kapakYaz=(id,yid)=>cagir("notion-update-page",{page_id:id,command:"update_properties",properties:{"Kapak Resmi":[{type:"file_upload",file_upload:{id:yid}}]}});
const uzanti=a=>(/\.(png|webp|gif|jpe?g)(?:$|\?)/i.exec(a)||[0,"jpg"])[1].toLowerCase();
const nettenKapak=async(r,adres)=>{let son;for(const a of[].concat(adres).filter(Boolean)){try{const g=()=>cagir("notion-create-attachment",{source_url:a.replace(/\?utm_.*$/,""),filename:"kapak."+uzanti(a)}),y=await g().catch(e=>{if(!/HTTP (429|503)/.test(e?.message))throw e;return new Promise(o=>setTimeout(o,12000)).then(g)});await kapakYaz(r.id,y.file_upload_id);const l=await oku(r.tab==="u"?U:W,r.tab==="u"?satirU:satirW),n=l.find(x=>x.id===r.id);if(!n?.ref)throw{code:"resim"};r.ref=n.ref;denendi.add(r.id+r.ref);await cek(r);ayna();return true}catch(e){son=e}}throw son||{code:"resim"}};
const b64=b=>new Promise((o,n)=>{const f=new FileReader();f.onload=()=>o(f.result);f.onerror=n;f.readAsDataURL(b)});
// the connector takes text files only, so the photo travels inside an SVG
const fotoKapak=async(r,blob)=>{await yukle(r.id,"*",blob);const im=await createImageBitmap(blob),d=await b64(blob);const y=await cagir("notion-create-attachment",{filename:"kapak.svg",content:`<svg xmlns="http://www.w3.org/2000/svg" width="${im.width}" height="${im.height}" viewBox="0 0 ${im.width} ${im.height}"><image width="${im.width}" height="${im.height}" href="${d}"/></svg>`});await kapakYaz(r.id,y.file_upload_id)};
let fotoIs=null;const fotoSec=is=>{fotoIs=is;$("dosya").value="";$("dosya").click()};
$("dosya").onchange=async e=>{const f=e.target.files[0];if(!f||!fotoIs)return;try{fotoIs(await kucult(f))}catch{tos("Bu fotoğraf açılamadı, başka birini dene.")}};
const fotoKoy=r=>fotoSec(async b=>{tos("Fotoğraf kaydediliyor…",null,null,60000);try{await fotoKapak(r,b);tos("Fotoğraf Notion'a kaydedildi")}catch(e){tos("Fotoğraf Notion'a kaydedilemedi. "+neden(e))}ciz()});

// ---- looking things up on the internet ----
const net=async a=>{const y=await cagir("notion-create-attachment",{source_url:a,filename:"ara.json"});const d=await cagir("notion-download-attachment",{file_upload_id:y.file_upload_id});return typeof d.content==="string"?JSON.parse(d.content):d.content};
const wiki=(dil,q,n=8)=>net(`https://${dil}.wikipedia.org/w/api.php?`+new URLSearchParams({action:"query",format:"json",generator:"search",gsrsearch:q,gsrlimit:n,prop:"pageimages|description|langlinks",lllang:dil==="tr"?"en":"tr",lllimit:"20",piprop:"original",pilicense:"any",pilimit:"20"})).then(d=>Object.values(d?.query?.pages||{}).sort((a,b)=>a.index-b.index).map(p=>({ad:p.title.replace(/\s*\((?:[^()]*\b)?(film|kitap|roman|novel|book)\b[^()]*\)$/i,""),tam:p.title,ac:p.description||"",res:/\.svg/i.test(p.original?.source||"")?null:p.original?.source,es:p.langlinks?.[0]?.["*"]})));
const hepsi=async l=>{const s=await Promise.allSettled(l),o=s.filter(x=>x.status==="fulfilled").map(x=>x.value);if(!o.length)throw s[0].reason;return s.map(x=>x.status==="fulfilled"?x.value:[])};
const ARA={
 "DİZİ":async q=>(await net("https://api.tvmaze.com/search/shows?"+new URLSearchParams({q}))).slice(0,8).map(({show:s})=>({ad:s.name,ac:[s.premiered?.slice(0,4),s.network?.name||s.webChannel?.name].filter(Boolean).join(", "),res:[s.image?.original,s.image?.medium],tv:s.id})),
 "FİLM":async q=>{const[t,e]=await hepsi([wiki("tr",q+" film"),wiki("en",q+" film")]),f=x=>/film|belgesel|movie|documentary/i.test(x.ac+" "+x.tam)&&!/oyuncu|yönetmen|karakter|serisi|müzi|actor|actress|director|character|soundtrack|series|franchise|company|festival|list of/i.test(x.ac+" "+x.tam),o=t.filter(f),var_=new Set(o.flatMap(x=>[x.tam,x.es]));
   for(const x of e.filter(f))if(!var_.has(x.tam)&&!var_.has(x.es))o.push(x);else{const a=o.find(y=>y.es===x.tam||y.tam===x.es);if(a&&!a.res)a.res=x.res}
   const n=yalin(q);return o.sort((a,b)=>(yalin(b.ad)===n||yalin(b.es||"").startsWith(n))-(yalin(a.ad)===n||yalin(a.es||"").startsWith(n))).slice(0,8)},
 "KİTAP":async q=>{const d=await net("https://openlibrary.org/search.json?"+new URLSearchParams({q,limit:8,fields:"title,author_name,number_of_pages_median"}));return(d.docs||[]).map(x=>({ad:x.title,ac:(x.author_name||[]).slice(0,2).join(", "),yazar:(x.author_name||[])[0]||"",sayfa:x.number_of_pages_median||0,kitap:true}))}};
const sezonlar=async id=>{const l=(await net(`https://api.tvmaze.com/shows/${id}/seasons`)).filter(s=>s.premiereDate&&s.premiereDate<=today());if(l.some(s=>!s.episodeOrder)){try{const e=await net(`https://api.tvmaze.com/shows/${id}/episodes`),o=[];for(const x of e)o[x.season-1]=(o[x.season-1]||0)+1;if(o.length&&o.length<26)return Array.from(o,x=>x||0).filter(Boolean)}catch{}}return l.map(s=>s.episodeOrder||0).filter(Boolean)};
const kitapKapak=async x=>{const l=(await hepsi([wiki("en",x.ad+" "+x.yazar+" book",4),wiki("tr",x.ad+" kitap",4)])).flat(),n=yalin(x.ad);return l.find(y=>y.res&&(yalin(y.ad)===n||n.startsWith(yalin(y.ad))&&yalin(y.ad).length>5)&&!/film|dizi|series|person|yazar|author/i.test(y.ac))?.res};
// products: Claude searches the web for the facts, the shop page itself gives the photo and the price
let sample=null,araniyor=new Set();
const SORU=ad=>"";
const metin=(x,n=400)=>typeof x==="string"?x.replace(/\s+/g," ").trim().slice(0,n):"",dizi=x=>Array.isArray(x)?x.map(y=>metin(y,40)).filter(Boolean).slice(0,12):[];
const https=x=>typeof x==="string"&&/^https:\/\/[^\s"<>]+$/.test(x)?x:null;
// a shop page is too big for the text route, so it sits in the row's file column for a moment and the photo replaces it
const sayfaOku=async(r,adres)=>{const y=await cagir("notion-create-attachment",{source_url:adres,filename:"sayfa.html"});await kapakYaz(r.id,y.file_upload_id);const n=(await oku(U,satirU)).find(x=>x.id===r.id);if(!n?.sayfaRef)throw{code:"shape"};const res=await ham("notion-get-file-content",{file:n.sayfaRef}),t=(res?.content||[]).map(c=>c.text||c.resource?.text||(c.resource?.blob?new TextDecoder().decode(bin(c.resource.blob)):"")).join("")||(typeof res?.payload==="string"?res.payload:"");
  const d=new DOMParser().parseFromString(t,"text/html"),m=k=>d.querySelector(`meta[property="${k}"],meta[name="${k}"]`)?.content||"",o={baslik:m("og:title")||d.title,resim:https(m("og:image").replace(/^\/\//,"https://").replace(/(akinoncloud\.com\/products\/.+\/[\w-]{36})\.jpg$/,"$1_size828_cropCenter.jpg"))};
  const p=/"priceCurrency"\s*:\s*"(?:TRY|TL)"/i.test(t)&&/"(?:price|lowPrice)"\s*:\s*"?(\d+(?:\.\d+)?)"?/.exec(t);if(p)o.fiyat=+p[1];return o};
// a half-typed name becomes a short proper one, only while the product is still empty
const duzgunAd=(eski,isim)=>{const ek=(/\([^()]*\)\s*$/.exec(eski)||[""])[0].trim(),kod=yalin(eski).split(" ").filter(x=>/^[a-z]\d{3}$/.test(x));let y="";
  if(kod.length===1)y="Mad "+kod[0].toUpperCase();else{const a=metin(isim,80).replace(/\([^()]*\)/g,"").replace(/\b\d+\s*ml\b/gi,"").replace(/\s+/g," ").trim(),k=yalin(a).split(" ");if(a&&a.length<=50&&yalin(eski).split(" ").some(x=>x.length>2&&k.some(z=>z.startsWith(x.slice(0,3)))))y=a}
  return y?(ek&&!y.includes(ek)?y+" "+ek:y):eski};
const urunBul=async(r,durum=()=>{})=>{const bos=!r.fiyat&&!r.ozel&&!r.notalar,eski=r.ad;if(araniyor.has(r.id))return;araniyor.add(r.id);detay();let j,foto=!!r.ref||!!kapak[r.id],gecici=false;try{
  if(!sample)sample=await sure(Promise.resolve(window.claude?.use("sample")),20000).catch(()=>null);if(!sample)throw{code:"claude"};
  durum("Özellikleri ve fiyatı aranıyor…");j=await sample.json(SORU(r.ad),{webSearch:true,cache:false});if(!j||j.bulundu===false)throw{code:"yok"};
  const d={},f=(Array.isArray(j.fiyat_tl)?j.fiyat_tl:[j.fiyat_tl]).map(Number).filter(x=>x>0&&x<1e6),n=[["Üst",j.ust],["Orta",j.orta],["Dip",j.dip]].map(([a,b])=>[a,dizi(b)]).filter(x=>x[1].length).map(([a,b])=>a+": "+b.join(", "));
  if(bos){const y=duzgunAd(r.ad,j.isim);if(y!==r.ad)d.ad=y}
  if(!r.notalar&&n.length)d.notalar=n.join("\n");const oz=[metin(j.koku_ailesi,80)&&"Koku ailesi: "+metin(j.koku_ailesi,80),metin(j.muadil,80)&&"Muadili: "+metin(j.muadil,80),metin(j.hacim,30)&&"Fiyatın boyu: "+metin(j.hacim,30),metin(j.ozellikler)].filter(Boolean);if(!r.ozel&&oz.length)d.ozel=oz.join("\n");
  if(!r.kat&&u.some(x=>x.kat&&x.kat===j.kategori))d.kat=j.kategori;
  const sayfalar=(Array.isArray(j.sayfalar)?j.sayfalar:[]).map(https).filter(Boolean).slice(0,4),fiyatKoy=(l,k)=>{l=[...l].sort((a,b)=>a-b);const m=l.length>>1;return{fiyat:Math.round(l.length%2?l[m]:(l[m-1]+l[m])/2),fiyatT:today(),kaynak:k||""}};
  if(f.length)Object.assign(d,fiyatKoy(f,sayfalar[0]));if(Object.keys(d).length)await yaz(r,d);
  if(!foto){durum("Fotoğrafı aranıyor…");const kod=yalin(r.ad).split(" ").filter(x=>/^[a-z]\d{2,4}$/.test(x)),mad=kod.length||/\bmad\b/.test(yalin(r.ad)),fr=!mad&&/-(\d+)\.html/.exec(https(j.fragrantica)||"");
    if(fr)try{await nettenKapak(r,`https://fimgs.net/mdimg/perfume/375x500.${fr[1]}.jpg`);foto=true}catch{}
    const sozcuk=kod.length?kod:yalin(r.ad).split(" ").filter(x=>x.length>2&&x!=="mad");
    for(const a of foto?[]:sayfalar)try{gecici=true;const s=await sayfaOku(r,a),b=yalin(s.baslik);if(!sozcuk.some(x=>b.includes(x)))continue;if(!r.fiyat&&s.fiyat)await yaz(r,fiyatKoy([s.fiyat],a));if(!s.resim||/logo|default|placeholder/i.test(s.resim))continue;await nettenKapak(r,s.resim);foto=true;gecici=false;break}catch{}
    if(gecici&&!foto)await cagir("notion-update-page",{page_id:r.id,command:"update_properties",properties:{"Kapak Resmi":null}}).catch(()=>{})}
  return{foto,eski:r.ad!==eski?eski:"",bilgi:!!(r.notalar||r.ozel||r.fiyat)}}finally{araniyor.delete(r.id);detay()}};
const urunNeden=e=>({claude:"Claude'a ulaşamadım, arama şimdilik çalışmıyor.",not_granted:"Aramak için Claude izni gerekiyor. Uygulamayı kapatıp açınca yeniden sorar.",rate_limited:"Claude kullanım sınırına geldin, biraz sonra yeniden dene.",yok:"İnternette bu adla bir ürün bulamadım.",invalid_json:"Cevap yarım kaldı, yeniden dene."}[e?.code]||(/sampling|granted|declared|search/.test(e?.code)?"Claude araması bu hesapta çalışmıyor.":neden(e)));
const urunGetir=async r=>{tos("İnternette aranıyor, bir dakikayı bulabilir…",null,null,90000);try{const s=await urunBul(r);if(s)tos(s.foto&&s.bilgi?"Fotoğrafı ve bilgileri geldi":s.bilgi?"Bilgileri geldi, fotoğrafını bulamadım":"Bir şey bulamadım",s.eski?"Eski isim kalsın":null,s.eski?()=>{yaz(r,{ad:s.eski});detay()}:null,s.eski?9000:undefined)}catch(e){tos(urunNeden(e),null,null,9000)}ciz()};
const sayimBak=new Set();
const sayim=async r=>{if(r.tur!=="DİZİ"||r.say.length||sayimBak.has(r.id))return;sayimBak.add(r.id);try{const l=await ARA["DİZİ"](r.ad),n=yalin(r.ad).replace(/^the /,""),x=l.find(y=>yalin(y.ad).replace(/^the /,"")===n);if(!x)return;const say=await sezonlar(x.tv);if(say.length&&say.length>=r.s&&!(r.b>(say[r.s-1]||99)))yaz(r,{say})}catch{}};

// ---- screens ----
const TABS=[["dizi","Diziler","tv"],["film","Filmler","clapperboard"],["kitap","Kitaplar","book-open"],["urun","Ürünler","shopping-bag"]];
const bas=(t,n)=>el("div",{cls:"bas"},el("h2",{textContent:t}),el("span",{textContent:n||""}));
const kart=(r,alt)=>el("button",{cls:"kart",onclick:()=>ac(r.id)},kpk(r),url(r)?el("strong",{textContent:r.ad}):null,alt?el("small",{textContent:alt}):null);
const kartAlt=r=>r.tur==="DİZİ"?r.durum==="İZLENDİ"?(r.s?r.s+" sezon":""):r.b?`${r.s}. sezon ${r.b}. bölüm`:"":r.yazar||"";
const bosluk=(b,t,tur)=>el("div",{cls:"bos"},el("strong",{textContent:b}),t,el("button",{cls:"dug",textContent:"Yeni ekle",onclick:()=>ekAc(tur)}));
const devam=r=>{const i=ileri(r),c=r.say[r.s-1];return el("div",{cls:"git"},el("button",{onclick:()=>ac(r.id),ariaLabel:r.ad+" ayrıntısı"},kpk(r)),el("div",{},el("button",{cls:"ac",onclick:()=>ac(r.id)},el("strong",{textContent:r.ad}),el("p",{innerText:r.b?`${r.s||1}. sezon, ${r.b}. bölümde kaldın`:"Henüz başlamadın"}),c?(()=>{const x=el("i");x.style.width=Math.min(100,r.b/c*100)+"%";return el("span",{cls:"cub"},x)})():null),i?el("button",{cls:"dug",textContent:i.yazi,onclick:()=>yaz(r,i.d,i.d.durum?r.ad+" bitti olarak işaretlendi":`${r.ad}: ${i.d.s}. sezon ${i.d.b}. bölüm`)}):null))};
const okunan=r=>el("div",{cls:"git"},el("button",{onclick:()=>ac(r.id),ariaLabel:r.ad+" ayrıntısı"},kpk(r)),el("div",{},el("button",{cls:"ac",onclick:()=>ac(r.id)},el("strong",{textContent:r.ad}),el("p",{textContent:r.durum==="İZLENİYOR"?(r.kal?r.kal+". sayfada kaldın":"Okuyorsun"):r.yazar}),r.kal&&r.sayfa?(()=>{const x=el("i");x.style.width=Math.min(100,r.kal/r.sayfa*100)+"%";return el("span",{cls:"cub"},x)})():null),el("button",{cls:"dug",textContent:r.durum==="İZLENİYOR"?"Sayfamı işaretle":"Okumaya başla",onclick:()=>r.durum==="İZLENİYOR"?ac(r.id):yaz(r,durumYap(r,"İZLENİYOR"),"Okuduklarına eklendi")})));
const DUR=[["İZLENECEK","Sırada","Sırada"],["İZLENİYOR","İzliyorum","Okuyorum"],["İZLENDİ","İzlediklerim","Okudum"],["Yarım kaldı","Yarım kalanlar","Yarım kalanlar"]];
const ekranDizi=()=>{const l=w.filter(r=>r.tur==="DİZİ"),d=x=>l.filter(r=>r.durum===x),o=[],iz=d("İZLENİYOR");
  if(!l.length)return[bosluk("Henüz dizi yok","Adını yazman yeter, kapağı ve bölümleri kendiliğinden gelir.","DİZİ")];
  if(iz.length)o.push(bas("Kaldığın yerden",iz.length+" dizi"),el("div",{cls:"ray"},...iz.map(devam)));
  const sr=d("İZLENECEK");o.push(bas("Sırada",sr.length?sr.length+" dizi":""),sr.length?el("div",{cls:"ray"},...sr.map(r=>kart(r))):bosluk("Sırada dizi yok","İzlemek istediğin diziyi ekle, burada dursun.","DİZİ"));
  for(const[k,t]of[["Yarım kaldı","Yarım kalanlar"],["İZLENDİ","İzlediklerim"]]){const x=d(k);if(x.length)o.push(bas(t,x.length+" dizi"),el("div",{cls:"ray"},...x.map(r=>kart(r,kartAlt(r)))))}return o};
const segCiz=(liste,sec,is)=>$("seg").replaceChildren(...liste.map(([k,t])=>press(el("button",{textContent:t,onclick:()=>{is(k);ciz();scrollTo(0,0)}}),k===sec)));
const genis=matchMedia("(min-width:860px)");
let vitYer={};
const vitrin=l=>{const vit=el("div",{id:"vit"}),ad=el("div",{id:"vad"}),kc=el("div",{id:"kucuk"}),key=v.film;let at=Math.min(vitYer[key]||0,l.length-1);
  const git=(i,yum=true)=>{const e=vit.children[i];vit.scrollTo({left:e.offsetLeft-(vit.clientWidth-e.offsetWidth)/2,behavior:yum?"smooth":"instant"})};
  const sec=i=>{at=vitYer[key]=i;[...vit.children].forEach((e,j)=>e.classList.toggle("o",j===i));[...kc.children].forEach((e,j)=>e.classList.toggle("o",j===i));const r=l[i],k=kc.children[i];kc.scrollLeft=k.offsetLeft-kc.clientWidth/2+30;ad.replaceChildren(el("strong",{textContent:r.ad}),el("span",{textContent:r.durum==="İZLENDİ"&&r.bas?gun(r.bas)+" tarihinde izledin":r.durum==="İZLENECEK"?"Dokun, izledim diye işaretle":""}))};
  vit.append(...l.map((r,i)=>el("button",{onclick:()=>i===at?ac(r.id):git(i),ariaLabel:r.ad},kpk(r))));kc.append(...l.map((r,i)=>el("button",{onclick:()=>git(i),ariaLabel:r.ad},kpk(r))));
  vit.onscroll=()=>{const m=vit.scrollLeft+vit.clientWidth/2;let y=0,d=1e9;[...vit.children].forEach((e,i)=>{const x=Math.abs(e.offsetLeft+e.offsetWidth/2-m);if(x<d){d=x;y=i}});if(y!==at)sec(y)};
  requestAnimationFrame(()=>{sec(at);git(at,false)});return[el("div",{id:"fon"},vit),ad,l.length>1?kc:""]};
const ekranFilm=()=>{const l=w.filter(r=>/FİLM|BELGESEL/.test(r.tur)),g={"Sırada":l.filter(r=>r.durum==="İZLENECEK"),"İzlediklerim":l.filter(r=>r.durum==="İZLENDİ"&&r.tur==="FİLM"),"Belgesel":l.filter(r=>r.tur==="BELGESEL"&&r.durum!=="İZLENECEK"),"Yarım kalanlar":l.filter(r=>/Yarım|İZLENİYOR/.test(r.durum)&&r.tur==="FİLM")};
  if(!g[v.film])v.film=g["Sırada"].length?"Sırada":g["İzlediklerim"].length?"İzlediklerim":"Sırada";
  segCiz(Object.keys(g).filter(k=>g[k].length||k==="Sırada"||k==="İzlediklerim").map(k=>[k,k]),v.film,k=>v.film=k);
  const x=g[v.film].sort((a,b)=>b.bas.localeCompare(a.bas));if(!x.length)return[bosluk(v.film==="Sırada"?"Sırada film yok":"Burada film yok","Adını yaz, afişi kendiliğinden gelsin.","FİLM")];
  return genis.matches?[el("div",{cls:"izg"},...x.map(r=>kart(r,r.durum==="İZLENDİ"&&r.bas?gun(r.bas):"")))]:vitrin(x)};
const ekranKitap=()=>{const l=w.filter(r=>r.tur==="KİTAP"),g=k=>l.filter(r=>r.durum===k);if(!v.kitap)v.kitap=g("İZLENİYOR").length?"İZLENİYOR":"İZLENECEK";
  segCiz(DUR.filter(d=>d[0]!=="Yarım kaldı"||g(d[0]).length).map(d=>[d[0],d[2]]),v.kitap,k=>v.kitap=k);const x=g(v.kitap);
  if(!x.length)return[bosluk({"İZLENECEK":"Sırada kitap yok","İZLENİYOR":"Şu an okuduğun kitap yok","İZLENDİ":"Okuduğun kitap yok"}[v.kitap]||"Burada kitap yok","Adını yaz, yazarı ve bulunursa kapağı gelsin.","KİTAP")];
  if(v.kitap==="İZLENİYOR")return[el("div",{cls:"ray"},...x.map(okunan))];
  if(v.kitap==="İZLENECEK")return[el("div",{cls:"ray"},okunan(x[0])),x.length>1?bas("Sıradaki kitaplar",x.length-1+" kitap"):"",el("div",{cls:"izg"},...x.slice(1).map(r=>kart(r,r.yazar)))];
  return[el("div",{cls:"izg"},...x.map(r=>kart(r,r.yazar)))]};
const UD=["Deneyebilirim","Alınacak","Mevcut","Az Kaldı","Bitti"],ukon=k=>/parfüm|deodorant/i.test(k)?"spray-can":"droplets";
const para=n=>"≈ "+n.toLocaleString("tr-TR")+" TL";
const urunSatir=r=>el("button",{cls:"urn",onclick:()=>ac(r.id)},kpk(r,r.tab==="u"?ukon(r.kat):""),el("span",{},el("strong",{textContent:r.ad}),el("small",{textContent:r.tab==="u"?[r.fiyat?para(r.fiyat):"",r.kat,r.not.replace(/^(Deneyim|Koku Karakteri):\s*/i,"").replace(/[•\n]+/g," ").trim()].filter(Boolean).join(", "):kartAlt(r)})),r.durum?el("span",{cls:"etk",textContent:r.tab==="u"?r.durum:(DUR.find(d=>d[0]===r.durum)||[])[r.tur==="KİTAP"?2:1]||""}):null);
const ekranUrun=()=>{const k=["Hepsi",...new Set(u.map(r=>r.kat).filter(Boolean))];if(!k.includes(v.urun))v.urun="Hepsi";segCiz(k.map(x=>[x,x.replace("Deodorant/ Roll-On","Deodorant").replace(/ (Ürünü|Kremi|Temizleme Jeli)$/,"")]),v.urun,x=>v.urun=x);
  const x=u.filter(r=>v.urun==="Hepsi"||r.kat===v.urun);if(!x.length)return[bosluk("Henüz ürün yok","Adını yaz, fotoğrafı, notaları ve fiyatı aransın.","ÜRÜN")];
  return UD.concat("").flatMap(d=>{const y=x.filter(r=>r.durum===d||(!d&&!UD.includes(r.durum)));return y.length?[bas(d||"Durumu yok",y.length+" ürün"),el("div",{cls:"ulis"},...y.map(urunSatir))]:[]})};
const ciz=()=>{const t=TABS.find(x=>x[0]===v.tab);$("bslk").textContent=t[1];[...$("menu").children].forEach((b,i)=>TABS[i]&&press(b,TABS[i][0]===v.tab));$("seg").replaceChildren();
  const yer=[...document.querySelectorAll("#ana .ray")].map(e=>e.scrollLeft);
  if(!w.length&&!u.length){$("ana").replaceChildren(hata?el("div",{cls:"bos"},el("strong",{textContent:"Notion'dan alınamadı"}),hata,el("button",{cls:"dug",textContent:"Yeniden dene",onclick:yenile})):el("p",{cls:"dur",textContent:"Notion'dan alınıyor…"}))}
  else{$("ana").replaceChildren(...{dizi:ekranDizi,film:ekranFilm,kitap:ekranKitap,urun:ekranUrun}[v.tab]());document.querySelectorAll("#ana .ray").forEach((e,i)=>{if(yer[i])e.scrollLeft=yer[i]})}
  detay()};

// ---- one title ----
let acik=null,silS=false,gorS=0;const bakildi=new Set();
const ac=id=>{const yeni=acik!==id;acik=id;silS=false;gorS=0;detay();if(yeni)$("det").scrollTop=0;const r=bul(id);if(r)sayim(r);if(yeni&&r?.tab==="u"&&!r.fiyat&&!r.ozel&&!r.notalar&&false){bakildi.add(id);urunGetir(r)}};
const kapat=()=>{const n=$("dNot"),r=bul(acik);if(n&&r&&n.value.trim()!==r.not)yaz(r,{not:n.value.trim()});acik=null;detay()};
const detay=()=>{const r=bul(acik),d=$("det");document.body.classList.toggle("ac",!!r);if(!r)return d.replaceChildren();
  const taslak=d.dataset.id===r.id&&$("dNot")?$("dNot").value:null,odak=document.activeElement?.id,yer=d.scrollTop;if(document.activeElement?.closest?.("#det")&&/dNot|dSay/.test(odak)&&d.dataset.id===r.id)return;d.dataset.id=r.id;
  const top=r.say.reduce((a,b)=>a+b,0),bilgi=[r.tur==="DİZİ"&&top?`${r.say.length} sezon, ${top} bölüm`:"",r.yazar,r.kat,r.sayfa?r.sayfa+" sayfa":"",r.bas?gun(r.bas)+(r.tab==="u"?" tarihinde aldın":/FİLM|BELGESEL/.test(r.tur)?" tarihinde izledin":" tarihinde başladın"):"",r.son?gun(r.son)+" tarihinde bitirdin":""].filter(Boolean);
  const g=el("div",{cls:"govde"});
  if(r.tur==="DİZİ"){const s=gorS||r.s||1,n=Math.max(r.say.length,r.s,r.say.length?0:Math.max(r.s+1,4)),c=r.say[s-1]||Math.max(24,s===r.s?r.b:0);
    g.append(bas("Sezon"),el("div",{cls:"sez"},...Array.from({length:Math.min(n,25)},(_,i)=>press(el("button",{textContent:i+1,onclick:()=>{gorS=i+1;detay()}}),i+1===s))),bas("Hangi bölümdesin?",s===r.s&&r.b?r.b+(r.say[s-1]?" / "+c:""):""),
     el("div",{cls:"bol"},...Array.from({length:Math.min(c,50)},(_,i)=>{const b=i+1,o=el("button",{textContent:b,ariaLabel:`${s}. sezon ${b}. bölüm`,onclick:()=>{gorS=0;yaz(r,{s,b,...(r.durum==="İZLENİYOR"?{}:durumYap(r,"İZLENİYOR")),s,b},`${s}. sezon ${b}. bölüm işaretlendi`)}});if(r.durum==="İZLENDİ"&&!r.say.length?false:s<r.s||(s===r.s&&b<r.b)||r.durum==="İZLENDİ")o.className="w";else if(s===r.s&&b===r.b)o.className="n";return o})));
    if(!r.say.length)g.append(el("p",{cls:"dur",textContent:"Bölüm sayısını internette bulamadım, 24 bölüm gösteriyorum."}))}
  if(r.tur==="KİTAP"&&r.durum==="İZLENİYOR"){const i=el("input",{id:"dSay",type:"number",inputMode:"numeric",min:0,value:r.kal||"",placeholder:"Kaçıncı sayfadasın?"}),kay=()=>{const n=Math.max(0,parseInt(i.value)||0);i.blur();yaz(r,{kal:n},n+". sayfa işaretlendi")};i.setAttribute("aria-label","Kaçıncı sayfadasın?");i.onkeydown=e=>{if(e.key==="Enter")kay()};g.append(bas("Kaldığın sayfa",r.sayfa?r.sayfa+" sayfa":""),el("div",{cls:"ara"},i,el("button",{cls:"dug",textContent:"Kaydet",onclick:kay})))}
  if(r.tab==="u"){const b=araniyor.has(r.id);if(r.fiyat)g.append(bas("Ortalama fiyatı"),el("div",{cls:"bil"},el("strong",{cls:"fiy",textContent:para(r.fiyat)}),el("p",{cls:"dur"},r.fiyatT?gun(r.fiyatT)+" tarihinde bakıldı":"",https(r.kaynak)?el("a",{href:r.kaynak,target:"_blank",rel:"noopener",textContent:"Satış sayfası"}):null)));
    const kv=t=>t.split("\n").filter(Boolean).map(l=>{const m=/^([^:]{2,22}):\s*(.+)$/.exec(l);return el("p",{},m?el("b",{textContent:m[1]}):null,m?m[2]:l)});
    if(r.notalar)g.append(bas("Notaları"),el("div",{cls:"bil kv"},...kv(r.notalar)));if(r.ozel)g.append(bas("Özellikleri"),el("div",{cls:"bil kv"},...kv(r.ozel)));
    if(!r.fiyat&&!r.ozel&&!r.notalar)g.append(el("p",{cls:"dur",textContent:"Fiyatı ve bilgileri henüz yok. Yukarıdaki yenile tuşu doldurmayı başlatır."}))}
  const dl=r.tab==="u"?UD.map(x=>[x,x]):DUR.map(x=>[x[0],r.tur==="KİTAP"?["Sırada","Okuyorum","Okudum","Yarım bıraktım"][DUR.indexOf(x)]:["Sırada","İzliyorum","İzledim","Yarım bıraktım"][DUR.indexOf(x)]]).filter(x=>!(x[0]==="İZLENİYOR"&&/FİLM|BELGESEL/.test(r.tur)));
  g.append(bas("Durumu"),el("div",{cls:"sec"},...dl.map(([k,t])=>press(el("button",{textContent:t,onclick:()=>r.durum!==k&&yaz(r,durumYap(r,k),t+" olarak işaretlendi")}),r.durum===k))));
  const not=el("textarea",{id:"dNot",value:taslak??r.not,placeholder:r.tab==="u"?"Notunu yaz":"Yorumunu yaz"}),nb=el("button",{cls:"dug",textContent:"Yorumu kaydet",hidden:not.value.trim()===r.not,onclick:()=>{const x=not.value.trim();nb.hidden=true;not.blur();yaz(r,{not:x},"Kaydedildi")}});not.setAttribute("aria-label",r.tab==="u"?"Notun":"Yorumun");not.oninput=()=>nb.hidden=not.value.trim()===r.not;if(r.tab==="u")nb.textContent="Notu kaydet";
  g.append(bas(r.tab==="u"?"Notun":"Yorumun"),not,nb,bas("Kapağı"),r.tab==="u"?el("button",{cls:"dug g",onclick:()=>fotoKoy(r)},ic("camera",18),"Fotoğraf seç"):el("div",{cls:"iki"},el("button",{cls:"dug g",onclick:()=>ekAc(r.tur,r)},ic("search",18),"İnternetten bul"),el("button",{cls:"dug g",onclick:()=>fotoKoy(r)},ic("camera",18),"Fotoğraf seç")),
   el("button",{cls:"sil",textContent:silS?"Silmek için tekrar dokun":"Listeden sil",onclick:()=>{if(!silS){silS=true;return detay()}sil(r)}}));
  d.replaceChildren(el("header",{},el("div",{},el("button",{cls:"yuv",ariaLabel:"Kapat",onclick:kapat},ic("chevron-left",24)),el("span")),el("div",{cls:"kim"},kpk(r,r.tab==="u"?ukon(r.kat):""),el("div",{},el("h2",{cls:"ad",textContent:r.ad}),...bilgi.map(t=>el("p",{textContent:t,style:"margin-top:4px"}))))),g);d.scrollTop=yer;d.querySelector('.sez [aria-pressed=true]')?.scrollIntoView({block:"nearest",inline:"center"});d.scrollTop=yer};
const sil=async(r,sessiz)=>{const l=r.tab==="u"?u:w,i=l.indexOf(r);l.splice(i,1);acik=null;ciz();try{await cagir("notion-delete-pages",{page_ids:[r.id],user_confirmed:true});ayna();if(!sessiz)tos(r.ad+" silindi","Geri al",async()=>{try{await cagir("notion-restore-pages",{page_ids:[r.id]});(r.tab==="u"?u:w).splice(i,0,r);ciz();ayna()}catch(e){tos("Geri alınamadı. "+neden(e))}},9000)}catch(e){(r.tab==="u"?u:w).splice(i,0,r);ciz();tos("Silinemedi. "+neden(e))}};

// ---- add, or find another cover for a title ----
let e_={},eTur=0;
const ekAc=(tur,hedef)=>{e_={tur:tur||{dizi:"DİZİ",film:"FİLM",kitap:"KİTAP",urun:"ÜRÜN"}[v.tab],q:hedef?hedef.ad:"",hedef,durum:"Deneyebilirim"};ekCiz();if(!$("ek").open)$("ek").showModal();$("eQ")?.focus()};
const ekKapat=()=>{eTur++;document.body.append(tosE);$("ek").close();ciz()};
$("ek").addEventListener("cancel",e=>{e.preventDefault();ekKapat()});
const yeniSatir=async(tab,d,ozel)=>{const p=await cagir("notion-create-pages",{parent:{type:"data_source_id",data_source_id:(tab==="u"?U:W).src},pages:[{properties:{...ozellik(d,tab),...ozel}}]});const id=idOf((/https:\/\/(?:app\.notion\.com|www\.notion\.so)\/[^\s"\\)<>]+/.exec(JSON.stringify(p??""))||[])[0]);if(!id)throw{code:"shape"};const r={id,tab,ham:d.ad,durum:"",s:0,b:0,say:[],yazar:"",sayfa:0,kal:0,kat:"",not:"",bas:"",son:"",ref:null,...d};(tab==="u"?u:w).unshift(r);ayna();return r};
const kacis=s=>s.replace(/([*_`~[\]\\<>])/g,"\\$1");
const ekle=async x=>{const t=++eTur;e_.is="ekliyor";ekCiz();
  if(e_.hedef){const r=e_.hedef;ekKapat();tos("Kapak getiriliyor…",null,null,60000);try{if(x.tv)sezonlar(x.tv).then(say=>say.length&&yaz(r,{say})).catch(()=>{});const a=x.kitap?await kitapKapak(x):x.res;if(!a||!a.length)throw{code:"resim"};await nettenKapak(r,a);tos("Kapak değişti")}catch{tos("Bu kapak alınamadı. Fotoğraf seçebilirsin.")}return ciz()}
  const ayni=w.find(r=>yalin(r.ad)===yalin(x.ad)&&r.tur===e_.tur);if(ayni&&!x.yine){e_.is="var";e_.ayni=ayni;e_.x=x;return ekCiz()}
  let r;try{const d={ad:x.ad,tur:e_.tur,durum:"İZLENECEK"};if(x.yazar)d.yazar=x.yazar;if(x.sayfa)d.sayfa=x.sayfa;r=await yeniSatir("w",d,{Name:kacis(x.ad)})}catch(er){if(t===eTur){e_.is="";e_.hata="Eklenemedi. "+neden(er);ekCiz()}else tos("Eklenemedi. "+neden(er));return}
  e_.r=r;e_.is="eklendi";e_.kapak=x.elle?"yok":"geliyor";if(t===eTur)ekCiz();ciz();
  if(x.elle)return;
  if(x.tv)sezonlar(x.tv).then(say=>{if(say.length)return yaz(r,{say})}).then(()=>t===eTur&&ekCiz()).catch(()=>{});
  let ok=false;try{const a=x.kitap?await kitapKapak(x):x.res;if(a&&a.length){await nettenKapak(r,a);ok=true}}catch{}
  if(t===eTur){e_.kapak=ok?"var":"yok";ekCiz()}else if(!ok)tos(r.ad+" için kapak bulunamadı.","Fotoğraf seç",()=>fotoKoy(r));ciz()};
const araBas=async()=>{const q=$("eQ").value.trim();if(!q)return;const t=++eTur;e_.q=q;e_.son=null;e_.hata="";e_.is="ariyor";ekCiz();try{const l=await ARA[e_.tur](q);if(t!==eTur)return;e_.son=l;e_.is="";const n=yalin(q).split(" "),x=l[0];if(x&&!e_.hedef&&n.every(k=>yalin(x.ad+" "+(x.es||"")+" "+(x.ac||"")).split(" ").includes(k)))return ekle(x)}catch(er){if(t!==eTur)return;e_.son=[];e_.is="";e_.hata="Aranamadı. "+neden(er)}ekCiz()};
const urunEkle=async()=>{let ad=$("eQ").value.trim();if(ad===ad.toLocaleLowerCase("tr"))ad=ad.replace(/(^|\s)(\p{Ll})/gu,(m,a,b)=>a+b.toLocaleUpperCase("tr"));ad=ad&&duzgunAd(ad,null);if(!ad)return $("eQ").focus();const t=++eTur;e_.q=ad;e_.eski="";e_.is="ekliyor";e_.hata="";ekCiz();let r;try{const d={ad,tur:"ÜRÜN",durum:e_.durum};if(e_.kat)d.kat=e_.kat;r=await yeniSatir("u",{notalar:"",ozel:"",fiyat:0,fiyatT:"",kaynak:"",...d},{Name:kacis(ad)})}catch(er){if(t===eTur){e_.is="";e_.hata="Eklenemedi. "+neden(er);ekCiz()}else tos("Eklenemedi. "+neden(er));return}
  e_.r=r;v.tab="urun";ciz();const yazi=x=>{if(t===eTur){e_.yazi=x;ekCiz()}};yazi("Kaydedildi, bilgileri aranıyor…");if(e_.foto)try{await fotoKapak(r,e_.foto)}catch(x){tos("Fotoğraf Notion'a gitmedi. "+neden(x))}
  yazi("Kaydedildi. Fiyatı ve bilgileri sonra doldurulacak.");ciz()};
// product categories: the ones in use and the usual ones, at most KMAX so the list stays short
const STD=["Parfüm","Deodorant/ Roll-On","Şampuan","Duş Jeli","Saç Bakım Ürünü","Yüz Temizleme Jeli","Bakım Kremi","Diş Macunu"],KMAX=12;
const katlar=()=>{const k=[...new Set([...u.map(x=>x.kat),e_.kat].filter(Boolean))],l=[...k,...STD.filter(x=>!k.includes(x))].slice(0,Math.max(KMAX,k.length)),s=x=>STD.includes(x)?STD.indexOf(x):99;return l.sort((a,b)=>s(a)-s(b)||a.localeCompare(b,"tr"))};
const katSec=()=>{const l=katlar(),dolu=l.length>=KMAX,c=el("div",{cls:"sec kat"},...l.map(d=>press(el("button",{textContent:d,onclick:()=>{e_.kat=e_.kat===d?"":d;e_.yk=false;ekCiz()}}),e_.kat===d)));
  if(!dolu&&!e_.yk)c.append(el("button",{cls:"yk",textContent:"+ Yeni kategori",onclick:()=>{e_.yk=true;ekCiz();$("eK")?.focus()}}));
  if(dolu)return[c,el("p",{cls:"dur",textContent:"En fazla "+KMAX+" kategori olabilir."})];if(!e_.yk)return[c];
  const q=el("input",{id:"eK",type:"text",maxLength:24,placeholder:"Yeni kategorinin adı",autocomplete:"off",enterKeyHint:"done"});q.setAttribute("aria-label",q.placeholder);
  const tamam=()=>{const a=q.value.replace(/,/g," ").replace(/\s+/g," ").trim();if(!a)return q.focus();const k=x=>x.toLocaleLowerCase("tr");e_.kat=l.find(x=>k(x)===k(a))||a.charAt(0).toLocaleUpperCase("tr")+a.slice(1);e_.yk=false;ekCiz()};
  q.onkeydown=x=>{if(x.key==="Enter"){x.preventDefault();tamam()}};return[c,el("div",{cls:"yeniKat"},q,el("button",{cls:"dug g",textContent:"Tamam",id:"eKt",onclick:tamam}))]};
const ekCiz=()=>{const k=$("ek"),i=el("div"),r=e_.r&&bul(e_.r.id);i.append(el("div",{cls:"ustr"},el("h2",{textContent:e_.hedef?"Kapağını bul":r?"Eklendi":"Yeni ekle"}),el("button",{cls:"kap",ariaLabel:"Kapat",onclick:ekKapat},ic("x",22))));
  if(r?.tab==="u"){i.append(el("div",{cls:"yeni1"},kpk(r,ukon(r.kat)),el("div",{},el("strong",{textContent:r.ad}),el("p",{textContent:[r.kat,r.fiyat?para(r.fiyat):"",e_.yazi].filter(Boolean).join(". ")}),e_.eski&&r.ad!==e_.eski?el("button",{cls:"dug g",textContent:"Yazdığım isim kalsın",onclick:()=>{yaz(r,{ad:e_.eski});ekCiz()}}):"",el("button",{cls:"dug g",onclick:()=>fotoSec(async b=>{try{await fotoKapak(r,b)}catch(x){tos("Fotoğraf Notion'a kaydedilemedi. "+neden(x))}ekCiz()})},ic("image-plus",18),"Kapağı değiştir"))));
    for(const x of[r.notalar,r.ozel])if(x)i.append(el("div",{cls:"bil"},el("p",{innerText:x})));
    i.append(bas("Durumu"),el("div",{cls:"sec"},...UD.slice(0,3).map(d=>press(el("button",{textContent:d,onclick:()=>{if(r.durum!==d){yaz(r,durumYap(r,d));ekCiz()}}}),r.durum===d))),el("button",{cls:"dug",textContent:araniyor.has(r.id)?"Kapat, arama sürsün":"Tamam",onclick:ekKapat}),el("button",{cls:"sil",textContent:"Vazgeç, ekleme",disabled:araniyor.has(r.id),onclick:()=>{ekKapat();sil(r)}}))}
  else if(r){const kp=e_.kapak==="geliyor"?"Kapağı geliyor…":e_.kapak==="var"?"":"Kapağını bulamadım, fotoğraf ekleyebilirsin.",top=r.say.reduce((a,b)=>a+b,0);
    i.append(el("div",{cls:"yeni1"},kpk(r),el("div",{},el("strong",{textContent:r.ad}),el("p",{textContent:[r.yazar,top?`${r.say.length} sezon, ${top} bölüm`:"",kp].filter(Boolean).join(". ")}),el("button",{cls:"dug g",onclick:()=>fotoSec(async b=>{e_.kapak="var";try{await fotoKapak(r,b)}catch(x){tos("Fotoğraf Notion'a kaydedilemedi. "+neden(x))}ekCiz()})},ic("image-plus",18),"Kapağı değiştir"))),
     bas("Nereye ekleyeyim?"),el("div",{cls:"sec"},...(r.tur==="KİTAP"?[["İZLENECEK","Sırada"],["İZLENİYOR","Okuyorum"],["İZLENDİ","Okudum"]]:/FİLM|BELGESEL/.test(r.tur)?[["İZLENECEK","Sırada"],["İZLENDİ","İzledim"]]:[["İZLENECEK","Sırada"],["İZLENİYOR","İzliyorum"],["İZLENDİ","İzledim"]]).map(([d,t])=>press(el("button",{textContent:t,onclick:()=>{if(r.durum!==d){yaz(r,durumYap(r,d));ekCiz()}}}),r.durum===d))));
    if(/FİLM|BELGESEL/.test(r.tur))i.append(el("div",{cls:"sec"},...["FİLM","BELGESEL"].map((t,n)=>press(el("button",{textContent:["Film","Belgesel"][n],onclick:()=>{if(r.tur!==t){yaz(r,{tur:t});ekCiz()}}}),r.tur===t))));
    i.append(el("button",{cls:"dug",textContent:"Tamam",onclick:ekKapat}),e_.son?.length>1?el("button",{cls:"dug g",textContent:"Aradığım bu değil, diğerlerini göster",onclick:()=>{eTur++;sil(r,true);e_={tur:e_.tur,q:e_.q,son:e_.son,durum:e_.durum};ekCiz()}}):"",el("button",{cls:"sil",textContent:"Vazgeç, ekleme",onclick:()=>{ekKapat();sil(r)}}))}
  else{if(!e_.hedef)i.append(el("div",{cls:"sec"},...[["DİZİ","Dizi"],["FİLM","Film"],["KİTAP","Kitap"],["ÜRÜN","Ürün"]].map(([t,a])=>press(el("button",{textContent:a,onclick:()=>{e_={tur:t,q:$("eQ")?.value||"",durum:"Deneyebilirim"};eTur++;ekCiz();$("eQ")?.focus()}}),e_.tur===t))));
    const urun=e_.tur==="ÜRÜN",q=el("input",{id:"eQ",type:"text",value:e_.q,maxLength:150,enterKeyHint:urun?"done":"search",autocomplete:"off",placeholder:{"DİZİ":"Dizinin adı","FİLM":"Filmin adı","BELGESEL":"Belgeselin adı","KİTAP":"Kitabın adı","ÜRÜN":"Ürünün adı"}[e_.tur]});q.setAttribute("aria-label",q.placeholder);q.oninput=()=>e_.q=q.value;
    if(urun){i.append(q,el("button",{cls:"fot",onclick:()=>fotoSec(b=>{e_.foto=b;ekCiz()})},...(e_.foto?[el("img",{src:URL.createObjectURL(e_.foto),alt:"Seçtiğin fotoğraf"})]:[ic("camera",36),el("b",{textContent:"Fotoğraf ekle"}),"Boş bırakırsan yenile tuşu arar"])),bas("Durumu"),el("div",{cls:"sec"},...UD.slice(0,3).map(d=>press(el("button",{textContent:d,onclick:()=>{e_.durum=d;ekCiz()}}),e_.durum===d))),bas("Kategori"),...katSec(),el("button",{cls:"dug",textContent:e_.is==="ekliyor"?"Ekleniyor…":"Ekle",disabled:e_.is==="ekliyor",onclick:urunEkle}))}
    else{q.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();q.blur();araBas()}};i.append(el("div",{cls:"ara"},q,el("button",{cls:"dug",onclick:araBas},ic("search",20),"Bul")));
      if(e_.is==="ariyor")i.append(el("p",{cls:"dur",textContent:"İnternette aranıyor…"}));else if(e_.is==="ekliyor")i.append(el("p",{cls:"dur",textContent:"Ekleniyor…"}));
      else if(e_.is==="var")i.append(el("div",{cls:"bos"},el("strong",{textContent:e_.ayni.ad+" listende zaten var"}),"Yine de ikinci kez ekleyebilirsin.",el("div",{cls:"iki"},el("button",{cls:"dug",textContent:"Listemdekini aç",onclick:()=>{const id=e_.ayni.id;ekKapat();ac(id)}}),el("button",{cls:"dug g",textContent:"Yine de ekle",onclick:()=>ekle({...e_.x,yine:true})}))));
      else if(e_.son){i.append(e_.son.length?el("div",{cls:"son"},...e_.son.map(x=>el("button",{onclick:()=>ekle(x)},el("strong",{textContent:x.ad}),el("small",{textContent:x.ac})))):el("p",{cls:"dur",textContent:"Bu adla bir şey bulamadım."}));if(!e_.hedef)i.append(el("button",{cls:"dug g",textContent:`“${e_.q}” adıyla kendim ekleyeyim`,onclick:()=>ekle({ad:e_.q,elle:true})}))}
      else i.append(el("p",{cls:"dur",textContent:e_.tur==="DİZİ"?"Adını yaz, kapağı ve bölüm sayıları internetten gelsin.":"Adını yaz, kapağı internetten gelsin."}))}
    if(e_.hata)i.append(el("p",{cls:"dur kotu",textContent:e_.hata}))}
  k.replaceChildren(i);(tosE.hidden?document.body:k).append(tosE)};
const araAc=()=>{e_={};eTur++;const k=$("ek"),q=el("input",{id:"lQ",type:"text",placeholder:"Listende ara",autocomplete:"off"}),s=el("div");q.setAttribute("aria-label","Listende ara");q.oninput=()=>{const n=yalin(q.value);s.replaceChildren(...(n?[...w,...u].filter(r=>yalin(r.ad+" "+(r.yazar||"")+" "+(r.kat||"")).includes(n)).slice(0,30).map(r=>{const b=urunSatir(r);b.onclick=()=>{ekKapat();ac(r.id)};return b}):[]));if(n&&!s.children.length)s.append(el("p",{cls:"dur",textContent:"Listende böyle bir şey yok."}))};k.replaceChildren(el("div",{},el("div",{cls:"ustr"},el("h2",{textContent:"Listemde ara"}),el("button",{cls:"kap",ariaLabel:"Kapat",onclick:ekKapat},ic("x",22))),q,s));k.showModal();q.focus()};

// ---- start ----
$("bAra").append(ic("search",21));$("bEk").append(ic("plus",24));$("bAra").onclick=araAc;$("bEk").onclick=()=>ekAc();
$("menu").append(...TABS.map(([k,t,i])=>el("button",{onclick:()=>{v.tab=k;kapat();ciz();scrollTo(0,0)}},ic(i,22),t)),el("button",{cls:"yeni",onclick:()=>ekAc()},ic("plus",22),"Yeni ekle"));
genis.addEventListener("change",ciz);
let okuyor=false,sonOku=0;
const yenile=async()=>{if(okuyor)return;okuyor=true;hata="";if(!w.length&&!u.length)ciz();try{const[a,b]=await Promise.all([oku(W,satirW),oku(U,satirU)]);if(!Object.keys(soz).length||Date.now()-sonOku>0){w=a;u=b}hazir=true;sonOku=Date.now();if(!$("ek").open)ciz();ayna();kapaklar();for(const r of w)if(r.durum==="İZLENİYOR")await sayim(r)}catch(e){hata=neden(e);if(w.length)tos("Yenilenemedi, son hali gösteriliyor. "+hata,"Yeniden dene",yenile);else ciz()}okuyor=false};
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&Date.now()-sonOku>120000&&!$("ek").open&&!acik)yenile()});
const basla=async d=>{if(d?.v){Object.assign(v,d.v);acik=d.acik||null}ciz();
  const c=window.claude;if(c){[db,assets]=await Promise.all(["db","assets"].map(n=>sure(Promise.resolve(c.use(n)),8000).catch(()=>null)));
    if(db)try{const[k,a]=await sure(Promise.all([db.collection("kapak").get(),db.doc("ayna/satirlar").get()]),8000);for(const s of k.docs)kapak[s.id]={...s.data()};if(a.exists&&!hazir){const j=JSON.parse(a.data().j);w=j.w;u=j.u;ciz()}}catch{}}
  yenile()};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({v,acik}));hot?.ready?hot.ready(basla):basla(hot?.data);

// Yenile tuşu: Notion'dan yeniden okur; boş ürün varsa Claude'daki "Keyfim ürünlerini doldur" görevini başlatır
{const AN="keyfim-doldur",SON="keyfim-doldur-son",bos=()=>u.filter(r=>!r.fiyat&&!r.ozel&&!r.notalar);
const oku1=k=>{try{return localStorage.getItem(k)||""}catch{return""}},yaz1=(k,d)=>{try{d?localStorage.setItem(k,d):localStorage.removeItem(k)}catch{}};
const b=document.createElement("button");b.className="yuv";b.id="bYen";b.setAttribute("aria-label","Yenile");
b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/></svg>';
$("bAra").before(b);
const d=document.createElement("dialog");d.id="kAn";
d.innerHTML='<form method="dialog"><h2>Doldurma anahtarı</h2><p>Boş ürünleri buradan doldurtmak için anahtarı bir kere yapıştır. Yalnız bu cihazda durur.</p><input type="password" autocomplete="off" placeholder="sk-ant-oat01-…"><button value="tamam" class="ana">Kaydet ve doldur</button><button value="yok">Şimdi değil</button></form>';
document.body.append(d);
let bekle=0;
const izle=()=>{if(bekle)return;let n=0;bekle=setInterval(async()=>{await yenile();const kalan=bos().length;if(!kalan||++n>=14){clearInterval(bekle);bekle=0;tos(kalan?"Henüz dolmadı. Biraz sonra yenileye tekrar bas.":"Ürün bilgileri geldi.")}},45000)};
const baslat=async()=>{
  if(Date.now()-Number(oku1(SON))<600000){tos("Doldurma sürüyor, birkaç dakika bekle.");return izle()}
  let s=0;try{s=(await fetch("/api/doldur",{method:"POST",headers:{Authorization:"Bearer "+oku1(AN)}})).status}catch{}
  if(s===200){yaz1(SON,String(Date.now()));tos("Dolduruluyor. Birkaç dakika sürer, kendiliğinden yenilenecek.",null,null,8000);return izle()}
  if(s===401||s===403){yaz1(AN,"");return tos("Doldurma anahtarı geçmedi. Yenileye basıp yeniden yapıştır.")}
  tos(s===429?"Çok sık basıldı, biraz sonra dene.":"Doldurma başlatılamadı. Biraz sonra yeniden dene.")};
d.addEventListener("close",()=>{const i=d.querySelector("input"),a=i.value.trim();i.value="";if(d.returnValue!=="tamam")return;if(!/^sk-ant-oat01-[\w-]+$/.test(a))return tos("Bu bir doldurma anahtarı değil.");yaz1(AN,a);yaz1(SON,"");baslat()});
b.onclick=async()=>{if(b.disabled)return;b.disabled=true;b.classList.add("don");
  try{await yenile();if(hata)return;if(!bos().length)return tos("Güncellendi.");if(!oku1(AN)){d.returnValue="";return d.showModal()}await baslat()}finally{b.disabled=false;b.classList.remove("don")}};
}

}

if("serviceWorker"in navigator)navigator.serviceWorker.register("/keyfim/sw.js",{scope:"/keyfim/"}).catch(()=>{});
