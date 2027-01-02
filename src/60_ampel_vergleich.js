/* ---------- Offene Punkte auf «Heute»: höchstens 3 Zeilen, Dringendes zuerst ---------- */
let ampAlle=false;
function offenePunkte(){
  const L=[], jetzt=Date.now();
  runs.forEach(r=>{
    const st=statOf(r), n=zwListe(r).length;
    if(n&&st!=='abgeschlossen'){
      if(zwOffen(r))L.push({p:0,c:'bad',id:r.id,t:'be',a:r.id+': Zwitter offen oder unsicher',b:'Pollen möglich. Samen aus diesem Zelt prüfen.'});
      else if(!r.entscheid)L.push({p:2,c:'warn',id:r.id,t:'be',a:r.id+': '+n+' Zwitter notiert',b:'Nichts geöffnet, Entscheid noch offen.'})}
    if(r.typ==='batch'&&st==='laeuft'&&plTs(r.startGrow)!=null&&ratedN(r)<3){let g=null;try{g=plGrow1(r)}catch(e){}
      if(g&&g.end<jetzt)L.push({p:3,c:'warn',id:r.id,t:'be',a:r.id+': Bewertung fehlt',b:'Die Blütezeit ist laut Plan vorbei.'})}
  });
  samGruppen().filter(g=>g.faellig).forEach(g=>{const r=g.L[0];L.push(g.schwach?{p:g.test.st==='bad'?3:4,c:g.test.st,id:g.test.r.id,t:'ge',a:r.sorte+' F'+r.gen+': Samen keimten nur zu '+g.test.pct+' %',b:keimRat(g.test)+' '+g.test.r.id+', '+g.test.n+' von '+g.test.g}:{p:4,c:'warn',id:r.id,t:'ge',a:r.sorte+' F'+r.gen+': Samen '+(g.ca?'mindestens ':'')+g.alter+' Jahre alt',b:'Keimen sie noch gut? Sonst neue machen. '+(g.L.length>1?g.L.length+' Einträge':r.id)})});
  return L.sort((a,b)=>a.p-b.p||a.a.localeCompare(b.a));
}
function ampelHtml(){
  const L=offenePunkte();if(!L.length)return '';
  return `<section class="op"><h2>Offene Punkte</h2>${(ampAlle?L:L.slice(0,3)).map(x=>`<button type="button" class="tm" data-op="${esc(x.id)}" data-opt="${x.t}"><i class="op-p ${x.c}" aria-hidden="true"></i><span><b>${esc(x.a)}</b><small>${esc(x.b)}</small></span></button>`).join('')}${L.length>3?`<button type="button" class="btn mt" data-opall="1">${ampAlle?'Weniger zeigen':(L.length-3)+' weitere zeigen'}</button>`:''}</section>`;
}
/* ---------- Vergleich: zwei Einträge nebeneinander ---------- */
let vglA='', vglB='';
function vglOpen(a){
  const L=[...runs.values()], A=runs.get(a)||L.find(r=>r.sorte===cur&&r.typ==='batch')||L.find(r=>r.sorte===cur)||L[0];
  closeAll();vglA=A?A.id:'';
  const nah=r=>(r.sorte===A.sorte?4:0)+(r.gen===A.gen?2:0)+(r.typ===A.typ?1:0), B=A&&L.filter(r=>r.id!==A.id).sort((x,y)=>nah(y)-nah(x))[0];
  vglB=B?B.id:'';mode='vgl';sel=null;form=null;$('#layer').innerHTML='';renderLayer(true);
}
function vglHtml(){
  const A=runs.get(vglA), B=runs.get(vglB), L=[...runs.values()].sort((a,b)=>String(a.sorte).localeCompare(String(b.sorte))||(a.order||0)-(b.order||0)), so=[...new Set(L.map(r=>r.sorte))];
  const wahl=(id,v)=>`<select id="${id}">${so.map(s=>`<optgroup label="${esc(s)}">${L.filter(r=>r.sorte===s).map(r=>`<option value="${esc(r.id)}"${r.id===v?' selected':''}>${esc(r.id)}</option>`).join('')}</optgroup>`).join('')}</select>`;
  const zeile=(n,fn,besser)=>{const [a,b]=[A,B].map(r=>r?fn(r):null), z=x=>x==null||x===''?'–':esc(typeof x==='number'?String(x).replace('.',','):x), w=besser&&typeof a==='number'&&typeof b==='number'&&a!==b?(a>b?0:1):-1;return `<tr><th scope="row">${n}</th><td${w===0?' class="top"':''}>${z(a)}</td><td${w===1?' class="top"':''}>${z(b)}</td></tr>`};
  const note=k=>r=>{const v=(r.ratings||{})[k];return typeof v==='number'?v:null}, zw=r=>zwListe(r).length?zwListe(r).length+' notiert'+(zwOffen(r)?', offen':', keiner offen'):'keiner notiert';
  return `<div class="d-head"><div><h2 class="d-id" tabindex="-1" id="dhead" style="font-family:var(--f-head)">Vergleich</h2><div class="d-sub">Zwei Einträge nebeneinander, die höhere Note ist markiert</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  ${L.length<2?'<div class="nb-empty">Für einen Vergleich braucht es mindestens zwei Einträge.</div>':`<div class="two"><div class="fld"><label for="vgl-a">Erster Eintrag</label>${wahl('vgl-a',vglA)}</div><div class="fld"><label for="vgl-b">Zweiter Eintrag</label>${wahl('vgl-b',vglB)}</div></div><table class="vgl"><thead><tr><th scope="col"><span class="sr">Merkmal</span></th>${[A,B].map(r=>`<th scope="col">${r?esc(r.id):'–'}</th>`).join('')}</tr></thead><tbody>
   ${zeile('Gesamt-Ø',r=>{const m=mean(r);return m==null?null:Math.round(m*10)/10},true)}${TRAITS.map(t=>zeile(esc(t[1]),note(t[0]),true)).join('')}${zeile('Duftnote',r=>{const d=duftAvg(r);return d==null?null:Math.round(d*10)/10},true)}${zeile('Stretch',note('stretch'))}
   ${zeile('Zwitter',zw)}${zeile('Keimung',r=>{const k=keimFehler(r)?null:keimVon(r);return k?k.pct+' % ('+k.n+' von '+k.g+')':''})}${zeile('Blütezeit',r=>parseFloat(r.wochen)>0?wkS(r.wochen)+' Wochen':'')}${zeile('Inzucht',r=>fmtF(inbreed(r)))}${zeile('Vater',r=>r.vaterS||'')}${zeile('Entscheid',r=>(ENT.find(e=>e[0]===r.entscheid)||['','offen'])[1])}
   <tr><th scope="row"><span class="sr">Öffnen</span></th>${[A,B].map(r=>`<td>${r?`<button type="button" class="btn" data-open="${esc(r.id)}">Öffnen</button>`:''}</td>`).join('')}</tr></tbody></table>`}`;
}
document.addEventListener('change',ev=>{const i=ev.target.id;if(i!=='vgl-a'&&i!=='vgl-b')return;if(i==='vgl-a')vglA=ev.target.value;else vglB=ev.target.value;renderLayer(true)});
document.addEventListener('click',ev=>{
  const t=ev.target.closest&&ev.target.closest('[data-vgl],[data-op],[data-opall]');if(!t)return;
  if(t.dataset.vgl!==undefined){vglOpen(t.dataset.vgl);return}
  if(t.dataset.opall){ampAlle=!ampAlle;renderMain();return}
  if(t.dataset.op){dtab=t.dataset.opt;openCard(t.dataset.op)}
});
