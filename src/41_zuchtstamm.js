/* ---------- Zuchtstamm: ausgewählte Eltern, losgelöst vom Batch ----------
   Eine Pflanze aus einem Batch wird zur eigenen Karte (typ pflanze) mit ausBatch, sex ('f'/'m'), zucht ('aktiv'/'aus').
   Eltern und Genetik kommen vom Batch, damit Stammbaum und Inzucht stimmen. Geht über alle Sorten. */
const phNo=p=>{const m=String(p.pheno||p.id).match(/(\d+)\s*$/);return m?+m[1]:null};
function sexOf(p){if(p.sex==='f'||p.sex==='m')return p.sex;if(p.fem)return 'f';const n=phNo(p);return n==null?'':(n%2?'f':'m')}
const isZs=p=>p.typ==='pflanze'&&(p.zucht==='aktiv'||p.zucht==='aus');
const isoToday=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
let zsF=null;
function zsNext(b,sex){const used=new Set([...runs.values()].filter(x=>x.typ==='pflanze'&&x.sorte===b.sorte&&x.gen===b.gen).map(phNo).filter(n=>n!=null));let n=sex==='m'?2:1;while(used.has(n))n+=2;return 'Ph'+n}
function zsBatchSec(b){
  const L=[...runs.values()].filter(x=>x.ausBatch===b.id).sort((p,q)=>(p.order||0)-(q.order||0));
  const fem=!!seedOf(b).fem;
  if(!zsF||zsF.bid!==b.id){const sx=fem?'f':'m';zsF={bid:b.id,sex:sx,name:zsNext(b,sx)}}
  const list=L.length?`<div class="lin" style="margin-bottom:10px">${L.map(x=>`<button type="button" class="chip" data-open="${esc(x.id)}"${x.zucht!=='aktiv'?' style="opacity:.55"':''}>${sexOf(x)==='f'?'♀':sexOf(x)==='m'?'♂':'?'} ${esc(x.pheno||x.id)}${x.zucht==='aus'?' · ausgemustert':isZs(x)?'':' · nicht im Zuchtstamm'}</button>`).join('')}</div>`:'';
  const f=canWrite?`<div class="two"><div class="fld"><label for="zs-name">Name der Pflanze</label><input id="zs-name" data-zsn="1" value="${esc(zsF.name)}"></div>
    <div class="fld"><span class="lbl">Geschlecht</span><div class="radio"><button type="button" data-zsx="f" aria-pressed="${zsF.sex==='f'}">♀ Weibchen</button><button type="button" data-zsx="m" aria-pressed="${zsF.sex==='m'}">♂ Männchen</button></div></div></div>
    <button type="button" class="btn primary" data-zsadd="${esc(b.id)}"><svg class="i" aria-hidden="true"><use href="#i-stamm"/></svg>Als Zuchtpflanze übernehmen</button>
    <div class="hint" style="margin-top:6px">${fem?'Fem-Batch: alles Weibchen. Als Vater geht so eine Pflanze nur umgedreht (beim Kreuzen «Fem-Kreuzung» anschalten).':'Vorschlag nach deiner Regel: gerade Nummer = ♂, ungerade = ♀.'} Jederzeit möglich, nicht erst bei der Ernte. Die Pflanze bekommt eine eigene Karte und bleibt im Zuchtstamm, auch wenn der Batch fertig ist.</div>`:'';
  return `<div class="sec"><h4>Zuchtpflanzen aus diesem Batch</h4>${list}${f}</div>`;
}
function zsPlantSec(r){
  if(r.typ!=='pflanze')return '';
  if(!isZs(r))return canWrite?`<div class="sec"><h4>Zuchtstamm</h4><button type="button" class="btn" data-zsset="zucht|aktiv"><svg class="i" aria-hidden="true"><use href="#i-stamm"/></svg>In den Zuchtstamm aufnehmen</button></div>`:'';
  const dis=canWrite?'':' disabled', sx=sexOf(r), b=r.ausBatch&&runs.get(r.ausBatch);
  return `<div class="sec"><h4>Zuchtstamm</h4>
    ${r.ausBatch||r.zuchtAb?`<div class="lin" style="margin-bottom:8px">${r.ausBatch?`<span class="hint">Aus Batch:</span>${b?`<button type="button" class="chip" data-open="${esc(b.id)}">${esc(b.id)}</button>`:`<span class="chip">${esc(r.ausBatch)}</span>`}`:''}${r.zuchtAb?`<span class="hint">ausgewählt am ${esc(fmtDat(r.zuchtAb))}</span>`:''}</div>`:''}
    <div class="two"><div class="fld"><span class="lbl">Geschlecht</span><div class="radio"><button type="button" data-zsset="sex|f" aria-pressed="${sx==='f'}"${dis}>♀ Weibchen</button><button type="button" data-zsset="sex|m" aria-pressed="${sx==='m'}"${dis}>♂ Männchen</button></div></div>
    <div class="fld"><span class="lbl">Status</span><div class="radio"><button type="button" data-zsset="zucht|aktiv" aria-pressed="${r.zucht==='aktiv'}"${dis}>aktiv</button><button type="button" data-zsset="zucht|aus" aria-pressed="${r.zucht==='aus'}"${dis}>ausgemustert</button></div></div></div>
    <div class="hint" style="margin-top:6px">aktiv = Steckling oder Pflanze ist da. Ausgemustert bleibt für Stammbaum und Inzucht erhalten.</div>
    ${canWrite?`<button type="button" class="btn" data-zsweg="1" style="margin-top:10px">Aus Zuchtstamm nehmen</button><div class="hint" style="margin-top:6px">Aus Versehen aufgenommen? Die Karte mit Fotos, Noten und Notizen bleibt, nur der Eintrag im Zuchtstamm geht weg.</div>`:''}</div>`;
}
/* Pflanze umbenennen (Tippfehler) */
let zsRen=null;
const idJetzt=x=>x&&!runs.has(x)?([...runs.values()].find(r=>(r.altIds||[]).includes(x))||{}).id||x:x; // alter Name → heutige ID
function renSec(r){
  if(r.typ!=='pflanze'||!canWrite)return '';
  if(!zsRen||zsRen.id!==r.id)return `<div class="sec"><h4>Name</h4><button type="button" class="btn" data-ren="ask">Name ändern</button></div>`;
  return `<div class="sec"><h4>Name</h4><div class="fld"><label for="ren-name">Neuer Name der Pflanze</label><input id="ren-name" data-renn="1" maxlength="40" autocomplete="off" value="${esc(zsRen.name)}"></div>
    ${zsRen.err?`<div class="hint" role="alert" style="color:var(--bad);margin-bottom:8px">${esc(zsRen.err)}</div>`:''}
    <div class="two"><button type="button" class="btn primary" data-ren="ok">Speichern</button><button type="button" class="btn" data-ren="no">Abbrechen</button></div>
    <div class="hint" style="margin-top:6px">Fotos, Noten und Nachkommen ziehen mit. Geschlecht bitte danach kurz prüfen.</div></div>`;
}
async function renDo(){
  const r=zsRen&&runs.get(zsRen.id);if(!r||!canWrite)return;
  const alt=r.id,name=String(zsRen.name||'').trim().replace(/\s+/g,''),sauber=name.replace(/[^A-Za-z0-9_.\-]/g,'');
  const fehler=t=>{zsRen.err=t;renderLayer(true)};
  if(!sauber){fehler('Name fehlt noch. Er braucht mindestens einen Buchstaben oder eine Zahl.');return}
  if(name===r.pheno){zsRen=null;renderLayer(true);return}
  const id=[alt.split('-')[0],'F'+r.gen,sauber].join('-');
  if(id!==alt&&runs.has(id)){fehler(id+' gibt es schon. Bitte anderen Namen wählen.');return}
  await Promise.all([...queue.values()]);
  if(!window.__zbLocal.rename(alt,id,name)){fehler('Umbenennen hat nicht geklappt.');return}
  zsRen=null;openCard(id);flash(alt+' heisst jetzt '+id+'.');
}
