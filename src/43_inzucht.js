/* ---------- Inzucht: Rechnung aus dem Stammbaum ----------
   F eines Eintrags = Verwandtschaft von Mutter und Vater (Kinship, Henderson/Wright).
   Gekaufte Samen «A x B» bekommen unsichtbare Original-Eltern A und B, die untereinander nicht verwandt sind.
   Alle Pflanzen mit gleicher Genetik-Zeile sind damit Geschwister aus demselben Samenpaket.
   BX = Rückkreuzungen auf A (erste Sorte in «Genetik»). Schätzwert, steht bei Strawberry Cheesecake auf 3. */
const SEED_DEFAULT={};
function seedOf(r){
  if(r.fem)return {fem:r.fem,bx:0,selb:0};
  const hb=typeof r.bx==='number', hs=typeof r.selb==='number';
  if(hb||hs)return {fem:'',bx:hb?r.bx:0,selb:hs?r.selb:0};
  const d=SEED_DEFAULT[r.sorte];return d?{fem:'',bx:d[0],selb:d[1]}:{fem:'',bx:0,selb:0};
}
function bxOf(r){return seedOf(r).bx}
function origParts(r){const g=String(r.genetik||'');if(/\bF\d\b/.test(g))return [];const p=g.split(/\s+x\s+/i).map(x=>x.trim()).filter(Boolean);return p.length>=2?p.slice(0,2):[]}
let _ped=null,_pedVer=-1,runsVer=0;
const mList=r=>[r.mutter].concat(r.muetter2||[]), vList=r=>[r.vater].concat(r.vaeter2||[]);
function ped(){
  if(_ped&&_pedVer===runsVer)return _ped;
  const all=[...runs.values()];
  const par=new Map(), rootS=new Map(), rootG=new Map(), has=x=>!!x&&runs.has(x);
  const root=(id,s,g)=>{if(!rootS.has(id)){rootS.set(id,s);rootG.set(id,g)}};
  all.forEach(r=>{
    const M=mList(r).filter(has), V=vList(r).filter(has);
    if(M.length||V.length){
      if(!M.length){M.push('?m:'+r.id);root('?m:'+r.id,'unbekannt','unbekannt')}
      if(!V.length){V.push('?v:'+r.id);root('?v:'+r.id,'unbekannt','unbekannt')}
      par.set(r.id,[M,V]);return;
    }
    let p=origParts(r); const fem=r.fem;
    if(fem&&!p.length){const g=String(r.genetik||r.sorte);p=[g,g]}
    if(!p.length){root(r.id,r.sorte,String(r.genetik||r.sorte));return}
    const same=p[0]===p[1], A='orig:'+p[0]+(same?'|m':''), B='orig:'+p[1]+(same?'|v':''), bx=fem?0:bxOf(r);
    if(fem==='selbst'){root(A,r.sorte,p[0]);par.set(r.id,[[A],[A]]);return}
    if(fem==='geschwister'||fem==='unbekannt'){
      const X='fem:'+p[0]+'|'+p[1]+':X', Y='fem:'+p[0]+'|'+p[1]+':Y';
      root(X,r.sorte,p[0]);root(Y,r.sorte,p[1]);par.set(A,[[X],[Y]]);par.set(B,[[X],[Y]]);par.set(r.id,[[A],[B]]);return;
    }
    root(A,r.sorte,p[0]);root(B,r.sorte,p[1]);
    const sb=fem?0:seedOf(r).selb;
    if(sb>0){const k='s:'+p[0]+'|'+p[1]+':';let prev=k+'0';par.set(prev,[[A],[B]]);for(let i=1;i<sb;i++){par.set(k+i,[[prev],[prev]]);prev=k+i}par.set(r.id,[[prev],[prev]]);return}
    if(bx>0){
      const k='bx:'+p[0]+'|'+p[1]+':'; let prev=k+'0'; par.set(prev,[[A],[B]]);
      for(let i=1;i<bx;i++){par.set(k+i,[[prev],[A]]);prev=k+i}
      par.set(r.id,[[prev],[A]]);
    }else par.set(r.id,[[A],[B]]);
  });
  const dm=new Map(), km=new Map(), shM=new Map();
  const avg=(L,fn)=>L.reduce((s,x)=>s+fn(x),0)/L.length;
  const depth=(id,seen)=>{if(dm.has(id))return dm.get(id);const p=par.get(id);if(!p)return 0;seen=seen||new Set();if(seen.has(id))return 0;seen.add(id);const d=1+Math.max(...p[0].concat(p[1]).map(q=>depth(q,seen)));dm.set(id,d);return d};
  const Fp=p=>avg(p[0],m=>avg(p[1],v=>kin(m,v)));
  const kin=(a,b)=>{
    if(a===b){const p=par.get(a);return p?(1+Fp(p))/2:.5}
    const key=a<b?a+'\u0001'+b:b+'\u0001'+a; if(km.has(key))return km.get(key);
    let x=a,y=b; if(depth(b)>depth(a)){x=b;y=a}
    const p=par.get(x), v=p?.5*(avg(p[0],q=>kin(q,y))+avg(p[1],q=>kin(q,y))):0;
    km.set(key,v);return v;
  };
  const shareP=p=>{const m=new Map();[[p[0],.5],[p[1],.5]].forEach(([L,w])=>L.forEach(q=>share(q).forEach((f,k)=>m.set(k,(m.get(k)||0)+f*w/L.length))));return m};
  const share=id=>{if(shM.has(id))return shM.get(id);const p=par.get(id), m=new Map(p?[]:[[id,1]]);shM.set(id,m);if(p)shareP(p).forEach((f,k)=>m.set(k,f));return m};
  const byLabel=(m,kind)=>{const o=new Map();m.forEach((f,k)=>{const l=(kind==='sorte'?rootS:rootG).get(k)||'unbekannt';o.set(l,(o.get(l)||0)+f)});return [...o].filter(x=>x[1]>1e-9).sort((a,b)=>b[1]-a[1])};
  const sibF=id=>{const p=par.get(id);if(!p)return null;const a=(A,B)=>avg(A,x=>avg(B,y=>kin(x,y)));return .25*(a(p[0],p[0])+2*a(p[0],p[1])+a(p[1],p[1]))};
  _pedVer=runsVer;
  return _ped={par,kin,Fp,sibF,F:id=>{const p=par.get(id);return p?Fp(p):0},sh:(id,kind)=>byLabel(share(id),kind),shP:(p,kind)=>byLabel(shareP(p),kind)};
}
function inbreed(r){try{return ped().F(r.id)}catch(e){return null}}
function pairF(a,b){try{return ped().kin(a,b)}catch(e){return null}}
function sibF(r){try{return ped().sibF(r.id)}catch(e){return null}}
function shares(r,kind){try{return ped().sh(r.id,kind)}catch(e){return []}}
function hypo(f){
  try{const G=ped(),has=x=>!!x&&runs.has(x),M=[f.mutter].concat(f.muetter2||[]).filter(has),V=[f.vater].concat(f.vaeter2||[]).filter(has);
    if(!M.length||!V.length)return null;const p=[M,V];return {F:G.Fp(p),S:G.shP(p,'sorte'),G:G.shP(p,'gen')}}catch(e){return null}
}
const fmtF=f=>f==null?'–':String(Math.round(f*1000)/10).replace('.',',')+' %';
const fq=f=>f==null?['off','offen']:f<=.125?['lo','niedrig']:f<=.25?['mid','mittel']:f<.5?['hi','hoch']:['max','sehr hoch'];
function inzSummary(list){
  let best=null;
  list.forEach(r=>{if(r.typ!=='batch')return;const f=inbreed(r);if(f!=null&&(!best||f>best.f))best={f,id:r.id}});
  return best?`<span class="fq ${fq(best.f)[0]}"><i></i>höchste Inzucht <b>${fmtF(best.f)}</b> (${esc(best.id)})</span>`:'';
}
function inzHtml(r){
  const f=inbreed(r), [k,w]=fq(f), hasPar=runs.has(r.mutter)||runs.has(r.vater);
  const parts=hasPar?[]:origParts(r), dis=canWrite?'':' disabled';
  const verdict={lo:'Niedrig (bis 12,5 %): Die Eltern sind kaum verwandt.',mid:'Mittel (bis 25 %): Im Auge behalten. Für die nächste Kreuzung mehr Eltern nehmen oder Linien mischen.',hi:'Hoch (bis 49,9 %): Eng gezüchtet. Auffrischung einplanen, also eine entfernte Linie kreuzen oder frische Samen derselben Sorte dazunehmen.',max:'Sehr hoch (ab 50 %): Stark inzuchtbelastet. Auffrischen hat Vorrang, mit schwächerem Wuchs und Ausfällen ist zu rechnen.',off:'Nicht berechenbar.'}[k];
  const L=[];
  if(hasPar)L.push('Mutter und Vater sind zu <b>'+fmtF(f)+'</b> verwandt. Das ist der Wert für die Kinder.');
  else if(r.fem)L.push('Feminisierte Samen'+(r.genetik?' «'+esc(r.genetik)+'»':'')+': '+({unbekannt:'Eltern unbekannt, 25 % als Startwert angenommen.',unverwandt:'Eltern unverwandt, Start bei 0 %.',geschwister:'Eltern sind Geschwister, Start bei 25 %.',selbst:'Selbstung oder gleiche Pflanze, Start bei 50 %.'}[r.fem]||'Start bei 0 %.'));
  else if(parts.length)L.push('Gekaufte Samen «'+esc(r.genetik)+'»'+seedTxt(r));
  else L.push('Herkunft unbekannt, zählt als nicht verwandt (0 %).');
  const sf=sibF(r); if(sf!=null)L.push('Kreuzt du zwei Geschwister aus diesem Eintrag, liegen deren Kinder bei <b>'+fmtF(sf)+'</b>.');
  let h=`<div class="sec"><h4>Inzucht</h4><div class="inz"><span class="fqbig ${k}" title="Inzuchtkoeffizient F, berechnet aus dem Stammbaum">${fmtF(f)}</span><div class="inz-w">${verdict}</div></div><ul class="inz-l hint">${L.map(x=>'<li>'+x+'</li>').join('')}</ul>`;
  if(r.typ==='pflanze'){
    const ps=[...runs.values()].filter(x=>x.typ==='pflanze'&&x.id!==r.id&&x.sorte===r.sorte).map(x=>({x,f:pairF(r.id,x.id)})).filter(o=>o.f!=null).sort((a,b)=>a.f-b.f||(a.x.order||0)-(b.x.order||0)).slice(0,4);
    if(ps.length)h+=`<div class="lin" style="margin-top:8px"><span class="hint">Kinder mit …</span>${ps.map(o=>`<button type="button" class="chip fq ${fq(o.f)[0]}" data-open="${esc(o.x.id)}" title="Inzucht der Kinder, wenn du ${esc(r.id)} mit ${esc(o.x.id)} kreuzt"><i></i>${esc(o.x.id)} <b>${fmtF(o.f)}</b></button>`).join('')}</div><div class="hint" style="margin-top:6px">Die vier besten Partner dieser Sorte. Stehen alle auf demselben Wert, sind alle gleich nah verwandt. Dann hilft nur frisches Blut: eine unverwandte Pflanze derselben Sorte gäbe 0 %.</div>`;
  }
  if(!hasPar)h+=femHtml(r,parts,dis);
  return h+'</div>';
}
const fmtS=x=>String(Math.round(x*1000)/10).replace('.',',')+' %';
function shText(L,n){return L.slice(0,n).map(([k,v])=>esc(k)+' '+fmtS(v)).join(' · ')+(L.length>n?' …':'')}
function shBars(L){return `<div class="sh">${L.map(([k,v])=>`<div class="sh-r"><span class="sh-n" title="${esc(k)}">${esc(k)}</span><span class="sh-b"><i style="width:${Math.max(1,v*100)}%;background:hsl(${hue(k)} 50% 42%)"></i></span><b>${fmtS(v)}</b></div>`).join('')}</div>`}
function shCard(r){let L=shares(r,'sorte');if(L.length<2)L=shares(r,'gen');return L.length>=2?`<div class="c-sh" title="Genetik-Anteile: ${esc(L.map(([k,v])=>k+' '+fmtS(v)).join(', '))}">${shText(L,3)}</div>`:''}
function anteileHtml(r){
  const S=shares(r,'sorte'), G=shares(r,'gen');
  if(S.length<2&&G.length<2)return '';
  let h='<div class="sec"><h4>Genetik-Anteile</h4>';
  if(S.length>=2)h+='<div class="hint">Nach Sorte</div>'+shBars(S);
  if(G.length>=2)h+='<div class="hint" style="margin-top:8px">Nach Ausgangsgenetik</div>'+shBars(G);
  return h+'<div class="hint" style="margin-top:8px">Erwartungswerte aus dem Stammbaum: jedes Elternteil gibt die Hälfte weiter. Einzelne Pflanzen weichen zufällig ab. Bei BX zählt die Rückkreuzungs-Sorte entsprechend mehr.</div></div>';
}
function elChips(key,baseId,cur){
  const b=runs.get(baseId); if(!b)return '';
  const L=[...runs.values()].filter(x=>x.typ==='pflanze'&&x.id!==baseId&&x.sorte===b.sorte).sort((p,q)=>(p.order||0)-(q.order||0));
  const all=L.concat((cur||[]).filter(id=>runs.has(id)&&!L.some(x=>x.id===id)).map(id=>runs.get(id)));
  if(!all.length)return '<div class="hint">Keine weiteren Pflanzen dieser Sorte.</div>';
  return `<div class="lin">${all.map(x=>`<button type="button" class="chip tg" data-el="${key}" data-id="${esc(x.id)}" aria-pressed="${(cur||[]).includes(x.id)}"${canWrite?'':' disabled'}>${esc(x.id)}</button>`).join('')}</div>`;
}
function toggleEl(key,id){
  const tg=L=>{L=(L||[]).slice();const i=L.indexOf(id);if(i>=0)L.splice(i,1);else L.push(id);return L};
  if(mode==='add'&&form){form[key]=tg(form[key]);renderLayer(true);return}
  const r=runs.get(sel); if(!r||!canWrite)return; save(sel,{[key]:tg(r[key])});
}
function elternHtml(r){
  if(!(runs.has(r.mutter)||runs.has(r.vater)))return '';
  const nm=1+(r.muetter2||[]).length, nv=1+(r.vaeter2||[]).length;
  return `<div class="sec"><h4>Anzahl Eltern</h4><div class="hint" style="margin-bottom:6px">Aktuell <b>${nm} ${nm>1?'Mütter':'Mutter'}</b> × <b>${nv} ${nv>1?'Väter':'Vater'}</b>. Mischst du Pollen mehrerer Männchen oder nutzt mehrere Mütter, tippe sie hier an. Inzucht und Anteile werden dann über alle Paare gemittelt, als hätte jedes Paar gleich viel beigetragen.</div>
  <details class="more-el"${(r.muetter2||[]).length||(r.vaeter2||[]).length?' open':''}><summary>Weitere Eltern wählen</summary>
  ${runs.has(r.mutter)?`<div class="fld"><span class="lbl">Weitere Mütter ♀</span>${elChips('muetter2',r.mutter,r.muetter2)}</div>`:''}
  ${runs.has(r.vater)?`<div class="fld"><span class="lbl">Weitere Väter ♂</span>${elChips('vaeter2',r.vater,r.vaeter2)}</div>`:''}</details></div>`;
}
function addEl(f){
  if(!runs.has(f.mutter)&&!runs.has(f.vater))return '';
  return `<div class="fld"><span class="lbl">Weitere Eltern (optional, z. B. gemischter Pollen)</span>${runs.has(f.mutter)?'<div class="hint">♀ weitere Mütter</div>'+elChips('muetter2',f.mutter,f.muetter2):''}${runs.has(f.vater)?'<div class="hint" style="margin-top:6px">♂ weitere Väter</div>'+elChips('vaeter2',f.vater,f.vaeter2):''}</div>`;
}
const SEED_OPT=[['Normale Samen',[['','Regulär (normale F1)'],['bx1','BX1 · einmal zurückgekreuzt (25 %)'],['bx2','BX2 · zweimal zurückgekreuzt (37,5 %)'],['bx3','BX3 · dreimal zurückgekreuzt (43,8 %)'],['s1','S1 · einmal selbst bestäubt, F2 (50 %)'],['s2','S2 · zweimal selbst bestäubt, F3 (75 %)'],['s3','S3 · dreimal selbst bestäubt, F4 (87,5 %)']]],['Feminisierte Samen',[['unbekannt','Fem, Eltern unbekannt (25 % angenommen)'],['unverwandt','Fem, Eltern unverwandt (0 %)'],['geschwister','Fem, Eltern Geschwister (25 %)'],['selbst','Fem, Selbstung / gleiche Pflanze (50 %)']]]];
function seedVal(r){const s=seedOf(r);return s.fem||(s.selb>0?'s'+s.selb:(s.bx>0?'bx'+s.bx:''))}
function seedPatch(v){if(/^bx\d$/.test(v))return {fem:'',bx:+v.slice(2),selb:0};if(/^s\d$/.test(v))return {fem:'',bx:0,selb:+v.slice(1)};if(v==='')return {fem:'',bx:0,selb:0};return {fem:v,bx:0,selb:0}}
const seedSel=(id,attr,cur,dis)=>`<select id="${id}" ${attr}${dis}>${SEED_OPT.map(([g,L])=>`<optgroup label="${g}">${L.map(([v,l])=>`<option value="${v}"${cur===v?' selected':''}>${l}</option>`).join('')}</optgroup>`).join('')}</select>`;
function seedTxt(r){const s=seedOf(r);return s.bx>0?', mit BX'+s.bx+' geschätzt.':s.selb>0?', S'+s.selb+' (F'+(s.selb+1)+') angenommen.':': normale F1, Start bei 0 %.'}
function femHtml(r,parts,dis){
  const s=seedOf(r);
  let h=`<div class="fld" style="margin-top:12px"><label for="f-fem">Gekaufte Samen</label>${seedSel('f-fem','data-f="seed"',seedVal(r),dis)}</div>`;
  if(s.fem)h+='<div class="hint">Fem-Samen entstehen oft aus einer Mutter und ihrer umgekehrten Schwester oder sogar aus ihr selbst. Weiß man das nicht, rechnet das Zuchtbuch vorsichtig mit 25 %. Gilt für alle Pflanzen mit dieser Genetik.</div>';
  else if(s.bx>0)h+=`<div class="hint">BX = zurückgekreuzt${parts.length?' auf «'+esc(parts[0])+'»':''}. Hersteller nennen das selten genau, darum ist es eine Schätzung. Die Prozente in der Liste gelten bei unverwandten Eltern. Gilt für alle Pflanzen mit dieser Genetik.</div>`;
  else if(s.selb>0)h+='<div class="hint">S = Selbstungen ab der F1. «F3 S2» im Verkaufstext heißt: dritte Generation, zweimal selbst bestäubt. Das ergibt eine sehr hohe Start-Inzucht. Gilt für alle Pflanzen mit dieser Genetik.</div>';
  else h+='<div class="hint">Gilt für alle Pflanzen mit dieser Genetik.</div>';
  return h;
}
function femAdd(f){
  if(f.mutter||f.vater)return '';
  let h=`<div class="fld"><label for="a-fem">Gekaufte Samen</label>${seedSel('a-fem','data-a="fem"',f.fem||'','')}</div>`;
  if(f.fem&&seedPatch(f.fem).fem&&!sorten().has((f.sorte||'').trim())){
    const on=f.elt!==false;
    h+=`<div class="fld"><button type="button" class="chip tg" data-aelt="1" aria-pressed="${on}">Als Elternpflanze ausblenden</button><div class="hint" style="margin-top:4px">${on?'An: Diese Sorte bekommt keinen eigenen Tab und liegt unter «Eltern». Stammbaum und Inzucht rechnen trotzdem mit.':'Aus: Die Sorte bekommt einen eigenen Tab wie jede andere.'}</div></div>`;
  }
  return h;
}

