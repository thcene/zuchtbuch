/* ---------- Pakete ---------- */
const STAT=[['geplant','geplant'],['laeuft','läuft'],['ausgewertet','ausgewertet'],['abgeschlossen','abgeschlossen']];
let activeOnly=false;try{activeOnly=localStorage.getItem('zb-act')==='1'}catch(e){}
let pkOpen={};try{pkOpen=JSON.parse(localStorage.getItem('zb-pk')||'{}')||{}}catch(e){pkOpen={}}
function ratedN(r){return TRAITS.filter(t=>typeof (r.ratings||{})[t[0]]==='number').length}
function statOf(r){
  if(STAT.some(s=>s[0]===r.status))return r.status;
  if(r.entscheid==='weiter'||r.entscheid==='beenden')return 'abgeschlossen';
  if(ratedN(r)>0)return 'ausgewertet';
  return r.startGrow?'laeuft':'geplant';
}
const statLabel=k=>(STAT.find(s=>s[0]===k)||[k,k])[1];
function pkList(sorte,linie,gen){return [...runs.values()].filter(r=>r.typ==='batch'&&r.sorte===sorte&&r.linie===linie&&r.gen===gen).sort((a,b)=>(a.order||0)-(b.order||0))}
function bnrOf(r){if(typeof r.bnr==='number')return r.bnr;return pkList(r.sorte,r.linie,r.gen).findIndex(x=>x.id===r.id)+1}
function pkStat(list){
  const w=list.filter(r=>ratedN(r)>=3), n=w.length;
  let lvl='off',txt='noch keine Daten',note='Noch kein Batch mit mindestens 3 bewerteten Merkmalen.';
  if(n===1){lvl='rot';txt='Tendenz';note='Nur 1 Batch mit Daten. Gut zum Beobachten, mit Vorsicht kreuzen.'}
  else if(n===2){lvl='gelb';txt='Hinweis';note='2 Batches mit Daten. Ein Muster zeichnet sich ab, ein dritter Batch würde es absichern.'}
  else if(n>=3){lvl='gruen';txt='Belastbar';note=n+' Batches mit Daten, sie zeigen ein ähnliches Bild.'}
  if(n>=2){
    const off=TRAITS.filter(t=>{const v=w.map(r=>(r.ratings||{})[t[0]]).filter(x=>typeof x==='number');return v.length>=2&&Math.max(...v)-Math.min(...v)>=2}).map(t=>t[1]);
    if(off.length){note='Die Batches weichen ab bei: '+off.join(', ')+'. Noch einen Batch dazunehmen, bevor du entscheidest.';if(lvl==='gruen'){lvl='gelb';txt='Hinweis'}}
  }
  const means=list.map(mean).filter(x=>x!=null);
  const avg=means.length?means.reduce((a,b)=>a+b,0)/means.length:null;
  const strip=TRAITS.map(t=>{const v=list.map(r=>(r.ratings||{})[t[0]]).filter(x=>typeof x==='number');return v.length?v.reduce((a,b)=>a+b,0)/v.length:null});
  return {n,lvl,txt,note,avg,strip};
}
const ampHtml=ps=>ps.lvl==='off'?'':`<span class="amp ${ps.lvl}" title="${esc(ps.note)}"><i></i>${esc(ps.txt)}</span>`;
const pkKey=(sorte,linie,gen)=>JSON.stringify([sorte,linie,gen]);
function pkIsClosed(list){return list.length>0&&list.every(r=>statOf(r)==='abgeschlossen')}
function pkIsOpen(key,list){return key in pkOpen?!!pkOpen[key]:!pkIsClosed(list)}
function pkToggle(key){
  let k;try{k=JSON.parse(key)}catch(e){return}
  const list=pkList(k[0],k[1],k[2]);pkOpen[key]=!pkIsOpen(key,list);
  try{localStorage.setItem('zb-pk',JSON.stringify(pkOpen))}catch(e){}
  renderMain();
}
function browHtml(r){
  const a=mean(r), e=r.entscheid||'', f=inbreed(r), q=fq(f), st=statOf(r);
  return `<button type="button" class="card brow ${r.typ} iz-${q[0]}${r.id===sel?' sel':''}" data-id="${esc(r.id)}" title="Inzucht ${fmtF(f)} (${q[1]})"><span class="c-top"><span class="id"><span class="bn">B${bnrOf(r)}</span>${esc(r.id)}</span>${e?`<span class="pill ${e}">${esc((ENT.find(x=>x[0]===e)||[])[1])}</span>`:''}</span><span class="c-foot"><span class="st s-${st}"><i></i>${statLabel(st)}</span><span>Ø <b>${a==null?'–':a.toFixed(1)}</b></span></span></button>`;
}
const planned=(sorte,linie,gen)=>[...runs.values()].filter(r=>r.typ==='batch'&&r.sorte===sorte&&r.linie===linie&&r.gen===gen&&statOf(r)==='geplant').sort((a,b)=>(a.order||0)-(b.order||0));
function plannedSec(f){
  const pl=f.sorte&&f.linie?planned(f.sorte.trim(),f.linie.trim(),f.gen):[];
  if(!pl.length)return '';
  return `<div class="sec" style="margin-top:0;margin-bottom:14px;padding:10px 12px;border:1px solid var(--accent);border-radius:10px"><h4>Geplante Batches starten</h4><div class="hint" style="margin-bottom:8px">Es gibt schon ${pl.length} geplante${pl.length===1?'n':''} Batch${pl.length===1?'':'es'} in F${f.gen} · ${esc(f.linie)}. Starte lieber einen davon, statt einen neuen anzulegen. Das setzt «Start Grow» auf heute.</div><div class="pk-chips">${pl.map(r=>`<button type="button" class="btn" data-actb="${esc(r.id)}">▶ B${bnrOf(r)} · ${esc(r.id)} starten</button>`).join('')}</div></div>`;
}
function paketHtml(sorte,linie,gen,list){
  const key=pkKey(sorte,linie,gen), ps=pkStat(list), open=pkIsOpen(key,list), closed=pkIsClosed(list);
  const strip=ps.strip.map((v,i)=>`<i class="${v?'lv'+Math.round(v):''}" title="${esc(TRAITS[i][1])}: ${v==null?'–':v.toFixed(1)}"></i>`).join('');
  const head=`<div class="pk-h"><span class="pk-t">${list.length} Batch${list.length===1?'':'es'}${closed?' <small>· abgeschlossen</small>':''}</span>${ampHtml(ps)}</div>
    ${ps.avg==null?'':`<div class="strip" title="Durchschnitt über alle Batches des Pakets">${strip}</div>`}
    <div class="c-foot"><span>${ps.avg==null?'noch nicht bewertet':'Paket-Ø <b>'+ps.avg.toFixed(1)+'</b>'}</span><button type="button" class="pk-tg" data-pkt="${esc(key)}" aria-expanded="${open}">${open?'zuklappen':'aufklappen'}</button></div>`;
  let body;
  if(open)body=`<div class="pk-rows">${list.map(r=>detOn?card(r):browHtml(r)).join('')}</div>${ps.lvl==='off'?'':`<div class="pk-note">${esc(ps.note)}</div>`}`;
  else body=`<div class="pk-chips">${list.map(r=>{const st=statOf(r);return `<button type="button" class="pk-chip s-${st}" data-open="${esc(r.id)}" title="${esc(r.id)} · ${statLabel(st)}"><i></i>B${bnrOf(r)}</button>`}).join('')}</div>`;
  const add=canWrite?`<button class="add pk-add" type="button" data-addpk="${esc(linie)}" data-g="${gen}" data-ps="${esc(sorte)}">+ Batch${planned(sorte,linie,gen).length?' · '+planned(sorte,linie,gen).length+' geplant starten':''}</button>`:'';
  return `<div class="pk">${head}${body}${add}</div>`;
}
function pkSecHtml(r){
  if(r.typ!=='batch')return '';
  const list=pkList(r.sorte,r.linie,r.gen), ps=pkStat(list), st=statOf(r), dis=canWrite?'':' disabled';
  const chip=x=>`<button type="button" class="pk-chip s-${statOf(x)}${x.id===r.id?' on':''}" data-open="${esc(x.id)}" title="${esc(x.id)} · ${statLabel(statOf(x))}"><i></i>B${bnrOf(x)}</button>`;
  return `<div class="sec"><h4>Paket</h4>
   <div class="hint">Batch <b>B${bnrOf(r)}</b> von ${list.length} in F${r.gen} · ${esc(r.linie)}.</div>
   <div style="margin-top:6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${ampHtml(ps)}${ps.avg==null?'':`<span class="hint">Paket-Ø ${ps.avg.toFixed(1)}</span>`}</div>
   ${ps.lvl==='off'?'':`<div class="pk-note" style="margin-top:4px">${esc(ps.note)}</div>`}
   <div class="pk-chips" style="margin-top:8px">${list.map(chip).join('')}</div>
   <div class="lbl" style="margin-top:12px">Status dieses Batches</div>
   <div class="seg s4" style="margin-top:4px">${STAT.map(x=>`<button type="button" class="stb" data-stat="${x[0]}" aria-pressed="${r.status===x[0]}"${dis}>${x[1]}</button>`).join('')}</div>
   <div class="hint" style="margin-top:6px">${STAT.some(x=>x[0]===r.status)?'Von dir gesetzt. Nochmal tippen = wieder automatisch.':'Automatisch: <b>'+statLabel(st)+'</b> (aus Noten, Start Grow und Entscheid). Tippen setzt es fest.'}</div>
   <div style="margin-top:10px"><button class="btn" type="button" data-addpk="${esc(r.linie)}" data-g="${r.gen}" data-ps="${esc(r.sorte)}"${dis}>+ Weiterer Batch in dieses Paket</button></div></div>`;
}
function card(r){
  const strip=TRAITS.map(t=>{const v=(r.ratings||{})[t[0]];return `<i class="${v?'lv'+v:''}" title="${esc(t[1])}: ${v||'–'}"></i>`}).join('');
  const a=mean(r), e=r.entscheid||'', f=inbreed(r), q=fq(f);
  let det='';
  if(detOn){
    let par='';
    if(r.typ==='batch'&&(r.mutter||r.vater))par=`<div class="par">${esc(pheno(r.mutter,r.sorte))} ♀ × ${esc(pheno(r.vater,r.sorte))} ♂</div>`;
    det=par+`<div class="c-foot"><span class="fq ${q[0]}"><i></i>Inzucht <b>${fmtF(f)}</b></span></div>${shCard(r)}${metaCard(r)}`
      +(r.typ==='batch'&&r.aromen?`<div class="c-note">${esc(r.aromen)}</div>`:'')
      +(()=>{const n=noteItems(r.notiz);if(!n.length)return '';const shown=n.slice(0,3).map(noteLi).join('');const more=n.length>3?`<li class="more">+ ${n.length-3} weitere in der Karte</li>`:'';return `<div class="c-notes"><b>Notizen</b><ul>${shown}${more}</ul></div>`})();
  }
  return `<button type="button" class="card ${r.typ}${r.id===sel?' sel':''} iz-${q[0]}" data-id="${esc(r.id)}" title="Inzucht ${fmtF(f)} (${q[1]})">
    ${picCard(r)}<div class="c-top"><span class="id">${esc(r.id)}</span><span class="pill ${e}">${e?esc((ENT.find(x=>x[0]===e)||[])[1]):'offen'}</span></div>
    <div class="role">${esc(role(r))}</div>
    <div class="strip">${strip}</div>
    <div class="c-foot"><span>Ø <b>${a==null?'–':a.toFixed(1)}</b></span>${parseFloat(r.wochen)>0?`<span>Blüte <b>${wkS(r.wochen)}</b> Wo.</span>`:''}</div>${det}</button>`;
}
function renderMain(){
  const m=$('#main');
  if(!loaded){return}
  const s=sorten();document.body.dataset.view=such&&cur?'suche':cur&&view==='sorten'?'sorten':'heute';
  if(!cur){m.innerHTML=`<div class="empty"><h2>Das Zuchtbuch ist noch leer</h2>Leg die erste Pflanze an. Auch die grösste Genetik hat mal mit einer Zeile angefangen.${canWrite?`<div class="su-col" style="max-width:320px;margin:16px auto 0"><button type="button" class="btn primary" data-setup="1">Einrichten (Schränke, Zahlen)</button><button type="button" class="btn" data-demo="load">Beispiel ansehen</button><button type="button" class="btn" data-tour="1">Kurze Tour</button></div>`:''}</div>`;return}
  if(such||view==='heute'){hovHide();const h=such?suchHtml():heuteHtml();m.innerHTML=h;return}
  const list=s.get(cur);
  const lines=[];list.forEach(r=>{if(!lines.includes(r.linie))lines.push(r.linie)});
  let hidden=0;
  const gTop=Math.min(7,Math.max(3,...list.map(r=>r.gen+1)));
  let html=`<div class="boardwrap"><div class="board" style="--cols:repeat(${gTop},minmax(140px,1fr))${gTop<7?` repeat(${7-gTop},34px)`:''}"><div class="gens">${GENS.map(g=>`<div class="gh${g>gTop?' nar':''}"><b>F${g}</b><span>${GLABEL[g]}</span></div>`).join('')}</div>`;
  lines.forEach(l=>{
    const items=list.filter(r=>r.linie===l&&!(r.typ==='batch'&&statOf(r)==='geplant'));
    const maxGen=Math.max(...items.map(r=>r.gen));
    const bAll=items.filter(r=>r.typ==='batch');
    if(activeOnly&&bAll.length&&bAll.every(r=>statOf(r)==='abgeschlossen')){hidden++;return}
    html+=`<section class="lane"><div class="lane-head"><h3>${esc(l)}</h3><span>${items.filter(r=>r.typ==='batch').length} Batches · ${items.filter(r=>r.typ==='pflanze').length} Pflanzen</span></div><div class="grid">`;
    GENS.forEach(g=>{
      const cell=items.filter(r=>r.gen===g).sort((a,b)=>(a.typ==='batch'?0:1)-(b.typ==='batch'?0:1)||(a.order||0)-(b.order||0));
      let inner='',cls='cell';
      const bl=cell.filter(r=>r.typ==='batch'), pl=cell.filter(r=>r.typ!=='batch');
      const pln=list.filter(r=>r.linie===l&&r.typ==='batch'&&r.gen===g&&statOf(r)==='geplant');
      const planHtml=pln.length?`<div class="pk-plan"><span>Geplant, noch nicht gestartet:</span>${pln.map(r=>`<button type="button" class="chip" data-plan="${esc(r.id)}">${esc(r.id)}</button>`).join('')}<div class="hint">Antippen und oben den Status setzen (läuft, ausgewertet, abgeschlossen). Dann erscheint der Batch im Kasten.</div></div>`:'';
      if(cell.length)inner=(bl.length?paketHtml(cur,l,g,bl):'')+pl.map(card).join('');
      else if(g===maxGen+1&&canWrite)inner=`<button class="add" type="button" data-add="${esc(l)}" data-g="${g}">+ F${g} anlegen${planned(cur,l,g).length?' · '+planned(cur,l,g).length+' geplant starten':''}</button>`;
      else{inner='<div class="future"></div>';cls+=' dim'}
      if(pln.length)cls=cls.replace(' dim','');
      html+=`<div class="${cls}" data-gl="F${g}"><div class="cell-gl">F${g} · ${GLABEL[g]}</div>${inner}${planHtml}</div>`;
    });
    html+='</div></section>';
  });
  if(hidden)html+=`<div class="pk-closed">${hidden} abgeschlossene Linie${hidden===1?'':'n'} ausgeblendet (Filter «Nur aktive»).</div>`;
  html+=`</div></div><details class="more-l"><summary>So liest du die Karten</summary><div class="legend" style="margin-top:4px"><span>Streifen = ${TRAITS.length} Merkmale:</span><span class="strip">${'<i class="lv1"></i><i class="lv2"></i><i class="lv3"></i><i class="lv4"></i><i class="lv5"></i><i></i><i></i>'}</span><span>hell = schwach, dunkel = stark, grau = nicht bewertet. Die Duftkarte (Endprodukt) zählt zusätzlich im Ø. Der graue Kasten ist ein Paket: alle Batches einer Linie in einer Generation, ohne Obergrenze. Ampel: rot = Tendenz (1 Batch mit Daten), gelb = Hinweis (2 Batches, oder sie weichen ab), grün = belastbar (3 oder mehr mit ähnlichem Bild). Ein Batch zählt, sobald 3 Merkmale bewertet sind. Farbe am linken Rand = Inzucht (Verwandtschaft der Eltern, aus dem Stammbaum berechnet): blau bis 12,5 %, violett bis 25 %, magenta bis 49,9 %, bordeaux ab 50 %. Den genauen Wert zeigt die Sortenkarte oder der Schalter «Details auf Karten».</span></div></details>`;
  hovHide();m.innerHTML=html;
}

