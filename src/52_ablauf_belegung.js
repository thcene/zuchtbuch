/* ---------- Ablauf-Editor (Stationen) ---------- */
function abRec(id){const m=/^(.*)~S(\d+)$/.exec(id);if(!m)return runs.get(id)||null;const mom=runs.get(m[1]);return mom?(mom.schnitte||[]).find(x=>x.nr===+m[2])||null:null}
function abG(id){const r=/~S\d+$/.test(id)?schnittRuns().find(x=>x.id===id):runs.get(id);return r&&plTs(r.startGrow)!=null?plGrow1(r):null}
const wk=ms=>Math.round(ms/DAYMS/7*2)/2;
/* Ablauf immer von Hand: Liste von Stationen. Jede Station: Phase (Anzucht, Wuchs, Blüte), Schrank, ab wann, Pflanzen.
   Umzug = neue Station, in jeder Phase und so oft du willst. Jede Station endet dort, wo die nächste beginnt. Blüte-Ende = erstes 12/12 + Blütezeit. */
const AB3_PH=[['anz','Anzucht'],['wuchs','Wuchs'],['bluete','Blüte (12/12)']], AB3_O={anz:0,wuchs:1,bluete:2};
function ab3Of(rec,g){
  const L=Array.isArray(rec.ablauf)?rec.ablauf:[], qs=i=>g.P.find(q=>q.si===i&&!q.par);
  if(L.length)return L.map((st,i)=>{const q=qs(i);return {ph:st.lb?'anz':st.ph==='wuchs'?'wuchs':'bluete',z:st.z||'',ab:i?(st.ab||(q?plIso(q.a):'')):'',n:st.n,sam:st.sam||null,a:q?q.a:null,b:q?q.b:null}});
  const P=g.P.filter(q=>!q.par).sort((x,y)=>x.a-y.a), S=[];
  P.forEach((q,i)=>{if(q.role==='samen'&&P.some(o=>o.role==='bluete'&&o.a===q.a)){const bs=S.find(x=>x.a===q.a&&x.ph==='bluete');if(bs){bs.sam=q.pf;bs.n+=q.pf}return}
    S.push({ph:q.role==='anz'?'anz':q.role==='wuchs'?(S.length?'wuchs':'anz'):'bluete',z:q.k||'',ab:S.length?plIso(q.a):'',n:q.pf,sam:null,a:q.a,b:q.b})});
  return S.length?S:[{ph:'anz',z:'',ab:'',n:null,sam:null}]}
function ab3Build(S){let fb=false;return S.map((x,i)=>{const z=plZelte().find(o=>o.id===x.z),rl=z?z.rollen||[]:[];
  if(x.ph!=='bluete')return Object.assign({ph:'wuchs',z:x.z,n:x.n},x.ph==='anz'?{lb:1}:{},i?{ab:x.ab}:{});
  const o={ph:rl.includes('samen')&&!rl.includes('bluete')?'samen':'bluete',z:x.z,ab:x.ab,n:x.n};if(fb)o.um=1;else{o.sam=x.sam>0?x.sam:null;fb=true}return o})}
function abHtml(id){
  const dd=t=>fmtDat(plIso(t)), rec=abRec(id), g=abG(id), ro=canWrite?'':' disabled';if(!rec)return '';
  if(!g)return `<div class="ab"><div class="sh-h">Ablauf</div><div class="hint">Erst «${/~S\d+$/.test(id)?'Geschnitten am':'Start Grow'}» eintragen, dann erscheint hier der Ablauf.</div></div>`;
  const Z=plZelte(), on=Array.isArray(rec.ablauf)&&rec.ablauf.length, S=ab3Of(rec,g), isS=g.isS, fbi=S.findIndex(x=>x.ph==='bluete');
  const zo=v=>(Z.some(z=>z.id===v)?'':'<option value="" selected>– Schrank wählen –</option>')+Z.map(z=>`<option value="${esc(z.id)}"${z.id===v?' selected':''}>${esc(z.name)}</option>`).join('');
  const po=v=>AB3_PH.map(([k,l])=>`<option value="${k}"${v===k?' selected':''}>${k==='anz'&&isS?'Bewurzeln':l}</option>`).join('');
  const bwSrc=+g.r.wochen>0?'Blütezeit dieses Eintrags':sortWo(g.r.sorte)?`Blütezeit der Sorte, Ø ${sortWo(g.r.sorte)} Wo`:'Standard-Blütezeit';
  const bad=S.some((x,i)=>i&&(AB3_O[x.ph]<AB3_O[S[i-1].ph]||(x.ab&&S[i-1].ab&&plTs(x.ab)<=plTs(S[i-1].ab))||(x.ab&&i===1&&plTs(x.ab)<=g.start)));
  const rows=S.map((x,i)=>{const last=i===S.length-1, wo=x.a!=null&&x.b!=null?wk(x.b-x.a):'';
    return `<div class="ab-row"><div class="ab-h"><b class="ab-nr">${i+1}</b><select aria-label="Phase" data-ab3="${i}|ph"${ro}>${po(x.ph)}</select><select aria-label="Schrank" data-ab3="${i}|z"${ro}>${zo(x.z)}</select>
      ${canWrite&&i?`<button type="button" class="btn ab-b" data-ab3del="${i}" aria-label="Station löschen">✕</button>`:''}</div>
      <div class="ab-f"><div class="fld"><label>ab</label>${i?`<input type="date" data-ab3="${i}|ab" value="${esc(x.ab)}"${ro}>`:`<input type="date" value="${plIso(g.start)}" disabled title="${isS?'Geschnitten am':'Start Grow'}">`}</div>
      <div class="fld"><label>Wochen</label><input type="number" min="0.5" step="0.5" data-ab3="${i}|wo" value="${esc(wo)}"${last&&x.ph==='bluete'?' disabled':ro}></div>
      <div class="fld"><label>Pflanzen</label><input type="number" min="0" step="1" data-ab3="${i}|n" value="${esc(x.n)}"${ro}></div></div>
      ${i===fbi?`<div class="ab-f"><div class="fld"><label>davon Samen</label><input type="number" min="0" step="1" data-ab3="${i}|sam" value="${esc(x.sam)}" placeholder="0"${ro}></div></div>`:''}
      <div class="hint">${x.b!=null?`bis ${dd(x.b)}`:''}${last&&x.ph==='bluete'?` · Ende der Blüte (${bwSrc})`:''}${i===fbi?' · «davon Samen» kommen parallel zum Bestäuben in den Samen-Schrank':''}</div>
      ${canWrite?`<button type="button" class="lk" data-ab3add="${i}" style="margin-top:4px">+ Umzug ${last?'':'hier '}einfügen</button>`:''}</div>`}).join('');
  const r4=isS||!canWrite||!runs.has(id)?'':`<div class="ab-row"><div class="ab-h"><b class="ab-nr">✂</b><b style="flex:1">Stecklinge schneiden → neue Linie</b></div>
    <div class="ab-f"><div class="fld"><label>geschnitten am</label><input type="date" data-ab3c="d" value="${plIso(g.start+28*DAYMS)}"></div><div class="fld"><label>Anzahl</label><input type="number" min="1" step="1" data-ab3c="n" placeholder="1"></div>
    <div class="fld"><label>&nbsp;</label><button type="button" class="btn" data-ab3cut="1">✂ Anlegen</button></div></div>
    <div class="hint">Vorschlag: Lebenswoche 5 (${dd(g.start+28*DAYMS)}). Die Stecklinge bekommen unter «Stecklinge» eine eigene Nummer mit eigenem Ablauf, den du gleich wie hier einträgst.</div></div>`;
  return `<div class="ab" data-abid="${esc(id)}"><div class="sh-h">Ablauf</div>
    <div class="hint" style="margin-bottom:6px">Station für Station: Phase, Schrank, ab wann. Mit «+ Umzug» wechselst du in jeder Phase den Schrank, so oft du willst. Jede Station endet, wo die nächste beginnt. Die Blüte dauert ab dem ersten 12/12 so lange wie die Blütezeit.</div>
    ${on?'':`<div class="hint" style="margin-bottom:6px;color:var(--warn,#b7791f)">Noch nicht festgelegt, das ist nur ein Vorschlag. Sobald du ein Feld änderst oder «✓ So übernehmen» tippst, gilt genau das hier.${canWrite?` <button type="button" class="btn" data-ab3ok="1">✓ So übernehmen</button>`:''}</div>`}
    ${bad?'<div class="hint" style="color:var(--bad)">Reihenfolge stimmt nicht: jede Station muss später beginnen als die davor, und die Phasen gehen Anzucht → Wuchs → Blüte. Bitte prüfen.</div>':''}
    ${rows}${r4}</div>`;
}
function abSet(id,L){if(/~S\d+$/.test(id))plSave(id,{ablauf:L});else save(id,{ablauf:L});if(plOpen)renderPlan()}
function plColors(G){[...G].sort((a,b)=>((a.r.order||0)-(b.r.order||0))||String(a.id).localeCompare(String(b.id))).forEach((g,i)=>{g.col=PL_PAL[i%PL_PAL.length]});}
const plRel=(t,today)=>{const d=Math.round((t-today)/DAYMS);return d<0?'gestern':d===0?'heute':d===1?'morgen':d<7?'in '+d+' Tagen':d<14?'nächste Woche':'in '+Math.round(d/7)+' Wochen'};
const plAct=e=>{let x=e.x,n=e.n||'';if(n&&x.startsWith(n))x=x.slice(n.length).replace(/^[:\s]+/,'');else if(n&&x.includes(n))x=x.replace(n,'').replace(/[:\s]+$/,'').trim();if(x.startsWith('→'))x='Umzug '+x;return x.charAt(0).toUpperCase()+x.slice(1)};
/* Alle Termine der Grows (für Agenda und «Heute»). so = nur diese Sorte. */
function plEvents(G,so){
  const E=[];let agG=null;{const _p=E.push.bind(E);E.push=(...a)=>{a.forEach(e=>{if(agG){e.n=agG.name;e.col=agG.col;e.gid=agG.id;e.so=agG.sorte}});return _p(...a)}}
  G.filter(g=>!so||g.sorte===so).forEach(g=>{agG=g;const ca=g.est?'ca. ':'', q=c=>g.P.find(x=>x.c===c), w=q('w'), b=q('b')||q('x'), s=q('s'), bS=!!b&&b.c==='x', pp=x=>`${x.n} ${x.n===1?'Pflanze':'Pflanzen'}`;
    if(g.ab){const M=g.P.filter(q=>!q.par), zn=k=>(plZelte().find(z=>z.id===k)||{name:'?'}).name;
      M.forEach((q,i)=>{const pr=M[i-1];
        if(!pr){E.push({t:q.a,i:'sorte',c:'a',x:g.isS?`${g.name}: Stecklinge schneiden`:`${g.name}: Start`,s:`${q.pf} ${g.isB?'säen':g.isS?'Stück':'Pflanzen'} · ${zn(q.k)}`});return}
        const raus=q.pf<pr.pf?` (${pr.pf-q.pf} raus)`:'';
        if(q.role!=='wuchs'&&pr.role==='wuchs')E.push({t:q.a,i:'mond',c:q.c==='s'?'s':'b',x:q.k===pr.k?`${g.name}: 12/12 im ${zn(q.k)}`:`${g.name} → ${zn(q.k)}, 12/12`,s:pp(q)+raus+(g.isB&&!g.r.fem&&!g.r.seed&&q.role==='bluete'?' · Männchen sofort raus, sobald sichtbar':'')});
        else E.push({t:q.a,i:'pfeil',c:q.c==='s'?'s':q.c==='b'||q.c==='x'?'b':'w',x:q.k===pr.k?`${g.name}: nächste Station`:`${g.name} → ${zn(q.k)}`,s:pp(q)+raus})});
      g.P.filter(q=>q.par).forEach(q=>E.push({t:q.a,i:'stamm',c:'s',x:`${g.name}: ${q.pf} zum Bestäuben → ${zn(q.k)}`,s:'12/12'}));
      g.P.filter(q=>q.role==='samen').forEach((q,i)=>{if(!i)E.push({t:q.a+14*DAYMS,i:'stamm',c:'s',x:`Pollen fliegt: ${g.name}`,s:`ab jetzt kein Wuchs im ${zn(q.k)}`});if(q.par||q===M[M.length-1])E.push({t:q.b,i:'glas',c:'s',x:`${g.name}: Samen ernten`,s:''})});
      const L=M[M.length-1];if(L&&L.role==='bluete')E.push({t:L.b,i:'schnitt',c:'b',x:`${g.name} ernten`,s:''});
      return}
    E.push({t:g.start,i:'sorte',c:'a',x:g.isS?`${g.name}: Stecklinge schneiden`:`${g.name}: Start`,s:g.isB?`${g.nG} säen`:g.isS?`${g.nK} Stück, bewurzeln (${tn('anz')})`:tn('anz')});
    if(w&&w.b>w.a)E.push({t:w.a,i:'pfeil',c:'w',x:(wn=>`${g.name} → ${wn}`)((plZelte().find(z=>z.id===w.k)||{name:tn('wuchs')}).name),s:`${pp(w)}${g.isB&&w.pf<g.nG?` (${g.nG-w.pf} raus)`:''}`});
    if(b)E.push({t:b.a,i:'mond',c:'b',x:bS?`${g.name}: 12/12 im ${(plZelte().find(z=>z.id===b.k)||{name:tn('samen')}).name}`:`${g.name} → ${tn('bluete')}, 12/12`,s:`${ca}${g.isB&&w&&b.pf<w.pf?`Outing: ${b.pf} behalten · `:''}${pp(b)}${g.isB&&!g.r.fem&&!g.r.seed?' · Männchen sofort raus, sobald sichtbar':''}`});
    if(s){E.push({t:s.a,i:'mond',c:'s',x:`${g.name}: 12/12 im ${tn('samen')}`,s:`${ca}${s.n} Samenpflanzen`});
      E.push({t:s.a+14*DAYMS,i:'stamm',c:'s',x:`Pollen fliegt: ${g.name}`,s:`ab jetzt kein Wuchs im ${tn('samen')}`});
      E.push({t:s.b,i:'glas',c:'s',x:`${g.name}: Samen ernten`,s:ca?'Datum geschätzt':''})}
    if(b)E.push({t:b.b,i:'schnitt',c:'b',x:`${g.name} ernten`,s:ca?'Datum geschätzt':''});
  });
  return E;
}
function renderPlan(){
  const box=$('#plan'); if(!plOpen){box.innerHTML='';plHtml='';return}
  const d1=new Date(), M0=d1.getMonth()-3+plOff, Y=d1.getFullYear(), lo=Date.UTC(Y,M0,1), hi=Date.UTC(Y,M0+12,1), Z=plZelte(), SD=plStd(), G=plGrows(plPrev), pc=t=>(Math.min(Math.max(t,lo),hi)-lo)/(hi-lo)*100;
  const today=Date.UTC(d1.getFullYear(),d1.getMonth(),d1.getDate()), dd=t=>fmtDat(plIso(t)), dk=t=>{const x=new Date(t);return String(x.getUTCDate()).padStart(2,'0')+'.'+String(x.getUTCMonth()+1).padStart(2,'0')+'.'};
  const LIM=Object.fromEntries(Z.map(z=>[z.id,[+z.max||1,+z.ideal||0]])), dis=canWrite?'':' disabled';
  const MON=['Jan','Feb','Mär','Apr','Mai','Jun','Jul','Aug','Sep','Okt','Nov','Dez'], MONL=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
  const MS=[...Array(12)].map((_,i)=>[Date.UTC(Y,M0+i,1),Date.UTC(Y,M0+i+1,1)]);
  const occ=(k,t)=>G.reduce((n,g)=>n+g.P.filter(q=>q.k===k&&q.a<=t&&q.b>t).reduce((m,q)=>m+q.n,0),0);
  /* Farbe bleibt beim Verschieben gleich: Reihenfolge wie im Zuchtbuch, nicht nach Datum */
  plColors(G);
  const msgs=[], eng=[], now=[];let nowLv='ok'; let engPast=0;
  Z.forEach(zz=>{const k=zz.id, nm=zz.name;
    const [mx,id]=LIM[k], I=[];
    G.forEach(g=>g.P.forEach(q=>{if(q.k===k)I.push({g,q})}));
    const cuts=[...new Set([lo,hi,...I.flatMap(x=>[x.q.a,x.q.b])])].sort((a,b)=>a-b), slA=[];
    for(let i=0;i<cuts.length-1;i++){const s0=cuts[i],t=cuts[i+1],act=I.filter(x=>x.q.a<t&&x.q.b>s0);slA.push({s:s0,t,act,tot:act.reduce((n,x)=>n+x.q.n,0)})}
    const spans=test=>{const R=[];slA.forEach(z=>{if(!test(z))return;const L=R[R.length-1];if(L&&L.t===z.s){L.t=z.t;L.max=Math.max(L.max,z.tot);z.act.forEach(x=>L.nm.add(x.g.name))}else R.push({s:z.s,t:z.t,max:z.tot,nm:new Set(z.act.map(x=>x.g.name))})});return R};
    const over=spans(z=>z.tot>(id||mx));
    over.filter(o=>o.t>lo&&o.s<hi).forEach(o=>{const bad=o.max>mx;if(o.t<=today){engPast++;return}
      eng.push([o.s,`<button type="button" class="sb-eng ${bad?'bad':'warn'}" data-plsel="${k}|${o.s}|${o.t}"><span><b>${nm}</b> ${dk(o.s)} bis ${dd(o.t)}<small>${bad?'zu voll':'über ideal'}</small></span><span class="n">${o.max} / ${bad?mx:id}</span><span class="go">›</span></button>`])});
    if((zz.rollen||[]).includes('samen')){
      const pol=I.filter(x=>x.q.c==='s'||x.q.c==='x').map(x=>({a:x.q.a+14*DAYMS,b:x.q.b,g:x.g,z:x.q.c==='x'})).filter(x=>x.b>x.a);
      I.filter(x=>x.q.c==='w'&&!x.g.seed).forEach(w=>pol.forEach(pp=>{const a=Math.max(w.q.a,pp.a),b=Math.min(w.q.b,pp.b);if(b<=a||b<=lo||a>=hi)return;
        msgs.push(['pol',a,`<b>Pollen-Gefahr im ${esc(nm)}</b> ${dd(a)} bis ${dd(b)}: ${esc(w.g.name)} steht im Wuchs, während ${esc(pp.g.name)} ${pp.z?'blüht (Zwitter-Pollen möglich)':'bestäubt wird'}. Wuchs in einen anderen Schrank stellen.`])}));
    }
    const o=occ(k,today), ts=[...new Set(G.flatMap(g=>g.P.filter(q=>q.k===k&&q.b>today).map(q=>q.b)))].sort((a,b)=>a-b), fr=o?ts.find(t=>occ(k,t)===0):null;
    if(o>mx)nowLv='bad';else if(id&&o>id&&nowLv!=='bad')nowLv='warn';
    now.push(`<b>${esc(nm)}</b> ${o?`${o>mx?`<b style="color:var(--bad)">${o} von ${mx}, ${o-mx} zu viel</b>`:`${o} von ${mx}`}${fr?' · frei ab '+dd(fr):''}`:'frei'}`);
  });
  const inY=G.filter(g=>g.P.some(q=>q.a<hi&&q.b>lo));
  const SC={'a':'s-a','w':'s-w','b':'s-b','s':'s-s','x':'s-b'};
  /* Agenda */
  const E=plEvents(G,plSorte);
  const from=today-DAYMS, E2=E.filter(e=>e.t>=from&&e.t<Math.max(hi,today+180*DAYMS)).sort((a,b)=>a.t-b.t);
  /* Agenda als Tageskarten: links Datum gross, rechts die Termine des Tages mit Grow-Farbe */
  const WDS=['So','Mo','Di','Mi','Do','Fr','Sa'];
  const agRel=t=>plRel(t,today), agAct=plAct;
  const DY=[];E2.forEach(e=>{const k=Math.floor(e.t/DAYMS),L=DY[DY.length-1];if(L&&L.k===k)L.e.push(e);else DY.push({k,t:k*DAYMS,e:[e]})});
  const AGN=8, DYs=plAgAll?DY:DY.slice(0,AGN), n7=E2.filter(e=>e.t>=today&&e.t<today+7*DAYMS).length;
  let ag='',lastM='';
  if(DY.length)ag+=`<div class="ag-top"><span class="ag-pill${n7?' on':''}">${n7?n7+(n7===1?' Termin':' Termine')+' in den nächsten 7 Tagen':'Die nächsten 7 Tage ist nichts zu tun'}</span></div>`;
  DYs.forEach(D=>{const x=new Date(D.t),mk=x.getUTCFullYear()+'-'+x.getUTCMonth();if(mk!==lastM){ag+=`<div class="ag-m">${MONL[x.getUTCMonth()]} ${x.getUTCFullYear()}</div>`;lastM=mk}
    const d=Math.round((D.t-today)/DAYMS), cls=d<0?' past':d===0?' now':d<7?' soon':'';
    ag+=`<div class="ag-d${cls}"><div class="ag-dt"><b>${x.getUTCDate()}</b><span>${WDS[x.getUTCDay()]}</span><small>${MON[x.getUTCMonth()]}</small></div><div class="ag-ev"><div class="ag-rel">${agRel(D.t)}</div>${D.e.map(e=>`<button type="button" class="ag-e"${e.gid?` data-plgrow="${esc(e.gid)}"`:''} title="Antippen zum Planen"><span class="ic ${SC[e.c]}"><svg class="i" aria-hidden="true"><use href="#i-${e.i}"/></svg></span><span class="ag-tx"><b><i style="background:${e.col||'#999'}"></i>${esc(e.n||'')}</b><span class="ag-a">${esc(agAct(e))}</span>${e.s?`<small>${esc(e.s)}</small>`:''}</span></button>`).join('')}</div></div>`});
  if(DY.length>AGN)ag+=`<button type="button" class="btn ag-more sb-np" data-plagall="${plAgAll?0:1}">${plAgAll?'Weniger zeigen':`Alle ${DY.length} Tage zeigen (${DY.length-AGN} weitere)`}</button>`;
    /* Aufschlüsselung eines Zeitraums (Antippen in der Belegung oder bei «Engpässe») mit Lösungsvorschlägen */
  let sheet='';plSugs=[];
  if(plSel){const {k,s,t}=plSel, sc=Z.find(x=>x.id===k), nm=sc?sc.name:k, [mx,id]=LIM[k]||[0,0], lim=id||mx, tot=plMax(G,k,s,t);
    const L=[];G.forEach(g=>g.P.forEach(q=>{if(q.k===k&&q.a<t&&q.b>s)L.push({g,q})}));
    const est=L.some(x=>x.q.est);
    const bar=L.map(x=>`<b style="flex:${x.q.n};background:${x.g.col}"></b>`).join('');
    const li=L.map(x=>`<div class="sh-li"><b class="sb-gc" style="background:${x.g.col}"></b><button type="button" class="lk" data-plcard="${esc(x.g.mom)}">${esc(x.g.name)}</button><small>${esc(x.q.ph)} · ${dk(x.q.a)} bis ${dk(x.q.b)}${x.q.est?' · geschätzt*':''}</small><span class="n">${x.q.n}</span></div>`).join('');
    const diff=tot-lim, dl=tot>mx?`<div class="sh-li sh-tot bad"><span>Zu viel</span><span class="n">+${tot-mx}</span></div>`:(id&&tot>id?`<div class="sh-li sh-tot warn"><span>Über ideal</span><span class="n">+${tot-id}</span></div>`:`<div class="sh-li sh-tot ok"><span>Passt</span><span class="n">${tot} / ${mx}</span></div>`);
    let sg='';
    if(plPrev){sg=`<div class="sh-prev"><b>Vorschau:</b> ${esc(plPrev.txt)}<small>${esc(plPrev.sub)}</small><div class="sh-btns">${canWrite?'<button type="button" class="btn primary" data-plok="1">Übernehmen</button>':''}<button type="button" class="btn" data-plno="1">Verwerfen</button></div></div>`}
    else if(diff>0&&t<=today){sg='<div class="hint" style="margin-top:10px">Liegt in der Vergangenheit, da lässt sich nichts mehr ändern.</div>'}
    else if(diff>0){const from=today, s0=plScore(G,LIM,from), seen=new Set();
      L.forEach(({g,q})=>{if(seen.has(g.id))return;seen.add(g.id);
        if(g.start>=today)for(let w=1;w<=16;w++){const d=w*7*DAYMS,G2=plShift(G,g.id,d);if(plMax(G2,k,s,t)<=lim){const s2=plScore(G2,LIM,from);if(s2>=s0)continue;const eb=plTs(g.r.endeBloom);
          plSugs.push({id:g.id,txt:`${g.name} ${w} ${w===1?'Woche':'Wochen'} später starten`,sub:`Start ${dd(g.start+d)} statt ${dd(g.start)}${s2===0?' · dann nirgends mehr ein Engpass':' · anderswo bleibt noch etwas eng'}`,patch:Object.assign({startGrow:plIso(g.start+d)},eb!=null?{endeBloom:plIso(eb+d)}:{},plTs(g.r.umstellung)!=null?{umstellung:plIso(plTs(g.r.umstellung)+d)}:{},Array.isArray(g.r.ablauf)?{ablauf:g.r.ablauf.map(st=>Object.assign({},st,plTs(st.bis)!=null?{bis:plIso(plTs(st.bis)+d)}:{},plTs(st.ab)!=null?{ab:plIso(plTs(st.ab)+d)}:{}))}:{})});break}}
        if(g.isB&&q.f&&q.c!=='s'&&!(q.pf!=null&&q.pf!==q.n)){const v=q.n-diff;if(v>=1){const G2=plGrows({id:g.id,patch:{[q.f]:v}});G2.forEach(x=>{const y=G.find(z=>z.id===x.id);x.col=y?y.col:'#999'});const s2=plScore(G2,LIM,from);
          if(plMax(G2,k,s,t)<=lim&&s2<s0)plSugs.push({id:g.id,txt:`${g.name} mit ${v} statt ${q.n} Pflanzen`,sub:`Feld «${PL_FLD[q.f]}» auf ${v}${s2===0?' · dann nirgends mehr ein Engpass':' · anderswo bleibt noch etwas eng'}`,patch:{[q.f]:v}})}}
      });
      sg=`<div class="sh-h">Was hilft</div>${plSugs.map((x,i)=>`<button type="button" class="sh-sug" data-plprev="${i}"><span>${esc(x.txt)}<small>${esc(x.sub)}</small></span><span class="go">Vorschau ›</span></button>`).join('')||'<div class="hint">Kein Vorschlag passt ohne neuen Engpass (Grows, die schon laufen, lassen sich nicht verschieben).</div>'}<div class="hint" style="margin-top:6px">Oder ein Reserve-Zelt für diese Zeit einplanen.</div>`}
    const LG=G.filter(g=>g.P.some(q=>q.k===k&&q.b>lo&&q.a<hi));
    const lanes=`<div class="ln"><div class="ln-r ln-h"><span></span><div class="ln-m">${MS.map(([a])=>`<span>${MON[new Date(a).getUTCMonth()].slice(0,1)}</span>`).join('')}</div></div>${LG.map(g=>`<div class="ln-r"><span class="ln-l" title="${esc(g.name)}"><b class="sb-gc" style="background:${g.col}"></b>${esc(g.name)}</span><div class="ln-b"><i class="ln-hl" style="left:${pc(s)}%;width:${Math.max(.5,pc(t)-pc(s))}%"></i>${g.P.filter(q=>q.k===k&&q.b>lo&&q.a<hi).map(q=>`<i class="ln-s" style="left:${pc(q.a)}%;width:${Math.max(.8,pc(q.b)-pc(q.a))}%;background:${g.col}" title="${esc(q.ph)}: ${dk(q.a)} bis ${dd(q.b)}, ${q.n}">${pc(q.b)-pc(q.a)>5?q.n:''}</i>`).join('')}${today>=lo&&today<hi?`<i class="ln-now" style="left:${pc(today)}%"></i>`:''}</div></div>`).join('')||'<div class="hint">In diesem Jahr ist nichts in diesem Schrank.</div>'}</div>`;
    sheet=`<div class="sb-sheet sb-np" role="region" aria-label="Aufschlüsselung"><div class="sh-top"><div><b>${esc(nm)}</b> · ${dk(s)} bis ${dd(t)}<small>${tot} von ${mx} Plätzen${id?` (ideal ${id})`:''}</small></div><button type="button" class="btn" data-plshut="1" aria-label="Schliessen">✕</button></div>
      ${lanes}<div class="sh-h">${dk(s)} bis ${dd(t)}</div>${li}${dl}
      ${est?`<div class="hint" style="margin-top:4px">* Feld leer, Standard: ${SD.gesaet} gesät, ${SD.wuchsN} im Wuchs, ${SD.blueteN} in der Blüte. Im Eintrag unter «Zeitraum» eintragen.</div>`:''}${sg}</div>`}
  const notIn=[...runs.values()].filter(r=>(r.typ==='batch'||r.typ==='pflanze')&&r.imPlan!==true&&statOf(r)!=='abgeschlossen'&&(r.typ==='batch'||plTs(r.startGrow)!=null)).sort((a,b)=>String(a.sorte).localeCompare(String(b.sorte))||(a.order||0)-(b.order||0));
  const inNoDate=[...runs.values()].filter(r=>r.imPlan===true&&!plTs(r.startGrow));
  if(inNoDate.length)msgs.push(['warn',-3,`<b>In der Planung, aber ohne «Start Grow»:</b> ${inNoDate.map(r=>`<button type="button" class="lk" data-plcard="${esc(r.id)}">${esc(r.id)}</button>`).join(', ')}`]);
  if(notIn.length)msgs.push(['',-2,`<details><summary><b>${notIn.length} ${notIn.length===1?'Eintrag':'Einträge'} nicht in der Planung</b></summary><div class="hint" style="margin:4px 0 6px">Nur was du aufnimmst, erscheint in der Planung. Hier oder im Eintrag mit dem Knopf «In Planung».</div><div class="sb-addl">${notIn.map(r=>`<div><button type="button" class="lk" data-plcard="${esc(r.id)}">${esc(r.id)}</button><small>${plTs(r.startGrow)?'Start '+dd(plTs(r.startGrow)):'ohne Start Grow'}</small>${canWrite?`<button type="button" class="btn" data-implan="${esc(r.id)}">+ aufnehmen</button>`:''}</div>`).join('')}</div></details>`]);
  const miss=ROLLEN.filter(([r])=>r!=='samen'&&!plZfor(r,Z)).map(x=>x[1]);
  if(miss.length)msgs.push(['warn',-4,`<b>Kein Schrank für: ${miss.join(', ')}.</b> Diese Phasen zählen in keinem Schrank. Unten bei «Schränke und Standardwerte» eine Aufgabe zuteilen.`]);
  if(plGrowSel&&!plSel){const g=G.find(x=>x.id===plGrowSel);
    if(g){const r=g.r, bl=g.P.find(q=>q.c==='b'||q.c==='x'), zn=k=>(Z.find(z=>z.id===k)||{name:'kein Schrank'}).name, ro=canWrite?'':' disabled';
      const ph=g.P.filter(q=>q.b>q.a).map(q=>`<div class="sh-li"><b class="sb-gc ${SC[q.c]}"></b><span>${esc(q.ph)}<small>${dk(q.a)} bis ${dd(q.b)} · ${esc(zn(q.k))}</small></span><span class="n">${q.n}</span></div>`).join('');
      sheet=`<div class="sb-sheet sb-np" role="region" aria-label="Grow planen"><div class="sh-top"><div><b class="sb-gc" style="background:${g.col}"></b> <b>${esc(g.name)}</b><small>Hier planen. Änderungen gelten sofort.</small></div><button type="button" class="btn" data-plshut="1" aria-label="Schliessen">✕</button></div>
        <div class="fld" style="margin-top:8px"><label for="pg-s">${g.isS?'Geschnitten am':'Start Grow'}</label><input id="pg-s" type="date" data-pgf="startGrow" value="${esc(r.startGrow)}"${ro}></div>
        ${abHtml(g.id)}
        <div class="sh-btns" style="margin-top:12px;flex-wrap:wrap"><button type="button" class="btn" data-plcard="${esc(g.mom)}">Eintrag öffnen</button>${canWrite&&!g.isS?`<button type="button" class="btn" data-implan="${esc(g.id)}">Aus Planung nehmen</button>`:''}${canWrite&&g.isS?`<button type="button" class="btn" data-splan="${esc(r._mom+'|'+r._nr)}">Aus Planung nehmen</button>`:''}</div></div>`}else plGrowSel=null}
  /* Belegung pro Woche: Monate waagrecht, jeder Monat in 4 Wochen (1.–7., 8.–14., 15.–21., 22.–Monatsende).
     Schränke von oben nach unten: Anzucht, Wuchs, Samen, Blüte. Oben pro Schrank die höchste Belegung der Woche (antippen = Aufschlüsselung),
     darunter eine eigene Spur pro Grow, damit mehrere Sorten gleichzeitig im selben Schrank sichtbar sind. */
  const FULL=plFull&&plFullOk(), WM=FULL?12:4, WK=[];for(let m=0;m<WM;m++){const mo=d1.getMonth()+plOff+m;[1,8,15,22].forEach((d,i)=>WK.push([Date.UTC(Y,mo,d),i<3?Date.UTC(Y,mo,d+7):Date.UTC(Y,mo+1,1),i]))}
  const NW=WK.length, wLo=WK[0][0], wHi=WK[NW-1][1];plWK=WK;
  const wx=t=>{if(t<=wLo)return 0;if(t>=wHi)return 100;const i=WK.findIndex(w=>t<w[1]),[a,b]=WK[i];return (i+(t-a)/(b-a))/NW*100};
  const RO={anz:0,wuchs:1,samen:2,bluete:3}, zRank=z=>Math.min(9,...(z.rollen||[]).map(x=>x in RO?RO[x]:9));
  const PN={a:'Anzucht',w:'Vegi',b:'Blüte',x:'Blüte',s:'Samen'};
  let wb=`<div class="wb-r wb-h"><span></span><div class="wb-m">${[...Array(WM)].map((_,m)=>{const x=new Date(Date.UTC(Y,d1.getMonth()+plOff+m,1));return `<span>${MONL[x.getUTCMonth()]} ${x.getUTCFullYear()}</span>`}).join('')}</div></div>
   <div class="wb-r wb-h"><span></span><div class="wb-w">${WK.map(w=>`<span${today>=w[0]&&today<w[1]?' class="now"':''}>W${w[2]+1}</span>`).join('')}</div></div>`;
  const PH=isPhone(), kN=PH?plKurz(G):null;
  [...Z].sort((a,b)=>zRank(a)-zRank(b)).forEach(z=>{const [mx,id]=LIM[z.id];
    let LG=G.filter(g=>(!plSorte||g.sorte===plSorte)&&g.P.some(q=>q.k===z.id&&q.b>wLo&&q.a<wHi)), auf=true, mehr='';
    /* Natel: offen sind Schränke mit laufenden Grows. Gezeigt wird, was läuft oder in 4 Wochen startet, der Rest auf Knopfdruck. Beim Blättern mit ‹ › alles. */
    if(PH){const lauf=g=>g.P.some(q=>q.k===z.id&&q.a<=today&&q.b>today), bald=g=>lauf(g)||g.id===plHi||g.P.some(q=>q.k===z.id&&q.a>today&&q.a<=today+PL_BALD*DAYMS);
      auf=plZAuf.has(z.id)?plZAuf.get(z.id):plOff?LG.length>0:LG.some(lauf);
      if(!auf)LG=[];
      else if(!plOff){const K=LG.filter(bald),R=LG.filter(g=>!bald(g)),al=plMehr.has(z.id);
        if(R.length)mehr=`<div class="wb-mehr sb-np"><button type="button" class="btn" data-plmehr="${esc(z.id)}">${al?'Weniger zeigen':R.length+(K.length?(R.length===1?' weiterer Grow':' weitere Grows'):(R.length===1?' Grow':' Grows')+' früher oder später')}</button></div>`;
        LG=al?[...K,...R]:K}}
    wb+=`<div class="wb-r wb-z"><button type="button" class="wb-n${PH?' wb-kl':''}" ${PH?`data-plz="${esc(z.id)}" aria-expanded="${auf}"`:`data-plsel="${esc(z.id)}|${wLo}|${wHi}"`}>${PH?'<i class="wb-pf" aria-hidden="true"></i>':''}${esc(z.name)}<small>${id?id+'–':''}${mx} Plätze</small></button><div class="wb-o">${WK.map(([a,b])=>{const n=plMax(G,z.id,a,b),lv=n>mx?'bad':id&&n>id?'warn':n>0?'ok':b>today?'idle':'',cur=today>=a&&today<b,sl=plSel&&plSel.k===z.id&&plSel.s===a&&plSel.t===b;
      return `<button type="button" class="bg-c ${lv}${cur?' now':''}${sl?' sel':''}" data-plsel="${esc(z.id)}|${a}|${b}" title="${esc(z.name)}, ${dk(a)} bis ${dd(b-DAYMS)}: ${n?n+' von '+mx:'leer, Platz frei'}">${n||''}</button>`}).join('')}</div></div>`;
    wb+=LG.map(g=>`<div class="wb-r${plHi?(plHi===g.id?' hi':' dim'):''}"><button type="button" class="sb-rn" data-plgrow="${esc(g.id)}" title="${PH?esc(g.name):'Planen'}"><b class="sb-gc" style="background:${g.col}"></b><span>${esc(PH?kN.get(g.id):g.name)}</span></button><div class="wb-t">${g.P.filter(q=>q.k===z.id&&q.b>wLo&&q.a<wHi).map(q=>{const l=wx(q.a),w=wx(q.b)-l,cut=(q.c==='b'||q.c==='x')&&q.b<=wHi&&!g.P.some(o=>!o.par&&o!==q&&o.a===q.b);
      return `<i class="${SC[q.c]}${g.isS?' stl':''}" style="left:${l}%;width:${w}%" data-plbar="${esc(g.id)}|${q.a}" title="${esc(g.name+' · '+PN[q.c]+' · '+q.n+(g.isS?' Stecklinge':' Pfl.')+' · '+dd(q.a)+' bis '+dd(q.b))}${canWrite&&!isPhone()?' · ziehen = verschieben':''}"><span>${w>14?PN[q.c]+' · ':''}${q.n}${w>9?(g.isS?' Stl.':' Pfl.'):''}</span>${cut&&w>4?'<em>✂</em>':''}</i>`}).join('')}${today>=wLo&&today<wHi?`<i class="wb-now" style="left:${wx(today)}%"></i>`:''}</div></div>`).join('')||(auf&&!mehr?'<div class="wb-r"><span></span><div class="wb-t wb-free">frei</div></div>':'');wb+=mehr});
  const PHONE=isPhone(), LIST=false;
  const leBtn=(g,q,zn)=>{const on=today>=q.a&&today<q.b;
      return `<button type="button" class="pl-le ph-${q.c}${g.isS?' stl':''}" data-plgrow="${esc(g.id)}">${on?'<span class="nw">jetzt</span>':''}<b>${esc(g.name)}</b> · ${PN[q.c]} · ${q.n} ${g.isS?'Stl.':'Pfl.'}<small>${on?'bis '+dd(q.b):dk(q.a)+' bis '+dd(q.b)}${zn?' · '+esc(zn):''}</small></button>`};
  let lst='';if(LIST&&plByDate){const A=[];Z.forEach(z=>G.filter(g=>!plSorte||g.sorte===plSorte).forEach(g=>g.P.forEach(q=>{if(q.k===z.id&&q.b>q.a&&q.b>Math.max(wLo,today)&&q.a<wHi)A.push([g,q,z])})));
    A.sort((x,y)=>Math.max(x[1].a,today)-Math.max(y[1].a,today)||x[1].a-y[1].a||x[1].b-y[1].b||x[0].name.localeCompare(y[0].name,'de',{numeric:true}));
    let lm='';A.forEach(([g,q,z])=>{const x=new Date(Math.max(q.a,today)),mk=x.getUTCFullYear()+'-'+x.getUTCMonth();if(mk!==lm){lst+=`<div class="sb-am">${MONL[x.getUTCMonth()]} ${x.getUTCFullYear()}</div>`;lm=mk}lst+=leBtn(g,q,z.name)});
    if(!A.length)lst='<div class="hint">Nichts geplant.</div>'}
  else if(LIST){[...Z].sort((a,b)=>zRank(a)-zRank(b)).forEach(z=>{const [mx,id]=LIM[z.id];
    const E=[];G.filter(g=>!plSorte||g.sorte===plSorte).forEach(g=>g.P.forEach(q=>{if(q.k===z.id&&q.b>q.a&&q.b>Math.max(wLo,today)&&q.a<wHi)E.push([g,q])}));E.sort((x,y)=>x[1].a-y[1].a);
    const nN=plMax(G,z.id,today,today+DAYMS);lst+=`<div class="pl-lz"><b>${esc(z.name)}<small${nN>mx?' style="color:#D0342C;font-weight:700"':''}>jetzt ${nN} von ${mx}${nN>mx?' · zu voll':id&&nN>id?' · über ideal':''}</small></b>${E.map(([g,q])=>leBtn(g,q)).join('')||'<div class="hint">frei</div>'}</div>`})}
  const mY=t=>{const x=new Date(t);return MONL[x.getUTCMonth()]+' '+x.getUTCFullYear()}, wrng=mY(wLo)+' – '+mY(wHi-DAYMS);
  const nEst=inY.filter(g=>g.nEst);
  if(nEst.length)msgs.push(['warn',-1,`<b>Bei ${nEst.length} ${nEst.length===1?'Grow':'Grows'} fehlen Pflanzenzahlen.</b> Standard: ${SD.gesaet} gesät, ${SD.wuchsN} im Wuchs, ${SD.blueteN} in der Blüte. <span class="hint">${esc(nEst.map(g=>g.name).join(', '))}</span>`]);
  const leg=`<span><i class="s-a"></i>Anzucht</span><span><i class="s-w"></i>Vegi</span><span><i class="s-b"></i>Blüte</span><span><i class="s-s"></i>Samen</span><span><i class="lgs"></i>Stecklinge</span><span><i class="lgi"></i>leer</span><span>✂ Ernte</span><span><i class="lgm"></i>Medizin</span><span><i class="lgz"></i>Zucht</span>`;
  const RAST=`   <div class="sb-sec" style="margin-top:4px">Belegung pro Woche</div>${(()=>{const SO=[...new Set(G.map(g=>g.sorte))].sort();if(plSorte&&!SO.includes(plSorte))plSorte=null;return SO.length>1?`<div class="pl-flt sb-np"><button type="button" class="pl-chip${plSorte?'':' on'}" data-plsorte="">Alle</button>${SO.map(x=>`<button type="button" class="pl-chip${plSorte===x?' on':''}" data-plsorte="${esc(x)}">${esc(x)}</button>`).join('')}${plSorte?'<span class="hint">Belegung zählt weiter alle Sorten.</span>':''}</div>`:''})()}${plHi?`<div class="pl-flt sb-np"><span class="hint">Hervorgehoben: <b>${esc((G.find(g=>g.id===plHi)||{}).name||'')}</b></span><button type="button" class="pl-chip" data-plhi="">✕ aufheben</button></div>`:''}${LIST?`<div class="pl-li">${lst}</div>`:`<div class="wb"><div class="wb-in" style="--nw:${NW};--nm:${WM}">${wb}</div></div>`}
   <div class="hint" style="margin:4px 0 10px">Pro Schrank oben die höchste Belegung der Woche: grün passt, gelb über ideal, rot zu voll. Antippen zeigt, welche Grows drin sind. Darunter eine Spur pro Grow, Namen antippen zum Planen.${PH?' Schrank antippen klappt ihn auf oder zu. Offen siehst du, was läuft oder in den nächsten 4 Wochen startet.':''} Balken antippen hebt den Grow in allen Schränken hervor${isPhone()?'':', Balken mit der Maus ziehen verschiebt die Station (und alles danach)'}. Schraffierte Balken = Stecklinge, volle Balken = aus Samen. Gepunktet = Schrank leer, Platz frei.</div>
   <div class="sb-leg">${leg}</div>
`;
  const body=`<div class="sb-yr"><button class="btn" type="button" data-plyear="-3" aria-label="3 Monate zurück">‹</button><b>${wrng}</b><button class="btn" type="button" data-plyear="3" aria-label="3 Monate vor">›</button>${plOff?`<button class="btn" type="button" data-plyear="0">Heute</button>`:''}${plFullOk()?`<button class="btn sb-np pl-fb" type="button" data-plfull="1" style="margin-left:auto" aria-pressed="${FULL}">${FULL?'Nur 4 Monate':'Ganzes Jahr'}</button>`:''}<button class="btn sb-np" type="button" data-plprint="1" style="margin-left:${plFullOk()?'0':'auto'}" aria-label="Drucken"><svg class="i" aria-hidden="true"><use href="#i-druck"/></svg><span class="sb-pt"> Drucken</span></button><span class="sb-ponly">Stand ${dd(today)}</span></div>
   <div class="sb-msg sb-np" style="margin:0 0 12px"><div class="${nowLv}">Heute: ${now.join(' · ')}</div></div>
${PHONE?'':RAST}
   <div class="pl-cols"><div>${eng.length?`<h3 class="pl-sub">Engpässe</h3><div class="hint">Antippen zeigt, welche Grows es sind und was hilft.</div><div class="sb-engl">${eng.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).join('')}</div>`:''}${engPast?`<div class="hint" style="margin-top:6px">${engPast} ${engPast===1?'früherer Engpass':'frühere Engpässe'}: in der Belegung antippen.</div>`:''}
   ${msgs.length?`<div class="sb-msg">${msgs.sort((a,b)=>a[1]-b[1]).map(([c,,t])=>`<div class="${c}">${t}</div>`).join('')}</div>`:''}
   </div><div class="pl-ag"><h3 class="pl-sub">Was als Nächstes kommt</h3>${ag||'<div class="hint" style="margin-top:6px">Nichts geplant.</div>'}</div></div>
   ${PHONE?RAST:''}
   <div class="hint sb-np" style="margin-top:12px">Alles kommt aus dem Ablauf der Einträge (Anzucht, Wuchs, Blüte: Schrank, Datum, Pflanzen) und der Blütezeit. Steht bei einem Eintrag «Vorschlag», ist der Ablauf noch nicht festgelegt. Grow-Namen antippen zum Planen.</div>
   <div class="sb-np" style="margin-top:14px"><b>Schränke:</b> ${Z.map(z=>esc(z.name)+' ('+(z.ideal?z.ideal+'–':'')+z.max+')').join(' · ')}${canWrite?` <button type="button" class="btn" data-setup="2" style="margin-left:6px">Schränke und Standardwerte</button>`:''}</div>
   ${canWrite&&G.length?(()=>{const cnt=k=>k==='*'?G.length:G.filter(g=>g.P.some(q=>q.k===k)).length;
     if(!plClr)return `<div class="sb-np" style="margin-top:10px"><button type="button" class="btn" data-plclr="?">Planung leeren …</button></div>`;
     const opt=(k,l)=>{const n=cnt(k);if(!n)return '';return plClr===k?`<div class="pc-row on"><span>${l}: <b>${n} ${n===1?'Grow':'Grows'}</b> aus der Planung nehmen?</span><button type="button" class="btn danger" data-plclrgo="${esc(k)}">Ja, herausnehmen</button></div>`:`<div class="pc-row"><span>${l}</span><span class="hint">${n} ${n===1?'Grow':'Grows'}</span><button type="button" class="btn" data-plclr="${esc(k)}">Leeren</button></div>`};
     return `<div class="sb-np pc-box"><b>Planung leeren</b><div class="hint" style="margin:4px 0 8px">Die Einträge bleiben im Zuchtbuch, mit allen Daten. Sie werden nur aus der Planung genommen und lassen sich jederzeit wieder aufnehmen.</div>
       ${opt('*','Ganze Planung')}${Z.map(z=>opt(z.id,'Nur '+esc(z.name))).join('')}<button type="button" class="btn" data-plclr="x" style="margin-top:8px">Abbrechen</button></div>`})():''}`;
  const html=`<div class="dk-scrim" data-plclose></div><div class="dk-box${FULL?' pl-full':''}" role="dialog" aria-modal="true" aria-labelledby="plh">
   <div class="dk-head"><div><h2 id="plh" tabindex="-1">Planung</h2><div class="tr-sub">Welcher Grow wann in welchem Schrank ist. Belegung antippen zeigt, woher die Zahl kommt. Grow-Namen antippen zum Planen.</div></div><button class="btn" type="button" data-plclose style="margin-left:auto">Schliessen</button></div>
   <div class="dk-body">${body}</div>${sheet}</div>`;
  if(html===plHtml&&box.firstChild)return;
  const old=box.querySelector('.dk-body'), sy=old?old.scrollTop:0, ae=document.activeElement, fid=(ae&&box.contains(ae)&&ae.id)?ae.id:null;
  plHtml=html; box.innerHTML=html;
  const nb=box.querySelector('.dk-body'); if(old)nb.scrollTop=sy; else{const h=document.getElementById('plh');if(h)h.focus()}
  if(fid){const e=document.getElementById(fid);if(e)e.focus()}
}
/* Natel: kurze Grow-Namen (Kürzel der Sorte, Generation, Batch oder Pflanze). Die Linie steht nur dabei, wenn es sonst doppelt wäre. */
function plKurz(G){const st=x=>String(x).replace(/\s*\(von .*\)$/,''), k=(g,l)=>{const r=g.r,ku=kuerzel(g.sorte);
    let p=r.typ==='batch'?'B'+bnrOf(r):st(r.pheno||r.id);const v=ku+'-F'+r.gen+'-';if(p.startsWith(v))p=p.slice(v.length);
    return [ku,l&&r.linie&&r.linie!==r.sorte?r.linie:'','F'+r.gen,p].filter(Boolean).join(' ')+(g.isS?' ✂':'')};
  const n={};G.forEach(g=>{const x=k(g);n[x]=(n[x]||0)+1});return new Map(G.map(g=>{const x=k(g);return [g.id,n[x]>1?k(g,true):x]}))}
/* Kopfzeile: kompakt ab 120 px Scrollweg, wieder gross unter 20 px (kein Flackern). Höhe als --hdrH für die Sortenliste. */
(function(){
  const h=document.querySelector('.wrap>header.top'); if(!h)return;
  const set=()=>document.documentElement.style.setProperty('--hdrH',h.offsetHeight+'px');
  const on=()=>{const y=window.scrollY, b=document.body, c=b.classList.contains('hdr-small');if(!c&&y>120)b.classList.add('hdr-small');else if(c&&y<20)b.classList.remove('hdr-small');else return;requestAnimationFrame(set)};
  window.addEventListener('scroll',on,{passive:true});window.addEventListener('resize',set);
  if(window.ResizeObserver)new ResizeObserver(set).observe(h);set();on();
})();
/* Planung: Balken antippen = Grow hervorheben; am PC mit der Maus ziehen = Station (und alles danach) verschieben. */
(function(){
  let D=null;
  const inv=(f)=>{const W=plWK;if(!W)return null;const n=W.length,x=Math.min(Math.max(f,0),.99999)*n,i=Math.floor(x),[a,b]=W[i];return a+(x-i)*(b-a)};
  const tip=(el,txt)=>{let t=document.getElementById('pl-dtip');if(!t){t=document.createElement('div');t.id='pl-dtip';document.body.appendChild(t)}if(!txt){t.remove();return}t.textContent=txt;const r=el.getBoundingClientRect();t.style.left=(r.left+window.scrollX)+'px';t.style.top=(r.top+window.scrollY-26)+'px'};
  document.addEventListener('pointerdown',ev=>{const el=ev.target.closest&&ev.target.closest('#plan [data-plbar]');if(!el||ev.button!==0)return;
    const tr=el.parentElement.getBoundingClientRect(),[gid,a]=el.dataset.plbar.split('|');
    D={el,gid,a:+a,x0:ev.clientX,w:tr.width,l0:el.getBoundingClientRect().left-tr.left,move:false,can:canWrite&&!isPhone()&&ev.pointerType==='mouse',d:0};
    if(D.can){el.setPointerCapture(ev.pointerId);ev.preventDefault()}});
  document.addEventListener('pointermove',ev=>{if(!D||!D.can)return;const dx=ev.clientX-D.x0;if(!D.move&&Math.abs(dx)<5)return;D.move=true;
    const t=inv((D.l0+dx)/D.w);if(t==null)return;D.d=Math.round((t-D.a)/DAYMS);D.el.style.transform=`translateX(${dx}px)`;D.el.classList.add('drag');
    tip(D.el,(D.d>0?'+':'')+D.d+' Tage · ab '+fmtDat(plIso(D.a+D.d*DAYMS)))});
  const end=ev=>{if(!D)return;const X=D;D=null;tip(null);
    if(!X.move){plHi=plHi===X.gid?null:X.gid;renderPlan();return}
    X.el.style.transform='';X.el.classList.remove('drag');if(!X.d){renderPlan();return}plMove(X.gid,X.a,X.d)};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',ev=>{if(D){D.el.style.transform='';D=null;tip(null)}});
})();
/* Station ab Zeitpunkt a um d Tage schieben, alle späteren Stationen mit. Erste Station = ganzer Grow (auch Start Grow). */
function plMove(id,a,d){const rec=abRec(id),g=abG(id);if(!rec||!g)return;const S=ab3Of(rec,g);let i=S.findIndex(x=>x.a===a);if(i<0)i=S.reduce((k,x,j)=>x.a!=null&&x.a<=a?j:k,0);
  const sh=v=>v?plIso(plTs(v)+d*DAYMS):v;
  if(i===0){S.forEach((x,j)=>{if(j)x.ab=sh(x.ab)});plSave(id,{startGrow:sh(plIso(g.start)),ablauf:ab3Build(S)})}
  else{const lo=i>1?plTs(S[i-1].ab):g.start, nu=plTs(S[i].ab)+d*DAYMS;if(nu<=lo){flash('So weit geht es nicht: die Station davor beginnt erst am '+fmtDat(plIso(lo))+'.');renderPlan();return}
    S.forEach((x,j)=>{if(j>=i)x.ab=sh(x.ab)});abSet(id,ab3Build(S))}
  plHi=id;flash((d>0?'+':'')+d+' Tage verschoben.');if(plOpen)renderPlan()}
function closePlan(){plOpen=false;plHi=null;plClr=null;plSel=null;plPrev=null;plGrowSel=null;renderPlan();const b=document.getElementById('btnPlan');if(b)b.focus()}
let view='heute';
const SEITEN={gal:'Fotos',stamm:'Zuchtstamm',samen:'Samenbank',vgl:'Vergleich'}; /* ganze Seiten in der Schublade */
function render(force){renderTabs();renderMain();if(sel||mode==='add'||SEITEN[mode])renderLayer(force);if(treeSorte)renderTree();if(duftId)renderDuft();if(plOpen)renderPlan()}
let zbRrT=0;window.__zbRerender=()=>{clearTimeout(zbRrT);zbRrT=setTimeout(()=>{render(false);if(lb)lbRender()},80)};
let sdOpen=false;document.addEventListener('toggle',ev=>{const d=ev.target;if(d&&d.dataset&&d.dataset.sdo)sdOpen=d.open},true);
function renderTabs(){
  const s=sorten(); const allN=[...s.keys()];
  const names=allN.filter(n=>!isElt(s.get(n))), hidN=allN.filter(n=>isElt(s.get(n)));
  if(!cur||!s.has(cur))cur=names[0]||hidN[0]||null;
  if(cur&&hidN.includes(cur)&&!eltOpen)setEltOpen(true);
  const tabH=(n,cls)=>{const l=s.get(n);return `<span class="tabg${cls}"><button class="lgbtn" type="button" data-tree="${esc(n)}" aria-label="Stammbaum ${esc(n)} anzeigen" title="Stammbaum anzeigen">${logoHtml(n,34)}</button><button class="tab" type="button" data-sorte="${esc(n)}" aria-pressed="${n===cur}">${esc(n)} <small>${l.length}</small></button></span>`};
  $('#tabs').innerHTML=names.map(n=>tabH(n,'')).join('')
    +(hidN.length?`<span class="tabg"><button class="tab tab-elt" type="button" data-elt="1" aria-expanded="${eltOpen}" title="Sorten, die nur als Elternpflanzen dienen (z. B. gekaufte Fem-Samen)">${eltOpen?'▾':'▸'} Eltern <small>${hidN.length}</small></button></span>`
      +(eltOpen?hidN.map(n=>tabH(n,' elt')).join(''):''):'');
  const list=cur?s.get(cur):[];
  $('#summary').innerHTML=cur&&loaded?sortenKopf(list):'';
  {const sb=$('#sdelbox');const eon=isElt(list);if(sb)sb.innerHTML=cur?`<details class="more-l"${sdOpen?' open':''} data-sdo="1"><summary>Sorte verwalten</summary><div class="eltbox" style="margin-top:8px"><button class="btn" type="button" data-shide="${esc(cur)}" aria-pressed="${eon}"${canWrite?'':' disabled'}>${eon?'Wieder als normale Sorte zeigen':'Nur als Elternpflanze ablegen'}</button><div class="hint" style="margin-top:6px">${eon?'«'+esc(cur)+'» liegt unter «Eltern». Antippen, dann bekommt die Sorte wieder einen eigenen Tab.':'Die Sorte verschwindet aus Register und Samenregal und liegt unter «Eltern». Stammbaum und Inzucht rechnen weiter mit.'}</div></div><div style="margin:20px 0 40px;padding-top:16px;border-top:1px dashed var(--line);text-align:center"><div class="hint" style="margin-bottom:8px">Gefahrenzone: löscht die ganze Sorte mit allen Einträgen. Vorher legt die App eine Kopie an.</div><button class="btn" type="button" data-sdel="${esc(cur)}"${canWrite?'':' disabled'} style="color:var(--bad);border-color:var(--bad)">Sorte löschen</button></div></details>`:''}
  $('#notice').innerHTML=((!db||!canWrite)&&loaded?'<div class="notice">Nur Ansicht: In dieser Ansicht kann nichts gespeichert werden.</div>':'')+(loaded?zbBars():'');
  $('#btnAdd').disabled=!(db&&canWrite);
  renderExtras();
}
const wkS=x=>String(Math.round(parseFloat(x)*10)/10).replace('.',',');
function hovHtml(r){const n=noteItems(r.notiz);return n.length?`<div class="c-notes"><b>Notizen</b><ul>${n.map(noteLi).join('')}</ul></div>`:''}
let hovT=null,hovId=null;
function hovHide(){clearTimeout(hovT);hovT=null;hovId=null;const h=document.getElementById('hvpop');if(h)h.hidden=true}
function hovShow(card){
  const r=runs.get(card.dataset.id); if(!r||detOn||sel||mode==='add'||treeSorte||duftId||plOpen||lb)return;
  let h=document.getElementById('hvpop');
  if(!h){h=document.createElement('div');h.id='hvpop';h.className='hvpop';h.setAttribute('role','tooltip');document.body.appendChild(h)}
  const hv=hovHtml(r);if(!hv){h.hidden=true;return}
  h.innerHTML=hv;h.hidden=false;
  const c=card.getBoundingClientRect(), w=h.offsetWidth, ht=h.offsetHeight;
  let x=c.right+10; if(x+w>innerWidth-8)x=c.left-w-10; if(x<8)x=Math.max(8,Math.min(innerWidth-w-8,c.left));
  let y=c.top; if(y+ht>innerHeight-8)y=innerHeight-ht-8; if(y<8)y=8;
  h.style.left=x+'px';h.style.top=y+'px';
}
document.addEventListener('mouseover',ev=>{const c=ev.target.closest&&ev.target.closest('.card');if(!c){if(hovId)hovHide();return}if(c.dataset.id===hovId)return;hovHide();hovId=c.dataset.id;hovT=setTimeout(()=>hovShow(c),180)});
document.addEventListener('mouseout',ev=>{const c=ev.target.closest&&ev.target.closest('.card');if(c&&!(ev.relatedTarget&&c.contains(ev.relatedTarget)))hovHide()});
document.addEventListener('focusin',ev=>{const c=ev.target.closest&&ev.target.closest('.card');if(c){hovHide();hovId=c.dataset.id;hovShow(c)}else hovHide()});
document.addEventListener('click',()=>hovHide(),true);
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hovHide()},true);
window.addEventListener('scroll',hovHide,true);
let detOn=false;try{detOn=localStorage.getItem('zb-det')==='1'}catch(e){}
