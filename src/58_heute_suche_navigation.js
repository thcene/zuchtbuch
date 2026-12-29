/* ---------- Design 2A: Seiten «Heute» und «Sorten», Suche, Navigation ---------- */
/* Feste Tütenfarbe pro Sorte nach Reihenfolge im Zuchtbuch, neue Sorten bekommen automatisch die nächste. */
const TU_COL=['#A65A2A','#8A2F3C','#2C3A5E','#3E5B4C','#2F5F73','#6A4470','#7A6420','#4A5A2C','#8C4A5E','#4B4F58'];
function sCol(n){const i=[...sorten().keys()].indexOf(n);return TU_COL[(i<0?hue(n):i)%TU_COL.length]}
const WITZ=['Seriös geführt. Meistens.','Die Pflanzen lügen nicht, die Notizen schon mal.','Bitte nicht schütteln, da schläft Nachwuchs.','Hypothese: Es wächst.','Alle da, alle ruhig. Fast unheimlich.','Geduld ist auch ein Dünger.','Erde unter den Nägeln, Ordnung im Regal.'];
const lauf=l=>l.filter(r=>r.typ==='batch'&&statOf(r)==='laeuft');
/* Kurzstand einer Sorte: höchste Generation mit echten Einträgen, läuft etwas, höchste Inzucht. */
function sStand(l){const e=l.filter(r=>!(r.typ==='batch'&&statOf(r)==='geplant')),g=Math.max(0,...(e.length?e:l).map(r=>r.gen)),a=lauf(l);
  return a.length?'F'+Math.max(...a.map(r=>r.gen))+' läuft':'F'+(g||1)+' · '+l.length+(l.length===1?' Eintrag':' Einträge')}
function sInz(l){let m=null;l.forEach(r=>{if(r.typ!=='batch')return;const f=inbreed(r);if(f!=null&&(m==null||f>m))m=f});return m}
function tueteHtml(n,l){const f=sInz(l);return `<button type="button" class="tu" data-tuete="${esc(n)}" style="background:${sCol(n)}"><span>${logoHtml(n,112,true,true)}<b>${esc(n)}</b><small>${sStand(l)}</small>${f==null?'':`<small>Inzucht ${fmtF(f)}</small>`}</span></button>`}
function heuteHtml(){
  const d=new Date(), today=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()), G=plGrows(), s=sorten();plColors(G);
  const E=plEvents(G,null).filter(e=>e.t>=today&&e.t<today+180*DAYMS).sort((a,b)=>a.t-b.t), N=E.slice(0,6);
  const names=[...s.keys()].filter(n=>!isElt(s.get(n)));
  const tm=N.map(e=>`<button type="button" class="tm" data-hplan="${esc(e.gid||'')}">${logoHtml(e.so,40)}<span><em>${e.t===today?'Heute':fmtDat(plIso(e.t))+' · '+plRel(e.t,today)}</em><b>${esc(plAct(e))}</b><small>${esc(e.n||'')}${e.s?' · '+esc(e.s):''}</small></span></button>`).join('');
  const zl=plZelte().map(z=>{const n=G.reduce((x,g)=>x+g.P.filter(q=>q.k===z.id&&q.a<=today&&q.b>today).reduce((m,q)=>m+q.n,0),0),mx=+z.max||1,id=+z.ideal||0,c=n>mx?'bad':id&&n>id?'warn':'',tot=Math.max(n,mx);
    const u=tot<=48?[...Array(tot)].map((_,i)=>`<i class="${i>=n?'':i>=mx?'o':id&&i>=id?'w':'on'}"></i>`).join(''):`<i class="${n>mx?'o':'on'}" style="flex:${n||.001}"></i><i style="flex:${Math.max(mx-n,.001)}"></i>`;
    return `<div class="zl"><div><b>${esc(z.name)}</b><span class="${c}">${n} von ${mx}${n>mx?' · '+(n-mx)+' zu viel':c?' · über ideal':''}</span></div><div class="zu" aria-hidden="true">${u}</div></div>`}).join('');
  const L=[...runs.values()].filter(r=>r.typ==='batch'&&statOf(r)==='laeuft').sort((a,b)=>String(b.startGrow||'').localeCompare(String(a.startGrow||'')));
  const la=L.slice(0,5).map(r=>`<button type="button" class="tm" data-open="${esc(r.id)}">${logoHtml(r.sorte,40)}<span><b>${esc(r.id)}</b><small>${esc(r.sorte)}${r.startGrow?' · seit '+fmtDat(r.startGrow):''}</small></span></button>`).join('');
  return `<div class="hte"><div class="pg-t"><h1>Heute</h1><span>${WITZ[Math.floor(today/DAYMS)%WITZ.length]}</span></div>
   <h2 class="shelf-t phonly" style="font:600 24px var(--f-head);margin:28px 0 6px">Dein Samenregal</h2>
   <div class="shelf">${names.map(n=>tueteHtml(n,s.get(n))).join('')}</div>
   <div class="h2c"><div>${ampelHtml()}<section><h2>Was ansteht</h2>${tm||'<div class="nb-empty">Kein Termin geplant. Einträge kommen über «In Planung aufnehmen» hierher.</div>'}${E.length>6?`<button type="button" class="btn mt" data-go="btnPlan">Alle ${E.length} Termine</button>`:''}</section></div>
   <div><section><h2>Schränke</h2>${zl}<button type="button" class="btn mt" data-go="btnPlan">Zur Planung</button></section>
   ${la?`<section><h2>Läuft gerade</h2>${la}${L.length>5?`<div class="hint mt">und ${L.length-5} weitere</div>`:''}</section>`:''}</div></div></div>`;
}
let such='';
function suchHtml(){
  const w=such.toLowerCase().split(/\s+/).filter(Boolean);
  const L=[...runs.values()].filter(r=>{const t=[r.id,r.sorte,r.linie,r.pheno,'f'+r.gen,r.typ,r.genetik,r.aromen,r.farbe,r.notiz,r.prod].join(' ').toLowerCase();return w.every(x=>t.includes(x))});
  const M=new Map();L.forEach(r=>{if(!M.has(r.sorte))M.set(r.sorte,[]);M.get(r.sorte).push(r)});
  return `<div class="pg-t"><h1>Suche</h1><span role="status">${L.length} ${L.length===1?'Treffer':'Treffer'} für «${esc(such)}»</span></div>`+(L.length?[...M].map(([n,l])=>`<section class="sg-res"><h2>${logoHtml(n,34)}${esc(n)}</h2><div>${l.sort((a,b)=>a.gen-b.gen||(a.order||0)-(b.order||0)).map(card).join('')}</div></section>`).join('')
    :`<div class="empty"><h2>Nichts gefunden</h2>Gesucht wird in Name, Sorte, Linie, Genetik, Aromen und Notizen.<div class="mt"><button type="button" class="btn" data-sclr="1">Suche leeren</button></div></div>`);
}
function sortenKopf(list){
  const c={weiter:0,beobachten:0,beenden:0,offen:0};list.forEach(r=>{c[r.entscheid||'offen']=(c[r.entscheid||'offen']||0)+1});
  return `<div class="sk">${logoHtml(cur,132,true,true)}<div><h1>${esc(cur)}</h1><p>${sStand(list)}</p>${inzSummary(list)}
   <div class="sk-n"><span><b>${list.length}</b> Einträge</span><span><b>${list.filter(r=>r.typ==='batch').length}</b> Batches</span><span>weiterzüchten <b>${c.weiter}</b></span><span>beobachten <b>${c.beobachten}</b></span><span>beenden <b>${c.beenden}</b></span><span>offen <b>${c.offen}</b></span></div></div></div>
   <div class="sk-b"><button type="button" class="btn" data-tree="${esc(cur)}"><svg class="i"><use href="#i-baum"/></svg>Stammbaum</button><button class="btn" id="btnDet" type="button" aria-pressed="${detOn}">Details auf Karten</button><button class="btn" id="btnAct" type="button" aria-pressed="${activeOnly}">Nur aktive</button>${list.length>1?'<button class="btn" type="button" data-vgl="">Vergleichen</button>':''}</div>`;
}
function setView(v){view=v;such='';const q=$('#q');if(q)q.value='';render(false);navSync();window.scrollTo(0,0)}
function closeAll(){
  if(plOpen)closePlan();if(duftId)closeDuft();if(treeSorte)closeTree(true);if(sel||mode)closeLayer();
  const g=document.getElementById('glasbox');if(g)g.remove();$('#setbox').hidden=true;
}
function navSync(){
  const on=plOpen?'btnPlan':mode==='gal'?'btnGal':mode==='stamm'?'btnStamm':mode==='samen'?'btnSamen':mode==='vgl'?'btnSorten':document.getElementById('glasbox')?'btnGlas':!$('#setbox').hidden?'btnSet':such?'':view==='heute'?'btnHeute':'btnSorten';
  document.querySelectorAll('#topnav button,#btnSet').forEach(b=>{if(b.id===on)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  const ph={btnHeute:'btnHeute',btnSorten:'btnSorten',btnPlan:'btnPlan','':''}[on];
  document.querySelectorAll('#zbnav button').forEach(b=>{if(b.dataset.go===(ph===undefined?'btnSet':ph))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
}
new MutationObserver(navSync).observe(document.body,{childList:true});
['#plan','#layer'].forEach(x=>new MutationObserver(navSync).observe($(x),{childList:true}));
new MutationObserver(navSync).observe($('#setbox'),{attributes:true});
/* Vor jedem Wechsel alles Offene schliessen (Fangphase, danach läuft der normale Klick) */
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('#topnav button,#btnSet,#btnAdd');if(!t)return;closeAll();
  if(t.id==='btnHeute')setView('heute');else if(t.id==='btnSorten')setView('sorten');else if(t.id==='btnSet'){$('#setbox').hidden=false;$('#setbox').scrollTop=0;$('#setbox h2').focus()}},true);
document.addEventListener('click',ev=>{const t=ev.target.closest&&ev.target.closest('[data-go],[data-tuete],[data-hplan],[data-sclr]');if(!t)return;
  if(t.dataset.go){const b=document.getElementById(t.dataset.go);if(b)b.click();return}
  if(t.dataset.tuete){cur=t.dataset.tuete;try{localStorage.setItem('zb-sorte',cur)}catch(e){}setView('sorten');return}
  if(t.dataset.sclr){such='';$('#q').value='';renderMain();$('#q').focus();return}
  plOpen=true;if(t.dataset.hplan){plGrowSel=t.dataset.hplan;plHi=t.dataset.hplan}renderPlan()});
let suchT=0;
$('#q').addEventListener('input',ev=>{clearTimeout(suchT);suchT=setTimeout(()=>{such=ev.target.value.trim();closeAll();render(false);navSync();ev.target.focus()},120)});
document.addEventListener('keydown',ev=>{if(ev.key!=='Escape')return;
  if(ev.target.id==='q'){such='';ev.target.value='';render(false);navSync();return}
  if(!$('#setbox').hidden&&!document.querySelector('#histbox,#lockbox,#helpbox,#setup')){$('#setbox').hidden=true;return}
  if(SEITEN[mode]){if(!lb)closeLayer();return}
  const g=document.getElementById('glasbox');if(g)g.remove()});

