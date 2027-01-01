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
/* Namen ändern: Pflanze oder Batch, Linie, Sorte */
let zsRen=null; // {id, was:'ich'|'linie'|'sorte', name, kurz, err}
const idJetzt=x=>x&&!runs.has(x)?([...runs.values()].find(r=>(r.altIds||[]).includes(x))||{}).id||x:x; // alter Name → heutige ID
const renKurz=r=>r.id.split('-')[0];
const renName=r=>r.pheno||r.id.split('-').slice(2).join('-')||(r.typ==='batch'?'B'+bnrOf(r):'');
function renStart(was){const r=runs.get(sel);if(r)zsRen={id:sel,was,name:was==='ich'?renName(r):r[was]||'',kurz:renKurz(r),err:''}}
function renSec(r){
  if(!canWrite)return '';
  const ich=r.typ==='batch'?'Batch':'Pflanze',Z=zsRen&&zsRen.id===r.id?zsRen:null;
  if(!Z)return `<div class="sec"><h4>Namen</h4>${[['ich',ich,renName(r)||r.id],['linie','Linie',r.linie],['sorte','Sorte',r.sorte]].map(([k,l,n])=>`<div class="ren-z"><span><small>${l}</small>${esc(n)}</span><button type="button" class="btn" data-ren="${k}" aria-label="${l} umbenennen">Ändern</button></div>`).join('')}</div>`;
  const nS=[...runs.values()].filter(x=>x.sorte===r.sorte),nL=nS.filter(x=>x.linie===r.linie),zahl=n=>n+(n===1?' Eintrag':' Einträge');
  const T={ich:[ich,'Fotos, Noten und Nachkommen ziehen mit.'+(r.typ==='pflanze'?' Geschlecht bitte danach kurz prüfen.':' Die Batch-Nummer B'+bnrOf(r)+' bleibt.')],linie:['Linie','Gilt für '+zahl(nL.length)+' dieser Linie.'],sorte:['Sorte','Gilt für '+zahl(nS.length)+' dieser Sorte. Logo, Fotos und Nachkommen ziehen mit.']}[Z.was];
  return `<div class="sec"><h4>${T[0]} umbenennen</h4><div class="fld"><label for="ren-name">Neuer Name</label><input id="ren-name" data-renn="1" maxlength="40" autocomplete="off" value="${esc(Z.name)}"></div>
    ${Z.was==='sorte'?`<div class="fld"><label for="ren-kurz">Kürzel in den Nummern (z. B. ${esc(renKurz(r))}-F${r.gen})</label><input id="ren-kurz" data-renk="1" maxlength="6" autocomplete="off" value="${esc(Z.kurz)}"></div>`:''}
    ${Z.err?`<div class="hint" role="alert" style="color:var(--bad);margin-bottom:8px">${esc(Z.err)}</div>`:''}
    <div class="two"><button type="button" class="btn primary" data-ren="ok">Speichern</button><button type="button" class="btn" data-ren="no">Abbrechen</button></div>
    <div class="hint" style="margin-top:6px">${esc(T[1])}</div></div>`;
}
async function renDo(){
  const Z=zsRen,r=Z&&runs.get(Z.id);if(!r||!canWrite)return;
  const fehler=t=>{Z.err=t;renderLayer(true)},alle=[...runs.values()],gleich=(a,b)=>String(a||'').toLowerCase()===String(b||'').toLowerCase();
  const name=String(Z.name||'').trim().replace(/\s+/g,Z.was==='ich'?'':' ');
  let L,feld=null,msg,auf=r.id;
  if(Z.was==='ich'){
    const sauber=name.replace(/[^A-Za-z0-9_.\-]/g,'');
    if(!sauber){fehler('Name fehlt noch. Er braucht mindestens einen Buchstaben oder eine Zahl.');return}
    if(name===renName(r)){zsRen=null;renderLayer(true);return}
    const id=[renKurz(r),'F'+r.gen,sauber].join('-');
    if(id!==r.id&&runs.has(id)){fehler(id+' gibt es schon. Bitte anderen Namen wählen.');return}
    L=[{alt:r.id,neu:id,name}];auf=id;msg=r.id+' heisst jetzt '+id+'.';
  }else if(!name){fehler('Name fehlt noch.');return}
  else if(Z.was==='linie'){
    if(name===r.linie){zsRen=null;renderLayer(true);return}
    if(alle.some(x=>x.sorte===r.sorte&&x.linie!==r.linie&&gleich(x.linie,name))){fehler('Die Linie «'+name+'» gibt es bei dieser Sorte schon. Bitte anderen Namen wählen.');return}
    L=alle.filter(x=>x.sorte===r.sorte&&x.linie===r.linie).map(x=>({alt:x.id,neu:x.id}));feld=d=>{d.linie=name};msg='Die Linie heisst jetzt '+name+'.';
  }else{
    const k0=renKurz(r),k=String(Z.kurz||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase()||k0,neuK=!gleich(k,k0);
    if(name===r.sorte&&!neuK){zsRen=null;renderLayer(true);return}
    if(alle.some(x=>x.sorte!==r.sorte&&gleich(x.sorte,name))){fehler('Die Sorte «'+name+'» gibt es schon. Bitte anderen Namen wählen.');return}
    if(neuK&&alle.some(x=>x.sorte!==r.sorte&&gleich(renKurz(x),k))){fehler('Das Kürzel '+k+' braucht schon eine andere Sorte.');return}
    const neu=x=>neuK&&renKurz(x)===k0?k+x.id.slice(k0.length):x.id,vor=r.sorte;
    L=alle.filter(x=>x.sorte===vor).map(x=>({alt:x.id,neu:neu(x)}));auf=neu(r);
    feld=d=>{d.sorte=name;if(name!==vor)d.sorteAlt=[...new Set((d.sorteAlt||[]).concat(vor))].filter(x=>x!==name)};msg='Die Sorte heisst jetzt '+name+'.';
  }
  await Promise.all([...queue.values()]);
  const vor=r.sorte;
  if(Z.was==='sorte'){cur=name;try{localStorage.setItem('zb-sorte',cur)}catch(e){}}
  if(!window.__zbLocal.rename(L,feld,'Vor dem Umbenennen von '+(Z.was==='ich'?r.id:Z.was==='linie'?r.linie:vor))){if(Z.was==='sorte')cur=vor;fehler('Umbenennen hat nicht geklappt. Eine der neuen Nummern gibt es schon.');return}
  if(Z.was==='sorte'&&name!==vor){logoUmzug(vor,name);if(plSorte===vor)plSorte=name}
  zsRen=null;openCard(auf);flash(msg);
}
