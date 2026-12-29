/* ---------- Beispiel-Zuchtbuch ---------- */
const DEMO_SORTE='Beispielsorte';
async function loadDemo(){
  if(!db||!canWrite)return;
  const d=n=>plIso(Date.now()+n*DAYMS), base=Math.max(-1,...[...runs.values()].map(r=>r.order||0))+1;
  const R=(o)=>Object.assign({order:0,sorte:DEMO_SORTE,linie:DEMO_SORTE,gen:1,typ:'pflanze',bnr:null,status:'',pheno:'',mutter:'',vater:'',muetter2:[],vaeter2:[],genetik:'',prod:'',jahr:'',methode:'',wochen:null,aromen:'',farbe:'',notiz:'',
    ratings:{vital:null,zwitter:null,uniform:null,wuchs:null,bluete:null,harz:null,aroma:null,stretch:null},startGrow:'',endeBloom:'',entscheid:'',demo:true},o);
  const L=[
    R({id:'DEMO-F1-Ph1',order:base,pheno:'Ph1',genetik:'Gekaufte Samen',notiz:'Beispiel: Mutterpflanze. Kräftig, kurze Internodien.|Hat zwei Steckling-Schnitte (unten bei «Stecklinge»).',aromen:'Zitrus, Erde',
      ratings:{vital:4,zwitter:5,uniform:null,wuchs:4,bluete:3,harz:4,aroma:4,stretch:3},wochen:9,
      schnitte:[{nr:1,datum:d(-20),pflanzen:4,endeBloom:'',imPlan:true},{nr:2,datum:d(10),pflanzen:3,endeBloom:'',imPlan:false}]}),
    R({id:'DEMO-F1-Ph2',order:base+1,pheno:'Ph2',genetik:'Gekaufte Samen',notiz:'Beispiel: Vater. Gerade Nummer = Männchen.',ratings:{vital:4,zwitter:5,uniform:null,wuchs:3,bluete:null,harz:3,aroma:3,stretch:2}}),
    R({id:'DEMO-F2-B1',order:base+2,gen:2,typ:'batch',bnr:1,mutter:'DEMO-F1-Ph1',vater:'DEMO-F1-Ph2',genetik:DEMO_SORTE+' F1 Ph1 x '+DEMO_SORTE+' F1 Ph2',
      notiz:'Beispiel: ein laufender Batch, in der Planung aufgenommen.',startGrow:d(-25),imPlan:true,gesaet:24,nachU1:16,nachU2:6,pflanzen:5}),
    R({id:'DEMO-F2-B2',order:base+3,gen:2,typ:'batch',bnr:2,mutter:'DEMO-F1-Ph1',vater:'DEMO-F1-Ph2',genetik:DEMO_SORTE+' F1 Ph1 x '+DEMO_SORTE+' F1 Ph2',
      notiz:'Beispiel: ein geplanter Batch, noch nicht in der Planung. Mit «In Planung aufnehmen» kommt er hinein.'})];
  window.__zbBulk=true;
  try{for(const doc of L){if(!runs.has(doc.id)){await db.doc('runs/'+doc.id).set(doc);runs.set(doc.id,doc)}}}finally{window.__zbBulk=false}
  runsVer++;view='sorten';cur=DEMO_SORTE;lsS('zb-sorte',cur);closeSetup();render(true);flash('Beispiel geladen. Oben kannst du es jederzeit wieder löschen.');
}
async function deleteDemo(){
  if(!db||!canWrite)return;const ids=[...runs.values()].filter(r=>r.demo===true).map(r=>r.id);
  window.__zbBulk=true;try{for(const id of ids){await db.doc('runs/'+id).delete();runs.delete(id)}}finally{window.__zbBulk=false}
  runsVer++;if(cur===DEMO_SORTE)cur=null;lsS('zb-sorte','');render(true);flash('Beispiel gelöscht.');
}

/* ---------- Hinweise oben: Beispiel, Sichern ---------- */
function zbBars(){
  let h='';const all=[...runs.values()];
  if(all.some(r=>r.demo===true))h+=`<div class="notice zb-bar">Das ist ein <b>Beispiel</b> zum Ausprobieren.${canWrite?` <button type="button" class="btn" data-demo="del">Beispiel löschen</button>`:''}</div>`;
  if(pq.length&&pqZu)h+=`<div class="notice zb-bar"><b>${pq.length} ${pq.length===1?'Foto wartet':'Fotos warten'}</b> noch auf OneDrive. <button type="button" class="btn primary" data-pq="show">Ablegen</button></div>`;
  const real=all.filter(r=>r.demo!==true).length;
  if(real&&canWrite&&!window.__ZB_DESKTOP&&!(window.__zbDirOn&&window.__zbDirOn())){
    const now=Date.now(),last=+lsG('zb-last-backup')||0;let first=+lsG('zb-first-data')||0;if(!first){first=now;lsS('zb-first-data',String(now))}
    const ref=Math.max(last,first), snooze=+lsG('zb-backup-snooze')||0, days=Math.floor((now-ref)/DAYMS);
    if(days>=7&&now>snooze)h+=`<div class="notice zb-bar">${last?`Letzte Sicherung vor <b>${Math.floor((now-last)/DAYMS)} Tagen</b>.`:'Du hast noch <b>nie gesichert</b>.'} Eine Sicherung schützt vor Datenverlust und gleicht Handy und PC ab. <button type="button" class="btn primary" data-bk="now">Jetzt sichern</button> <button type="button" class="btn" data-bk="later">Morgen</button></div>`;
  }
  return h;
}

/* ---------- Tour ---------- */
const TOUR=[
  {sel:['#zbnav [data-go=btnHeute]','#btnHeute'],t:'Heute',x:'Termine, Belegung der Schränke und was gerade läuft. Eine Samentüte antippen öffnet die Sorte.'},
  {sel:['#zbnav [data-go=btnSorten]','#btnSorten'],t:'Sorten',x:'Register mit allen Sorten. Jede Karte ist eine Pflanze oder ein Batch.'},
  {sel:['#zbnav [data-go=btnAdd]','#btnAdd'],t:'Neu eintragen',x:'Neue Pflanze oder neuen Batch anlegen. Eine neue Sorte entsteht dabei automatisch.'},
  {sel:['#zbnav [data-go=btnPlan]','#btnPlan'],t:'Planung',x:'Jahresansicht deiner Schränke und die Agenda. Einträge kommen mit «In Planung aufnehmen» hinein.'},
  {sel:['#q'],t:'Suchen',x:'Findet Einträge in allen Sorten: Name, Linie, Genetik, Aromen und Notizen.'},
  {sel:['#zbnav [data-go=btnSet]','#btnSet'],t:'Einstellungen',x:'Sichern, laden, frühere Stände, Passwort und Hilfe. Regelmässig sichern, dann schläft auch das Zuchtbuch ruhig.'}];
let tourI=-1;
function tourEl(st){for(const s of st.sel){const e=document.querySelector(s);if(e&&e.offsetParent!==null&&e.getClientRects().length)return e}return null}
function startTour(){closeSetup();closeAll();tourI=0;tourShow()}
function endTour(){tourI=-1;const b=document.getElementById('tour');if(b)b.remove();window.removeEventListener('resize',tourShow)}
function tourShow(){
  if(tourI<0)return;while(tourI<TOUR.length&&!tourEl(TOUR[tourI]))tourI++;
  if(tourI>=TOUR.length){endTour();return}
  const st=TOUR[tourI],el=tourEl(st);el.scrollIntoView({block:'nearest'});const r=el.getBoundingClientRect(),vh=window.innerHeight,vw=window.innerWidth;
  let b=document.getElementById('tour');if(!b){b=document.createElement('div');b.id='tour';document.body.appendChild(b);
    b.addEventListener('click',ev=>{const k=ev.target.closest('[data-tg]');if(!k)return;if(k.dataset.tg==='n'){tourI++;tourShow()}else endTour()});window.addEventListener('resize',tourShow)}
  const last=tourI===TOUR.length-1;
  b.innerHTML=`<div class="zt-ring" style="left:${r.left-6}px;top:${r.top-6}px;width:${r.width+12}px;height:${r.height+12}px"></div>
   <div class="zt-box" role="dialog" aria-live="polite" style="visibility:hidden;left:${Math.max(8,Math.min(vw-328,r.left))}px"><div class="su-st">${tourI+1} von ${TOUR.length}</div><b>${st.t}</b><p>${st.x}</p>
   <div class="su-nav"><button type="button" class="btn" data-tg="x">Beenden</button><button type="button" class="btn primary" data-tg="n">${last?'Fertig':'Weiter'}</button></div></div>`;
  const bx=b.querySelector('.zt-box'),bh=bx.offsetHeight,below=r.bottom+12+bh<vh-8;
  bx.style.top=(below?r.bottom+12:Math.max(8,r.top-12-bh))+'px';bx.style.visibility='visible';
}

function zbAfterLoad(){
  if(!canWrite||su)return;
  if(!runs.size&&!(planDoc&&planDoc.setup)&&!lsG('zb-setup-seen'))openSetup(1);
}

