/* ---------- Events ---------- */
document.addEventListener('click',ev=>{
  const t=ev.target.closest('button,[data-close],[data-dkclose],[data-plclose],[data-plsel]'); if(!t)return;
  if(t.hasAttribute('data-plclose')){closePlan();return}
  if(t.dataset.planopen){plOpen=true;renderPlan();return}
  if(t.dataset.plprint){window.print();return}
  if(t.dataset.plsel){const [k,a,b]=t.dataset.plsel.split('|');plGrowSel=null;plSel={k,s:+a,t:+b};plPrev=null;renderPlan();const x=document.querySelector('#plan [data-plshut]');if(x)x.focus();return}
  if(t.dataset.setup){openSetup(+t.dataset.setup);return}
  if(t.dataset.demo){t.dataset.demo==='del'?deleteDemo():loadDemo();return}
  if(t.dataset.tour){startTour();return}
  if(t.dataset.bk){if(t.dataset.bk==='now'){window.__zbLocal.exportJson()}else{lsS('zb-backup-snooze',String(Date.now()+DAYMS));flash('Erinnerung morgen wieder.')}render(true);return}
  if(t.dataset.implan){const id=t.dataset.implan,r=runs.get(id);if(!r)return;const on=r.imPlan!==true,pt={imPlan:on};
    if(on&&!plTs(r.startGrow)){pt.startGrow=plIso(Date.now());flash('In der Planung. «Start Grow» ist auf heute gesetzt, bei Bedarf ändern.')}else flash(on?'In der Planung.':'Aus der Planung genommen.');
    save(id,pt);if(plOpen)renderPlan();return}
  if(t.dataset.sadd){const m=runs.get(t.dataset.sadd);if(!m)return;const L=(m.schnitte||[]).slice(),nr=L.reduce((a,x)=>Math.max(a,x.nr||0),0)+1;
    L.push({nr,datum:plIso(Date.now()),pflanzen:null,endeBloom:'',imPlan:false});save(m.id,{schnitte:L});flash(sName(m,nr)+' angelegt. Mit «In Planung» kommt er in die Planung.');return}
  if(t.dataset.sdel==='x'){sDelAsk=null;renderLayer(true);return}
  if(t.dataset.sdel){const [mid,nr]=t.dataset.sdel.split('|'),m=runs.get(mid);if(!m)return;
    if(sDelAsk!==t.dataset.sdel){sDelAsk=t.dataset.sdel;renderLayer(true);return}sDelAsk=null;save(mid,{schnitte:(m.schnitte||[]).filter(x=>x.nr!==+nr)});return}
  if(t.dataset.splan){ev.preventDefault();const [mid,nr]=t.dataset.splan.split('|'),m=runs.get(mid);if(!m)return;save(mid,{schnitte:(m.schnitte||[]).map(x=>x.nr===+nr?Object.assign({},x,{imPlan:x.imPlan!==true}):x)});return}
  if(t.dataset.ab3add!==undefined||t.dataset.ab3del!==undefined){const w=t.closest('[data-abid]');if(!w)return;const id=w.dataset.abid,rec=abRec(id),g=abG(id);if(!rec||!g)return;const S=ab3Of(rec,g);
    if(t.dataset.ab3add!==undefined){const i=+t.dataset.ab3add,x=S[i],nx=S[i+1],a0=i?plTs(x.ab):g.start,a1=nx&&nx.ab?plTs(nx.ab):(x.b!=null?x.b:a0+28*DAYMS),Z=plZelte(),rw=x.ph==='bluete'?['samen','bluete']:[x.ph],oz=Z.find(z=>z.id!==x.z&&rw.some(r=>(z.rollen||[]).includes(r)))||Z.find(z=>z.id!==x.z);
      const mid=a0!=null?a0+Math.max(7,Math.round((a1-a0)/DAYMS/14)*7)*DAYMS:null;S.splice(i+1,0,{ph:x.ph,z:oz?oz.id:'',ab:mid!=null?plIso(Math.min(mid,a1-DAYMS)):'',n:null,sam:null})}
    else S.splice(+t.dataset.ab3del,1);abSet(id,ab3Build(S));return}
  if(t.dataset.ab3ok||t.dataset.ab3cut){const w=t.closest('[data-abid]');if(!w)return;const id=w.dataset.abid,rec=abRec(id),g=abG(id);if(!rec||!g)return;
    if(t.dataset.ab3ok){abSet(id,ab3Build(ab3Of(rec,g)));flash('Ablauf festgelegt.');return}
    const m=runs.get(id);if(!m)return;const d=(w.querySelector('[data-ab3c=d]')||{}).value||plIso(Date.now()),nv=+((w.querySelector('[data-ab3c=n]')||{}).value)||null;
    const L=(m.schnitte||[]).slice(),nr=L.reduce((a,x)=>Math.max(a,x.nr||0),0)+1;L.push({nr,datum:d,pflanzen:nv,endeBloom:'',imPlan:true});sOpen.add(m.id+'|'+nr);
    save(m.id,{schnitte:L});flash(sName(m,nr)+' angelegt (unter «Stecklinge»). Dort den Ablauf eintragen.');if(plOpen)renderPlan();return}
  if(t.dataset.plclr){plClr=t.dataset.plclr==='x'?null:t.dataset.plclr;renderPlan();return}
  if(t.dataset.plclrgo){const k=t.dataset.plclrgo,G=plGrows().filter(g=>k==='*'||g.P.some(q=>q.k===k));plClr=null;plSel=null;plGrowSel=null;plPrev=null;
    const moms={};window.__zbBulk=true;
    try{G.forEach(g=>{if(g.isS){(moms[g.r._mom]=moms[g.r._mom]||[]).push(g.r._nr)}else if(runs.has(g.id))save(g.id,{imPlan:false})});
      Object.keys(moms).forEach(mid=>{const m=runs.get(mid);if(m)save(mid,{schnitte:(m.schnitte||[]).map(x=>moms[mid].includes(x.nr)?Object.assign({},x,{imPlan:false}):x)})})}finally{window.__zbBulk=false}
    flash(G.length+(G.length===1?' Grow':' Grows')+' aus der Planung genommen.');renderPlan();return}
  if(t.dataset.plgrow){plGrowSel=t.dataset.plgrow;plHi=t.dataset.plgrow;plSel=null;plPrev=null;renderPlan();const x=document.querySelector('#plan [data-plshut]');if(x)x.focus();return}
  if(t.dataset.plshut){plGrowSel=null;plSel=null;plPrev=null;renderPlan();return}
  if(t.dataset.plprev!==undefined){plPrev=plSugs[+t.dataset.plprev]||null;renderPlan();return}
  if(t.dataset.plno){plPrev=null;renderPlan();return}
  if(t.dataset.plok){const p=plPrev;plPrev=null;if(p){plSave(p.id,p.patch);flash('Übernommen: '+p.txt)}renderPlan();return}
  if(t.dataset.plsorte!==undefined){plSorte=t.dataset.plsorte||null;renderPlan();return}
  if(t.dataset.pllist){plList=t.dataset.pllist==='1';renderPlan();return}
  if(t.dataset.plagall){plAgAll=t.dataset.plagall==='1';renderPlan();return}
  if(t.dataset.plbydate){plByDate=t.dataset.plbydate==='1';renderPlan();return}
  if(t.dataset.plz!==undefined){const z=t.dataset.plz;plZAuf.set(z,t.getAttribute('aria-expanded')!=='true');renderPlan();const e=[...document.querySelectorAll('#plan [data-plz]')].find(x=>x.dataset.plz===z);if(e)e.focus({preventScroll:true});return}
  if(t.dataset.plmehr!==undefined){const z=t.dataset.plmehr;if(plMehr.has(z))plMehr.delete(z);else plMehr.add(z);renderPlan();const e=[...document.querySelectorAll('#plan [data-plmehr]')].find(x=>x.dataset.plmehr===z);if(e)e.focus({preventScroll:true});return}
  if(t.dataset.plhi!==undefined){plHi=t.dataset.plhi||null;renderPlan();return}
  if(t.dataset.plfull){plFull=!plFull;try{localStorage.setItem('zb-plfull',plFull?'1':'0')}catch(e){}renderPlan();return}
  if(t.dataset.plyear){const v=+t.dataset.plyear;plOff=v?plOff+v:0;renderPlan();return}
  if(t.dataset.plcard){const id=t.dataset.plcard;closePlan();openCard(id);return}
  if(t.hasAttribute('data-dkclose')){closeDuft();return}
  if(t.dataset.duft){openDuft(t.dataset.duft);if(t.dataset.dp!==undefined){duftTab=t.dataset.dp==='sum'?'sum':+t.dataset.dp;duftHtml='';renderDuft()}return}
  if(t.dataset.dtab!==undefined){duftPick='';duftQ='';duftTab=t.dataset.dtab==='sum'?'sum':+t.dataset.dtab;duftConf=false;duftHtml='';renderDuft();return}
  if(t.dataset.dadd){const r=runs.get(duftId);if(!r)return;const pl=duftPlants(r).map(p=>Object.assign({},p));pl.push({name:'P'+(pl.length+1),entscheid:'',kommentar:''});duftTab=pl.length-1;duftWrite(pl);return}
  if(t.dataset.drate){const o=duftOrt(),r=runs.get(o.id),k=t.dataset.drate,v=+t.dataset.v;if(o.i==='sum'||!r)return;duftSetzen(o,{[k]:((duftPlants(r)[o.i]||{})[k]===v)?null:v});return}
  if(t.dataset.sdtab){sdTab=+t.dataset.sdtab;duftPick='';duftQ='';renderLayer(true);return}
  if(t.dataset.sdadd){const r=runs.get(sel);if(!r)return;const pl=duftPlants(r).map(p=>Object.assign({},p));if(!pl.length)pl.push(duftNeu(r,0));pl.push(duftNeu({},pl.length));sdTab=pl.length-1;duftPick='';duftQ='';save(sel,{duft:Object.assign({},r.duft||{},{pflanzen:pl})});return}
  if(t.dataset.glasopen){openGlaeser();return}
  if(t.dataset.glfree){if(duftTab!=='sum')duftPatchPlant(duftTab,{glas:null});return}
  if(t.dataset.glfoto){const m=t.dataset.glfoto;
    if(m==='cam'||m==='pick'){const f=document.getElementById(m==='cam'?'glcam':'glpick');if(f)f.click();return}
    if(m==='open'){if(duftTab!=='sum')lbOpenGlas(duftId,duftTab,+t.dataset.glk||0);return}}
  if(t.dataset.dglas){const r=runs.get(duftId);if(duftTab==='sum'||!r)return;const n=+t.dataset.dglas,cur=duftPlants(r)[duftTab];
    if(cur.glas===n){duftPatchPlant(duftTab,{glas:null});return}
    let other=null;runs.forEach(rr=>duftPlants(rr).forEach((pp,ii)=>{if(pp.glas===n&&!(rr.id===r.id&&ii===+duftTab))other={rr,ii}}));
    if(other){if(!confirm('Glas '+n+' gehört schon zu '+other.rr.id+' · '+(duftPlants(other.rr)[other.ii].name||'P'+(other.ii+1))+'.\n\nAuf diese Pflanze übertragen?'))return;
      const opl=duftPlants(other.rr).map(p=>Object.assign({},p));opl[other.ii].glas=null;save(other.rr.id,{duft:Object.assign({},other.rr.duft||{},{pflanzen:opl})})}
    duftPatchPlant(duftTab,{glas:n});return}
  if(t.dataset.dar){const o=duftOrt(),r=runs.get(o.id);if(o.i==='sum'||!r)return;const w=t.dataset.dar.slice(0,1),name=t.dataset.dar.slice(2),key=w==='F'?'aromaFrisch':'aromaCuring';const cur=((duftPlants(r)[o.i]||{})[key]||[]).slice();const i=cur.indexOf(name);if(i>=0)cur.splice(i,1);else if(cur.length>=AROMA_MAX){flash(AROMA_MAX+' Düfte sind das Maximum. Zuerst einen entfernen.');return}else cur.push(name);duftQ='';duftHtml='';duftSetzen(o,{[key]:cur});return}
  if(t.dataset.dpick){duftPick=duftPick===t.dataset.dpick?'':t.dataset.dpick;duftQ='';duftHtml='';if(duftId)renderDuft();else renderLayer(true);return}
  if(t.dataset.dhap){const r=runs.get(duftId);if(duftTab==='sum'||!r)return;const cur=(duftPlants(r)[duftTab].haptik||[]).slice();const i=cur.indexOf(t.dataset.dhap);if(i>=0)cur.splice(i,1);else{const o=cur.indexOf(HAP_OPP[t.dataset.dhap]);if(o>=0)cur.splice(o,1);cur.push(t.dataset.dhap)}duftPatchPlant(duftTab,{haptik:cur});return}
  if(t.dataset.dent){const r=runs.get(duftId);if(duftTab==='sum'||!r)return;duftPatchPlant(duftTab,{entscheid:(duftPlants(r)[duftTab].entscheid===t.dataset.dent)?'':t.dataset.dent});return}
  if(t.dataset.ddel){if(t.dataset.ddel==='ask'){duftConf=true;duftHtml='';renderDuft()}else if(t.dataset.ddel==='no'){duftConf=false;duftHtml='';renderDuft()}else{const r=runs.get(duftId);const pl=duftPlants(r).filter((p,i)=>i!==duftTab).map(p=>Object.assign({},p));duftConf=false;duftTab='sum';duftWrite(pl)}return}
  if(t.dataset.tree!==undefined){openTree(t.dataset.tree);return}
  if(t.hasAttribute('data-trclose')){closeTree();return}
  if(t.dataset.trid){treeGo(t.dataset.trid);return}
  if(t.dataset.sdel){sdelAct(t.dataset.sdel);return}
  if(t.dataset.elt){setEltOpen(!eltOpen);renderTabs();return}
  if(t.dataset.shide){shideAct(t.dataset.shide);return}
  if(t.dataset.aelt!==undefined&&form){form.elt=(form.elt===false);renderLayer(true);return}
  if(t.dataset.logo){logoAct(t.dataset.logo);return}
  if(t.dataset.sorte){cur=t.dataset.sorte;try{localStorage.setItem('zb-sorte',cur)}catch(e){}renderTabs();renderMain();return}
  if(t.id==='btnDet'){detOn=!detOn;try{localStorage.setItem('zb-det',detOn?'1':'0')}catch(e){}render(false);return}
  if(t.id==='btnAct'){activeOnly=!activeOnly;try{localStorage.setItem('zb-act',activeOnly?'1':'0')}catch(e){}render(false);return}
  if(t.dataset.pkt!==undefined){pkToggle(t.dataset.pkt);return}
  if(t.dataset.stat&&sel){const r=runs.get(sel);if(r)save(sel,{status:r.status===t.dataset.stat?'':t.dataset.stat});return}
  if(t.dataset.addpk!==undefined){
    const so=t.dataset.ps||cur, ln=t.dataset.addpk, g=+t.dataset.g;
    const last=pkList(so,ln,g).slice(-1)[0];
    openAdd(ln,g);form.sorte=so;form.typ='batch';
    if(last){form.mutter=last.mutter||'';form.vater=last.vater||'';form.muetter2=(last.muetter2||[]).slice();form.vaeter2=(last.vaeter2||[]).slice();form.genetik=last.genetik||''}
    renderLayer(true);return}
  if(t.dataset.femx!==undefined&&form){form.femx=!form.femx;if(form.femx&&form.vater){const p=runs.get(form.vater);if(p&&sexOf(p)==='m')form.vater=''}renderLayer(true);return}
  if(t.dataset.actb){const id=t.dataset.actb,r=runs.get(id);if(!r||!canWrite)return;const d=new Date(),iso=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');form=null;mode='view';sel=id;confirmDel=false;$('#layer').innerHTML='';save(id,{startGrow:r.startGrow||iso,status:''});flash(id+' läuft jetzt.');return}
  if(t.id==='btnGal'){mode='gal';sel=null;form=null;confirmDel=false;$('#layer').innerHTML='';renderLayer(true);return}
  if(t.id==='btnStamm'){mode='stamm';sel=null;form=null;confirmDel=false;$('#layer').innerHTML='';renderLayer(true);return}
  if(t.dataset.zsx&&zsF){zsF.sex=t.dataset.zsx;const b=runs.get(zsF.bid);if(b&&(/^Ph\d+$/i.test(zsF.name||'')||!zsF.name))zsF.name=zsNext(b,zsF.sex);renderLayer(true);return}
  if(t.dataset.zsadd){zsCreate(t.dataset.zsadd);return}
  if(t.dataset.zsweg&&sel){save(sel,{zucht:'',zuchtAb:''});flash(sel+' ist nicht mehr im Zuchtstamm. Die Karte bleibt.');return}
  if(t.dataset.ren&&sel){const r=runs.get(sel);if(!r)return;if(t.dataset.ren==='ok'){renDo();return}zsRen=null;if(t.dataset.ren!=='no')renStart(t.dataset.ren);renderLayer(true);const e=document.getElementById('ren-name');if(e){e.focus();e.select()}return}
  if(t.dataset.zsset&&sel){const [k,v]=t.dataset.zsset.split('|'),r=runs.get(sel);if(!r)return;const pt={[k]:v};if(k==='zucht'&&!r.zuchtAb)pt.zuchtAb=isoToday();if(k==='zucht'&&!r.sex&&sexOf(r))pt.sex=sexOf(r);save(sel,pt);return}
  if(t.id==='btnAdd'){openAdd();return}
  if(t.dataset.add){openAdd(t.dataset.add,+t.dataset.g);return}
  if(t.dataset.erw){erwAll=!erwAll;renderLayer(true);return}
  if(t.dataset.dt){dtab=t.dataset.dt;duftPick='';duftQ='';renderLayer(true);const dr=document.querySelector('#layer .drawer');if(dr)dr.scrollTop=0;return}
  if(t.dataset.el){toggleEl(t.dataset.el,t.dataset.id);return}
  if(t.dataset.plan){openCard(t.dataset.plan);return}
  if(t.classList.contains('card')){openCard(t.dataset.id);return}
  if(t.hasAttribute('data-close')){closeLayer();return}
  if(t.dataset.open){openCard(t.dataset.open);return}
  if(t.dataset.rate){const r=runs.get(sel),k=t.dataset.rate,v=+t.dataset.v;save(sel,{ratings:{[k]:(r.ratings||{})[k]===v?null:v}});return}
  if(t.dataset.ent){const r=runs.get(sel);save(sel,{entscheid:r.entscheid===t.dataset.ent?'':t.dataset.ent});return}
  if(t.dataset.del){
    if(t.dataset.del==='ask'){confirmDel=true;renderLayer(true)}
    else if(t.dataset.del==='no'){confirmDel=false;renderLayer(true)}
    else{const id=sel;db.doc('runs/'+id).delete().then(()=>{runs.delete(id);runsVer++;closeLayer();render();flash(id+' ist gelöscht.')}).catch(()=>flash('Löschen hat nicht geklappt.'))}
    return}
  if(t.dataset.lb){lbAct(t.dataset.lb);return}
  if(t.dataset.lbopen!==undefined){if(t.dataset.lbseq!==undefined)lbOpenSeq(+t.dataset.lbseq);else lbOpen(sel,+t.dataset.lbopen);return}
  if(t.dataset.galart){galArt=t.dataset.galart;galSorte=null;render(true);return}
  if(t.dataset.galsorte!==undefined){galSorte=t.dataset.galsorte||null;renderLayer(true);return}
  if(t.dataset.galgrp){galGrp=t.dataset.galgrp;renderLayer(true);return}
  if(t.dataset.galmore){const k=t.dataset.galmore;if(galOpen.has(k))galOpen.delete(k);else galOpen.add(k);renderLayer(true);return}
  if(t.dataset.pic==='cam'||t.dataset.pic==='gal'){const f=document.getElementById(t.dataset.pic==='cam'?'piccam':'picgal');if(f)f.click();return}
  if(t.dataset.pic==='pick'){const f=document.getElementById('picfile');if(f)f.click();return}
  if(t.dataset.atyp){form.typ=t.dataset.atyp;renderLayer(true);return}
  if(t.hasAttribute('data-create')){create();return}
});

