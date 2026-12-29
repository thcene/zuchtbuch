/* ---------- Bild-Zoom (Lightbox) ---------- */
let lb=null; const ptrs=new Map(); let pinch=null;
/* Bilder eines Eintrags: ohne die von den Gläsern (glas -1) */
function lbOpen(id,k){lbOpenGlas(id,-1,k)}
function lbOpenSeq(pos){const q=galSeq[pos];if(!q)return;lb={id:q[0],idx:q[1],s:1,x:0,y:0,seq:galSeq.slice(),pos};lbRender()}
function lbOpenGlas(id,pi,k){const r=runs.get(id),p=r&&duftPlants(r)[pi];if(!r||(pi>=0&&!p)){lbClose();return}const b=picsOf(r),seq=pi<0?pflFotos(r).map(x=>[id,x[1]]):glasFotoNames(r,p).map(n=>[id,b.indexOf(n)]);if(!seq.length){lbClose();return}
  k=Math.min(k,seq.length-1);lb={id,idx:seq[k][1],s:1,x:0,y:0,seq,pos:k,glas:pi};lbRender()}
function lbN(){return lb?(lb.seq?lb.seq.length:picsOf(runs.get(lb.id)||{}).length):0}
function lbClose(){lb=null;ptrs.clear();pinch=null;const e=document.getElementById('lb');if(e)e.remove()}
function lbApply(){const im=document.getElementById('lbimg');if(im&&lb)im.style.transform='translate('+lb.x+'px,'+lb.y+'px) scale('+lb.s+')'}
function lbRender(){
  if(!lb)return;
  const r=runs.get(lb.id), list=r?picsOf(r):[];
  if(!list.length){lbClose();return}
  if(lb.idx>=list.length)lb.idx=list.length-1;
  const nm=list[lb.idx], nat=window.__zbImg&&!window.__zbImg.ready(), big=nat?zbBigGet(nm):null, u=big||(window.__zbImg?window.__zbImg.get(nm):null);
  let el=document.getElementById('lb');
  if(!el){el=document.createElement('div');el.id='lb';el.className='lb';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Bild vergrössert');document.body.appendChild(el)}
  el.innerHTML=`<div class="lb-bar"><span class="lb-t">${lb.seq?`${esc(r.id)}${picTs(list[lb.idx])?' · '+galDat(picTs(list[lb.idx])):''} · ${lb.pos+1} von ${lb.seq.length}`:`${esc(r.id)} · Bild ${lb.idx+1} von ${list.length}`}</span><span class="lb-btns"><button type="button" data-lb="out" aria-label="Verkleinern">−</button><button type="button" data-lb="fit">Anpassen</button><button type="button" data-lb="in" aria-label="Vergrössern">+</button>${lb.seq&&lb.glas===undefined?'<button type="button" data-lb="goto">'+(glasVon(r,nm)?'Zum Glas':'Zum Eintrag')+'</button>':canWrite?'<button type="button" class="danger" data-lb="del">Entfernen</button>':''}<button type="button" data-lb="close" aria-label="Schliessen">×</button></span></div>
  <div class="lb-stage" id="lbstage">${u?`<img id="lbimg" src="${u}" alt="" draggable="false">`:`<div class="lb-msg">${u===''?'Bild lädt …':nat?'Dieses Foto ist noch nicht auf dem Natel. Am PC «Jetzt sichern», hier «Sicherung laden».':'Bild nicht verfügbar'}</div>`}</div>
  ${nat&&big===null?`<div class="lb-klein"><span>${u?'Nur kleine Vorschau':'Oder das Original vom Natel'}</span><button type="button" data-scharf="eins">${u?'Schärfer laden':'Foto wählen'}</button></div>`:''}
  ${lbN()>1?'<button type="button" class="lb-nav prev" data-lb="prev" aria-label="Vorheriges Bild">‹</button><button type="button" class="lb-nav next" data-lb="next" aria-label="Nächstes Bild">›</button>':''}`;
  lbApply();
}
function lbZoom(f,cx,cy){
  if(!lb)return;
  const ns=Math.min(8,Math.max(1,lb.s*f)), k=ns/lb.s;
  lb.x=cx-(cx-lb.x)*k; lb.y=cy-(cy-lb.y)*k; lb.s=ns;
  if(ns===1){lb.x=0;lb.y=0}
  lbApply();
}
function lbCenter(){const st=document.getElementById('lbstage');if(!st)return null;const b=st.getBoundingClientRect();return {cx:b.left+b.width/2,cy:b.top+b.height/2}}
function lbGo(d){
  if(lb.seq){const n=lb.seq.length;lb.pos=(lb.pos+d+n)%n;[lb.id,lb.idx]=lb.seq[lb.pos];lb.s=1;lb.x=0;lb.y=0;lbRender();return}
  const r=runs.get(lb.id), n=picsOf(r).length;
  lb.idx=(lb.idx+d+n)%n; lb.s=1; lb.x=0; lb.y=0; lbRender();
}
function lbAct(a){
  if(!lb)return;
  if(a==='close')lbClose();
  else if(a==='in')lbZoom(1.4,0,0);
  else if(a==='out')lbZoom(1/1.4,0,0);
  else if(a==='fit'){lb.s=1;lb.x=0;lb.y=0;lbApply()}
  else if(a==='prev')lbGo(-1);
  else if(a==='next')lbGo(1);
  else if(a==='goto'){const id=lb.id,r=runs.get(id),g=r&&glasVon(r,picsOf(r)[lb.idx]);lbClose();if(g){openDuft(id);duftTab=g.i;duftHtml='';renderDuft()}else openCard(id)}
  else if(a==='del'){
    const id=lb.id, r=runs.get(id), list=picsOf(r), name=list[lb.idx];
    if(name&&window.__zbImg)window.__zbImg.remove(name);
    save(id,{bilder:list.filter((_,i)=>i!==lb.idx),bild:'',bilderWeg:(r.bilderWeg||[]).concat(name||[])});
    if(lb.glas!==undefined){lbOpenGlas(id,lb.glas,lb.pos);return}
    lb.s=1;lb.x=0;lb.y=0;
    lbRender();
  }
}
function lbKey(ev){
  if(ev.key==='Escape'){lbClose();ev.preventDefault()}
  else if(ev.key==='ArrowLeft'&&lbN()>1){lbGo(-1);ev.preventDefault()}
  else if(ev.key==='ArrowRight'&&lbN()>1){lbGo(1);ev.preventDefault()}
  else if(ev.key==='+'||ev.key==='='){lbZoom(1.4,0,0);ev.preventDefault()}
  else if(ev.key==='-'){lbZoom(1/1.4,0,0);ev.preventDefault()}
  else if(ev.key==='0'){lb.s=1;lb.x=0;lb.y=0;lbApply();ev.preventDefault()}
}
document.addEventListener('wheel',ev=>{
  if(!lb||!ev.target.closest||!ev.target.closest('#lbstage'))return;
  ev.preventDefault();
  const c=lbCenter(); if(!c)return;
  lbZoom(ev.deltaY<0?1.18:1/1.18,ev.clientX-c.cx,ev.clientY-c.cy);
},{passive:false});
document.addEventListener('dblclick',ev=>{
  if(!lb||!ev.target.closest||!ev.target.closest('#lbstage'))return;
  const c=lbCenter(); if(!c)return;
  if(lb.s>1){lb.s=1;lb.x=0;lb.y=0;lbApply()}else lbZoom(2.5,ev.clientX-c.cx,ev.clientY-c.cy);
});
document.addEventListener('pointerdown',ev=>{
  const st=ev.target.closest&&ev.target.closest('#lbstage'); if(!st||!lb)return;
  try{st.setPointerCapture(ev.pointerId)}catch(e){}
  ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY}); pinch=null;
});
document.addEventListener('pointermove',ev=>{
  if(!lb||!ptrs.has(ev.pointerId))return;
  const prev=ptrs.get(ev.pointerId); ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});
  if(ptrs.size===1){
    if(lb.s>1){lb.x+=ev.clientX-prev.x;lb.y+=ev.clientY-prev.y;lbApply()}
  }else if(ptrs.size===2){
    const [a,b]=[...ptrs.values()], d=Math.hypot(a.x-b.x,a.y-b.y), c=lbCenter();
    if(pinch&&c&&d>0)lbZoom(d/pinch,(a.x+b.x)/2-c.cx,(a.y+b.y)/2-c.cy);
    pinch=d;
  }
});
function ptrEnd(ev){ptrs.delete(ev.pointerId);if(ptrs.size<2)pinch=null}
document.addEventListener('pointerup',ptrEnd);
document.addEventListener('pointercancel',ptrEnd);

