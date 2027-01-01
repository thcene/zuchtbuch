/* Lokale Version: ersetzt die Datenbank von claude.ai durch den Speicher dieses Browsers. */
(function(){
  const KEY='canna-bank-zuchtbuch-runs-v1';
  let store=null, cbs=[];
  try{const s=localStorage.getItem(KEY); if(s)store=JSON.parse(s)}catch(e){}
  let stickOnly=false;try{stickOnly=!!window.__ZB_DESKTOP&&localStorage.getItem('zb-stick-only')==='1'}catch(e){}
  if(!store||typeof store!=='object')store={};
  let lockCfg=null,locked=false,ckey=null,encBlob=null,offenRest=null; /* offenRest: Einschalten wurde unterbrochen, Daten liegen noch offen da */
  try{lockCfg=JSON.parse(localStorage.getItem('zb-lock')||'null')}catch(e){}
  if(lockCfg&&lockCfg.salt){locked=true;try{encBlob=localStorage.getItem(KEY)}catch(e){}if(encBlob&&!encBlob.startsWith('ZBE1:')){offenRest=store;encBlob=null}store={}}else lockCfg=null;
  let warned=false;
  /* Die Planung liegt als eigener Eintrag «_plan» (typ meta) im Speicher. So reist sie mit Sichern, Laden, Stick und Früheren Ständen mit.
     Ältere Versionen der App lassen Meta-Einträge beim Laden einfach weg. */
  const PLAN_ID='_plan';
  const keepDoc=d=>!!d&&(d.typ!=='meta'||d.id===PLAN_ID);
  function persist(){if(locked)return;if(lockCfg){if(ckey&&!stickOnly)persistEnc();try{if(window.__zbLocal&&window.__zbLocal.onPersist)window.__zbLocal.onPersist()}catch(e){}return}if(!stickOnly&&!window.__ZB_DESKTOP){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){if(!warned){warned=true;alert('Der Browser speichert nicht. Bitte regelmässig «Sichern» drücken.')}}}
    try{if(window.__zbLocal&&window.__zbLocal.onPersist)window.__zbLocal.onPersist()}catch(e){}}
  function snap(){return {docs:Object.keys(store).map(id=>({id,data:()=>JSON.parse(JSON.stringify(store[id]))}))}}
  function emit(){if(locked)return;cbs.forEach(f=>f(snap()))}
  /* Einmalige Anpassungen alter Einträge beim Laden. Ändert nur das Format, keine fremden Daten. */
  function migrate(st){
    let ch=false;
    /* Alte Planung (Zeitplan, Projekte, Väter, Fems, Regeln) wird nicht mehr verwendet: entfernen, die Plätze pro Schrank bleiben. */
    const pd=st._plan;
    if(pd&&pd.plan!==undefined){delete pd.plan;pd._mod=Date.now();ch=true}
    /* Samenbank aus zb-v89 gibt es nicht mehr */
    Object.keys(st).forEach(id=>{if(/^_samen-/.test(id)){delete st[id];ch=true}});
    /* Stretch-Feld in alten Einträgen ergänzen. Planung und andere Meta-Einträge haben keine Noten. */
    Object.keys(st).forEach(id=>{
      const d=st[id]; if(!d||d.typ==='meta')return;
      if(!d.ratings)d.ratings={};
      if(d.ratings.stretch===undefined){d.ratings.stretch=null;ch=true}
    });
    return ch;
  }
  if(migrate(store))persist();
  const idOf=p=>p.split('/')[1];
  const localDb={
    collection:()=>({onSnapshot:(f)=>{cbs.push(f);if(!locked)setTimeout(()=>f(snap()),0);return()=>{cbs=cbs.filter(x=>x!==f)}}}),
    doc:p=>({
      update:async patch=>{const d=store[idOf(p)];if(!d)return;for(const k in patch){if(k==='ratings')d.ratings=Object.assign({},d.ratings||{},patch.ratings);else d[k]=patch[k]}d._mod=Date.now();persist();emit()},
      set:async d=>{store[idOf(p)]=JSON.parse(JSON.stringify(d));store[idOf(p)]._mod=Date.now();if(tomb[idOf(p)]){delete tomb[idOf(p)];saveTomb()}persist();emit()},
      delete:async()=>{const id=idOf(p);if(!window.__zbBulk)snapNow('Vor dem Löschen von '+id);delete store[id];tomb[id]=Date.now();saveTomb();persist();emit()}})
  };
  window.claude={use:async n=>n==='db'?localDb:null};
  let tomb={};try{tomb=JSON.parse(localStorage.getItem('zb-tomb')||'{}')||{}}catch(e){tomb={}}
  const saveTomb=()=>{try{localStorage.setItem('zb-tomb',JSON.stringify(tomb))}catch(e){}};
  /* Öffentlicher Foto-Schlüssel: reist in Sicherungen vom PC aufs Natel. Damit kann man nur verschlüsseln, nicht öffnen. */
  const keyDoc=()=>window.__ZB_FOTOPUB?[{id:'_fotokey',sorte:'_',typ:'meta',pub:window.__ZB_FOTOPUB}]:[];
  const keyTake=all=>{const k=all.find(d=>d&&d.id==='_fotokey'&&d.typ==='meta'&&typeof d.pub==='string');
    if(!k||window.__ZB_DESKTOP)return;try{if(localStorage.getItem('zb-fotokey')===k.pub)return;localStorage.setItem('zb-fotokey',k.pub);}catch(e){}};
  /* Logos liegen am PC als Dateien im Ordner Logo. In die Sicherung kommen sie als Bild mit («_logos»), damit das Natel sie zeigen kann. */
  async function logoDoc(){
    const I=window.__zbImg;if(!I||!I.ready()||!I.logoBlob)return [];
    const L={};let voll=true;
    for(const d of Object.values(store))for(const k of ['logo','logoBig']){
      const v=d&&d.typ!=='meta'&&d[k],key=d&&d.sorte+'|'+k;if(!v||key in L)continue;
      if(!/^file:/.test(v)){L[key]=v;continue}
      try{const b=await I.logoBlob(v.slice(5));L[key]=await new Promise((res,rej)=>{const q=new FileReader();q.onload=()=>res(q.result);q.onerror=rej;q.readAsDataURL(b)})}catch(e){voll=false}
    }
    return [{id:'_logos',sorte:'_',typ:'meta',t:Date.now(),voll,logos:L}];
  }
  window.__zbLocal={
    onPersist:null,
    get stickOnly(){return stickOnly},
    lock(){stickOnly=true;try{localStorage.removeItem(KEY);localStorage.setItem('zb-stick-only','1')}catch(e){}},
    jsonText(){return JSON.stringify(Object.values(store).sort((a,b)=>(a.order||0)-(b.order||0)).concat(keyDoc()),null,1)},
    loadText(text){
      const j=JSON.parse(text);const arr=(Array.isArray(j)?j:Object.values(j)).filter(keepDoc);
      if(!arr.length||!arr.every(d=>d&&d.id&&d.sorte))throw new Error('format');
      const plan0=store[PLAN_ID];store={};arr.forEach(d=>store[d.id]=d);if(!store[PLAN_ID]&&plan0)store[PLAN_ID]=plan0;
      if(migrate(store))persist();
      if(lockCfg){if(ckey)persistEnc()}else if(!stickOnly&&!window.__ZB_DESKTOP){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(e){}}
      emit();
    },
    /* Fotos vom Natel zuordnen. «_mod» bleibt, damit beim Zusammenführen kein neuerer Eintrag vom Natel verliert. */
    addPics(names){
      if(locked)return 0;
      const key=id=>id.replace(/[^A-Za-z0-9_.\-]/g,'_'),by={},used=new Set();let n=0;
      Object.values(store).forEach(d=>{if(!d||d.typ==='meta')return;(by[key(d.id)]=by[key(d.id)]||[]).push(d);(d.altIds||[]).forEach(a=>{if(!store[a])(by[key(a)]=by[key(a)]||[]).push(d)});
        (Array.isArray(d.bilder)?d.bilder:[]).concat(d.bild||[],d.bilderWeg||[]).forEach(x=>used.add(x))});
      names.slice().sort().forEach(x=>{const m=/^(.+)-[0-9a-z]{9,11}\.(webp|jpe?g|png)$/i.exec(x);if(!m||used.has(x))return;
        let L=by[m[1]],gi=-1;const g=!L&&/^(.+)-glas(\d+)$/.exec(m[1]);if(g){L=by[g[1]];gi=+g[2]}
        if(!L||L.length!==1)return;const d=L[0],gp=gi>=0&&d.duft&&Array.isArray(d.duft.pflanzen)&&d.duft.pflanzen[gi];
        if(gp){const a=(Array.isArray(gp.glasFotos)?gp.glasFotos:[gp.glasFoto]).filter(y=>y&&(d.bilder||[]).includes(y));if(a.length<3){a.push(x);gp.glasFotos=a;gp.glasFoto=a[0]}}
        d.bilder=(Array.isArray(d.bilder)?d.bilder:(d.bild?[d.bild]:[])).concat([x]);d.bild='';n++});
      if(n){persist();emit()}
      return n;
    },
    /* Umbenennen: Pflanze, Batch, Linie oder Sorte. L = [{alt,neu,name}], feld = Änderung an jedem dieser Einträge.
       Verweise (Eltern, Batch) und der automatische Genetik-Text ziehen mit. Alte IDs bleiben in «altIds», damit Fotos unter dem alten Namen noch ankommen. */
    rename(L,feld,titel){
      if(locked||!L.length||L.some(x=>!store[x.alt]||!x.neu))return false;
      const weg=new Map(L.filter(x=>x.alt!==x.neu).map(x=>[x.alt,x.neu])),ziel=[...weg.values()];
      if(new Set(ziel).size!==ziel.length||ziel.some(n=>store[n]&&!weg.has(n)))return false;
      this.snapNow(titel);
      const t=Date.now(),alle=Object.values(store).filter(x=>x&&x.typ!=='meta');
      const pn=id=>{const p=store[id];return p?[p.sorte,'F'+p.gen,p.pheno].filter(Boolean).join(' '):''},gen=x=>pn(x.mutter)+' x '+pn(x.vater);
      const auto=alle.filter(x=>store[x.mutter]&&store[x.vater]&&x.genetik===gen(x));
      L.forEach(x=>{const d=store[x.alt];if(x.name!=null)d.pheno=x.name;if(feld)feld(d);d._mod=t});
      auto.forEach(x=>{const g=gen(x);if(g!==x.genetik){x.genetik=g;x._mod=t}});
      if(weg.size){
        alle.forEach(x=>{let ch=false;
          ['mutter','vater','ausBatch'].forEach(k=>{if(weg.has(x[k])){x[k]=weg.get(x[k]);ch=true}});
          ['muetter2','vaeter2'].forEach(k=>{if(Array.isArray(x[k])&&x[k].some(y=>weg.has(y))){x[k]=x[k].map(y=>weg.get(y)||y);ch=true}});
          if(ch)x._mod=t});
        const um=[...weg].map(([a,n])=>[a,n,store[a]]);um.forEach(([a])=>{delete store[a];tomb[a]=t});
        um.forEach(([a,n,d])=>{d.altIds=[...new Set((d.altIds||[]).concat(a))].filter(y=>y!==n);d.id=n;store[n]=d;delete tomb[n]});saveTomb()}
      persist();emit();return true;
    },
    async exportJson(){
      if(this.sichert)return;this.sichert=true;
      try{
        const x=await logoDoc().catch(()=>[]);let f=null;
        try{f=window.zbFotosZu?await window.zbFotosZu(Object.values(store)):null}catch(e){}
        await this.exportFile(f?x.concat({id:'_fotos',sorte:'_',typ:'meta',liste:f.liste}):x,f);
      }finally{this.sichert=false}
    },
    async exportFile(extra,fotos){
      const say=t=>{try{window.zbFlash(t)}catch(e){}};
      const arr=Object.values(store).sort((a,b)=>(a.order||0)-(b.order||0));
      if(Object.keys(tomb).length)arr.push({id:'_geloescht',sorte:'_',typ:'meta',tomb});
      arr.push(...keyDoc(),...extra);
      let txt;try{txt=await kisteZu(JSON.stringify(arr),fotos&&fotos.teile)}catch(e){say('Nicht gesichert: '+((e&&e.message)||'Verschlüsseln hat nicht geklappt')+'.');return}
      const blob=new Blob([txt],{type:'application/json'});
      const d=new Date(),p2=n=>String(n).padStart(2,'0'),wo=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)?'Natel':window.__ZB_DESKTOP?'PC':'PC-Browser',fname='zuchtbuch-sicherung_'+wo+'_'+d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate())+'_'+p2(d.getHours())+'-'+p2(d.getMinutes())+'.json';
      try{localStorage.setItem('zb-last-backup',String(Date.now()))}catch(e){}
      const dl=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},60000);say('Sicherung geladen: '+fname+(fotos?', mit '+fotos.n+' Foto'+(fotos.n===1?'':'s')+(fotos.fehlt?' ('+fotos.fehlt+' nicht lesbar)':'')+(fotos.klein?' ('+fotos.klein+' ältere nur klein)':''):'')+'. Sie liegt im Ordner «Downloads» deines Geräts (Dateien-App).')};
      if(window.zbPhone&&window.zbPhone()&&navigator.share){
        let file=null;
        for(const t of ['application/json','text/plain']){try{const f=new File([txt],fname,{type:t});if(!navigator.canShare||navigator.canShare({files:[f]})){file=f;break}}catch(e){}}
        if(file){say('Wähle im Fenster, wohin die Sicherung soll (zum Beispiel OneDrive oder Dateien).');
          navigator.share({files:[file],title:'Zuchtbuch Sicherung'}).then(()=>say('Sicherung weitergegeben: '+fname)).catch(e=>{if(e&&e.name==='AbortError'){say('Sichern abgebrochen.');return}dl()});
          return}
      }
      dl();
    },
    importJson(file){
      let fotoIdx=null;
      file.arrayBuffer().then(b=>kisteAuf(new Uint8Array(b))).then(k=>{if(!k)return;try{
        const j=JSON.parse(k.text);const all=Array.isArray(j)?j:Object.values(j);
        const meta=all.find(d=>d&&d.typ==='meta'&&d.tomb);const arr0=all.filter(keepDoc);
        if(!arr0.length||!arr0.every(d=>d&&d.id&&d.sorte))throw new Error('format');
        fotoIdx=all.find(d=>d&&d.id==='_fotos'&&d.typ==='meta');
        keyTake(all);if(window.zbLogosTake)window.zbLogosTake(all.find(d=>d&&d.id==='_logos'&&d.typ==='meta'));
        const ftomb=(meta&&meta.tomb)||{};
        const strip=o=>{const c=Object.assign({},o);delete c._mod;return JSON.stringify(c)};
        const have=Object.keys(store).length;
        const arr=arr0.filter(d=>!(tomb[d.id]&&(d._mod||0)<=tomb[d.id]));const nGone=arr0.length-arr.length;
        if(!have){store={};arr.forEach(d=>store[d.id]=d);Object.keys(ftomb).forEach(id=>{tomb[id]=Math.max(tomb[id]||0,ftomb[id])});saveTomb();migrate(store);persist();emit();alert(arr.length+' Einträge geladen.');return}
        const delIds=Object.keys(ftomb).filter(id=>store[id]&&(store[id]._mod||0)<ftomb[id]);
        const plan={};let nNew=0,nFile=0,nCur=0,nSame=0;const unclear=[];
        arr.forEach(d=>{const c=store[d.id];
          if(!c){nNew++;plan[d.id]=d;return}
          if(strip(c)===strip(d)){nSame++;return}
          const a=c._mod||0,b=d._mod||0;
          if(b>a){nFile++;plan[d.id]=d}else if(a>b){nCur++}else unclear.push(d.id)});
        const onlyHere=Object.keys(store).filter(id=>!arr0.some(d=>d.id===id)&&!delIds.includes(id)).length;
        const msg='Sicherung zusammenführen?\n\nDatei: '+(file.name||'?')+' ('+arr.length+' Einträge)\nIn der App jetzt: '+have+' Einträge\n\n'
          +'• neu aus der Datei: '+nNew+'\n• Datei ist neuer (wird übernommen): '+nFile+'\n• App ist neuer (bleibt, wird nicht überschrieben): '+nCur+'\n• nur in der App (bleiben): '+onlyHere+'\n• gleich: '+nSame+'\n• dort gelöscht, wird hier auch gelöscht: '+delIds.length+'\n• hier gelöscht, Datei-Eintrag wird ignoriert: '+nGone+'\n• unklar, wer neuer ist: '+unclear.length
          +'\n\nNichts wird gelöscht. OK = zusammenführen, Abbrechen = nichts ändern.';
        if(!confirm(msg))return;
        let takeFile=false;
        if(unclear.length)takeFile=confirm('Bei '+unclear.length+' Einträgen ist nicht erkennbar, welche Version neuer ist:\n'+unclear.slice(0,12).join(', ')+(unclear.length>12?' …':'')+'\n\nOK = Version aus der Datei nehmen\nAbbrechen = Version in der App behalten');
        if(takeFile)unclear.forEach(id=>{plan[id]=arr.find(d=>d.id===id)});
        snapNow('Vor dem Zusammenführen');Object.assign(store,plan);delIds.forEach(id=>{delete store[id]});Object.keys(ftomb).forEach(id=>{tomb[id]=Math.max(tomb[id]||0,ftomb[id])});saveTomb();migrate(store);persist();emit();
        alert('Fertig. Übernommen: '+Object.keys(plan).length+' Einträge, gelöscht: '+delIds.length+'.')}
        catch(e){fotoIdx=null;alert('Diese Datei ist keine Zuchtbuch-Sicherung.')}
        /* Vorschauen auch dann nachtragen, wenn an den Einträgen nichts geändert wurde. Nur für Fotos, die hier in einem Eintrag stehen. */
        finally{if(fotoIdx&&k.fotos&&window.zbFotosTake)window.zbFotosTake(fotoIdx.liste,k.fotos,Object.values(store)).catch(()=>{try{window.zbFlash('Die Fotos aus der Sicherung liessen sich nicht übernehmen.')}catch(e){}})}
        if(k.offen)alert('Diese Sicherung war noch eine offene Datei aus einer älteren Version. Lösche sie, sobald alles stimmt, und sichere neu.');
      }).catch(e=>alert((e&&e.message)||'Diese Datei lässt sich nicht öffnen.'));
    }
  };
  /* ---------- Frühere Stände (automatische Sicherheitskopien, nur in diesem Gerät) ---------- */
  function snapDb(){return new Promise((res,rej)=>{try{const q=indexedDB.open('zb-snaps',1);q.onupgradeneeded=()=>q.result.createObjectStore('s',{keyPath:'t'});q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error)}catch(e){rej(e)}})}
  function snapNow(why){
    if(locked)return;
    let text;try{text=window.__zbLocal.jsonText()}catch(e){return}
    const n=Object.keys(store).length;if(!n)return;const t=Date.now();
    encText(text).then(tx=>snapDb().then(db=>{
      const q=db.transaction('s','readwrite'),os=q.objectStore('s');
      os.put({t,why:why||'',n,text:tx});
      const all=os.getAll();all.onsuccess=()=>{const rows=all.result.sort((a,b)=>b.t-a.t);rows.slice(8).forEach(r=>os.delete(r.t))};
    })).catch(()=>{});
  }
  function snapList(){return snapDb().then(db=>new Promise(res=>{const r=db.transaction('s').objectStore('s').getAll();r.onsuccess=()=>res(r.result.sort((a,b)=>b.t-a.t));r.onerror=()=>res([])})).catch(()=>[])}
  window.__zbLocal.snapNow=snapNow;window.__zbLocal.snapList=snapList;
  window.__zbLocal.restoreSnap=function(t){return snapList().then(async rows=>{const r=rows.find(x=>x.t===t);if(!r)return false;snapNow('Vor dem Wiederherstellen');
    const arr=JSON.parse(await decText(r.text));store={};arr.forEach(d=>store[d.id]=d);Object.keys(store).forEach(id=>{if(tomb[id]){delete tomb[id]}});saveTomb();migrate(store);persist();emit();return true})};
  function startSnap(){snapList().then(rows=>{if(!rows.length||Date.now()-rows[0].t>3600e3)snapNow('Beim Start')})}
  if(window.__ZB_DATAENC&&window.__zbSeal)setTimeout(()=>reencSnaps(async t=>/^(ZBM1|ZBE1):/.test(t)?t:encText(t)),1500);
  setTimeout(()=>{if(!locked)startSnap()},2500);

  /* ---------- Passwortschutz ---------- */
  const b64=u=>{const L=[];for(let i=0;i<u.length;i+=24576)L.push(btoa(String.fromCharCode.apply(null,u.subarray(i,i+24576))));return L.join('')}; /* Stücke durch 3 teilbar, sonst stünde «=» mittendrin */
  const unb64=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
  const IT=300000;
  async function derive(pw,saltB64,it){const km=await crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:unb64(saltB64),iterations:it,hash:'SHA-256'},km,{name:'AES-GCM',length:256},true,['encrypt','decrypt'])} /* auslesbar, damit der Finger ihn verpacken kann (fpSetup) */
  async function encT(key,text){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(text)));return 'ZBE1:'+b64(iv)+':'+b64(ct)}
  async function decT(key,blob){const p=blob.split(':');const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(p[1])},key,unb64(p[2]));return new TextDecoder().decode(pt)}
  let wq=Promise.resolve();
  function persistEnc(){const text=JSON.stringify(store),k=ckey;wq=wq.then(async()=>{localStorage.setItem(KEY,await encT(k,text))}).catch(()=>{})}
  async function encText(text){if(window.__ZB_DATAENC&&window.__zbSeal)return 'ZBM1:'+window.__zbSeal(text);return(lockCfg&&ckey)?encT(ckey,text):text}
  async function decText(text){if(typeof text==='string'&&text.startsWith('ZBM1:'))return window.__zbUnseal(text.slice(5));return(typeof text==='string'&&text.startsWith('ZBE1:')&&ckey)?decT(ckey,text):text}
  async function reencSnaps(fn){try{const db=await snapDb();const rows=await new Promise(res=>{const r=db.transaction('s').objectStore('s').getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>res([])});
    for(const r of rows){try{r.text=await fn(r.text)}catch(e){continue}await new Promise(res=>{const tx=db.transaction('s','readwrite');tx.objectStore('s').put(r);tx.oncomplete=res;tx.onerror=res})}}catch(e){}}
  /* Foto-Vorschauen und Logos auf diesem Gerät: eigener Zufallsschlüssel, mit dem Passwort-Schlüssel verpackt (lockCfg.fk).
     So muss beim Passwortwechsel kein Foto neu verschlüsselt werden. Eintrag: {e:1,t:Typ,iv,ct}, der Name ist mitgesichert. */
  let fk=null,mk=null; /* mk = gemeinsamer Hauptschlüssel von PC und Natel (32 Bytes) */
  const fkImp=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
  async function fkLoad(){
    if(!lockCfg.fk||!lockCfg.mk){const w=lockCfg.fk||await encT(ckey,b64(crypto.getRandomValues(new Uint8Array(32)))),m=await encT(ckey,b64(crypto.getRandomValues(new Uint8Array(32))));
      let c=null;try{c=JSON.parse(localStorage.getItem('zb-lock')||'null')}catch(e){}
      if(c&&c.salt===lockCfg.salt&&c.fk&&c.mk)lockCfg=c;else{lockCfg.fk=w;lockCfg.mk=m;localStorage.setItem('zb-lock',JSON.stringify(lockCfg))}}
    fk=await fkImp(unb64(await decT(ckey,lockCfg.fk)));mk=unb64(await decT(ckey,lockCfg.mk));
    await dgLaden();
  }
  async function picSeal(name,v){
    if(!fk)throw new Error('gesperrt');
    const blob=v instanceof Blob,iv=crypto.getRandomValues(new Uint8Array(12));
    const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(name)},fk,blob?await v.arrayBuffer():new TextEncoder().encode(JSON.stringify(v)));
    return {e:1,t:blob?(v.type||'image/jpeg'):'json',iv,ct};
  }
  async function picOpen(name,r){
    if(!r||!r.e)return r;
    if(!fk)throw new Error('gesperrt');
    const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv,additionalData:new TextEncoder().encode(name)},fk,r.ct);
    return r.t==='json'?JSON.parse(new TextDecoder().decode(pt)):new Blob([pt],{type:r.t});
  }
  window.__zbLocal.picSeal=picSeal;window.__zbLocal.picOpen=picOpen;
  window.__zbLocal.picReady=()=>!!fk;
  const picSweep=async()=>{if(fk&&window.zbThumbSweep)await window.zbThumbSweep()};
  /* Düngerpläne: auf dem Gerät mit fk verschlüsselt. Der Düngerplan läuft im Zuchtbuch als Fenster und holt sie sich hier. */
  const DGK='zb-duenger-v1';let dgText=null,dgQ=Promise.resolve();
  async function dgLaden(){let t=null;try{t=localStorage.getItem(DGK)}catch(e){}if(!t)return;
    if(t.startsWith('ZBE1:')){try{dgText=await decT(fk,t)}catch(e){dgText=null}}else{dgText=t;await dgPut(t)}}
  const dgPut=t=>{dgText=t;const k=fk;return dgQ=dgQ.then(async()=>{localStorage.setItem(DGK,await encT(k,t))}).catch(()=>{})};
  /* Hauptschlüssel-Format wie am PC (vault.js): ZBENC1 | iv 12 | tag 16 | Daten */
  const mkRaw=()=>{const k=window.__ZB_DESKTOP?(window.__zbKeyRaw&&window.__zbKeyRaw()):mk;if(!k)throw new Error('gesperrt');return k};
  const ENC=new TextEncoder(),DEC=new TextDecoder(),MAG='ZBENC1',istEnc=u=>u.length>=34&&DEC.decode(u.subarray(0,6))===MAG;
  async function mkZu(u,key){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},await fkImp(key||mkRaw()),u)),n=c.length-16,o=new Uint8Array(34+n);
    o.set(ENC.encode(MAG));o.set(iv,6);o.set(c.subarray(n),18);o.set(c.subarray(0,n),34);return o}
  async function mkAuf(u,key){const n=u.length-34,c=new Uint8Array(n+16);c.set(u.subarray(34));c.set(u.subarray(18,34),n);
    return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:u.slice(6,18)},await fkImp(key||mkRaw()),c))}
  /* Sicherungsdatei: Inhalt mit dem Hauptschlüssel verschlüsselt, der Hauptschlüssel selbst mit dem Passwort (PBKDF2).
     Kennt ein Gerät den Hauptschlüssel schon, geht die Datei ohne Passwort auf. */
  async function kisteZu(text,fotos){
    let w,pc;
    if(window.__ZB_DESKTOP){w=await window.__zbWeb();pc=true;if(!w)throw new Error('dafür braucht es einmal das Passwort')}
    else{if(!lockCfg||!mk)throw new Error('gesperrt');w={salt:lockCfg.salt,it:lockCfg.it,mk:lockCfg.mk};pc=!!lockCfg.pc}
    return JSON.stringify({zuchtbuch:'verschluesselt',v:1,von:window.__ZB_DESKTOP?'PC':'Natel',pc,salt:w.salt,it:w.it,mk:w.mk,daten:b64(await mkZu(ENC.encode(text))),...(fotos&&fotos.length?{fotos}:{})}); /* fotos: jedes Bild einzeln verschlüsselt, Namen stehen nur in «daten» */
  }
  async function kisteAuf(u){
    if(istEnc(u)){try{return {text:DEC.decode(await mkAuf(u))}}catch(e){throw new Error('Diese Datei gehört zu einem anderen Schlüssel. Lade zuerst eine neue Sicherung vom PC.')}}
    const text=DEC.decode(u);let j;try{j=JSON.parse(text)}catch(e){throw new Error('Diese Datei ist keine Zuchtbuch-Sicherung.')}
    if(!j||j.zuchtbuch!=='verschluesselt')return {text,offen:true};
    const dat=unb64(j.daten);let raw=null,t=null;
    try{t=await mkAuf(dat)}catch(e){}
    if(!t){
      let f='';
      for(;;){
        const pw=await pwFrage('Sicherung öffnen','Diese Datei ist verschlüsselt. Gib das Passwort ein, das '+(j.von==='PC'?'am PC':'am Natel')+' gilt'+(j.von==='PC'&&!window.__ZB_DESKTOP?'. Danach sind die Geräte gekoppelt, und du brauchst es hier nicht mehr':'')+'.',f);
        if(pw==null)return null;
        try{raw=unb64(await decT(await derive(pw,j.salt,j.it),j.mk));break}catch(e){f='Das Passwort stimmt nicht.'}
      }
      try{t=await mkAuf(dat,raw)}catch(e){throw new Error('Diese Datei ist beschädigt.')}
    }
    if(!window.__ZB_DESKTOP&&j.pc&&(raw||!lockCfg.pc)){
      if(raw){lockCfg.mk=await encT(ckey,b64(raw));mk=raw}
      lockCfg.pc=1;localStorage.setItem('zb-lock',JSON.stringify(lockCfg));
      try{window.dispatchEvent(new Event('zb-gekoppelt'))}catch(e){}
    }
    return {text:DEC.decode(t),fotos:Array.isArray(j.fotos)?{teile:j.fotos,auf:x=>mkAuf(unb64(x),raw||undefined)}:null};
  }
  function pwFrage(titel,text,fehler){return new Promise(res=>{
    const o=document.createElement('div');o.id='zbfrage';o.style.cssText='position:fixed;inset:0;z-index:100001;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:20px';
    o.innerHTML='<form style="background:var(--surface,#fff);color:var(--ink,#222);width:min(400px,100%);border-radius:14px;padding:18px;display:flex;flex-direction:column;gap:12px"><b style="font-size:18px"></b><div class="hint"></div><input type="password" autocomplete="current-password" placeholder="Passwort" aria-label="Passwort" style="min-height:48px;font-size:16px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#ccc);background:var(--surface2,#f6f6f6);color:inherit"><div data-err role="alert" style="color:#b3261e;min-height:18px;font-size:14px"></div><div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn" data-no style="min-height:46px">Abbrechen</button><button type="submit" class="btn primary" style="min-height:46px">Öffnen</button></div></form>';
    o.querySelector('b').textContent=titel;o.querySelector('.hint').textContent=text;o.querySelector('[data-err]').textContent=fehler||'';
    const i=o.querySelector('input'),end=v=>{o.remove();res(v)};
    o.querySelector('form').onsubmit=ev=>{ev.preventDefault();if(i.value)end(i.value)};o.querySelector('[data-no]').onclick=()=>end(null);
    document.body.appendChild(o);setTimeout(()=>i.focus(),50)})}
  Object.assign(window.__zbLocal,{fotoZu:async b=>mkZu(new Uint8Array(await b.arrayBuffer())),gekoppelt:()=>!!(lockCfg&&lockCfg.pc),kisteZu,b64,fotoAuf:u=>mkAuf(u),
    /* für den Düngerplan */
    dg:{get:()=>dgText,put:dgPut,runs:()=>JSON.parse(JSON.stringify(store)),zu:async t=>'ZBM1:'+b64(await mkZu(ENC.encode(t))),auf:async t=>t.startsWith('ZBM1:')?DEC.decode(await mkAuf(unb64(t.slice(5)))):t}});
  const picStart=()=>{try{window.dispatchEvent(new Event('zb-fotos-offen'))}catch(e){}picSweep().catch(()=>{})};
  /* ---------- Finger ----------
     Der Fingersensor gibt über WebAuthn (Erweiterung «prf») ein Geheimnis heraus, das nur mit Finger oder Bildschirmsperre kommt.
     Damit ist der Passwort-Schlüssel verpackt (lockCfg.fp). Ohne prf wird nichts eingerichtet: ein blosses «Finger ok» wäre kein Schutz. */
  const fpDa=async()=>{try{return !!(window.isSecureContext&&!window.__ZB_DESKTOP&&window.PublicKeyCredential&&navigator.credentials&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())}catch(e){return false}};
  async function fpKey(id,salt){
    const c=await navigator.credentials.get({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),allowCredentials:[{type:'public-key',id:unb64(id)}],userVerification:'required',timeout:60000,extensions:{prf:{eval:{first:unb64(salt)}}}}});
    const x=c.getClientExtensionResults().prf;if(!x||!x.results||!x.results.first)throw new Error('prf');
    return crypto.subtle.importKey('raw',x.results.first,'AES-GCM',false,['encrypt','decrypt']);
  }
  const cfgSave=()=>localStorage.setItem('zb-lock',JSON.stringify(lockCfg));
  /* 'ok' | 'nein' (abgebrochen) | 'geht-nicht' (Gerät kann es nicht sicher) */
  async function fpSetup(){
    if(!lockCfg||!ckey)return 'nein';if(!await fpDa())return 'geht-nicht';
    const cfg=lockCfg,key=ckey;
    const merk=async(id,salt,k)=>{const w=await encT(k,b64(new Uint8Array(await crypto.subtle.exportKey('raw',key))));if(lockCfg!==cfg||ckey!==key)return 'nein';
      lockCfg.fp={id,salt,w};cfgSave();try{localStorage.setItem('zb-finger-id',id)}catch(e){}return 'ok'};
    /* War der Finger schon einmal eingerichtet: denselben Schlüssel weiterbenutzen, statt im Natel einen zweiten anzulegen */
    let alt=null;try{alt=localStorage.getItem('zb-finger-id')}catch(e){}
    if(alt){const salt=b64(crypto.getRandomValues(new Uint8Array(32)));try{return await merk(alt,salt,await fpKey(alt,salt))}catch(e){try{localStorage.removeItem('zb-finger-id')}catch(x){}return 'nein'}}
    try{
      const c=await navigator.credentials.create({publicKey:{challenge:crypto.getRandomValues(new Uint8Array(32)),rp:{name:'Canna-bank Zuchtbuch'},
        user:{id:new TextEncoder().encode('zuchtbuch-oeffnen'),name:'Zuchtbuch öffnen',displayName:'Zuchtbuch öffnen'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],
        authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'required',requireResidentKey:true},timeout:60000,attestation:'none',extensions:{prf:{}}}});
      const x=c.getClientExtensionResults().prf;if(!x||!x.enabled)return 'geht-nicht';
      const id=b64(new Uint8Array(c.rawId)),salt=b64(crypto.getRandomValues(new Uint8Array(32))),k=await fpKey(id,salt);
      return await merk(id,salt,k);
    }catch(e){return e&&(e.message==='prf'||e.name==='NotSupportedError')?'geht-nicht':'nein'}
  }
  async function fpUnlock(){
    const f=lockCfg.fp,raw=unb64(await decT(await fpKey(f.id,f.salt),f.w));
    const ok=await unlock(null,await crypto.subtle.importKey('raw',raw,'AES-GCM',true,['encrypt','decrypt']));
    if(ok)try{window.dispatchEvent(new Event('zb-finger'))}catch(e){}
    return ok;
  }
  Object.assign(window.__zbLocal,{finger:()=>!!(lockCfg&&lockCfg.fp),fingerDa:fpDa,fingerAn:fpSetup,fingerAus:()=>{delete lockCfg.fp;cfgSave()}});
  async function unlock(pw,fertig){
    let key=fertig;if(!key)try{key=await derive(pw,lockCfg.salt,lockCfg.it)}catch(e){return false}
    try{if(encBlob){store=JSON.parse(await decT(key,encBlob))}else{await decT(key,lockCfg.check);if(offenRest)store=offenRest}}catch(e){return false}
    ckey=key;try{await fkLoad()}catch(e){console.error('Schlüssel: '+(e&&e.message))}
    if(offenRest){offenRest=null;persistEnc();await reencSnaps(async t=>t.startsWith('ZBE1:')?t:encT(ckey,t))}
    locked=false;migrate(store);emit();startSnap();picStart();return true}
  async function verify(pw){try{const k=await derive(pw,lockCfg.salt,lockCfg.it);await decT(k,lockCfg.check);return k}catch(e){return null}}
  async function newCfg(pw){const salt=b64(crypto.getRandomValues(new Uint8Array(16)));const key=await derive(pw,salt,IT);return{key,cfg:{salt,it:IT,check:await encT(key,'ok')}}}
  window.__zbLocal.lockOn=()=>!!lockCfg;
  window.__zbLocal.lockEnable=async pw=>{if(lockCfg||!(window.crypto&&crypto.subtle))return false;const n=await newCfg(pw);
    localStorage.setItem('zb-lock',JSON.stringify(n.cfg));lockCfg=n.cfg;ckey=n.key;await fkLoad();
    localStorage.setItem(KEY,await encT(ckey,JSON.stringify(store)));await reencSnaps(async t=>t.startsWith('ZBE1:')?t:encT(ckey,t));
    try{await picSweep()}catch(e){}picStart();return true};
  window.__zbLocal.lockChange=async(oldPw,newPw)=>{if(!lockCfg)return false;const old=await verify(oldPw);if(!old)return false;const n=await newCfg(newPw);for(const k of ['fk','mk'])if(lockCfg[k])n.cfg[k]=await encT(n.key,await decT(old,lockCfg[k]));if(lockCfg.pc)n.cfg.pc=1;
    if(lockCfg.fp){const f=lockCfg.fp;try{n.cfg.fp={id:f.id,salt:f.salt,w:await encT(await fpKey(f.id,f.salt),b64(new Uint8Array(await crypto.subtle.exportKey('raw',n.key))))}}catch(e){}} /* Finger abgebrochen: später neu einschalten */
    await reencSnaps(async t=>t.startsWith('ZBE1:')?encT(n.key,await decT(old,t)):encT(n.key,t));lockCfg=n.cfg;ckey=n.key;localStorage.setItem('zb-lock',JSON.stringify(lockCfg));persistEnc();await wq;return true};
  window.__zbLocal.snapText=r=>decText(r.text);
  const FP_T={ok:'Fertig. Ab jetzt öffnet dein Finger das Zuchtbuch.',nein:'Finger nicht eingerichtet. Du findest es unter Einstellungen → Passwort und Verschlüsselung.','geht-nicht':'Dieses Natel gibt für den Finger keinen sicheren Schlüssel heraus. Es bleibt beim Passwort.'};
  window.__zbLocal.fingerText=FP_T;
  function showLock(){
    const mk=()=>{const o=document.createElement('div');o.id='zblock';o.style.cssText='position:fixed;inset:0;z-index:100000;background:var(--bg,#F4EEDF);color:var(--ink,#222);display:flex;align-items:center;justify-content:center;padding:24px';
      o.innerHTML='<form style="width:min(380px,100%);display:flex;flex-direction:column;gap:12px;text-align:center"><div style="font-size:44px"><svg class="i" aria-hidden="true"><use href="#i-lock"/></svg></div><b style="font-size:22px">Zuchtbuch gesperrt</b><input type="password" id="zbpw" autocomplete="current-password" placeholder="Passwort" style="min-height:52px;font-size:18px;padding:0 14px;border-radius:12px;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit"><div id="zberr" style="color:#b3261e;min-height:20px;font-size:14px"></div><button type="submit" style="min-height:52px;font-size:17px;font-weight:700;border:0;border-radius:12px;background:var(--accent,#2F4A2B);color:var(--accent-ink,#fff)">Öffnen</button><button type="button" id="zbforgot" style="background:none;border:0;text-decoration:underline;color:var(--muted,#666);min-height:44px;font-size:14px">Passwort vergessen?</button></form>';
      document.body.appendChild(o);const f=o.querySelector('form'),inp=o.querySelector('#zbpw'),err=o.querySelector('#zberr');if(!lockCfg.fp)setTimeout(()=>inp.focus(),50);
      let will=null;
      f.onsubmit=async ev=>{ev.preventDefault();err.textContent='';const ok=await unlock(inp.value);if(!ok){err.textContent='Das Passwort stimmt nicht.';inp.select();return}
        o.remove();if(!will)return;
        if(!will.checked){try{localStorage.setItem('zb-finger-nein','1')}catch(e){}return}
        const r=await fpSetup();if(r==='geht-nicht')try{localStorage.setItem('zb-finger-nein','1')}catch(e){}
        try{window.zbFlash(FP_T[r])}catch(e){}};
      if(lockCfg.fp){
        const b=document.createElement('button');b.type='button';b.id='zbfinger';b.textContent='Mit Finger öffnen';b.style.cssText='min-height:60px;font-size:18px;font-weight:700;border:0;border-radius:12px;background:var(--accent,#35503F);color:var(--accent-ink,#fff)';
        const s=f.querySelector('[type=submit]');s.textContent='Mit Passwort öffnen';s.style.background='none';s.style.color='inherit';s.style.border='1px solid var(--line,#ccc)';f.insertBefore(b,inp);
        let busy=false;const go=async still=>{if(busy)return;busy=true;err.textContent='';let ok=false;try{ok=await fpUnlock()}catch(e){}busy=false;if(ok)o.remove();else if(!still)err.textContent='Mit dem Finger hat es nicht geklappt. Nochmal versuchen oder Passwort eingeben.'};
        b.onclick=()=>go(false);if(document.visibilityState==='visible')setTimeout(()=>go(true),200);
      }else fpDa().then(da=>{let nein=null;try{nein=localStorage.getItem('zb-finger-nein')}catch(e){}if(!da||nein||!o.isConnected)return;
        const l=document.createElement('label');l.style.cssText='display:flex;gap:10px;align-items:center;justify-content:center;min-height:44px;font-size:16px';l.innerHTML='<input type="checkbox" checked style="width:22px;height:22px"> Künftig mit dem Finger öffnen';will=l.querySelector('input');f.insertBefore(l,err)});
      o.querySelector('#zbforgot').onclick=()=>{if(confirm('Passwort vergessen?\n\nOhne Passwort kommt niemand an die Daten auf diesem Gerät, auch ich nicht.\n\nDu kannst alle Daten hier löschen und danach eine Sicherung vom PC laden. Dafür brauchst du das Passwort vom PC. Fotos, die noch nicht in OneDrive liegen, sind weg.\n\nAlle Daten auf diesem Gerät löschen?')){try{localStorage.removeItem(KEY);localStorage.removeItem('zb-lock');localStorage.removeItem('zb-duenger-v1');indexedDB.deleteDatabase('zb-snaps');if(window.zbThumbClose)window.zbThumbClose();indexedDB.deleteDatabase('zb-thumbs')}catch(e){}setTimeout(()=>location.reload(),300)}};};
    if(document.body)mk();else document.addEventListener('DOMContentLoaded',mk)}
  if(locked)showLock();
  /* Ohne Passwort geht es nicht weiter: auf diesem Gerät wird nichts mehr offen gespeichert. Das PC-Programm fragt selbst (main.js). */
  function showFirst(){
    const mk1=()=>{const o=document.createElement('div');o.id='zblock';o.style.cssText='position:fixed;inset:0;z-index:100000;background:var(--bg,#FAFAF7);color:var(--ink,#222);display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto';
      const st='style="min-height:52px;font-size:18px;padding:0 14px;border-radius:12px;border:1px solid var(--line,#ccc);background:var(--surface,#fff);color:inherit"';
      o.innerHTML='<form style="width:min(400px,100%);display:flex;flex-direction:column;gap:12px"><div style="font-size:40px;text-align:center"><svg class="i" aria-hidden="true"><use href="#i-lock"/></svg></div><b style="font-size:22px;text-align:center">Passwort festlegen</b><div class="hint" style="font-size:15px">Ab jetzt sind Daten, Fotos und Logos immer verschlüsselt, auch die Sicherungen. Am einfachsten nimmst du überall dasselbe Passwort wie am PC. <b>Schreib es auf Papier auf. Ohne Passwort kommt niemand mehr an die Daten.</b></div><input type="text" name="username" autocomplete="username" value="Zuchtbuch" hidden><input type="password" id="zbp1" autocomplete="new-password" placeholder="Passwort (mindestens 8 Zeichen)" aria-label="Passwort" '+st+'><input type="password" id="zbp2" autocomplete="new-password" placeholder="Passwort wiederholen" aria-label="Passwort wiederholen" '+st+'><div id="zberr" role="alert" style="color:#b3261e;min-height:20px;font-size:14px"></div><button type="submit" style="min-height:52px;font-size:17px;font-weight:700;border:0;border-radius:12px;background:var(--accent,#35503F);color:var(--accent-ink,#fff)">Alles verschlüsseln</button></form>';
      document.body.appendChild(o);const f=o.querySelector('form'),a=o.querySelector('#zbp1'),c=o.querySelector('#zbp2'),err=o.querySelector('#zberr'),b=f.querySelector('button');
      if(!(window.crypto&&crypto.subtle)){err.textContent='Verschlüsseln geht nur in der installierten App (https).';b.disabled=true;return}
      f.onsubmit=async ev=>{ev.preventDefault();err.textContent='';if(a.value.length<8){err.textContent='Mindestens 8 Zeichen.';return}if(a.value!==c.value){err.textContent='Die beiden Passwörter sind verschieden.';return}
        b.disabled=true;b.textContent='Wird verschlüsselt …';let ok=false;try{ok=await window.__zbLocal.lockEnable(a.value)}catch(e){console.error(e)}
        if(ok)o.remove();else if(lockCfg)location.reload();else{b.disabled=false;b.textContent='Alles verschlüsseln';err.textContent='Das hat nicht geklappt. Ist der Speicher voll?'}}};
    if(document.body)mk1();else document.addEventListener('DOMContentLoaded',mk1)}
  if(!lockCfg&&!window.__ZB_DESKTOP)showFirst();
  (function(){let t0=0;document.addEventListener('visibilitychange',()=>{if(!lockCfg||locked)return;if(document.hidden)t0=Date.now();else if(t0&&Date.now()-t0>5*60e3)location.reload()})})();
})();
