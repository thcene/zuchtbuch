/* ---------- Start ---------- */
render();
let deepDone=false;
(async function boot(){
  let timer=setTimeout(()=>{if(!loaded)$('#main').innerHTML='<div class="empty"><h2>Das dauert länger als gedacht</h2>Das Zuchtbuch ist gerade nicht erreichbar. Es lädt weiter, sobald die Verbindung steht.</div>'},10000);
  try{db=window.claude&&window.claude.use?await window.claude.use('db'):null}catch(e){db=null}
  if(!db){clearTimeout(timer);loaded=true;canWrite=false;$('#main').innerHTML='<div class="empty"><h2>Zuchtbuch nicht verfügbar</h2>Die Daten lassen sich in dieser Ansicht nicht laden. Öffne die Seite in Claude, angemeldet.</div>';renderTabs();return}
  canWrite=true;
  db.collection('runs').onSnapshot(snap=>{
    clearTimeout(timer);
    const docs=snap.docs.map(d=>Object.assign({id:d.id},d.data()));
    planDoc=docs.find(d=>d.id==='_plan')||null;
    samen=new Map(docs.filter(d=>d.typ==='meta'&&/^_samen-/.test(d.id)).map(d=>[d.id,d]));
    runs=new Map(docs.filter(d=>d.typ!=='meta').map(d=>[d.id,d]));runsVer++;
    loaded=true;
    if(sel&&!runs.has(sel)&&mode!=='add'){sel=null}
    if(!deepDone){deepDone=true;try{const q=new URLSearchParams(location.search),o=idJetzt(q.get('open')),so=q.get('sorte');
      if(o&&runs.has(o)){cur=runs.get(o).sorte;try{localStorage.setItem('zb-sorte',cur)}catch(e){}sel=o;mode='view';view='sorten'}
      else if(so&&[...runs.values()].some(x=>x.sorte===so)){view='sorten';cur=so;try{localStorage.setItem('zb-sorte',cur)}catch(e){}}
      if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}}
    render();
    try{zbAfterLoad()}catch(e){console.error('Einrichtung: '+(e&&e.message))}
  },e=>{clearTimeout(timer);loaded=true;$('#main').innerHTML='<div class="empty"><h2>Zugriff verloren</h2>Die Verbindung zum Zuchtbuch wurde beendet. Lade die Seite neu.</div>'});
})();
