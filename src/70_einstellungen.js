(function(){
  const bar=document.querySelector('header.top');
  document.getElementById('btnDg').addEventListener('click',function(){let so='';try{so=localStorage.getItem('zb-sorte')||''}catch(e){}this.href='Canna-bank_Duengerplan.html'+(so?'?sorte='+encodeURIComponent(so):'')});


  /* ---------- Hilfe ---------- */
  const HELP_HTML=`
  <h3>Willkommen im Zuchtbuch</h3>
  <p>Hier siehst du jede Sorte, jede Generation und jeden Batch auf einen Blick. Die Pflanzen lügen nicht, die Notizen schon mal. Darum gibt es Zahlen.</p>
  <h4>So liest du den Bildschirm</h4>
  <ul><li><b>Neu hier?</b> <button type="button" class="btn" data-hx="1" data-tour="1">Kurze Tour starten</button> <button type="button" class="btn" data-hx="1" data-updchk="1">Nach Update suchen</button> <button type="button" class="btn" data-hx="1" data-setup="2">Schränke einrichten</button><br>Oben «Neuer Eintrag» und einen Sortennamen eintragen. Die Sorte bekommt dann eine eigene Samentüte. Die ganze Anleitung steht auf github.com/thcene/zuchtbuch.</li>
  <li><b>Heute:</b> Termine, Schränke und deine Samentüten. Antippen öffnet die Sorte.</li><li><b>Sorten:</b> Register mit allen Sorten und kleinen Logos. Das grosse Logo steht oben bei der Sorte.</li><li><b>Suchen:</b> findet Einträge in allen Sorten, auch in den Notizen.</li><li><b>Einstellungen</b> (am Natel «Mehr»): Sichern, Laden, Frühere Stände, Passwortschutz.</li>
  <li><b>Karte antippen:</b> öffnet die Seite mit Notizen, Bildern, Genetik und Bewertung.</li>
  <li><b>Planung:</b> Jahresansicht, welcher Schrank wann wie voll ist, dazu die Agenda. Am Anfang leer: Es erscheint nur, was du im Eintrag unter «Zeitraum» mit «In Planung aufnehmen» hinzufügst.</li>
  <li><b>Stecklinge:</b> Bei einer einzelnen Pflanze (Mutter, z. B. Ph3.0) «✂ Neuen Schnitt anlegen». Die Schnitte heissen Ph3.01, Ph3.02 … und können einzeln in die Planung.</li>
  <li><b>Ampel am Paket:</b> Rot, Tendenz = erst ein Batch bewertet, mit Vorsicht kreuzen. Gelb, Hinweis = zwei Batches oder grosse Streuung. Grün, belastbar = drei oder mehr passen zusammen.</li>
  <li><b>Zwitter-Protokoll:</b> In der Karte unter «Bewertung». Wichtig ist, ob sich etwas geöffnet hat.</li>
  <li><b>Wie sicher ist der Vater?</b> In der Karte unter «Genetik»: sicher, gemischt oder unklar.</li>
  <li><b>Keimung:</b> Beim Batch unter «Bewertung» fünf Zahlen eintragen, die App rechnet Keimrate und Urteil aus und beantwortet damit die Erinnerung zum Samenalter.</li>
  <li><b>Alter der Samen:</b> Nach 5 Jahren erinnert dich «Heute» an einen Keimtest. Gerechnet wird ab «Herstellung». Gibt es schon eine jüngere Generation, melden sich die alten Samen nicht mehr.</li>
  <li><b>Offene Punkte:</b> Erscheinen auf «Heute», wenn etwas wartet.</li>
  <li><b>Tipp:</b> Weibchen mit ungeraden Nummern (Ph1, Ph3), Männchen mit geraden (Ph2, Ph4). Dann stimmt jede Kreuzung auf einen Blick.</li></ul>
  <h4>Fotos</h4>
  <ul><li><b>Am Natel:</b> Eintrag öffnen, «Foto aufnehmen», dann «In OneDrive ablegen» und den Ordner <i>dein Sync-Ordner › Zuchtbuch-Daten › Bilder</i> wählen.</li>
  <li><b>Am PC:</b> Dort erscheint das Foto, sobald OneDrive es geladen hat und du die Sicherung geladen hast.</li></ul>
  <h4>Natel und PC abgleichen</h4>
  <ol><li>Auf dem einen Gerät <b>Sichern</b>. Der Dateiname sagt, woher sie kommt (Natel oder PC-Browser).</li>
  <li>Datei in OneDrive ablegen.</li>
  <li>Auf dem anderen Gerät <b>Laden</b>. Die App zeigt dir vorher, was neu, gleich oder geändert ist. Pro Eintrag gewinnt die neuere Version. Die Logos kommen in der Sicherung vom PC mit.</li></ol>
  <p>Immer nur an einem Gerät gleichzeitig arbeiten, sonst gibt es Streit zwischen Natel und PC.</p>
  <h4>Wenn etwas schiefgeht</h4>
  <ul><li><b>Frühere Stände:</b> Die App macht selbst Kopien (beim Start, vor dem Löschen, vor dem Laden). Dort holst du alte Stände zurück.</li>
  <li><b>Vertippt?</b> In der Karte der Pflanze: unter «Namen» Pflanze, Batch, Linie oder Sorte ändern, oder «Aus Zuchtstamm nehmen». Die Karte bleibt dabei erhalten.</li>
  <li><b>Endgültig löschen</b> steht ganz unten in jedem Eintrag und gilt beim Abgleich auch auf dem anderen Gerät.</li>
  <li><b>Passwort:</b> Daten, Fotos und Logos sind immer verschlüsselt, auch die Sicherungen. Ohne Passwort kommt niemand mehr daran. Schreib es auf Papier auf.</li></ul>
  <p style="opacity:.7">Düngerplan: «Dünger» (am Natel unter «Mehr») oder im Eintrag «Düngerplan öffnen».</p>`;
  function openHelp(){
    const old=document.getElementById('helpbox');if(old)old.remove();
    const box=document.createElement('div');box.id='helpbox';
    box.style.cssText='position:fixed;inset:0;z-index:99997;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    box.innerHTML='<div style="background:var(--surface,#fff);color:var(--ink,#222);width:min(620px,100%);max-height:88vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px 18px;line-height:1.5"><div style="display:flex;justify-content:flex-end;position:sticky;top:0"><button class="btn" type="button" data-hx="1">Schliessen</button></div>'+HELP_HTML+'</div>';
    box.addEventListener('click',ev=>{if(ev.target===box||ev.target.closest('[data-hx]'))box.remove()});
    document.body.appendChild(box);
    try{localStorage.setItem('zb-help-seen','1')}catch(e){}
  }
  document.getElementById('btnHelp').onclick=openHelp;
  try{if(!localStorage.getItem('zb-help-seen')&&!document.getElementById('zblock'))setTimeout(()=>{try{if(!localStorage.getItem('zb-help-seen')&&!document.getElementById('setup'))openHelp()}catch(e){}},1200)}catch(e){}
  /* ---------- Passwortschutz: Bedienfeld ---------- */
  document.getElementById('btnLock').onclick=()=>{
    const old=document.getElementById('lockbox');if(old)old.remove();
    if(window.__ZB_DESKTOP&&!window.__zbLocal.lockOn()){alert('Im PC-Programm sind Daten, Fotos und Logos immer verschlüsselt.\n\nPasswort ändern oder einen Stick als Schlüssel anlegen: Menü «Schutz».');return}
    const box=document.createElement('div');box.id='lockbox';
    box.style.cssText='position:fixed;inset:0;z-index:99997;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    const inp='style="min-height:48px;font-size:16px;padding:0 12px;border-radius:10px;border:1px solid var(--line,#ccc);background:var(--surface2,#f6f6f6);color:inherit;width:100%;box-sizing:border-box"';
    box.innerHTML='<div style="background:var(--surface,#fff);color:var(--ink,#222);width:min(520px,100%);border-radius:16px 16px 0 0;padding:16px 18px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:18px">Passwort und Verschlüsselung</b><button class="btn" type="button" data-lx="x">Schliessen</button></div>'
      +'<div class="hint">Daten, Fotos, Logos und Düngerpläne sind auf diesem Gerät immer verschlüsselt, die Sicherungen auch. Nach 5 Minuten im Hintergrund sperrt sich die App.</div><div class="hint">'+(window.__zbLocal.gekoppelt()?'<b>Mit dem PC gekoppelt.</b> Fotos und Sicherungen öffnen sich auf beiden Geräten.':'<b>Noch nicht mit dem PC gekoppelt.</b> Am PC «Jetzt sichern», hier «Sicherung laden» und einmal das PC-Passwort eingeben.')+'</div><input type="password" id="lk-a" autocomplete="current-password" placeholder="Jetziges Passwort" '+inp+'><input type="password" id="lk-b" autocomplete="new-password" placeholder="Neues Passwort (mindestens 8 Zeichen)" '+inp+'><div><button class="btn" type="button" data-lx="chg">Passwort ändern</button></div><div id="lk-fp" hidden style="border-top:1px solid var(--line,#ccc);padding-top:10px"></div>'
      +'<div id="lk-msg" style="color:#b3261e;min-height:18px;font-size:14px"></div></div>';
    box.addEventListener('click',async ev=>{const b=ev.target.closest('[data-lx]');if(!b){if(ev.target===box)box.remove();return}
      const k=b.dataset.lx,a=box.querySelector('#lk-a'),c=box.querySelector('#lk-b'),m=box.querySelector('#lk-msg');m.textContent='';
      if(k==='x'){box.remove();return}
      if(k==='fpan'){b.disabled=true;const r=await L.fingerAn();if(r==='ok')try{localStorage.removeItem('zb-finger-nein')}catch(e){}fpZeig();m.textContent=r==='ok'?'':L.fingerText[r];return}
      if(k==='fpaus'){L.fingerAus();fpZeig();return}
      if(k==='chg'){if(c.value.length<8){m.textContent='Neues Passwort: mindestens 8 Zeichen.';return}const hatte=L.finger();if(await L.lockChange(a.value,c.value)){const f=hatte;box.remove();alert('Passwort geändert.'+(f&&!L.finger()?' Den Finger bitte unter «Passwort und Verschlüsselung» neu einrichten.':''))}else m.textContent='Das jetzige Passwort stimmt nicht.'}
    });
    const L=window.__zbLocal,fpZeig=()=>{const e=box.querySelector('#lk-fp');L.fingerDa().then(da=>{if(!da&&!L.finger())return;e.hidden=false;
      e.innerHTML=L.finger()?'<div class="hint"><b>Öffnen mit dem Finger ist an.</b> Das Passwort geht weiterhin.</div><div><button class="btn" type="button" data-lx="fpaus">Finger ausschalten</button></div>':'<div class="hint">Statt des Passworts den Finger benutzen. Das Natel fragt beim Einrichten eventuell zweimal.</div><div><button class="btn primary" type="button" data-lx="fpan">Mit dem Finger öffnen</button></div>'})};fpZeig();
    document.body.appendChild(box)};
  document.getElementById('btnHist').onclick=async()=>{
    const old=document.getElementById('histbox');if(old)old.remove();
    const rows=await window.__zbLocal.snapList();
    const f=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return p(d.getDate())+'.'+p(d.getMonth()+1)+'.'+d.getFullYear()+' '+p(d.getHours())+':'+p(d.getMinutes())};
    const box=document.createElement('div');box.id='histbox';
    box.style.cssText='position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
    box.innerHTML='<div style="background:var(--surface,#fff);color:var(--ink,#222);width:min(560px,100%);max-height:85vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font-size:18px">Frühere Stände</b><button class="btn" type="button" data-h="x">Schliessen</button></div><div class="hint" style="margin-bottom:10px">Automatische Sicherheitskopien auf diesem Gerät: beim Start, vor dem Löschen und vor dem Zusammenführen. Es bleiben die letzten 8.</div>'+(rows.length?rows.map(r=>'<div style="border:1px solid var(--line,#ccc);border-radius:12px;padding:10px;margin-bottom:8px"><div><b>'+f(r.t)+'</b> · '+r.n+' Einträge</div><div class="hint">'+(r.why||'')+'</div><div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn" type="button" data-h="r" data-t="'+r.t+'">Wiederherstellen</button><button class="btn" type="button" data-h="f" data-t="'+r.t+'">Als Datei</button></div></div>').join(''):'<div class="hint">Noch keine Kopie vorhanden.</div>')+'</div>';
    box.addEventListener('click',async ev=>{const b=ev.target.closest('[data-h]');if(!b){if(ev.target===box)box.remove();return}
      const k=b.dataset.h,t=+b.dataset.t;
      if(k==='x'){box.remove();return}
      const r=(await window.__zbLocal.snapList()).find(x=>x.t===t);if(!r)return;
      if(k==='r'){if(confirm('Stand vom '+f(t)+' ('+r.n+' Einträge) wiederherstellen?\n\nDer jetzige Stand wird vorher selbst als Kopie gesichert.')){await window.__zbLocal.restoreSnap(t);box.remove();alert('Wiederhergestellt.')}}
      else{const file=new File([await window.__zbLocal.kisteZu(await window.__zbLocal.snapText(r))],'zuchtbuch-stand_'+f(t).replace(/[ :.]/g,'-')+'.json',{type:'application/json'});
        if(navigator.canShare&&navigator.canShare({files:[file]})){navigator.share({files:[file]}).catch(()=>{})}
        else{const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500)}}
    });
    document.body.appendChild(box)};
  (function(){const n=document.createElement('nav');n.id='zbnav';n.setAttribute('aria-label','Navigation');
    n.innerHTML='<button type="button" data-go="btnHeute"><svg class="i" aria-hidden="true"><use href="#i-heute"/></svg>Heute</button><button type="button" data-go="btnSorten"><svg class="i" aria-hidden="true"><use href="#i-sorte"/></svg>Sorten</button><button type="button" data-go="btnAdd" class="main"><svg class="i" aria-hidden="true"><use href="#i-plus"/></svg>Neu</button><button type="button" data-go="btnPlan"><svg class="i" aria-hidden="true"><use href="#i-plan"/></svg>Planung</button><button type="button" data-go="btnSet"><svg class="i" aria-hidden="true"><use href="#i-mehr"/></svg>Mehr</button>';
    document.body.appendChild(n)})();
  document.getElementById('btnExp').onclick=()=>window.__zbLocal.exportJson();
  document.getElementById('btnImp').onclick=()=>document.getElementById('fileImp').click();
  document.getElementById('fileImp').onchange=e=>{const f=e.target.files[0];if(f)window.__zbLocal.importJson(f);e.target.value=''};
  const n=document.createElement('div');n.className='notice';
  n.style.cssText='background:var(--surface);color:var(--muted);border:1px solid var(--line);display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between';
  const msg=document.createElement('span');
  const fb=document.createElement('button');fb.className='btn';fb.type='button';fb.hidden=true;
  const fc=document.createElement('button');fc.className='btn';fc.type='button';fc.hidden=true;fc.textContent='Speicherort ändern';fc.title='Anderen Ordner oder USB-Stick wählen. Zuchtbuch und Bilder werden mitgenommen.';
  n.appendChild(msg);n.appendChild(fb);n.appendChild(fc);
  document.getElementById('ortslot').appendChild(n);
  function setMsg(t,btn,fn){msg.textContent=t;if(btn)bar.parentNode.insertBefore(n,bar.nextSibling);else document.getElementById('ortslot').appendChild(n);if(btn){fb.textContent=btn;fb.hidden=false;fb.onclick=fn}else{fb.hidden=true;fb.onclick=null}fc.hidden=!(window.showDirectoryPicker&&dir);fc.onclick=changeDir}

  /* Speicherordner (z. B. ein USB-Stick). Unterordner: Bilder, Logo, Speicher. Alles liegt nur dort. */
  const FILE='zuchtbuch-daten.json', KEEP=3, SNAP_EVERY=30*60*1000, VER=/^zuchtbuch-daten_\d{4}-\d\d-\d\d_\d\d-\d\d\.json$/;
  const NAMES={bilder:[/^bilder?$/i,'Bilder'],logo:[/^logos?$/i,'Logo'],speicher:[/^(speicher|speichern|save)$/i,'Speicher']};
  let dir=null,timer=null,saving=false,pending=false,lastSnap=0,dirty=false,subs={};
  function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('zb-folder',1);r.onupgradeneeded=()=>r.result.createObjectStore('h');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
  async function hGet(){try{const d=await idb();return await new Promise((res,rej)=>{const q=d.transaction('h').objectStore('h').get('dir');q.onsuccess=()=>res(q.result||null);q.onerror=()=>rej(q.error)})}catch(e){return null}}
  async function hPut(h){try{const d=await idb();await new Promise((res,rej)=>{const t=d.transaction('h','readwrite');t.objectStore('h').put(h,'dir');t.oncomplete=res;t.onerror=()=>rej(t.error)})}catch(e){}}
  /* Unterordner finden (Gross/Klein egal), sonst anlegen */
  async function sub(key,create,root){
    root=root||dir; const c=root===dir?subs:null;
    if(c&&c[key])return c[key];
    const [re,def]=NAMES[key]; let h=null;
    for await(const [name,e] of root.entries()){if(e.kind==='directory'&&re.test(name)){h=e;break}}
    if(!h&&create!==false)h=await root.getDirectoryHandle(def,{create:true});
    if(h&&c)c[key]=h;
    return h;
  }
  async function readText(d,name){try{const fh=await d.getFileHandle(name);return await (await fh.getFile()).text()}catch(e){return null}}
  async function writeText(d,name,text){const fh=await d.getFileHandle(name,{create:true});const w=await fh.createWritable();await w.write(text);await w.close()}
  const stamp=()=>{const d=new Date(),p=n=>String(n).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'_'+p(d.getHours())+'-'+p(d.getMinutes())};
  async function versions(sp){const v=[];for await(const [n,e] of sp.entries())if(e.kind==='file'&&VER.test(n))v.push(n);return v.sort()}
  /* bisherigen Stand als Version sichern, die letzten 3 behalten */
  async function snapshot(sp){
    const old=await readText(sp,FILE); if(!old)return;
    let v=await versions(sp);
    const last=v.length?await readText(sp,v[v.length-1]):null;
    if(old!==last)await writeText(sp,'zuchtbuch-daten_'+stamp()+'.json',old);
    v=await versions(sp);
    while(v.length>KEEP){try{await sp.removeEntry(v.shift())}catch(e){break}}
  }
  async function writeNow(){
    if(!dir)return;
    if(saving){pending=true;return}
    saving=true;
    try{
      const sp=await sub('speicher'), text=window.__zbLocal.jsonText();
      if(Date.now()-lastSnap>SNAP_EVERY){await snapshot(sp);lastSnap=Date.now()}
      await writeText(sp,FILE,text);
      if(await readText(sp,FILE)!==text)throw new Error('verify');
      dirty=false;
      if(!window.__zbLocal.stickOnly)window.__zbLocal.lock();
      setMsg('Gespeichert auf «'+dir.name+'» um '+new Date().toLocaleTimeString('de-CH',{hour:'2-digit',minute:'2-digit'})+'. Alles liegt nur dort, im Ordner «'+sp.name+'» bleiben die letzten '+KEEP+' Versionen.',null);
    }catch(e){
      setMsg('Speichern auf dem Stick hat nicht geklappt. Stick prüfen und Zugriff neu erlauben. Bis dahin das Fenster nicht schliessen.','Ordner verbinden',askAccess);
    }
    saving=false;
    if(pending){pending=false;writeNow()}
  }
  window.__zbDirOn=()=>!!dir;
  window.__zbLocal.onPersist=()=>{if(window.__zbLocal.stickOnly||dir)dirty=true;if(!dir)return;clearTimeout(timer);timer=setTimeout(writeNow,400)};
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
  async function migrateLogos(){
    const A=window.__zbApp; if(!A||!dir)return;
    for(const l of A.logos()){try{const ref=await window.__zbImg.logoPut(l.name,l.field,l.data);A.setLogoRef(l.name,l.field,ref)}catch(e){}}
  }
  /* Neue Dateien im Ordner Bilder (vom Natel über OneDrive) ihrem Eintrag zuordnen. Der Eintrag steht im Dateinamen. */
  let synced=false,picBusy=false,picSeen=new Set();const mine=new Set();
  async function pullPics(){
    if(!dir||!synced||picBusy)return;picBusy=true;
    try{
      const d=await sub('bilder',false);if(!d)return;
      const L=[];for await(const [n,h] of d.entries())if(h.kind==='file'&&!mine.has(n))L.push(n);
      let re=false;L.forEach(n=>{if(!picSeen.has(n)&&urls.get(n)===null){urls.delete(n);re=true}});picSeen=new Set(L);
      const n=window.__zbLocal.addPics(L);
      if(n&&window.zbFlash)window.zbFlash(n===1?'1 neues Foto vom Natel ist da.':n+' neue Fotos vom Natel sind da.');
      if(re&&window.__zbRerender)window.__zbRerender();
    }catch(e){}finally{picBusy=false}
  }
  setInterval(pullPics,30000);window.addEventListener('focus',()=>setTimeout(pullPics,500));
  async function sync(){
    synced=false;subs={};
    let text=null;
    try{const sp=await sub('speicher',false);if(sp){text=await readText(sp,FILE);
      /* Datei ist da, aber nicht lesbar (z. B. OneDrive offline): nie mit einem leeren Stand überschreiben */
      if(text===null){let da=false;try{await sp.getFileHandle(FILE);da=true}catch(e){}
        if(da){dir=null;setMsg('Das Zuchtbuch im Ordner ist gerade nicht lesbar (OneDrive offline?). Nichts wurde überschrieben.','Nochmal versuchen',pick);return}}}}catch(e){}
    if(!text)text=await readText(dir,FILE);   /* alte Ablage direkt im Hauptordner */
    /* Eine leere Liste «[]» (vom ersten Start) ist kein Fehler: dann bleibt der jetzige Stand und wird gespeichert. */
    let emptyList=false;try{const j=JSON.parse(text||'null');emptyList=!!j&&(Array.isArray(j)?!j.length:(typeof j==='object'&&!Object.keys(j).length))}catch(e){}
    if(text&&!emptyList){
      try{window.__zbLocal.loadText(text);urls.clear();if(window.__zbRerender)window.__zbRerender()}
      catch(e){dir=null;setMsg('In dem Ordner liegt eine Datei «'+FILE+'», die kein Zuchtbuch ist. Nichts wurde überschrieben.','Anderen Ordner wählen',pick);return}
    }
    lastSnap=0;
    await writeNow();
    urls.clear();if(window.__zbRerender)window.__zbRerender();
    await migrateLogos();
    synced=true;setTimeout(pullPics,1000);
  }
  async function pick(){
    try{dir=await window.showDirectoryPicker({id:'czb',mode:'readwrite'});subs={};await hPut(dir);await sync()}
    catch(e){if(!e||e.name!=='AbortError')setMsg('Der Ordner liess sich nicht öffnen.','Stick / Ordner wählen',pick)}
  }
  async function copyFolder(src,dst,filter){
    let n=0;
    for await(const [name,h] of src.entries()){
      if(h.kind!=='file'||(filter&&!filter.test(name)))continue;
      try{await dst.getFileHandle(name);continue}catch(e){}
      const file=await h.getFile(),w=await (await dst.getFileHandle(name,{create:true})).createWritable();
      await w.write(file);await w.close();n++;
    }
    return n;
  }
  async function copyAll(a,b){
    let n=0;
    for(const k of ['bilder','logo']){const s=await sub(k,false,a);if(!s)continue;n+=await copyFolder(s,await sub(k,true,b))}
    const s=await sub('speicher',false,a);if(s)await copyFolder(s,await sub('speicher',true,b),VER);
    return n;
  }
  async function changeDir(){
    let nd;try{nd=await window.showDirectoryPicker({id:'czb',mode:'readwrite'})}catch(e){return}
    const old=dir;
    try{if(old&&await old.isSameEntry(nd)){setMsg('Das ist schon der aktuelle Speicherort «'+nd.name+'».',null);return}}catch(e){}
    let has=false;
    try{const sp=await sub('speicher',false,nd);has=!!((sp&&await readText(sp,FILE))||await readText(nd,FILE))}catch(e){}
    if(has&&!confirm('In diesem Ordner liegt schon ein Zuchtbuch. Es wird geladen und ersetzt, was jetzt auf dem Bildschirm steht. Fortfahren?'))return;
    dir=nd;subs={};await hPut(nd);
    let n=0;
    if(!has&&old){try{n=await copyAll(old,nd)}catch(e){}}
    await sync();
    if(!has)setMsg('Neuer Speicherort «'+nd.name+'». Zuchtbuch, Logos und '+n+' Bild'+(n===1?'':'er')+' wurden kopiert. Ab jetzt wird nur dort gespeichert.',null);
  }
  async function askAccess(){
    if(!dir)return pick();
    try{const p=await dir.requestPermission({mode:'readwrite'});if(p==='granted')await sync();else setMsg('Ohne Erlaubnis kann nicht auf dem Stick gespeichert werden.','Ordner verbinden',askAccess)}
    catch(e){pick()}
  }
  const urls=new Map(), loading=new Set();
  const load=(key,folder,name,after)=>{
    if(!loading.has(key)){
      loading.add(key);
      (async()=>{
        try{const d=await sub(folder,false);const f=await (await d.getFileHandle(name)).getFile();urls.set(key,URL.createObjectURL(f))}
        catch(e){urls.set(key,null)}
        loading.delete(key);
        if(window.__zbRerender)window.__zbRerender();
      })();
    }
    return '';
  };
  // Fotos: normal 3072 px lange Seite, WebP 85. Super-Foto: volle Grösse, WebP 90 (max. 16 MP wegen Handy-Browsern).
  async function zbEnc(bmp){
    const sup=!!(window.zbSuperOn&&window.zbSuperOn());
    let sc=sup?1:Math.min(1,3072/Math.max(bmp.width,bmp.height));
    if(sup){const px=bmp.width*bmp.height;if(px>16000000)sc=Math.sqrt(16000000/px)}
    const q=sup?0.90:0.85;
    const c=document.createElement('canvas');c.width=Math.round(bmp.width*sc);c.height=Math.round(bmp.height*sc);
    c.getContext('2d').drawImage(bmp,0,0,c.width,c.height);
    let blob=await new Promise(r=>c.toBlob(r,'image/webp',q));if(!blob||blob.type!=='image/webp')blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));
    return {blob,ext:blob.type==='image/webp'?'.webp':'.jpg'};
  }
  // Vorschauen fürs Handy: Kachel 400 px, Vollbild 1600 px (WebP 80, etwa 0,3 bis 0,5 MB).
  async function zbKlein(bmp){
    const mk=async(max,q)=>{const f=Math.min(1,max/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(bmp.width*f));c.height=Math.max(1,Math.round(bmp.height*f));
      const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,c.width,c.height);
      let b=await new Promise(r=>c.toBlob(r,'image/webp',q));if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(!b)throw new Error('Bild');return b};
    return {thumb:await mk(400,.75),big:await mk(1600,.8)};
  }
  window.__zbImg={
    ready(){return !!dir},
    get(name){if(!dir)return window.zbThumbGet?window.zbThumbGet(name):null;if(urls.has(name))return urls.get(name);return load(name,'bilder',name)},
    logo(name){if(!dir)return null;const k='L:'+name;if(urls.has(k))return urls.get(k);return load(k,'logo',name)},
    async bildBlob(name){const d=await sub('bilder',false);return (await d.getFileHandle(name)).getFile()},
    async logoBlob(name){const d=await sub('logo',false);return (await d.getFileHandle(name)).getFile()},
    async make(id,file){
      const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
      const {blob,ext}=await zbEnc(bmp);
      const name=id.replace(/[^A-Za-z0-9_.\-]/g,'_')+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)+ext;
      const {thumb,big}=await zbKlein(bmp);bmp.close();
      return {name,blob,thumb,big};
    },
    async klein(file){const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});try{return await zbKlein(bmp)}finally{bmp.close()}},
    async put(id,file){
      if(!dir)throw new Error('kein Ordner');
      const bmp=await createImageBitmap(file,{imageOrientation:'from-image'});
      const {blob,ext}=await zbEnc(bmp);
      const name=id.replace(/[^A-Za-z0-9_.\-]/g,'_')+'-'+Date.now().toString(36)+Math.random().toString(36).slice(2,5)+ext;
      mine.add(name);
      const d=await sub('bilder');
      const w=await (await d.getFileHandle(name,{create:true})).createWritable();
      await w.write(blob);await w.close();
      urls.set(name,URL.createObjectURL(blob));
      return name;
    },
    async remove(name){
      if(window.zbThumbDel)window.zbThumbDel(name);
      try{const d=await sub('bilder',false);if(d)await d.removeEntry(name)}catch(e){}
      urls.delete(name);
    },
    async logoPut(name,field,dataUrl){
      if(!dir)throw new Error('kein Ordner');
      const blob=await (await fetch(dataUrl)).blob();
      const ext=blob.type==='image/webp'?'webp':blob.type==='image/png'?'png':'jpg';
      const fn=name.replace(/[^A-Za-z0-9_.\-]/g,'_')+(field==='logoBig'?'-gross':'-register')+'-'+Date.now().toString(36)+'.'+ext;
      const d=await sub('logo');
      const w=await (await d.getFileHandle(fn,{create:true})).createWritable();
      await w.write(blob);await w.close();
      urls.set('L:'+fn,URL.createObjectURL(blob));
      return 'file:'+fn;
    },
    async logoRemove(fn){
      try{const d=await sub('logo',false);if(d)await d.removeEntry(fn)}catch(e){}
      urls.delete('L:'+fn);
    }
  };
  if(window.zbPhone&&window.zbPhone()){
    setMsg('Die Daten liegen verschlüsselt in dieser App. Stand vom PC: hier «Sicherung laden». Nach dem Eintragen: «Jetzt sichern» in OneDrive ablegen.',null);
  }else if(window.__ZB_DESKTOP){
    pick(); /* PC-Programm: der Datenordner steht fest, darum ohne Nachfrage verbinden */
  }
})();
