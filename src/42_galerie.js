/* ---------- Galerie: alle Fotos aus allen Einträgen ---------- */
let galSorte=null, galGrp='eintrag', galOpen=new Set(), galSeq=[];
function picTs(n){const b=String(n).replace(/\.[A-Za-z0-9]+$/,''),x=b.split('-').pop();if(!x||x.length<6)return null;const t=parseInt(x.slice(0,-3),36);return t>1.5e12&&t<4.2e12?t:null}
function galDat(t){if(!t)return '';const d=new Date(t);return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear()}
/* Album: 'pflanze' | 'glas' | 'alle' */
let galArt='pflanze';
function glasVon(r,name){const L=duftPlants(r);for(let i=0;i<L.length;i++)if(glasFotoNames(r,L[i]).includes(name))return {i,p:L[i]};return null}
function galHtml(){
  const I=window.__zbImg, PH=isPhone(), MONL=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  const alle=[];[...runs.values()].forEach(r=>picsOf(r).forEach((n,i)=>alle.push({r,n,i,t:picTs(n),g:glasVon(r,n)})));
  const nG=alle.filter(x=>x.g).length, all=alle.filter(x=>galArt==='alle'||!!x.g===(galArt==='glas'));
  const SO=[...new Set(all.map(x=>x.r.sorte))].sort((a,b)=>String(a).localeCompare(String(b),'de'));
  if(galSorte&&!SO.includes(galSorte))galSorte=null;
  const L=all.filter(x=>!galSorte||x.r.sorte===galSorte);
  const byT=(a,b)=>(b.t||0)-(a.t||0)||a.i-b.i;
  let G=[];
  if(galGrp==='monat'){const M=new Map();[...L].sort(byT).forEach(x=>{const k=x.t?new Date(x.t).getFullYear()+'-'+String(new Date(x.t).getMonth()).padStart(2,'0'):'ohne';if(!M.has(k))M.set(k,[]);M.get(k).push(x)});
    G=[...M.entries()].map(([k,l])=>({k:'m:'+k,h:k==='ohne'?'Ohne Datum':MONL[+k.slice(5)]+' '+k.slice(0,4),sub:`${l.length} ${l.length===1?'Foto':'Fotos'} · ${new Set(l.map(x=>x.r.id)).size} ${new Set(l.map(x=>x.r.id)).size===1?'Eintrag':'Einträge'}`,l,lab:true}))}
  else{const M=new Map();L.forEach(x=>{if(!M.has(x.r.id))M.set(x.r.id,[]);M.get(x.r.id).push(x)});
    G=[...M.entries()].map(([id,l])=>{const r=l[0].r;l.sort(byT);return {k:'e:'+id,id,h:id,sub:`${esc(r.sorte)} · F${r.gen} · ${r.typ==='batch'?'Batch':'Pflanze'} · ${l.length} ${l.length===1?'Foto':'Fotos'}${l[0].t?' · zuletzt '+galDat(l[0].t):''}`,l,t:l[0].t||0}}).sort((a,b)=>b.t-a.t||a.h.localeCompare(b.h,'de',{numeric:true}))}
  galSeq=[];const PM=new Map();G.forEach(g=>g.l.forEach(x=>{PM.set(x.r.id+'|'+x.i,galSeq.length);galSeq.push([x.r.id,x.i])}));
  const MAX=PH?6:12;
  const tile=(x,lab)=>{const pos=PM.get(x.r.id+'|'+x.i);const u=I?I.get(x.n):null;
    return `<button type="button" class="fg-t" data-lbopen="${x.i}" data-lbid="${esc(x.r.id)}" data-lbseq="${pos}" aria-label="Foto ${esc(x.r.id)} vergrössern">${u?`<img src="${u}" alt="" loading="lazy">`:`<span class="fg-ph">${u===''?'lädt …':'<svg class="i" aria-hidden="true"><use href="#i-foto"/></svg>'}</span>`}<span class="fg-cap">${lab?`<b>${esc(x.r.id)}</b>`:''}${x.g?`<b>${x.g.p.glas?'Glas '+x.g.p.glas:'Glas'}</b>`:''}${x.t?galDat(x.t):''}</span></button>`};
  let hero='';
  if(galGrp==='eintrag'&&L.length>4){const N=[...L].filter(x=>x.t).sort(byT).slice(0,PH?4:6);
    if(N.length>2)hero=`<div class="fg-hero"><div class="fg-hh">Neueste Fotos</div><div class="fg-hs">${N.map(x=>tile(x,true)).join('')}</div></div>`}
  const grp=G.map(g=>{const open=galOpen.has(g.k)||g.l.length<=MAX+1, sh=open?g.l:g.l.slice(0,MAX), rest=g.l.length-sh.length;
    return `<section class="fg-g"><div class="fg-gh"><div><h3>${esc(g.h)}</h3><small>${g.sub}</small></div>${g.id?`<button type="button" class="btn fg-go" data-open="${esc(g.id)}">Eintrag öffnen ›</button>`:''}</div>
      <div class="fg-grid">${sh.map(x=>tile(x,g.lab)).join('')}${rest>0?`<button type="button" class="fg-t fg-more" data-galmore="${esc(g.k)}"><b>+${rest}</b><span>weitere zeigen</span></button>`:''}</div>
      ${galOpen.has(g.k)&&g.l.length>MAX+1?`<button type="button" class="pl-chip" data-galmore="${esc(g.k)}" style="margin-top:8px">▲ weniger zeigen</button>`:''}</section>`}).join('');
  const nE=new Set(all.map(x=>x.r.id)).size;
  const art=`<div class="pl-flt fg-flt" role="group" aria-label="Welche Fotos">${[['pflanze','Pflanzen',alle.length-nG],['glas','Gläser',nG],['alle','Alle',alle.length]].map(a=>`<button type="button" class="pl-chip${galArt===a[0]?' on':''}" aria-pressed="${galArt===a[0]}" data-galart="${a[0]}">${a[1]} <span class="fg-n">${a[2]}</span></button>`).join('')}</div>`;
  const chips=`<div class="pl-flt fg-flt"><button type="button" class="pl-chip${galSorte?'':' on'}" data-galsorte="">Alle Sorten <span class="fg-n">${all.length}</span></button>${SO.map(x=>`<button type="button" class="pl-chip${galSorte===x?' on':''}" data-galsorte="${esc(x)}">${esc(x)} <span class="fg-n">${all.filter(y=>y.r.sorte===x).length}</span></button>`).join('')}</div>
    <div class="pl-flt fg-flt"><span class="hint">Ordnen:</span><button type="button" class="pl-chip${galGrp==='eintrag'?' on':''}" data-galgrp="eintrag">Nach Eintrag</button><button type="button" class="pl-chip${galGrp==='monat'?' on':''}" data-galgrp="monat">Nach Monat</button></div>`;
  return `<div class="d-head gl-head"><div><h2 class="d-id" tabindex="-1" id="dhead" style="font-family:var(--f-head)">Fotos</h2><div class="d-sub">${all.length} ${all.length===1?'Foto':'Fotos'} aus ${nE} ${nE===1?'Eintrag':'Einträgen'}</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  ${alle.length?art:''}${all.length?chips+hero+grp+`<div class="hint" style="margin-top:14px">Foto antippen = gross ansehen. Mit ‹ › oder den Pfeiltasten durch alle Fotos blättern. Neue Pflanzenfotos kommen im Eintrag unter «Bilder» dazu, neue Glasfotos unter «Gläser».</div>`:galArt==='glas'?'<div class="pic-empty" style="margin-top:20px">Noch keine Glasfotos. «Gläser» öffnen → Glas antippen → «Foto aufnehmen».</div>':'<div class="pic-empty" style="margin-top:20px">Noch keine Fotos. Eintrag öffnen → «Bilder» → Foto hinzufügen. Danach erscheint es hier.</div>'}`;
}
function stammHtml(){
  const L=[...runs.values()].filter(isZs).sort((a,b)=>(a.zucht==='aus')-(b.zucht==='aus')||String(a.sorte).localeCompare(String(b.sorte))||(a.order||0)-(b.order||0));
  const row=x=>`<button type="button" class="chip" data-open="${esc(x.id)}"${x.zucht==='aus'?' style="opacity:.55"':''}>${esc(x.id)} · F${x.gen}${x.ausBatch?' · aus '+esc(x.ausBatch):''}${x.zucht==='aus'?' · ausgemustert':''}</button>`;
  const grp=(t,s)=>{const l=L.filter(x=>sexOf(x)===s);if(s===''&&!l.length)return '';return `<div class="sec"><h4>${t} · ${l.filter(x=>x.zucht==='aktiv').length} aktiv</h4>${l.length?`<div class="lin">${l.map(row).join('')}</div>`:'<div class="hint">Noch keine.</div>'}</div>`};
  return `<div class="d-head"><div><h2 class="d-id" tabindex="-1" id="dhead" style="font-family:var(--f-head)">Zuchtstamm</h2><div class="d-sub">Ausgewählte Eltern aus allen Sorten und Batches</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  ${grp('♀ Mütter','f')}${grp('♂ Väter','m')}${grp('Geschlecht offen','')}
  <div class="hint">Neue Zuchtpflanze: Batch öffnen → «Zuchtpflanzen aus diesem Batch». Beim Kreuzen («Neuer Eintrag») stehen die aktiven mit ★ zuoberst, aus allen Sorten. Der Zuchtstamm ist nur ein Verzeichnis, eigene Arbeitsschritte gibt es hier keine.</div>`;
}
async function zsCreate(bid){
  const b=runs.get(bid);if(!b||!db||!canWrite||!zsF)return;
  const name=String(zsF.name||'').trim().replace(/\s+/g,'');if(!name){flash('Name fehlt noch.');return}
  const id=[kuerzel(b.sorte),'F'+b.gen,name].join('-').replace(/[^A-Za-z0-9_.\-]/g,'');
  if(runs.has(id)){flash(id+' gibt es schon. Bitte anderen Namen wählen.');return}
  const order=Math.max(-1,...[...runs.values()].map(r=>r.order||0))+1, seed={};
  ['fem','bx','selb'].forEach(k=>{if(b[k]!==undefined&&b[k]!==''&&b[k]!==null)seed[k]=b[k]});
  const doc={id,order,sorte:b.sorte,linie:b.linie,gen:b.gen,typ:'pflanze',bnr:null,status:'',pheno:name,mutter:b.mutter||'',vater:b.vater||'',muetter2:(b.muetter2||[]).slice(),vaeter2:(b.vaeter2||[]).slice(),...seed,genetik:b.genetik||'',prod:b.prod||'',jahr:b.jahr||'',methode:'',wochen:b.wochen??null,aromen:'',farbe:'',notiz:'',ratings:{vital:null,zwitter:null,uniform:null,wuchs:null,bluete:null,harz:null,aroma:null,stretch:null},startGrow:b.startGrow||'',endeBloom:'',entscheid:'',...(b.eltern?{eltern:true}:{}),ausBatch:b.id,sex:zsF.sex,zucht:'aktiv',zuchtAb:isoToday()};
  try{await db.doc('runs/'+id).set(doc);runs.set(id,doc);runsVer++;zsF=null;render(true);flash(''+id+' steht jetzt als '+(doc.sex==='f'?'Mutter ♀':'Vater ♂')+' im Zuchtstamm.')}
  catch(e){flash('Speichern hat nicht geklappt ('+((e&&e.code)||'Fehler')+').')}
}
