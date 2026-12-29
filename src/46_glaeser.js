/* ---------- Seitenrand: Sortenlogo ---------- */
function renderExtras(){
  const col=$('#sgcol');
  if(col)col.innerHTML=cur?`<div class="sg">${logoHtml(cur,112,true,true)}<span class="sg-n">${esc(cur)}</span></div>`:'';
}

/* Bis zu 3 Fotos pro Glas (p.glasFotos). p.glasFoto = erstes Foto, für ältere Versionen. Sie stehen nur beim Glas, nicht bei den Bildern der Pflanze (pflFotos). */
const GLAS_FOTOS=3;
function glasFotoSet(id,pi,name){const r=runs.get(id);if(!r)return;const pl=duftPlants(r).map(p=>Object.assign({},p));if(!pl[pi])return;
  const gl=glasFotoNames(r,pl[pi]);if(gl.length<GLAS_FOTOS)gl.push(name);pl[pi].glasFotos=gl;pl[pi].glasFoto=gl[0];
  save(id,{bilder:picsOf(r).concat([name]),bild:'',duft:Object.assign({},r.duft||{},{pflanzen:pl})});
  if(duftId===id){duftHtml='';try{renderDuft()}catch(e){}}}
function glasFotoNames(r,p){const b=picsOf(r);return p?(Array.isArray(p.glasFotos)?p.glasFotos:[p.glasFoto]).filter(n=>n&&b.includes(n)).slice(0,GLAS_FOTOS):[]}
function glasMap(){const o={};runs.forEach(r=>duftPlants(r).forEach((p,i)=>{if(p.glas)o[p.glas]={r,p,i}}));return o}
function openGlaeser(retry){
  let pend=false;
  const old=document.getElementById('glasbox');if(old)old.remove();
  const G=glasMap();
  const box=document.createElement('div');box.id='glasbox';
  box.style.cssText='position:fixed;inset:0;z-index:99996;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center';
  const tiles=Array.from({length:GLAS_MAX},(_,k)=>k+1).map(n=>{const g=G[n];
    if(!g)return `<div class="gl-t leer"><span class="gl-n">${n}</span><span class="gl-s">frei</span></div>`;
    const gfs=glasFotoNames(g.r,g.p),gus=gfs.map(x=>window.__zbImg?window.__zbImg.get(x):null),gu=gus.find(x=>x);if(gus.includes(''))pend=true;const ern=g.p.ernte||g.r.endeBloom||'', schwach=!g.p.ernte&&g.r.endeBloom, df=aromaDiff(g.p), ab=(df.neu.length||df.weg.length)&&(g.p.aromaFrisch||[]).length&&(g.p.aromaCuring||[]).length;
    return `<button type="button" class="gl-t" data-gid="${esc(g.r.id)}" data-gi="${g.i}">${gu?`<span style="position:relative;display:block;width:100%;overflow:hidden"><img class="gl-img" src="${gu}" alt="">${gfs.length>1?`<b class="c-cnt" style="bottom:12px">${gfs.length} Bilder</b>`:''}</span>`:''}<span class="gl-n">${n}</span><span class="gl-s">${esc(g.r.sorte)}</span><span class="gl-d"${schwach?' style="opacity:.6;font-style:italic"':''}>${ern?'Ernte '+esc(fmtDat(ern)):'Ernte: offen'}</span><span class="gl-i">${esc(g.r.id)} · ${esc(g.p.name||'P'+(g.i+1))}</span>${ab?'<span class="gl-w">Aroma weicht ab</span>':''}</button>`}).join('');
  box.innerHTML=`<div style="background:var(--surface,#fff);color:var(--ink,#222);width:min(640px,100%);max-height:90vh;overflow:auto;border-radius:16px 16px 0 0;padding:16px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b style="font:600 36px/1.1 var(--f-head)">Gläser 1 bis ${GLAS_MAX}</b><button class="btn" type="button" data-glx="1">Schliessen</button></div><div class="hint" style="margin-bottom:10px">Glas in die Hand nehmen, Nummer ablesen, hier sehen, was drin ist. Antippen öffnet die Duftkarte der Pflanze.</div><div class="gl-grid">${tiles}</div></div>`;
  box.addEventListener('click',ev=>{if(ev.target===box||ev.target.closest('[data-glx]')){box.remove();return}
    const t=ev.target.closest('[data-gid]');if(!t)return;box.remove();openDuft(t.dataset.gid);duftTab=+t.dataset.gi;duftHtml='';renderDuft()});
  document.body.appendChild(box);
  if(pend&&!retry)setTimeout(()=>{if(document.getElementById('glasbox')===box)openGlaeser(1)},600);
}
function zbAsk(text){return new Promise(res=>{
  const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:99998;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;padding:16px';
  o.innerHTML='<div role="dialog" aria-modal="true" style="background:var(--surface,#fff);color:var(--ink,#222);border-radius:14px;padding:16px;width:min(420px,100%);box-shadow:0 8px 30px rgba(0,0,0,.35)"><div style="white-space:pre-line;margin-bottom:10px"></div><input type="text" autocomplete="off" style="width:100%;padding:12px;font-size:16px;border:1px solid var(--line,#ccc);border-radius:10px;background:var(--surface2,#fff);color:inherit"><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px"><button class="btn" type="button" data-k="no">Abbrechen</button><button class="btn" type="button" data-k="ok" style="color:var(--bad);border-color:var(--bad)">Löschen</button></div></div>';
  o.firstChild.firstChild.textContent=text;const inp=o.querySelector('input');
  const done=v=>{o.remove();res(v)};
  o.addEventListener('click',e=>{const k=e.target.closest('[data-k]');if(k)done(k.dataset.k==='ok'?inp.value:null);else if(e.target===o)done(null)});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')done(inp.value);if(e.key==='Escape')done(null)});
  document.body.appendChild(o);setTimeout(()=>inp.focus(),50)})}
async function sdelAct(name){
  const list=[...runs.values()].filter(r=>r.sorte===name);if(!list.length)return;
  /* kein natives confirm: in Electron geht danach die Tastatur verloren */
  const typed=await zbAsk('Ganze Sorte «'+name+'» löschen?\n\n'+list.length+' Einträge (alle Generationen, Batches und Pflanzen) werden gelöscht. Das gilt beim Abgleich auch auf dem anderen Gerät. Vorher legt die App eine Kopie an (Knopf «Frühere Stände»).\n\nZur Bestätigung den Namen der Sorte eintippen: '+name);
  if(typed==null)return;
  if(typed.trim().toLowerCase()!==name.toLowerCase()){flash('Der Name stimmt nicht. Es wurde nichts gelöscht.');return}
  try{if(window.__zbLocal.snapNow)window.__zbLocal.snapNow('Vor dem Löschen der Sorte '+name)}catch(e){}
  window.__zbBulk=true;let n=0;
  try{for(const r of list){await db.doc('runs/'+r.id).delete();runs.delete(r.id);runsVer++;n++}}catch(e){flash('Löschen hat nicht ganz geklappt.')}
  window.__zbBulk=false;
  try{localStorage.removeItem('zb-sorte')}catch(e){}
  render();flash('Sorte '+name+' gelöscht ('+n+' Einträge).');
}
function openTree(name){treeSorte=name;renderTree();const b=document.getElementById('trclose');if(b)b.focus()}
function closeTree(noFocus){
  const n=treeSorte; treeSorte=null; $('#tree').innerHTML='';
  if(!noFocus&&n){const b=[...document.querySelectorAll('.lgbtn')].find(x=>x.dataset.tree===n);if(b)b.focus()}
}
function treeGo(id){const r=runs.get(id);if(!r)return;cur=r.sorte;try{localStorage.setItem('zb-sorte',cur)}catch(e){}closeTree(true);openCard(id)}
let logoTarget='logo', logoSorte=null;
function applyLogo(name,u,field){
  const fld=field||'logo', I=window.__zbImg;
  const old=[...runs.values()].find(r=>r.sorte===name&&r[fld]), oldRef=old?old[fld]:'';
  const done=ref=>{[...runs.values()].filter(r=>r.sorte===name).forEach(r=>save(r.id,{[fld]:ref}));if(treeSorte)renderTree();if(/^file:/.test(oldRef)&&oldRef!==ref&&I&&I.logoRemove)I.logoRemove(oldRef.slice(5))};
  if(u&&I&&I.ready()&&I.logoPut)I.logoPut(name,fld,u).then(done).catch(()=>done(u));else done(u);
}
window.__zbApp={
  logos(){const o=[],seen=new Set();runs.forEach(r=>['logo','logoBig'].forEach(k=>{if(r[k]&&/^data:/.test(r[k])){const key=r.sorte+'|'+k;if(!seen.has(key)){seen.add(key);o.push({name:r.sorte,field:k,data:r[k]})}}}));return o},
  setLogoRef(name,field,ref){[...runs.values()].filter(r=>r.sorte===name).forEach(r=>save(r.id,{[field]:ref}))}
};
function setLogo(name,file,field){
  const url=URL.createObjectURL(file), im=new Image();
  im.onload=()=>{const n=field==='logoBig'?384:192,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),m=Math.max(im.width,im.height),w=im.width*n/m,h=im.height*n/m;
    x.drawImage(im,(n-w)/2,(n-h)/2,w,h);URL.revokeObjectURL(url);applyLogo(name,c.toDataURL('image/webp',.9),field);flash((field==='logoBig'?'Sortenlogo':'Register-Logo')+' für '+name+' gespeichert.')};
  im.onerror=()=>{URL.revokeObjectURL(url);flash('Das Bild konnte nicht gelesen werden.')};
  im.src=url;
}
function logoAct(a){
  const nm=treeSorte||cur;
  if(a==='pick'||a==='pickBig'){logoTarget=a==='pickBig'?'logoBig':'logo';logoSorte=nm;const f=document.getElementById('logofile');if(f)f.click();return}
  if(a==='reset'&&nm){applyLogo(nm,'','logo');flash('Register-Logo zurückgesetzt.');return}
  if(a==='resetBig'&&nm){applyLogo(nm,'','logoBig');flash('Sortenlogo zurückgesetzt.')}
}
document.addEventListener('change',ev=>{const t=ev.target;if(!t||t.id!=='logofile')return;const f=t.files&&t.files[0];t.value='';if(f&&logoSorte)setLogo(logoSorte,f,logoTarget)});
document.addEventListener('click',ev=>{if(ev.target&&ev.target.hasAttribute&&ev.target.hasAttribute('data-trscrim'))closeTree()});

