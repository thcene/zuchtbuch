/* ---------- Planung: Schrankbelegung ----------
   Alles wird aus den Zuchtbuch-Daten berechnet (Batches und einzelne Pflanzen mit «Start Grow», auch Elternpflanzen, die gerade für eine Kreuzung wachsen).
   Ablauf: Anzucht (Start Grow + Anzucht-Wochen, Standard 3) → Samenzelt (Wuchs bis 12/12) → Blühzelt (12/12 bis Ende Bloom).
   Samenlauf (Häkchen oder Nachkommen im Zuchtbuch): die Samenpflanzen (Feld «Samenpflanzen», Standard 3) bleiben im Samenzelt bis Ende Bloom + 2 Wochen.
   Pollen fliegt ab 2 Wochen nach 12/12. Steht dann im Samenzelt ein Grow ohne Samenlauf im Wuchs, warnt die Ansicht (Pollen kann ins Blühzelt mitreisen).
   12/12 = Ende Bloom minus Blütezeit. Fehlt etwas: Wuchs 6 Wochen, Blüte 9,5 Wochen (dann «ca.»).
   Die Plätze pro Schrank liegen im Eintrag «_plan» (schrank) und reisen mit jeder Sicherung mit. */
/* Angezeigt werden 12 Monate ab 3 Monaten vor heute. ‹ › verschieben um 3 Monate, «Heute» setzt zurück. */
const sOpen=new Set();
document.addEventListener('toggle',ev=>{const d=ev.target;if(!d||!d.dataset||!d.dataset.snk)return;const k=d.dataset.snk;if(d.open){sOpen.add(k);sOpen.delete('-'+k)}else{sOpen.delete(k);sOpen.add('-'+k)}},true);
let plClr=null, plGrowSel=null, sDelAsk=null, planDoc=null, plOpen=false, plOff=0, plHtml='', plSel=null, plPrev=null, plSugs=[];
/* Vollbild (nur PC): ganzes Jahr in der Belegung */
let plSorte=null, plHi=null, plWK=null, plList=null, plByDate=false, plAgAll=false;
const isPhone=()=>document.documentElement.classList.contains('zbphone');
/* Natel, Belegung: plZAuf = von Hand auf-/zugeklappte Schränke, plMehr = Schränke mit allen Grows */
const plZAuf=new Map(), plMehr=new Set(), PL_BALD=28;
let plFull=false;try{plFull=localStorage.getItem('zb-plfull')==='1'}catch(e){}
const plFullOk=()=>!document.documentElement.classList.contains('zbphone')&&window.innerWidth>=900;
/* Jeder Grow hat eine feste Farbe (Reihenfolge nach Start). */
const PL_FLD={gesaet:'Gesät',nachU2:'Im Wuchs',pflanzen:'Pflanzen nach Outing',samenPfl:'Samenpflanzen'};
const PL_PAL=['#C2573E','#3E7CB1','#D39A1F','#7A5BB0','#2E8B6E','#C4568A','#6B8E23','#8C6A4F','#3FA3B8','#B0463F'];
const SCH_DEF={anz:24,sw:4,swMax:6,bl:6};
const DAYMS=864e5;
/* Schränke frei einstellbar (Einrichtung). Jeder Schrank hat Aufgaben (Rollen); eine Phase kommt in den ersten Schrank mit passender Rolle. */
const ROLLEN=[['anz','Anzucht'],['wuchs','Wuchs'],['bluete','Blüte'],['samen','Samen / Bestäuben']];
const STD_DEF={gesaet:24,wuchsN:6,blueteN:6,anzWo:3,wuchsWo:6,bluetWo:9.5,samenPfl:3,bewurzelnWo:2};
function plZelte(){const z=planDoc&&Array.isArray(planDoc.zelte)&&planDoc.zelte.length?planDoc.zelte:null;if(z)return z;
  const c=Object.assign({},SCH_DEF,(planDoc&&planDoc.schrank)||{});
  return [{id:'anz',name:'Anzucht',rollen:['anz'],max:c.anz,ideal:0},{id:'sam',name:'Samenzelt',rollen:['wuchs','samen'],max:c.swMax,ideal:c.sw},{id:'bl',name:'Blühzelt',rollen:['bluete'],max:c.bl,ideal:0}]}
/* «Blüte im»: Schrank-ID, alt «sam» = Samen-Schrank, leer = Standard (Schrank mit Aufgabe Blüte) */
const plBlZ=(v,Z)=>{Z=Z||plZelte();if(!v)return null;if(v==='sam')return plZfor('samen',Z);return Z.find(z=>z.id===v)||null};
const plStd=()=>Object.assign({},STD_DEF,(planDoc&&planDoc.std)||{});
const plZfor=(role,Z)=>(Z||plZelte()).find(z=>(z.rollen||[]).includes(role))||null;
const TN_DEF={anz:'Anzucht',wuchs:'Wuchs-Schrank',bluete:'Blüte-Schrank',samen:'Samen-Schrank'};
const tn=role=>{const z=plZfor(role);return z?z.name:TN_DEF[role]};
function plSaveDoc(patch){planDoc=Object.assign({id:'_plan',typ:'meta',sorte:'_'},planDoc||{},patch);if(plOpen)renderPlan();
  if(!db||!canWrite)return;db.doc('runs/_plan').set(JSON.parse(JSON.stringify(planDoc))).catch(()=>flash('Speichern hat nicht geklappt.'))}
const plTs=x=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(x||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):null};
const plIso=t=>new Date(t).toISOString().slice(0,10);
function plSeedAuto(r){
  /* Batch: Samenlauf, wenn eine Pflanze daraus Elternteil ist und keinen eigenen Grow hat (sonst ist es der Steckling-Lauf dieser Pflanze). */
  const mine=x=>{if(!x)return false;if(x===r.id)return true;const q=runs.get(x);return !!q&&q.id!==r.id&&r.typ==='batch'&&q.sorte===r.sorte&&q.gen===r.gen&&(q.linie||'')===(r.linie||'')&&(!q.startGrow||q.startGrow===r.startGrow)};
  return [...runs.values()].some(k=>k!==r&&[k.mutter,k.vater,...(k.muetter2||[]),...(k.vaeter2||[])].some(mine));
}
/* Stecklinge: liegen als Liste «schnitte» in der Mutterpflanze. Mutter = Ph3.0, erster Schnitt = Ph3.01, zwölfter = Ph3.12.
   In der Planung ist jeder Schnitt ein eigener Grow (id «MUTTER~S12»). */
const sNr=n=>String(n).padStart(2,'0');
/* Batch: Schnitt heisst B1.01, B1.02 … (von welcher Pflanze steht im Feld «Von Pflanze») */
const sBase=m=>m.typ==='batch'?'B'+bnrOf(m):(m.pheno||m.id);
const sName=(m,nr)=>sBase(m)+'.'+sNr(nr);
function schnittRuns(){const out=[];runs.forEach(m=>{if((m.typ!=='pflanze'&&m.typ!=='batch')||!Array.isArray(m.schnitte))return;
  m.schnitte.forEach(x=>{if(!x||!x.nr)return;out.push({id:m.id+'~S'+x.nr,typ:'steckling',_mom:m.id,_nr:x.nr,sorte:m.sorte,linie:m.linie,gen:m.gen,pheno:sName(m,x.nr)+(x.von?' (von '+x.von+')':''),
    startGrow:x.datum||'',endeBloom:x.endeBloom||'',wochen:x.wochen||m.wochen,anzWo:x.anzWo>0?x.anzWo:plStd().bewurzelnWo,pflanzen:x.pflanzen,bluteIn:x.bluteIn,wuchsIn:x.wuchsIn,ablauf:x.ablauf,wuchsWo:x.wuchsWo,umstellung:x.umstellung,samenlauf:x.samenlauf===true,samenPfl:x.samenPfl,imPlan:x.imPlan===true,status:x.ende?'abgeschlossen':''})})});return out}
/* Speichern für Planung-Vorschläge: echter Eintrag oder Schnitt in der Mutter */
function plSave(id,patch){const m=/^(.*)~S(\d+)$/.exec(id);if(!m){save(id,patch);return}
  const mom=runs.get(m[1]);if(!mom)return;const map={startGrow:'datum'};
  save(mom.id,{schnitte:(mom.schnitte||[]).map(x=>x.nr===+m[2]?Object.assign({},x,...Object.keys(patch).map(k=>({[map[k]||k]:patch[k]}))):x)})}
function plGrows(ov){
  const Z=plZelte(), SD=plStd();
  const all=[...runs.values(),...schnittRuns()].map(r=>ov&&r.id===ov.id?Object.assign({},r,ov.patch):r);
  /* Eine Pflanze mit eigenem Start Grow (z. B. Steckling einer ausgewählten Mutter) ist ein eigener Grow; mit gleichem Datum gehört sie zum Batch. */
  const inBatch=r=>all.some(b=>b.typ==='batch'&&b.sorte===r.sorte&&b.gen===r.gen&&(b.linie||'')===(r.linie||'')&&plTs(b.startGrow)!=null&&b.startGrow===r.startGrow);
  return all.filter(r=>plTs(r.startGrow)!=null&&r.imPlan===true&&(r.typ==='batch'||r.typ==='steckling'||(r.typ==='pflanze'&&!inBatch(r)))).map(r=>plGrow1(r,Z,SD)).sort((x,y)=>x.start-y.start);
}
/* Ein Grow → Phasen. Entweder selbst festgelegter Ablauf (Stationen) oder automatisch aus den Feldern. */
const AB_PH={wuchs:'Wuchs',bluete:'Blüte',samen:'Samen'};
/* Blütezeit einer Sorte: Durchschnitt der eingetragenen «Blütezeit in Wochen» dieser Sorte */
function sortWo(sorte){const L=[...runs.values()].filter(x=>x.sorte===sorte&&+x.wochen>0).map(x=>+x.wochen);return L.length?Math.round(L.reduce((a,b)=>a+b,0)/L.length*2)/2:null}
function plGrow1(r,Z,SD){Z=Z||plZelte();SD=SD||plStd();{
    const a=plTs(r.startGrow), aw=r.anzWo>0?+r.anzWo:SD.anzWo, bw=r.wochen>0?+r.wochen:(sortWo(r.sorte)||SD.bluetWo), bd=Math.round(bw*7)*DAYMS;
    if(Array.isArray(r.ablauf)&&r.ablauf.length){
      const isB=r.typ==='batch', isS=r.typ==='steckling', n=r.pflanzen>0?Math.round(+r.pflanzen):null, nK=isS?(n||1):1, P=[];let t0=a,prev=null,f=null,seedN=0;
      r.ablauf.forEach((st,i)=>{const ph=AB_PH[st.ph]?st.ph:'wuchs', wo=+st.wo>0?+st.wo:(ph==='wuchs'?(i===0?aw:SD.wuchsWo):ph==='samen'?bw+2:bw), ax=i>0?plTs(st.ab):null;
        if(ax!=null&&ax>=a)t0=ax;
        /* Ende: festes «bis» > Beginn der nächsten Station (wenn dort «ab» steht) > Dauer */
        const nx=r.ablauf[i+1], nxa=nx?plTs(nx.ab):null, bx=plTs(st.bis), um=st.um&&f!=null&&ph!=='wuchs', b=bx!=null&&bx>t0?bx:(nxa!=null&&nxa>t0?nxa:um?Math.max(t0+DAYMS,f+bd+(ph==='samen'?14*DAYMS:0)):t0+Math.round(wo*7)*DAYMS), z=Z.find(x=>x.id===st.z)||null, zr=z?(z.rollen||[]):[], nm=z?z.name:'kein Schrank';
        const pf=st.n>0?Math.round(+st.n):(prev!=null?prev:(isB?(r.gesaet>0?Math.round(+r.gesaet):SD.gesaet):nK)), sam=ph==='bluete'&&st.sam>0?Math.min(pf,Math.round(+st.sam)):0, body=pf-sam;
        if(ph!=='wuchs'&&f==null)f=t0;
        if(body>0)P.push({k:z?z.id:null,a:t0,b,n:body,pf:body,ph:nm+' · '+(st.lb?(isS?'Bewurzeln':'Anzucht'):AB_PH[ph]+(st.um?' (Umzug)':'')),c:ph==='samen'?'s':ph==='bluete'?(zr.includes('bluete')?'b':'x'):(zr.includes('anz')?'a':'w'),si:i,role:ph});
        if(sam){const sz=plZfor('samen',Z);P.push({k:sz?sz.id:null,a:t0,b:b+14*DAYMS,n:sam,pf:sam,ph:(sz?sz.name:'?')+' · Samen (bestäubt)',c:'s',si:i,role:'samen',par:true});seedN+=sam}
        if(ph==='samen')seedN+=pf;
        prev=pf;t0=b});
      const e=t0;if(f==null)f=e;
      const name=r.typ==='batch'?[r.sorte,r.linie&&r.linie!==r.sorte?r.linie:'','F'+r.gen,'B'+bnrOf(r)].filter(Boolean).join(' '):[r.sorte,'F'+r.gen,r.pheno||r.id].filter(Boolean).join(' ')+(isS?' ✂':'');
      return {r,id:r.id,mom:r._mom||r.id,isS,nK,name,sorte:r.sorte,nEst:false,nG:P[0]?P[0].pf:0,nS:seedN,seed:seedN>0,seedSet:seedN>0,seedAuto:false,est:false,n,isB,start:a,flip:f,end:e,ab:true,P:P.filter(q=>q.b>q.a)};
    }
    /* Umstellung auf 12/12: festes Datum > Wuchs-Wochen > aus Ende Bloom zurückgerechnet > Standard */
    let e=plTs(r.endeBloom), est=false, fx=plTs(r.umstellung), f=fx!=null&&fx>a?fx:(r.wuchsWo!=null&&r.wuchsWo!==''&&+r.wuchsWo>=0?a+Math.round((aw+ +r.wuchsWo)*7)*DAYMS:(e!=null?e-bd:null));
    if(f==null||f<a)f=a+Math.round((aw+SD.wuchsWo)*7)*DAYMS;
    if(fx!=null&&fx>a){e=f+bd;est=false}else if(e==null||e<=f){e=f+bd;est=true}
    const az=Math.min(a+Math.round(aw*7)*DAYMS,f), isB=r.typ==='batch', isS=r.typ==='steckling', n=r.pflanzen>0?Math.round(+r.pflanzen):null, nK=isS?(n||1):1;
    const seedSet=r.samenlauf===true, seedAuto=isS?false:plSeedAuto(r), seed=seedSet||seedAuto;
    const sp=r.samenPfl>0?Math.round(+r.samenPfl):(isS?nK:SD.samenPfl), nS=isB?Math.min(sp,n||sp):isS?Math.min(sp,nK):1, nB=isB?Math.max(0,(n||SD.blueteN)-(seed?nS:0)):isS?(seed?nK-nS:nK):(seed?0:1);
    /* Batch: gesät (Anzucht) → Wuchs → Outing, Rest in die Blüte */
    const num=v=>v>0?Math.round(+v):null, g0=num(r.gesaet), u20=num(r.nachU2);
    const nG=isB?(g0||SD.gesaet):nK, nW2=isB?(u20||n||SD.wuchsN):nK;
    const P=[{k:'anz',a,b:az,n:nG,ph:isB?tn('anz')+', gesät':isS?tn('anz')+', bewurzeln':tn('anz'),c:'a',f:isS?'pflanzen':'gesaet',est:isB&&!g0}];
    const wZ=plBlZ(r.wuchsIn,Z);P.push({k:'wuchs',fz:wZ?wZ.id:null,a:az,b:f,n:nW2,ph:isB?(wZ?wZ.name:tn('wuchs'))+', Wuchs':'Wuchs'+(wZ?' (im '+wZ.name+')':''),c:'w',f:isS?'pflanzen':'nachU2',est:isB&&!u20&&n==null});
    const bZ=plBlZ(r.bluteIn,Z), dZ=plZfor('bluete',Z), bS=!!bZ&&(!dZ||bZ.id!==dZ.id);
    if(nB>0)P.push({k:'bluete',fz:bS?bZ.id:null,a:f,b:e,n:nB,ph:(isB?'Blüte, nach Outing':'Blüte')+(bS?' (im '+bZ.name+')':''),c:bS?'x':'b',f:'pflanzen',est:isB&&n==null});
    if(seed)P.push({k:'samen',a:f,b:e+14*DAYMS,n:nS,ph:'Samen reifen',c:'s',f:'samenPfl'});
    P.forEach(q=>{q.pf=q.n});
    /* Rolle → Schrank */
    P.forEach(q=>{q.role=q.k;const z=q.fz?Z.find(x=>x.id===q.fz):plZfor(q.k,Z);q.k=z?z.id:null});
    const name=isB?[r.sorte,r.linie&&r.linie!==r.sorte?r.linie:'','F'+r.gen,'B'+bnrOf(r)].filter(Boolean).join(' '):[r.sorte,'F'+r.gen,r.pheno||r.id].filter(Boolean).join(' ')+(isS?' ✂':'');
    return {r,id:r.id,mom:r._mom||r.id,isS,nK,name,sorte:r.sorte,nEst:P.some(q=>q.est&&q.b>q.a),nG,nS,seed,seedSet,seedAuto,est,n,isB,start:a,flip:f,end:e,P:P.filter(q=>q.b>q.a)};
  }
}
/* Farbe nach Zweck: grün = Medizin, violett = Zucht (Samenlauf, Elternpflanzen). Hell = Anzucht/Wuchs, kräftig = Blüte bzw. Samen reifen. */
/* Ansicht: oben Belegung pro Schrank (Streifen nach Füllstand), darunter jeder Grow als Zeile mit seinem Weg durch die Schränke,
   ganz unten die Agenda (was wann zu tun ist). Eltern einer Kreuzung stehen gruppiert mit ♀ / ♂. */
/* Engpass-Rechnung: Überbelegung (über ideal bzw. über max.) ab heute, gewichtet nach Tagen. Für Lösungsvorschläge. */
function plCuts(G,k,s,t){const I=[];G.forEach(g=>g.P.forEach(q=>{if(q.k===k&&q.a<t&&q.b>s)I.push(q)}));const c=[...new Set([s,t,...I.flatMap(q=>[q.a,q.b]).filter(x=>x>s&&x<t)])].sort((a,b)=>a-b),R=[];
  for(let i=0;i<c.length-1;i++){const a=c[i],b=c[i+1];R.push({s:a,t:b,tot:I.reduce((n,q)=>n+(q.a<b&&q.b>a?q.n:0),0)})}return R}
function plMax(G,k,s,t){return plCuts(G,k,s,t).reduce((m,z)=>Math.max(m,z.tot),0)}
function plScore(G,LIM,from){let sc=0;const end=Math.max(from,...G.flatMap(g=>g.P.map(q=>q.b)));
  Object.keys(LIM).forEach(k=>{const [mx,id]=LIM[k],lim=id||mx;plCuts(G,k,from,end).forEach(z=>{if(z.tot>lim)sc+=(z.tot-lim)*(z.t-z.s)/DAYMS*(z.tot>mx?3:1)})});return Math.round(sc)}
function plShift(G,id,d){return G.map(g=>g.id!==id?g:Object.assign({},g,{start:g.start+d,P:g.P.map(q=>Object.assign({},q,{a:q.a+d,b:q.b+d}))}))}
/* ================= Einrichtung, Beispiel, Sicherungs-Erinnerung, Tour ================= */
const STD_LBL=[['gesaet','Samen pro Durchgang (gesät)'],['wuchsN','Pflanzen im Wuchs'],['blueteN','Pflanzen in der Blüte'],
  ['anzWo','Anzucht (Wochen)'],['wuchsWo','Wuchs (Wochen)'],['bluetWo','Blüte (Wochen)'],['samenPfl','Samenpflanzen pro Samenlauf'],['bewurzelnWo','Stecklinge bewurzeln (Wochen)']];
const SU_PRESET={
  1:()=>[{id:'z1',name:'Zelt',rollen:['anz','wuchs','bluete','samen'],max:6,ideal:0}],
  2:()=>[{id:'z1',name:'Wuchszelt',rollen:['anz','wuchs','samen'],max:12,ideal:0},{id:'z2',name:'Blütezelt',rollen:['bluete'],max:6,ideal:0}],
  3:()=>[{id:'anz',name:'Anzucht',rollen:['anz'],max:24,ideal:0},{id:'sam',name:'Wuchs- und Samenzelt',rollen:['wuchs','samen'],max:6,ideal:4},{id:'bl',name:'Blütezelt',rollen:['bluete'],max:6,ideal:0}]};
const lsG=k=>{try{return localStorage.getItem(k)}catch(e){return null}}, lsS=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let su=null;
function openSetup(step){
  su={step:step||1,zelte:JSON.parse(JSON.stringify(plZelte())),std:plStd(),first:!(planDoc&&planDoc.setup)};
  lsS('zb-setup-seen','1');lsS('zb-help-seen','1');
  let box=document.getElementById('setup');if(!box){box=document.createElement('div');box.id='setup';document.body.appendChild(box);
    box.addEventListener('click',suClick);box.addEventListener('input',suInput);box.addEventListener('change',suInput)}
  suRender();
}
function closeSetup(){const b=document.getElementById('setup');if(b)b.remove();su=null}
function suRender(){
  const box=document.getElementById('setup');if(!box||!su)return;const Zs=su.zelte;let h='';
  const nav=(back,next,nextTxt)=>`<div class="su-nav">${back?`<button type="button" class="btn" data-su="${back}">Zurück</button>`:'<span></span>'}<button type="button" class="btn primary" data-su="${next}">${nextTxt||'Weiter'}</button></div>`;
  if(su.step===1){
    h=`<h2>Willkommen im Zuchtbuch</h2><p>In zwei kurzen Schritten stellst du ein, welche Schränke oder Zelte du hast und mit welchen Zahlen du meistens arbeitest. Alles lässt sich später in der Planung ändern.</p>
    <div class="su-col"><button type="button" class="btn primary" data-su="2">Einrichten</button><button type="button" class="btn" data-demo="load">Erst ein Beispiel ansehen</button><button type="button" class="btn" data-su="x">Später</button></div>`;
  }else if(su.step===2){
    const miss=ROLLEN.filter(([r])=>r!=='samen'&&!Zs.some(z=>(z.rollen||[]).includes(r))).map(x=>x[1]);
    h=`<div class="su-st">Schritt 1 von 2</div><h2>Deine Schränke</h2><p>Wie viele Schränke oder Zelte hast du? Wähle eine Vorlage und pass sie an.</p>
    <div class="su-pre"><button type="button" class="btn" data-supre="1">1 Zelt</button><button type="button" class="btn" data-supre="2">2 Zelte</button><button type="button" class="btn" data-supre="3">3 Zelte</button></div>
    ${Zs.map((z,i)=>`<div class="su-z"><div class="su-zh"><input aria-label="Name" value="${esc(z.name)}" data-zn="${i}" placeholder="Name"><button type="button" class="btn" data-zx="${i}" aria-label="${esc(z.name)} entfernen">✕</button></div>
      <div class="su-r">${ROLLEN.map(([r,l])=>`<label class="su-chip${(z.rollen||[]).includes(r)?' on':''}"><input type="checkbox" data-zr="${i}|${r}"${(z.rollen||[]).includes(r)?' checked':''}>${l}</label>`).join('')}</div>
      <div class="two"><div class="fld"><label>Plätze (höchstens)</label><input type="number" min="1" max="999" step="1" value="${esc(z.max)}" data-zm="${i}"></div>
      <div class="fld"><label>Ideal (optional)</label><input type="number" min="0" max="999" step="1" value="${z.ideal?esc(z.ideal):''}" placeholder="–" data-zi="${i}"></div></div></div>`).join('')}
    <button type="button" class="btn" data-zadd="1" style="margin-top:8px">+ Schrank hinzufügen</button>
    <div class="hint" style="margin-top:8px">Aufgaben: <b>Anzucht</b> = Samen und Stecklinge bewurzeln, <b>Wuchs</b> = Wachstumsphase, <b>Blüte</b> = 12/12, <b>Samen</b> = Bestäuben und Samen reifen. Ein Schrank kann mehrere Aufgaben haben.</div>
    ${miss.length?`<div class="su-warn">Noch kein Schrank für: ${miss.join(', ')}</div>`:''}
    ${nav(su.first?1:0,3)}`;
  }else if(su.step===3){
    h=`<div class="su-st">Schritt 2 von 2</div><h2>Deine üblichen Zahlen</h2><p>Damit rechnet die Planung, wenn bei einem Eintrag nichts eingetragen ist.</p>
    <div class="su-std">${STD_LBL.map(([k,l])=>`<div class="fld"><label for="su-${k}">${l}</label><input id="su-${k}" type="number" min="0" step="${/Wo$/.test(k)?'0.5':'1'}" value="${esc(su.std[k])}" data-sd="${k}"></div>`).join('')}</div>
    ${nav(2,'save','Speichern')}`;
  }else{
    h=`<h2>Fertig ✓</h2><p>Gespeichert. Ändern kannst du alles in der Planung unter «Schränke und Standardwerte».</p>
    <div class="su-col">${su.first?`<button type="button" class="btn primary" data-tour="1">Kurze Tour (1 Minute)</button>${runs.size?'':'<button type="button" class="btn" data-demo="load">Beispiel ansehen</button>'}`:''}<button type="button" class="btn${su.first?'':' primary'}" data-su="x">Los geht's</button></div>`;
  }
  box.innerHTML=`<div class="su-box" role="dialog" aria-modal="true">${h}</div>`;
}
function suClick(ev){
  const t=ev.target.closest('button,[data-su]');if(!su)return;
  if(ev.target.id==='setup'){closeSetup();return}
  if(!t)return;
  if(t.dataset.su){const v=t.dataset.su;if(v==='x'){closeSetup();return}
    if(v==='save'){const Z=su.zelte.map((z,i)=>({id:z.id,name:(z.name||'').trim()||('Schrank '+(i+1)),rollen:(z.rollen||[]).slice(),max:Math.max(1,parseInt(z.max,10)||1),ideal:Math.max(0,parseInt(z.ideal,10)||0)}));
      if(!Z.length){flash('Mindestens ein Schrank.');return}
      const sd={};STD_LBL.forEach(([k])=>{const x=parseFloat(su.std[k]);sd[k]=isFinite(x)&&x>=0?x:STD_DEF[k]});
      plSaveDoc({zelte:Z,std:sd,setup:true});runsVer++;render(true);su.step=4;suRender();return}
    su.step=+v;suRender();return}
  if(t.dataset.supre){su.zelte=SU_PRESET[t.dataset.supre]();suRender();return}
  if(t.dataset.zadd){su.zelte.push({id:'z'+Date.now().toString(36),name:'',rollen:[],max:4,ideal:0});suRender();return}
  if(t.dataset.zx){su.zelte.splice(+t.dataset.zx,1);suRender();return}
}
function suInput(ev){
  const t=ev.target;if(!su)return;
  if(t.dataset.zn!==undefined){su.zelte[+t.dataset.zn].name=t.value;return}
  if(t.dataset.zm!==undefined){su.zelte[+t.dataset.zm].max=t.value;return}
  if(t.dataset.zi!==undefined){su.zelte[+t.dataset.zi].ideal=t.value;return}
  if(t.dataset.sd){su.std[t.dataset.sd]=t.value;return}
  if(t.dataset.zr&&ev.type==='change'){const [i,r]=t.dataset.zr.split('|'),z=su.zelte[+i],L=new Set(z.rollen||[]);t.checked?L.add(r):L.delete(r);z.rollen=ROLLEN.map(x=>x[0]).filter(x=>L.has(x));suRender()}
}

