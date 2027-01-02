/* ---------- Vorschauen fürs Handy: Kachel (400 px, Schlüssel = Name) und Vollbild (1600 px, Schlüssel = «g|Name») ---------- */
let zbTDb=null;
const zbThumbDb=()=>zbTDb||(zbTDb=new Promise((res,rej)=>{try{const q=indexedDB.open('zb-thumbs',1);q.onupgradeneeded=()=>q.result.createObjectStore('th');q.onsuccess=()=>{const d=q.result;d.onversionchange=()=>{d.close();zbTDb=null};d.onclose=()=>{zbTDb=null};res(d)};q.onerror=()=>rej(q.error)}catch(e){rej(e)}}).catch(e=>{zbTDb=null;throw e}));
window.zbThumbClose=()=>{if(zbTDb)zbTDb.then(d=>d.close()).catch(()=>{});zbTDb=null};
const thReq=q=>new Promise((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)});
async function thGet(k){const d=await zbThumbDb();return window.__zbLocal.picOpen(k,await thReq(d.transaction('th').objectStore('th').get(k)))}
async function thPut(k,v){const r=await window.__zbLocal.picSeal(k,v),d=await zbThumbDb();await new Promise((res,rej)=>{const tx=d.transaction('th','readwrite');tx.objectStore('th').put(r,k);tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)})}
/* Offene Einträge aus älteren Versionen verschlüsseln. Zwischendurch Gelöschtes bleibt gelöscht. */
window.zbThumbSweep=async()=>{
  const d=await zbThumbDb(),L=window.__zbLocal;
  for(const k of await thReq(d.transaction('th').objectStore('th').getAllKeys())){
    const r=await thReq(d.transaction('th').objectStore('th').get(k));if(!r||r.e)continue;
    const n=await L.picSeal(k,r);
    await new Promise((res,rej)=>{const tx=d.transaction('th','readwrite'),os=tx.objectStore('th'),q=os.get(k);q.onsuccess=()=>{if(q.result&&!q.result.e)os.put(n,k)};tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)});
  }
};
const zbTU=new Map(),zbTL=new Set(),zbBU=new Map(),zbBL=new Set();
let zbBigSet=null; /* Namen mit scharfer Vorschau, null = noch nicht gelesen */
zbThumbDb().then(d=>thReq(d.transaction('th').objectStore('th').getAllKeys())).then(K=>{const alt=zbBigSet;zbBigSet=new Set(K.filter(k=>String(k).startsWith('g|')).map(k=>k.slice(2)));if(alt)alt.forEach(x=>zbBigSet.add(x));if(window.__zbRerender)window.__zbRerender()}).catch(()=>{});
function zbThumbGet(name){
  if(zbTU.has(name))return zbTU.get(name);
  if(!zbTL.has(name)){zbTL.add(name);
    thGet(name).then(b=>{if(!zbTU.has(name))zbTU.set(name,b?URL.createObjectURL(b):null)}).catch(()=>{zbTU.set(name,null)}).then(()=>{if(window.__zbRerender)window.__zbRerender()});}
  return '';
}
/* Scharfe Vorschau: Adresse, '' = lädt, null = nicht da. Nur die letzten 5 bleiben im Arbeitsspeicher. */
function zbBigKeep(name,u){const o=zbBU.get(name);if(o)URL.revokeObjectURL(o);zbBU.delete(name);zbBU.set(name,u);
  while(zbBU.size>5){const k=zbBU.keys().next().value;URL.revokeObjectURL(zbBU.get(k));zbBU.delete(k)}}
function zbBigGet(name){
  if(zbBU.has(name)){const u=zbBU.get(name);zbBU.delete(name);zbBU.set(name,u);return u}
  if(!zbBigSet)return '';
  if(!zbBigSet.has(name))return null;
  if(!zbBL.has(name)){zbBL.add(name);
    thGet('g|'+name).then(b=>{if(b)zbBigKeep(name,URL.createObjectURL(b));else zbBigSet.delete(name)}).catch(()=>{zbBigSet.delete(name)}).then(()=>{zbBL.delete(name);
      const im=document.getElementById('lbimg'),r=lb&&runs.get(lb.id),u=zbBU.get(name);
      if(u&&im&&r&&picsOf(r)[lb.idx]===name)im.src=u;else if(lb)lbRender()});}
  return '';
}
async function zbThumbPut(name,thumb,big){
  try{
    if(thumb){await thPut(name,thumb);const o=zbTU.get(name);zbTU.set(name,URL.createObjectURL(thumb));zbTL.add(name);if(o)setTimeout(()=>URL.revokeObjectURL(o),2000)}
    if(big){await thPut('g|'+name,big);(zbBigSet=zbBigSet||new Set()).add(name);zbBigKeep(name,URL.createObjectURL(big))}
    try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}
    if(window.__zbRerender)window.__zbRerender();return true;
  }catch(e){flash('Die Vorschau liess sich hier nicht speichern. Ist der Speicher voll? Das Original ist nicht betroffen.');return false}
}
async function zbThumbDel(name){try{zbTU.delete(name);if(zbBigSet)zbBigSet.delete(name);const u=zbBU.get(name);if(u){URL.revokeObjectURL(u);zbBU.delete(name)}const os=(await zbThumbDb()).transaction('th','readwrite').objectStore('th');os.delete(name);os.delete('g|'+name);os.delete('p|'+name);os.delete('pm|'+name);os.delete('sich|'+name);pq=pq.filter(x=>x.name!==name);pqRender()}catch(e){}}
/* «Schärfer laden»: Originale vom Gerät wählen. Die App findet am Bildinhalt heraus, zu welcher kleinen Vorschau sie gehören. */
async function zbSig(blob){
  const b=await createImageBitmap(blob),c=document.createElement('canvas');c.width=c.height=24;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';
  x.drawImage(b,0,0,24,24);const r=b.width/b.height,D=x.getImageData(0,0,24,24).data,v=[];b.close();
  for(let i=0;i<D.length;i+=4)v.push(D[i],D[i+1],D[i+2]);
  const m=v.reduce((a,z)=>a+z,0)/v.length,n=Math.sqrt(v.reduce((a,z)=>a+(z-m)*(z-m),0))||1;return {r,v:v.map(z=>(z-m)/n)};
}
const zbSim=(a,b)=>Math.abs(a.r/b.r-1)>.03?0:a.v.reduce((t,z,i)=>t+z*b.v[i],0);
let scharfZiel=null,scharfBusy=false;
async function zbScharf(files){
  if(scharfBusy)return;scharfBusy=true;let ok=0,offen=0,kaputt=0;
  try{
    flash('Fotos werden verglichen …');
    const K=[];for(const n of new Set([...runs.values()].flatMap(picsOf))){if(zbBigSet&&zbBigSet.has(n))continue;try{const b=await thGet(n);if(b)K.push({n,s:await zbSig(b)})}catch(e){}}
    for(const f of files){
      let m;try{m=await window.__zbImg.klein(f)}catch(e){kaputt++;continue}
      const s=await zbSig(m.thumb),L=K.map(k=>({k,p:zbSim(s,k.s)})).sort((a,b)=>b.p-a.p);
      let z=L[0]&&L[0].p>.98&&(!L[1]||L[0].p-L[1].p>.004)?L[0].k.n:null;
      if(!z&&scharfZiel&&files.length===1&&confirm('Dieses Foto passt nicht eindeutig zur Vorschau. Trotzdem hier einsetzen?'))z=scharfZiel;
      if(!z){offen++;continue}
      if(await zbThumbPut(z,m.thumb,m.big)){ok++;const i=K.findIndex(k=>k.n===z);if(i>=0)K.splice(i,1)}else return;
    }
    flash((ok===1?'1 Foto ist jetzt scharf.':ok+' Fotos sind jetzt scharf.')+(offen?' '+offen+' ohne eindeutige Vorschau, nicht übernommen.':'')+(kaputt?' '+kaputt+' nicht lesbar (verschlüsselte Fotos aus OneDrive gehen hier nicht, nimm das Original aus der Galerie).':''));
  }finally{scharfBusy=false;scharfZiel=null}
}
(function(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.hidden=true;i.id='scharfpick';document.body.appendChild(i);
  i.addEventListener('change',()=>{const L=[...i.files];i.value='';if(L.length)zbScharf(L).catch(()=>flash('Schärfer laden hat nicht geklappt.'))});
  document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-scharf]');if(!b)return;
    const r=lb&&runs.get(lb.id);scharfZiel=b.dataset.scharf==='eins'&&r?picsOf(r)[lb.idx]:null;i.click()})})();
/* Fotos reisen als Vorschau in der Sicherung vom PC mit (Kachel 400 px, Vollbild 1600 px). Fertig Verschlüsseltes bleibt am PC unter «sich|Name» liegen,
   damit nicht jede Sicherung alle Fotos neu rechnet. Neuste zuerst: Kacheln immer, Vollbilder bis FOTO_MAX Bytes. */
const FOTO_MAX=60e6;
const thKeys=async()=>thReq((await zbThumbDb()).transaction('th').objectStore('th').getAllKeys());
window.zbFotosZu=async docs=>{
  const I=window.__zbImg,L=window.__zbLocal;if(!I||!I.ready()||!I.bildBlob)return null;
  const N=[...new Set(docs.filter(d=>d&&d.typ!=='meta').flatMap(picsOf))].sort((a,b)=>(picTs(b)||0)-(picTs(a)||0));if(!N.length)return null;
  const liste=[],teile=[];let fehlt=0,klein=0,sum=0,t0=0;
  try{const da=new Set(N.map(n=>'sich|'+n)),weg=(await thKeys()).filter(k=>String(k).startsWith('sich|')&&!da.has(k));
    if(weg.length){const os=(await zbThumbDb()).transaction('th','readwrite').objectStore('th');weg.forEach(k=>os.delete(k))}}catch(e){}
  for(let i=0;i<N.length;i++){
    const n=N[i];if(Date.now()-t0>1000){t0=Date.now();flash('Fotos werden eingepackt: '+(i+1)+' von '+N.length+' …')}
    let c=null;
    try{c=await thReq((await zbThumbDb()).transaction('th').objectStore('th').get('sich|'+n));if(c)await L.fotoAuf(c.k)}catch(e){c=null}
    if(!c){
      try{const m=await I.klein(await I.bildBlob(n));c={e:1,k:await L.fotoZu(m.thumb),g:await L.fotoZu(m.big),t:m.thumb.type}}catch(e){fehlt++;continue}
      try{const d=await zbThumbDb();await new Promise((res,rej)=>{const tx=d.transaction('th','readwrite');tx.objectStore('th').put(c,'sich|'+n);tx.oncomplete=res;tx.onerror=tx.onabort=()=>rej(tx.error)})}catch(e){}
    }
    const x={n,t:c.t,k:teile.push(L.b64(c.k))-1};sum+=c.k.length;
    if(sum+c.g.length<=FOTO_MAX){x.g=teile.push(L.b64(c.g))-1;sum+=c.g.length}else klein++;
    liste.push(x);
  }
  return {liste,teile,n:liste.length,fehlt,klein};
};
/* Am Natel: nur ergänzen, was hier fehlt. Eigene Vorschauen bleiben. */
window.zbFotosTake=async(liste,F,docs)=>{
  const I=window.__zbImg;if(!Array.isArray(liste)||(I&&I.ready()))return;
  const mein=new Set(docs.filter(d=>d&&d.typ!=='meta').flatMap(picsOf)),da=new Set(await thKeys()),typ=/^image\/(webp|jpeg)$/;
  const L=liste.filter(x=>x&&mein.has(x.n)&&typ.test(x.t)&&(!da.has(x.n)||(x.g!==undefined&&!da.has('g|'+x.n))));let n=0,kaputt=0,t0=0;
  for(let i=0;i<L.length;i++){
    const x=L[i];if(Date.now()-t0>1000){t0=Date.now();flash('Fotos werden geladen: '+(i+1)+' von '+L.length+' …')}
    const hol=async k=>typeof F.teile[k]==='string'?new Blob([await F.auf(F.teile[k])],{type:x.t}):null;
    let k=null,g=null;
    try{if(!da.has(x.n))k=await hol(x.k);if(x.g!==undefined&&!da.has('g|'+x.n))g=await hol(x.g)}catch(e){kaputt++;continue}
    if(!await zbThumbPut(x.n,k,g))return;
    n++;
  }
  if(n||kaputt)flash((n===1?'1 Foto':n+' Fotos')+' aus der Sicherung geladen.'+(kaputt?' '+kaputt+' nicht lesbar.':''));
};
/* Logos aus einer Sicherung übernehmen. Eine ältere Sicherung ersetzt keine neueren Logos. */
window.zbLogosTake=async d=>{
  const I=window.__zbImg;if(!d||!d.logos||typeof d.logos!=='object'||(I&&I.ready())||(d.t||0)<natelLogos.t)return;
  const L=d.voll===false?Object.assign({},natelLogos.logos):{};
  for(const k in d.logos)if(/^data:image\/(webp|png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/.test(d.logos[k]))L[k]=d.logos[k];
  natelLogos={t:d.t||0,logos:L};render(true);
  try{await thPut('_logos',natelLogos)}catch(e){}
};
const zbLogosLoad=()=>{if(window.__zbLocal.picReady())thGet('_logos').then(l=>{if(l&&l.logos&&l.t>natelLogos.t){natelLogos=l;if(loaded)render(true)}}).catch(()=>{})};
zbLogosLoad();window.addEventListener('zb-fotos-offen',zbLogosLoad);
window.zbPhone=()=>!window.__ZB_DESKTOP; /* nur das PC-Programm schreibt selbst in den Datenordner, dort wird verschlüsselt */
window.zbThumbGet=zbThumbGet;window.zbThumbDel=zbThumbDel;
/* Neue Fotos: sofort im Eintrag und verschlüsselt in der App. Das Original («p|Name») wartet hier, bis es in OneDrive abgelegt ist, auch nach einem Neustart. */
let pq=[],pqZu=false,pqBusy=false;
const pqKey=()=>{try{return localStorage.getItem('zb-fotokey')}catch(e){return null}};
const pqKann=()=>window.__zbLocal.gekoppelt()||!!pqKey();
/* Offen verlässt kein Foto die App: gekoppelt mit dem Hauptschlüssel, sonst mit dem öffentlichen Foto-Schlüssel vom PC (ältere Kopplung). */
async function pqFile(m){
  let blob;
  if(window.__zbLocal.gekoppelt())blob=new Blob([await window.__zbLocal.fotoZu(m.blob)],{type:m.blob.type});
  else{
    const k=pqKey();if(!k)throw new Error('nicht gekoppelt');
    const pub=await crypto.subtle.importKey('spki',Uint8Array.from(atob(k),c=>c.charCodeAt(0)),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
    const raw=crypto.getRandomValues(new Uint8Array(32)),iv=crypto.getRandomValues(new Uint8Array(12));
    const aes=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt']);
    const wrap=new Uint8Array(await crypto.subtle.encrypt({name:'RSA-OAEP'},pub,raw)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},aes,await m.blob.arrayBuffer());
    blob=new Blob([new TextEncoder().encode('ZBPUB1'),new Uint8Array([wrap.length>>8,wrap.length&255]),wrap,iv,ct],{type:m.blob.type});
  }
  return new File([blob],m.name,{type:m.blob.type||'image/jpeg'});
}
async function pqAdd(id,pi,m){
  try{await thPut('p|'+m.name,m.blob);await thPut('pm|'+m.name,{id,pi})}catch(e){flash('Das Foto hat keinen Platz mehr in der App. Es wurde nicht gespeichert.');throw e}
  await zbThumbPut(m.name,m.thumb,m.big);
  if(pi!==undefined)glasFotoSet(id,pi,m.name);else{const r=runs.get(id);if(r)save(id,{bilder:picsOf(r).concat(m.name),bild:''})}
  pq.push({id,pi,name:m.name,blob:m.blob});pqZu=false;
}
/* Dateien im Voraus verschlüsseln, damit «Teilen» gleich nach dem Tippen aufgeht */
async function pqPrep(){if(pqKann())for(const x of pq)if(!x.file)try{x.file=await pqFile(x)}catch(e){}pqRender()}
window.addEventListener('zb-gekoppelt',()=>{pq.forEach(x=>{x.file=null});pqPrep();render(true)});
window.addEventListener('zb-fotos-offen',async()=>{
  try{const K=await thReq((await zbThumbDb()).transaction('th').objectStore('th').getAllKeys());
    for(const k of K)if(String(k).startsWith('pm|')){const n=k.slice(3);if(pq.some(x=>x.name===n))continue;const [m,b]=[await thGet(k),await thGet('p|'+n)];if(m&&b)pq.push({id:m.id,pi:m.pi,name:n,blob:b})}
    if(pq.length){await pqPrep();render(true)}}catch(e){}
});
async function pqWeg(n){try{const os=(await zbThumbDb()).transaction('th','readwrite').objectStore('th');os.delete('p|'+n);os.delete('pm|'+n)}catch(e){}}
function pqRender(){
  let b=document.getElementById('pqbar');
  if(!pq.length||pqZu){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='pqbar';b.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:99999;background:var(--surface,#fff);color:var(--ink,#222);border:1px solid var(--line,#ccc);border-radius:14px;padding:12px;box-shadow:0 6px 24px rgba(0,0,0,.3);display:flex;gap:8px;align-items:center;flex-wrap:wrap';
    document.body.appendChild(b)}
  const n='<b>'+pq.length+' Foto'+(pq.length>1?'s':'')+' noch nicht am PC.</b> ', bereit=pq.every(x=>x.file);
  b.innerHTML='<div style="flex:1 1 100%;font-size:14px">'+n+(pqKann()?'Tippe auf «In OneDrive ablegen» und wähle den Ordner <i>dein Sync-Ordner › Zuchtbuch-Daten › Bilder</i>.':'Zuerst einmal koppeln: am PC «Jetzt sichern», hier «Sicherung laden». Bis dahin bleibt alles verschlüsselt in der App.')+'</div>'
    +(pqKann()?'<button class="btn primary" type="button" data-pq="go" style="min-height:46px"'+(bereit?'':' disabled')+'>'+(bereit?'In OneDrive ablegen':'Wird verschlüsselt …')+'</button>':'')+'<button class="btn" type="button" data-pq="later" style="min-height:46px">Später</button>';
}
document.addEventListener('click',ev=>{const k=ev.target.closest&&ev.target.closest('[data-pq]');if(!k)return;
  if(k.dataset.pq==='go')pqGo();else if(k.dataset.pq==='show'){pqZu=false;pqPrep()}else{pqZu=true;pqRender();render(true)}});
async function pqGo(){
  const L=pq.filter(x=>x.file),files=L.map(x=>x.file);if(!files.length||pqBusy)return;pqBusy=true;
  try{
    if(navigator.canShare&&navigator.canShare({files}))await navigator.share({files,title:'Zuchtbuch Fotos'});
    else files.forEach(f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove()});
  }catch(e){if(!e||e.name!=='AbortError')flash('Teilen hat nicht geklappt. Die Fotos bleiben bereit.');return}finally{pqBusy=false}
  for(const x of L)await pqWeg(x.name);
  pq=pq.filter(x=>!L.includes(x));pqRender();render(true);
  flash('Abgelegt. Am PC erscheint es, sobald OneDrive synchronisiert hat.');
}
document.addEventListener('change',ev=>{
  const t=ev.target;
  if(t.dataset&&t.dataset.super){zbSuper=t.checked;document.querySelectorAll('input[data-super]').forEach(i=>{i.checked=zbSuper});if(zbSuper)flash('Super-Foto an: das nächste Foto wird in voller Grösse gespeichert.');return}
  if((t.id==='glcam'||t.id==='glpick')&&duftId&&duftTab!=='sum'&&t.files&&t.files.length){
    const id=duftId,pi=duftTab,alle=[...t.files];t.value='';
    const r0=runs.get(id),frei=GLAS_FOTOS-glasFotoNames(r0,duftPlants(r0)[pi]).length,files=alle.slice(0,Math.max(0,frei)),zuviel=alle.length-files.length;
    if(!files.length){flash('Schon '+GLAS_FOTOS+' Bilder bei diesem Glas. Entferne zuerst eines.');return}
    (async()=>{
      if(window.zbPhone&&window.zbPhone()){for(const f of files)await pqAdd(id,pi,await window.__zbImg.make(id+'-glas'+pi,f));pqPrep()}
      else{for(const f of files)glasFotoSet(id,pi,await window.__zbImg.put(id+'-glas'+pi,f));flash(files.length>1?files.length+' Bilder gespeichert.':'Bild gespeichert.')}
      zbSuperOff();
      if(zuviel)flash('Pro Glas gehen '+GLAS_FOTOS+' Bilder. '+zuviel+(zuviel===1?' wurde':' wurden')+' nicht übernommen.');
    })().catch(()=>flash('Das Foto lässt sich nicht speichern. Ist der Ordner verbunden?'));
    return;
  }
  if((t.id==='piccam'||t.id==='picgal')&&sel&&t.files&&t.files.length){
    const id=sel,files=[...t.files];t.value='';
    (async()=>{
      for(const f of files)await pqAdd(id,undefined,await window.__zbImg.make(id,f));
      zbSuperOff();pqPrep();
    })().catch(()=>flash('Das Foto lässt sich nicht verarbeiten.'));
    return;
  }
  if(t.id==='picfile'&&sel&&t.files&&t.files.length){
    const id=sel,files=[...t.files];t.value='';
    flash(files.length>1?files.length+' Bilder werden gespeichert …':'Bild wird gespeichert …');
    (async()=>{
      const names=[];
      for(const f of files)names.push(await window.__zbImg.put(id,f));
      zbSuperOff();
      const r=runs.get(id);
      save(id,{bilder:picsOf(r).concat(names),bild:''});
      flash(names.length>1?names.length+' Bilder gespeichert.':'Bild gespeichert.');
    })().catch(()=>flash('Bild speichern hat nicht geklappt. Ist der Ordner verbunden?'));
    return;
  }
  if(t.dataset.df&&duftId){if(t.dataset.df==='run'){const r=runs.get(duftId);duftWrite(duftPlants(r).map(p=>Object.assign({},p)),{run:t.value})}else duftPatchPlant(duftTab,{[t.dataset.df]:t.value});return}
  if(t.id==='dk-ziel'&&duftId){zielSetzen(runs.get(duftId),t.value);return}
  if(t.dataset.dl&&duftId){const r=runs.get(duftId);duftWrite(duftPlants(r).map(p=>Object.assign({},p)),{['l'+t.dataset.dl]:t.value.trim()});return}
  if(t.dataset.f==='seed'&&sel){const r0=runs.get(sel);if(r0){const pt=seedPatch(t.value);[...runs.values()].filter(x=>x.sorte===r0.sorte&&x.genetik===r0.genetik&&!runs.has(x.mutter)&&!runs.has(x.vater)).forEach(x=>save(x.id,pt))}return}
  if(t.dataset.ab3){const w=t.closest('[data-abid]');if(!w)return;const id=w.dataset.abid,rec=abRec(id),g=abG(id);if(!rec||!g)return;
    const S=ab3Of(rec,g),[i0,k]=t.dataset.ab3.split('|'),i=+i0;let v=t.value;if(t.type==='number')v=v===''?null:+v;
    if(k==='wo'){const a0=i?plTs(S[i].ab):g.start;if(v>0&&a0!=null){if(S[i+1])S[i+1].ab=plIso(a0+Math.round(v*7)*DAYMS);else if(S[i].ph!=='bluete')S.push({ph:S[i].ph==='anz'?'wuchs':'bluete',z:'',ab:plIso(a0+Math.round(v*7)*DAYMS),n:null,sam:null})}}
    else S[i][k]=v;abSet(id,ab3Build(S));return}
  if(t.dataset.pgf&&plGrowSel){let v=t.type==='checkbox'?t.checked:t.value;if(t.type==='number')v=v===''?null:+v;plSave(plGrowSel,{[t.dataset.pgf]:v});renderPlan();return}
  if(t.dataset.sf&&sel){const [nr,k]=t.dataset.sf.split('|'),m=runs.get(sel);if(!m)return;let v=t.type==='checkbox'?t.checked:t.value;if(['pflanzen','anzWo','wochen','samenPfl','wuchsWo'].includes(k))v=v===''?null:+v;
    save(sel,{schnitte:(m.schnitte||[]).map(x=>x.nr===+nr?Object.assign({},x,{[k]:v}):x)});return}
  /* Keimung: fünf Zahlen hintereinander. Kurz warten, damit das nächste Feld den Fokus behält. */
  if(t.closest('#keim')&&t.dataset.f&&sel){const id=sel,k=t.dataset.f,v=t.value===''?null:Math.max(0,Math.round(+t.value));setTimeout(()=>save(id,{[k]:v}),0);return}
  if(t.dataset.f&&sel){let v=t.type==='checkbox'?t.checked:t.value;if(['wochen','anzWo','pflanzen','samenPfl','gesaet','nachU2','wuchsWo'].includes(t.dataset.f))v=v===''?null:+v;save(sel,{[t.dataset.f]:v})}
  if(t.dataset.a&&form){
    const k=t.dataset.a; form[k]=k==='gen'?+t.value:t.value;
    if(k==='gen'||k==='sorte'||k==='mutter'||k==='vater'||k==='fem'){renderLayer(true)}
  }
});
document.addEventListener('input',ev=>{const t=ev.target;if(t.dataset.a&&form&&t.tagName==='INPUT')form[t.dataset.a]=t.value;if(t.dataset.zsn&&zsF)zsF.name=t.value;if(t.dataset.renn&&zsRen)zsRen.name=t.value;if(t.dataset.renk&&zsRen)zsRen.kurz=t.value;if(t.id==='dk-such'){duftQ=t.value;const l=document.getElementById('dk-liste');if(l)l.innerHTML=aromaListe()}});
document.addEventListener('toggle',ev=>{const d=ev.target;if(!d||!d.matches)return;
  if(d.matches('details.key,details.ar-g')){if(d.open)openKeys.add(d.dataset.key);else openKeys.delete(d.dataset.key)}},true);
document.addEventListener('keydown',ev=>{if(lb){lbKey(ev);return}if(duftId){if(ev.key==='Escape')closeDuft();return}if(treeSorte){if(ev.key==='Escape')closeTree();return}if(plOpen){if(ev.key==='Escape'){if(plSel||plGrowSel){plSel=null;plPrev=null;plGrowSel=null;renderPlan()}else closePlan()}return}if(ev.key==='Escape'&&(sel||mode==='add'))closeLayer()});

