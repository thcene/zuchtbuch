/* Handy-/Browser-App: Update wie beim PC-Programm. APP_VERSION muss zu VERSION in sw.js passen (prüft GitHub beim Bauen). */
const APP_VERSION='zb-v89';{const v=document.getElementById('zbver');if(v)v.textContent='Version '+APP_VERSION}
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){
  window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})});
  let updShown=false, lastChk=0;
  function updBar(v,manual){
    if(document.getElementById('zbupd'))return;
    const d=document.createElement('div');d.id='zbupd';d.setAttribute('role','status');
    d.style.cssText='position:fixed;left:50%;bottom:calc(84px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:99990;background:#1D221E;color:#fff;border-radius:4px;padding:10px 12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap;box-shadow:0 6px 20px rgba(0,0,0,.3);font-size:14px;max-width:calc(100vw - 24px)';
    d.innerHTML=v?'<span>Neue Version ist da.</span><button type="button" class="btn primary" style="min-height:36px">Jetzt aktualisieren</button><button type="button" class="btn" style="min-height:36px" aria-label="Später">Später</button>'
      :'<span>Du hast die neuste Version.</span><button type="button" class="btn" style="min-height:36px">OK</button>';
    const bs=d.querySelectorAll('button');
    if(v){bs[0].onclick=()=>{bs[0].textContent='Wird geladen …';bs[0].disabled=true;doUpdate()};bs[1].onclick=()=>d.remove()}else{bs[0].onclick=()=>d.remove();setTimeout(()=>d.remove(),4000)}
    document.body.appendChild(d);
  }
  /* Neue Version holen: Speicher leeren, Hintergrund-Teil neu laden, Seite neu laden. Deine Daten bleiben. */
  async function doUpdate(){
    try{const r=await navigator.serviceWorker.getRegistration();if(r)await r.update()}catch(e){}
    try{const ks=await caches.keys();await Promise.all(ks.map(k=>caches.delete(k)))}catch(e){}
    location.reload();
  }
  async function chkUpdate(manual){
    if(!navigator.onLine){if(manual)alert('Kein Internet. Später nochmal versuchen.');return}
    lastChk=Date.now();
    try{const t=await (await fetch('sw.js?chk='+Date.now(),{cache:'no-store'})).text(),m=/VERSION\s*=\s*'([^']+)'/.exec(t);
      if(m&&m[1]!==APP_VERSION){if(!updShown||manual){updShown=true;updBar(m[1],manual)}}else if(manual)updBar(null,true)}catch(e){if(manual)alert('Prüfen hat nicht geklappt. Später nochmal versuchen.')}
  }
  window.__zbChkUpdate=()=>chkUpdate(true);
  /* Beim Start, beim Zurückholen der App (Handy lässt sie oft tagelang offen) und jede Stunde */
  setTimeout(()=>chkUpdate(false),3000);
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&Date.now()-lastChk>10*60e3)chkUpdate(false)});
  setInterval(()=>{if(document.visibilityState==='visible')chkUpdate(false)},60*60e3);
  navigator.serviceWorker.addEventListener('message',ev=>{if(ev.data&&ev.data.type==='zb-update')chkUpdate(false)});
}
document.addEventListener('click',ev=>{const t=ev.target.closest('[data-updchk]');if(!t)return;
  if(window.__ZB_DESKTOP){alert('Im PC-Programm: Menü «Datei» → «Nach neuer Version suchen».');return}
  if(window.__zbChkUpdate)window.__zbChkUpdate();else alert('Updates gibt es nur in der installierten App (über die Internet-Adresse).')});

