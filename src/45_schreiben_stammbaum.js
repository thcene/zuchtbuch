/* ---------- Schreiben ---------- */
const queue=new Map();
function applyPatch(r,p){for(const k in p){if(k==='ratings')r.ratings=Object.assign({},r.ratings||{},p.ratings);else r[k]=p[k]}}
function save(id,patch){
  const r=runs.get(id); if(!r||!db||!canWrite)return;
  applyPatch(r,patch); runsVer++; render(true);
  const prev=queue.get(id)||Promise.resolve();
  queue.set(id,prev.then(()=>db.doc('runs/'+id).update(patch)).catch(e=>flash('Speichern hat nicht geklappt ('+((e&&e.code)||'Fehler')+').')));
}

/* ---------- Sortenlogo und Stammbaum ---------- */
let natelLogos={t:0,logos:{}}; // Logos aus der letzten Sicherung vom PC, für Geräte ohne Datenordner
let treeSorte=null;
function hue(t){let h=0;for(const c of String(t))h=(h*31+c.charCodeAt(0))%360;return h}
function initials(t){const w=String(t).split(/[^A-Za-z0-9ÄÖÜäöü]+/).filter(Boolean);return (w.length>1?w[0][0]+w[1][0]:String(t).replace(/[^A-Za-z0-9ÄÖÜäöü]/g,'').slice(0,2)).toUpperCase()}
/* Logos aus der Sicherung hängen am Sortennamen und ziehen beim Umbenennen mit. */
function logoUmzug(alt,neu){const G=natelLogos.logos;let n=0;['logo','logoBig'].forEach(k=>{if(G[alt+'|'+k]){G[neu+'|'+k]=G[alt+'|'+k];delete G[alt+'|'+k];n++}});if(n){thPut('_logos',natelLogos).catch(()=>{});render(true)}}
function logoOf(name,big){
  const k=big?'logoBig':'logo',I=window.__zbImg;
  if(!(I&&I.ready())&&natelLogos.logos[name+'|'+k])return natelLogos.logos[name+'|'+k];
  for(const r of runs.values())if(r.sorte===name&&r[k]){const v=r[k];return /^file:/.test(v)?((I&&I.logo&&I.logo(v.slice(5)))||''):v}
  return ''}
function logoHtml(name,px,sq,big){
  const u=(big&&logoOf(name,true))||logoOf(name), st=`width:${px}px;height:${px}px;font-size:${Math.round(px*.4)}px`, q=sq?' sq':'';
  return u?`<span class="lg${q}" style="${st}"><img src="${esc(u)}" alt=""></span>`:`<span class="lg${q}" style="${st};background:${sCol(name)}" aria-hidden="true">${esc(initials(name))}</span>`;
}
const TW=176, TH=100, GIN=22, GOUT=56, RGAP=92, LBLW=156, PADX=28, PADY=24;
let treeModel=null, treeHtml='';
function treeData(name){
  const nodes=new Map();
  const addRun=r=>{
    if(nodes.has(r.id))return;
    const n={id:r.id,r,parents:[],kids:[]}; nodes.set(r.id,n);
    let any=false;
    [['mutter','m'],['vater','v']].forEach(([fld,k])=>{const p=runs.get(r[fld]);if(p){addRun(p);n.parents.push({id:p.id,k});any=true}});
    if(!any){
      const g=String(r.genetik||'');
      const parts=/\bF\d\b/.test(g)?[]:g.split(/\s+x\s+/i).map(x=>x.trim()).filter(Boolean);
      if(parts.length>=2)parts.slice(0,2).forEach((p,i)=>{const id='orig:'+p;if(!nodes.has(id))nodes.set(id,{id,orig:true,label:p,parents:[],kids:[]});n.parents.push({id,k:i?'v':'m'})});
    }
  };
  [...runs.values()].filter(r=>r.sorte===name).sort((a,b)=>(a.order||0)-(b.order||0)).forEach(addRun);
  for(let again=true;again;){again=false;[...runs.values()].sort((a,b)=>(a.order||0)-(b.order||0)).forEach(r=>{if(!nodes.has(r.id)&&(nodes.has(r.mutter)||nodes.has(r.vater))){addRun(r);again=true}})}
  nodes.forEach(n=>n.parents.forEach(p=>{const q=nodes.get(p.id);if(q)q.kids.push({id:n.id,k:p.k})}));
  const dep=(n,seen)=>{if(n.depth!==undefined)return n.depth;if(seen.has(n.id))return 0;seen.add(n.id);n.depth=n.parents.length?1+Math.max(...n.parents.map(p=>dep(nodes.get(p.id),seen))):0;return n.depth};
  nodes.forEach(n=>dep(n,new Set()));
  /* Kreuzungen: ein Paar (Mutter | Vater) mit seinen Kindern */
  const couples=new Map();
  nodes.forEach(n=>{
    if(!n.parents.length)return;
    const m=(n.parents.find(p=>p.k==='m')||{}).id||'', v=(n.parents.find(p=>p.k==='v')||{}).id||'', key=m+'|'+v;
    if(!couples.has(key))couples.set(key,{key,m,v,kids:[]});
    couples.get(key).kids.push(n.id);
  });
  const cl=[...couples.values()];
  const ordOf=n=>n.orig?Math.min(...n.kids.map(c=>nodes.get(c.id).r.order||0))*10+(n.kids.some(c=>c.k==='m')?0:1):(n.r.order||0)*10+2;
  const rows=[]; nodes.forEach(n=>{(rows[n.depth]=rows[n.depth]||[]).push(n)});
  const X=new Map();
  const juncX=c=>{const a=X.get(c.m),b=X.get(c.v);return a!=null&&b!=null?(a+b)/2:(a!=null?a:b)};
  const desired=n=>{if(!n.parents.length)return null;const m=(n.parents.find(p=>p.k==='m')||{}).id||'', v=(n.parents.find(p=>p.k==='v')||{}).id||'';const c=couples.get(m+'|'+v);return c?juncX(c):null};
  rows.forEach(row=>{
    if(!row)return;
    const byId=new Map(row.map(n=>[n.id,n])), adj=new Map(row.map(n=>[n.id,new Set()]));
    cl.forEach(c=>{if(c.m&&c.v&&byId.has(c.m)&&byId.has(c.v)){adj.get(c.m).add(c.v);adj.get(c.v).add(c.m)}});
    const o=id=>ordOf(byId.get(id));
    const orderComp=comp=>{
      if(comp.length===1)return comp;
      const cs=new Set(comp), leaves=comp.filter(id=>adj.get(id).size===1).sort((a,b)=>o(a)-o(b));
      const start=leaves.length?leaves[0]:[...comp].sort((a,b)=>o(a)-o(b))[0];
      const out=[], vis=new Set();
      const go=id=>{vis.add(id);out.push(id);[...adj.get(id)].sort((a,b)=>o(a)-o(b)).forEach(x=>{if(!vis.has(x))go(x)})};
      go(start); comp.forEach(id=>{if(!vis.has(id))go(id)});
      const score=arr=>cl.filter(c=>cs.has(c.m)&&cs.has(c.v)&&arr.indexOf(c.m)<arr.indexOf(c.v)).length, rev=[...out].reverse();
      return score(rev)>score(out)?rev:out;
    };
    const seen=new Set(), groups=[];
    [...row].sort((a,b)=>ordOf(a)-ordOf(b)).forEach(n=>{
      if(seen.has(n.id))return;
      const comp=[], st=[n.id]; seen.add(n.id);
      while(st.length){const id=st.pop();comp.push(id);adj.get(id).forEach(x=>{if(!seen.has(x)){seen.add(x);st.push(x)}})}
      groups.push(orderComp(comp));
    });
    const items=groups.map(g=>{
      const ds=g.map(id=>desired(byId.get(id))).filter(x=>x!=null);
      return {g,w:g.length*TW+(g.length-1)*GIN,des:ds.length?ds.reduce((a,b)=>a+b,0)/ds.length:null,o:Math.min(...g.map(o))};
    });
    const withD=items.filter(i=>i.des!=null).sort((a,b)=>a.des-b.des||a.o-b.o), noD=items.filter(i=>i.des==null).sort((a,b)=>a.o-b.o);
    const seq=[...withD,...noD]; let prevR=null;
    seq.forEach(it=>{
      const want=it.des!=null?it.des-it.w/2:(prevR==null?0:prevR+GOUT);
      it.left=prevR==null?want:Math.max(want,prevR+GOUT); prevR=it.left+it.w;
    });
    const dv=withD.map(it=>it.des-(it.left+it.w/2)), shift=dv.length?dv.reduce((a,b)=>a+b,0)/dv.length:0;
    seq.forEach(it=>it.g.forEach((id,i)=>X.set(id,it.left+shift+i*(TW+GIN)+TW/2)));
  });
  const minL=Math.min(...[...X.values()])-TW/2, off=LBLW+PADX-minL;
  X.forEach((v,k)=>X.set(k,v+off));
  const Y=d=>PADY+d*(TH+RGAP), maxD=rows.length-1;
  /* Linien: Eltern -> Kreuzung (×) -> Kinder */
  const geo=[], lanes=new Map(), busLanes=new Map();
  cl.map(c=>({c,jx:juncX(c)})).sort((a,b)=>a.jx-b.jx).forEach(({c,jx})=>{
    const ps=[c.m,c.v].filter(Boolean).map(id=>nodes.get(id)), two=ps.length===2;
    const dMax=Math.max(...ps.map(p=>p.depth)), lane=lanes.get(dMax)||0; lanes.set(dMax,lane+1);
    const yj=Y(dMax)+TH+18+(two?(lane%2)*14:0);
    const kids=c.kids.map(id=>nodes.get(id)), top=Y(kids[0].depth), xs=kids.map(k=>X.get(k.id));
    const bl=busLanes.get(kids[0].depth)||0; busLanes.set(kids[0].depth,bl+1);
    let yb=top-22-(bl%3)*10; if(yb<yj+16)yb=yj+(top-yj)/2;
    const stem=id=>id&&two?`M${X.get(id)} ${Y(nodes.get(id).depth)+TH}V${yj}H${jx}`:'';
    const y0=two?yj+9:Y(ps[0].depth)+TH, xmin=Math.min(jx,...xs), xmax=Math.max(jx,...xs);
    const pn=id=>{const n=nodes.get(id);return n?(n.orig?n.label:n.r.id):''};
    geo.push({key:c.key,m:c.m,v:c.v,kids:c.kids,jx,yj,two,mStem:stem(c.m),vStem:stem(c.v),
      trunk:`M${jx} ${y0}V${yb}`+(xmax>xmin?`M${xmin} ${yb}H${xmax}`:''),
      drops:kids.map(k=>({id:k.id,d:`M${X.get(k.id)} ${yb}V${top}`})),
      title:two?`Kreuzung: ${pn(c.m)} × ${pn(c.v)}`:''});
  });
  const labels=rows.map((row,d)=>{
    const real=row.filter(n=>!n.orig);
    if(!real.length)return {y:Y(d),text:'Grosseltern-Generation'};
    const g=[...new Set(real.map(n=>n.r.gen))].sort((a,b)=>a-b), so=[...new Set(real.map(n=>n.r.sorte))];
    const fresh=g.length===1&&g[0]===1&&real.every(n=>n.parents.length&&!n.parents.some(p=>nodes.get(p.id).orig));
    let t=fresh?so.join(' / ')+' · Neue Eltern':(g.length===1?'F'+g[0]+' · '+(GLABEL[g[0]]||''):'F'+g[0]+' bis F'+g[g.length-1]);
    if(row.some(n=>n.orig))t='Original-Eltern · '+t;
    return {y:Y(d),text:t};
  });
  const up=new Map(), down=new Map();
  nodes.forEach(n=>{up.set(n.id,n.parents.map(p=>p.id));down.set(n.id,n.kids.map(k=>k.id))});
  const all=[...nodes.values()];
  return {
    placed:all.map(n=>({n,x:X.get(n.id)-TW/2,y:Y(n.depth)})), geo, labels, couples:cl, up, down,
    W:Math.max(...[...X.values()])+TW/2+PADX, H:Y(maxD)+TH+PADY,
    count:all.filter(n=>!n.orig).length, sorten:[...new Set(all.filter(n=>!n.orig).map(n=>n.r.sorte))]
  };
}
function renderTree(){
  const box=$('#tree'); if(!treeSorte){box.innerHTML='';treeHtml='';treeModel=null;return}
  const T=treeData(treeSorte); treeModel=T;
  const multi=T.sorten.length>1;
  const inset=innerWidth<=760?0:Math.min(innerWidth*.03,32), avail=Math.floor(innerWidth-2*inset-18), shift=Math.max(0,Math.floor((avail-T.W)/2));
  const gens=[...new Set(T.placed.filter(p=>!p.n.orig).map(p=>p.n.r.gen))].sort((a,b)=>a-b);
  const custom=!!logoOf(treeSorte), dis=canWrite?'':' disabled';
  const node=p=>{
    const n=p.n, st=`left:${p.x}px;top:${p.y}px`;
    if(n.orig)return `<div class="trn orig" style="${st}" data-nid="${esc(n.id)}"><span class="o-l">Original-Eltern</span><b>${esc(n.label)}</b></div>`;
    const r=n.r, e=r.entscheid||'', a=mean(r), fv=inbreed(r), fk=fq(fv)[0];
    return `<button type="button" class="trn fqn ${r.typ}" style="${st};--sc:hsl(${hue(r.sorte)} 50% 42%);--fc:var(--${fk})" data-nid="${esc(r.id)}" data-trid="${esc(r.id)}" title="${esc(r.id+' · '+r.sorte)}"><span class="t1"><b>${esc(r.id)}</b>${e?`<span class="pill ${e}">${esc((ENT.find(x=>x[0]===e)||[])[1])}</span>`:''}</span><span class="t2">${r.typ==='batch'?'Batch':'Pflanze'} · F${r.gen} · Inz. ${fmtF(fv)}</span><span class="t3">${esc(role(r))} · Ø ${a==null?'–':a.toFixed(1)}</span></button>`;
  };
  const lines=T.geo.map(c=>{const d=`data-c="${esc(c.key)}"`;
    return (c.mStem?`<path class="m" ${d} data-n="${esc(c.m)}" d="${c.mStem}"/>`:'')+(c.vStem?`<path class="v" ${d} data-n="${esc(c.v)}" d="${c.vStem}"/>`:'')+`<path class="c" ${d} d="${c.trunk}"/>`+c.drops.map(x=>`<path class="c" ${d} data-n="${esc(x.id)}" d="${x.d}"/>`).join('')}).join('');
  const badges=T.geo.filter(c=>c.two).map(c=>`<g class="bd" data-c="${esc(c.key)}"><title>${esc(c.title)}</title><circle cx="${c.jx}" cy="${c.yj}" r="9"/><text x="${c.jx}" y="${c.yj+.5}">×</text></g>`).join('');
  const html=`<div class="tr-scrim" data-trscrim></div><div class="zt-box" role="dialog" aria-modal="true" aria-labelledby="trh">
    <div class="tr-head">${logoHtml(treeSorte,52,true)}<div><h2 id="trh">Stammbaum · ${esc(treeSorte)}</h2><div class="tr-sub">${T.count} Einträge${gens.length?', F'+gens[0]+(gens.length>1?' bis F'+gens[gens.length-1]:''):''}. Antippen öffnet den Eintrag, Darüberfahren zeigt die Linie.</div></div>
      <div class="tr-act"><button class="btn" type="button" data-logo="pick"${dis}>${custom?'Register-Logo ändern':'Register-Logo wählen'}</button>${custom?`<button class="btn" type="button" data-logo="reset"${dis}>Register-Logo zurücksetzen</button>`:''}<button class="btn" type="button" data-logo="pickBig"${dis}>${logoOf(treeSorte,true)?'Sortenlogo (gross) ändern':'Sortenlogo (gross) wählen'}</button>${logoOf(treeSorte,true)?`<button class="btn" type="button" data-logo="resetBig"${dis}>Sortenlogo zurücksetzen</button>`:''}<button class="btn primary" type="button" data-trclose id="trclose">Schliessen</button></div></div>
    <div class="tr-leg"><span><svg viewBox="0 0 26 8"><path d="M0 4H26" stroke="var(--accent)" stroke-width="2"/></svg>♀ Mutter</span><span><svg viewBox="0 0 26 8"><path d="M0 4H26" stroke="var(--warn)" stroke-width="2" stroke-dasharray="6 4"/></svg>♂ Vater</span><span><i class="x">×</i>Kreuzung, darunter die Kinder</span><span>Balken links = Batch</span><span><i class="sw" style="background:var(--lo)"></i>Rahmen = Inzucht: bis 12,5 %</span><span><i class="sw" style="background:var(--mid)"></i>bis 25 %</span><span><i class="sw" style="background:var(--hi)"></i>bis 49,9 %</span><span><i class="sw" style="background:var(--max)"></i>ab 50 %</span>${T.sorten.map(n=>`<span><i class="sw" style="background:hsl(${hue(n)} 50% 42%)"></i>${esc(n)}</span>`).join('')}</div>
    <div class="tr-scroll"><div class="tr-canvas" id="trc" style="width:${Math.max(T.W,avail)}px;height:${T.H}px"><div class="tr-labels" style="height:${T.H}px">${T.labels.map(l=>`<div class="tr-lbl" style="top:${l.y}px;height:${TH}px">${esc(l.text)}</div>`).join('')}</div><div style="position:absolute;left:${shift}px;top:0;width:${T.W}px;height:${T.H}px"><svg class="tr-svg" width="${T.W}" height="${T.H}" aria-hidden="true">${lines}${badges}</svg>${T.placed.map(node).join('')}</div></div></div></div>
    `;
  if(html===treeHtml&&box.firstChild)return;
  const old=box.querySelector('.tr-scroll'), sx=old?old.scrollLeft:0, sy=old?old.scrollTop:0;
  treeHtml=html; box.innerHTML=html;
  const sc=box.querySelector('.tr-scroll'); sc.scrollLeft=sx; sc.scrollTop=sy;
}
function treeLit(id){
  const svg=document.querySelector('#trc .tr-svg'); if(!svg||!treeModel)return;
  const els=document.querySelectorAll('#trc .trn');
  if(!id){svg.classList.remove('hov');svg.querySelectorAll('.lit').forEach(x=>x.classList.remove('lit'));els.forEach(x=>x.classList.remove('dim'));return}
  const R=new Set([id]);
  [treeModel.up,treeModel.down].forEach(mp=>{const st=[id];while(st.length){(mp.get(st.pop())||[]).forEach(p=>{if(!R.has(p)){R.add(p);st.push(p)}})}});
  const lit=new Set();
  treeModel.couples.forEach(c=>{if([c.m,c.v].some(p=>p&&R.has(p))&&c.kids.some(k=>R.has(k)))lit.add(c.key)});
  svg.classList.add('hov');
  svg.querySelectorAll('[data-c]').forEach(el=>el.classList.toggle('lit',lit.has(el.dataset.c)&&(!el.dataset.n||R.has(el.dataset.n))));
  els.forEach(x=>x.classList.toggle('dim',!R.has(x.dataset.nid)));
}
const treeHover=ev=>{if(!treeSorte)return;const n=ev.target.closest&&ev.target.closest('#trc [data-nid]');treeLit(n?n.dataset.nid:null)};
document.addEventListener('mouseover',treeHover);
document.addEventListener('focusin',treeHover);
document.addEventListener('focusout',()=>{if(treeSorte)treeLit(null)});

