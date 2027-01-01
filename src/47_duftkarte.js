/* ---------- Rendering ---------- */

/* ---------- Duftkarte: eigene Seite ---------- */
let duftId=null, duftHtml='', duftTab='sum', duftConf=false, duftPick='', duftQ='';
function cellStyle(v){const n=Math.round(v);return n>=1?`background:var(--r${n});${n>=4?'color:var(--accent-ink)':''}`:''}
function duftWrite(plants,extra){const r=runs.get(duftId);if(!r)return;const d=r.duft||{};
  save(duftId,{duft:Object.assign({run:d.run,ld7:d.ld7,ld8:d.ld8},extra||{},{pflanzen:plants})})}
function duftPatchPlant(i,patch){const r=runs.get(duftId);if(!r)return;const pl=duftPlants(r).map(p=>Object.assign({},p));if(!pl[i])return;Object.assign(pl[i],patch);duftWrite(pl)}
/* «An der Pflanze» lässt sich auch auf der Sortenkarte (Reiter Bewertung) eingeben. Gleiche Daten wie in der Duftkarte, darum nur ein anderer Ort:
   duftOrt liefert Eintrag und Pflanze, je nachdem ob die Duftkarte offen ist. Die erste Eingabe legt die Pflanze an. */
let sdTab=0;
const duftOrt=()=>duftId?{id:duftId,i:duftTab}:{id:sel,i:sdTab};
const duftNeu=(r,i)=>({name:r.typ==='pflanze'?(renName(r)||'P1'):'P'+(i+1),entscheid:'',kommentar:''});
function duftSetzen(o,patch){const r=runs.get(o.id);if(!r||o.i==='sum')return;const pl=duftPlants(r).map(p=>Object.assign({},p));if(!pl[o.i]){if(duftId)return;o.i=pl.length;pl.push(duftNeu(r,o.i))}
  Object.assign(pl[o.i],patch);save(o.id,{duft:Object.assign({},r.duft||{},{pflanzen:pl})})}
function pflDuftSec(r){
  const pl=duftPlants(r),dis=canWrite?'':' disabled';if(sdTab>=pl.length)sdTab=0;
  const p=pl[sdTab]||duftNeu(r,0),s=pflStk(r,p);
  const wahl=r.typ==='batch'||pl.length>1?`<div class="dk-tabs" role="group" aria-label="Pflanze wählen">${(pl.length?pl:[p]).map((x,i)=>`<button type="button" data-sdtab="${i}" aria-pressed="${i===sdTab}">${esc(x.name||'P'+(i+1))}</button>`).join('')}<button type="button" class="dk-add" data-sdadd="1"${dis}>+ Pflanze</button></div>`:'';
  return `<div class="sec" id="sd-pfl"><h4>Duft an der Pflanze</h4><div class="hint" style="margin-bottom:6px">Blüte-Woche 5 bis 6, Blüte leicht reiben. Steht auch in der Duftkarte, dort siehst du den Vergleich mit getrocknet. Zählt nicht zur Note.</div>${wahl}${frage(p,DUFT_PFL,dis,s&&s.alt?`Bis du hier etwas antippst, gilt die frühere Note <b>${s.v}</b>${r.typ==='batch'?' (ganzer Batch)':''}.`:'')}${aromaWahl(p,'F',dis,!!duftId)}
    <button class="btn" type="button" style="margin-top:12px" data-duft="${esc(r.id)}"${pl.length?` data-dp="${sdTab}"`:''}>Vergleich in der Duftkarte →</button></div>`;
}
function duftLabel(r,k){const d=r.duft||{};return d['l'+k]||(DUFT_MEHR.find(i=>i[0]===k)||[])[1]||''}
const punkte=(k,v,l,dis)=>`<div class="dots" role="radiogroup" aria-label="${esc(l)}">${[1,2,3,4,5].map(n=>`<button type="button" class="dot${n<=v?' on':''}" data-drate="${k}" data-v="${n}" role="radio" aria-checked="${n===v}" aria-label="${esc(l)} ${n} von 5"${dis}></button>`).join('')}</div>`;
function frage(p,q,dis,zusatz){const v=p[q[0]]||0;return `<div class="trait"><div class="tn">${esc(q[1])}<span class="th">1 ${esc(q[2][0])} · 5 ${esc(q[2][4])}</span></div>${punkte(q[0],v,q[1],dis)}${v?`<div class="now"><b>${v}:</b> ${esc(q[2][v-1])}</div>`:zusatz?`<div class="now">${zusatz}</div>`:''}</div>`}
function mehrRow(r,p,it,dis){const k=it[0];return `<div class="trait"><div class="tn">${it[3]?`<input class="dk-lbl" id="dk-l-${k}" data-dl="${k}" value="${esc(duftLabel(r,k))}" aria-label="Bezeichnung"${dis}>`:esc(it[1])}<span class="th">${esc(it[2])}</span></div>${punkte(k,p[k]||0,it[1],dis)}</div>`}
/* Zuchtziel: gilt für die ganze Linie und steht darum bei jedem Eintrag der Linie. */
const linieVon=r=>[...runs.values()].filter(x=>x.sorte===r.sorte&&x.linie===r.linie);
const zielVon=r=>r.duftZiel||(linieVon(r).find(x=>x.duftZiel)||{}).duftZiel||'';
function zielSetzen(r,v){if(r)linieVon(r).forEach(x=>save(x.id,{duftZiel:String(v).trim()}))}
/* Duftliste mit Suche. Eigene Düfte sind alle, die irgendwo gewählt sind, aber nicht in AROMEN stehen. */
function aromaZahl(){const m=new Map();runs.forEach(r=>duftPlants(r).forEach(p=>(p.aromaFrisch||[]).concat(p.aromaCuring||[]).forEach(a=>m.set(a,(m.get(a)||0)+1))));return m}
function aromaListe(){
  const o=duftOrt(),r=runs.get(o.id),p=r&&(duftPlants(r)[o.i]||(duftId?null:duftNeu(r,0)));if(!p||!duftPick)return '';
  const an=p[duftPick==='F'?'aromaFrisch':'aromaCuring']||[],Z=aromaZahl(),eigen=[...Z.keys()].filter(a=>!AROMEN_ALLE.includes(a)).sort((a,b)=>a.localeCompare(b,'de')),q=duftQ.trim().replace(/\s+/g,' '),lq=q.toLowerCase();
  const chips=L=>`<div class="dk-ar">${L.map(a0=>{const a=a0.replace('*','');return `<button type="button" data-dar="${duftPick}:${esc(a)}" aria-pressed="${an.includes(a)}">${esc(a)}${a0!==a?' <small>allgemein</small>':''}</button>`}).join('')}</div>`;
  if(q){const alle=AROMEN_ALLE.concat(eigen),T=alle.filter(a=>a.toLowerCase().includes(lq));
    return (T.length?chips(T):'')+(alle.some(a=>a.toLowerCase()===lq)?'':`<button type="button" class="btn" data-dar="${duftPick}:${esc(q)}">+ «${esc(q)}» als eigenen Duft nehmen</button>`)}
  const oft=[...Z.entries()].sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0]);
  const G=Object.entries(AROMEN).concat(eigen.length?[['Eigene Düfte',eigen]]:[]);
  return (oft.length?`<div class="hint"><b>Häufig bei dir</b></div>${chips(oft)}`:'')+G.map(([g,L])=>`<details class="ar-g" data-key="ar-${esc(g)}"${openKeys.has('ar-'+g)?' open':''}><summary>${esc(g)} <small>${L.length}</small></summary>${chips(L)}</details>`).join('');
}
function aromaWahl(p,w,dis,zu){
  const L=p[w==='F'?'aromaFrisch':'aromaCuring']||[],auf=duftPick===w&&!dis&&!zu;
  return `<div class="dk-wonach">Wonach riecht es? <span class="hint">höchstens ${AROMA_MAX}</span></div><div class="dk-ar">${L.map(a=>`<button type="button" data-dar="${w}:${esc(a)}" aria-pressed="true" aria-label="${esc(a)} entfernen"${dis}>${esc(a)} ×</button>`).join('')}<button type="button" class="ar-neu" data-dpick="${w}" aria-expanded="${auf}"${dis}>${auf?'Liste schliessen':'+ Duft wählen'}</button></div>
    ${auf?`<div class="ar-box"><div class="fld"><label for="dk-such">Duft suchen oder neu eintippen</label><input id="dk-such" maxlength="24" autocomplete="off" placeholder="z. B. Zitrone"></div><div id="dk-liste">${aromaListe()}</div></div>`:''}`;
}
/* Gegenüberstellung: an der Pflanze und getrocknet */
function duftSatz(r,p){
  const s=pflStk(r,p),a=p.aromaFrisch||[],c=p.aromaCuring||[],o=[];
  if(s&&p.d4)o.push(p.d4>s.v?'Wurde stärker.':p.d4<s.v?'Wurde schwächer.':'Gleich stark geblieben.');
  if(a.length&&c.length){const d=aromaDiff(p);if(d.neu.length)o.push('Neu: '+d.neu.join(', ')+'.');if(d.weg.length)o.push('Weg: '+d.weg.join(', ')+'.');if(!d.neu.length&&!d.weg.length)o.push('Riecht noch gleich.')}
  return o.join(' ');
}
function duftVgl(r,p){
  const s=pflStk(r,p),box=(t,v,L,z)=>`<div class="dv-b"><small>${t}</small><b>${v?v+' von 5':'offen'}</b>${z?`<small>${z}</small>`:''}<span>${esc((L||[]).join(', '))||'Duft noch offen'}</span></div>`;
  return `<div class="dv">${box('An der Pflanze',s&&s.v,p.aromaFrisch,s&&s.alt?(r.typ==='batch'?'frühere Note, ganzer Batch':'frühere Note «Aroma»'):'')}${box('Getrocknet',p.d4,p.aromaCuring)}</div><div class="dv-s">${esc(duftSatz(r,p))||'Für den Vergleich fehlt noch eine Seite.'}</div>`;
}
function duftPlantHtml(r,pi,dis){
  const p=duftPlants(r)[pi];
  const used={};runs.forEach(rr=>duftPlants(rr).forEach((pp,ii)=>{if(pp.glas&&!(rr.id===r.id&&ii===pi))used[pp.glas]=rr.id+' '+(pp.name||'P'+(ii+1))}));
  const glasHtml=`<div class="fld" style="margin-top:12px"><label>Glas-Nummer${p.glas?' · jetzt Glas '+p.glas:''}</label><div class="dk-glas">${Array.from({length:GLAS_MAX},(_,k)=>k+1).map(n=>`<button type="button" data-dglas="${n}" class="${used[n]?'used':''}" aria-pressed="${p.glas===n}"${used[n]?' title="'+esc(used[n])+'"':''}${dis}>${n}${used[n]?'<small>'+esc(used[n].split(' ')[0].split('-').slice(0,2).join('-'))+'</small>':''}</button>`).join('')}</div>${p.glas?`<div style="margin-top:8px"><button class="btn" type="button" data-glfree="1"${dis}>Glas ${p.glas} ist leer, freigeben</button></div><div class="hint">Gibt nur die Nummer frei. Erntedatum, Aroma, Foto und Noten bleiben bei der Pflanze.</div>`:'<div class="hint">Welche Nummer steht auf dem Glas? Graue Nummern sind schon vergeben.</div>'}</div>`;
  const I=window.__zbImg,handy=window.zbPhone(),gfs=glasFotoNames(r,p),voll=gfs.length>=GLAS_FOTOS,ordner=handy||!!(I&&I.ready()),fdis=(voll||!ordner)?' disabled':dis;
  const fotoHtml=`<div class="fld"><label>Bilder vom Glas (${gfs.length} von ${GLAS_FOTOS})</label>${gfs.length?`<div class="gal" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:420px">${gfs.map((n,i)=>{const u=I?I.get(n):null;return `<button type="button" class="gal-i" data-glfoto="open" data-glk="${i}" aria-label="Bild ${i+1} vergrössern">${u?`<img src="${u}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`:`<span>${u===''?'lädt …':handy?'in OneDrive':'fehlt'}</span>`}</button>`}).join('')}</div><div class="hint" style="margin-top:6px">Antippen = gross ansehen oder entfernen.</div>`:'<div class="pic-empty">Noch kein Bild.</div>'}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${handy?`<button class="btn" type="button" data-glfoto="cam"${fdis} style="min-height:48px"><svg class="i" aria-hidden="true"><use href="#i-foto"/></svg>Foto aufnehmen</button><button class="btn" type="button" data-glfoto="pick"${fdis} style="min-height:48px">Aus Galerie</button>`:`<button class="btn" type="button" data-glfoto="pick"${fdis}>+ Bilder hinzufügen</button>`}</div>${voll?`<div class="hint" style="margin-top:6px">Mehr als ${GLAS_FOTOS} Bilder gehen nicht. Entferne eines, dann ist wieder Platz.</div>`:superChk(fdis)}<input type="file" id="glcam" accept="image/*" capture="environment" hidden><input type="file" id="glpick" accept="image/*" multiple hidden></div>`;
  const ernteHtml=`<div class="fld"><label for="dk-ernte">Erntedatum</label><input id="dk-ernte" type="date" data-df="ernte" value="${esc(p.ernte||'')}"${dis}>${!p.ernte&&r.endeBloom?`<div class="hint">Leer = Ende Bloom (${esc(fmtDat(r.endeBloom))}) wird in der Gläser-Ansicht grau angezeigt.</div>`:''}</div>`;
  const s=pflStk(r,p),ziel=zielVon(r),mehr=DUFT_MEHR.filter(it=>!it[3]||duftPlants(r).some(x=>typeof x[it[0]]==='number'));
  const pflHtml=`<section class="dk-grp"><h4>An der Pflanze</h4><div class="dk-when">Blüte-Woche 5 bis 6, Blüte leicht reiben. Nur zum Vergleichen, zählt nicht zur Note.</div>${frage(p,DUFT_PFL,dis,s&&s.alt?`Bis du hier etwas antippst, gilt die frühere Note <b>${s.v}</b>${r.typ==='batch'?' (ganzer Batch)':''}.`:'')}${aromaWahl(p,'F',dis)}</section>`;
  const trHtml=`<section class="dk-grp"><h4>Getrocknet</h4><div class="dk-when">Nach 4 Wochen Curing. Diese 5 Fragen ergeben die Duftnote, leere zählen nicht mit.</div><div class="fld"><label for="dk-ziel">Zuchtziel Duft (gilt für die ganze Linie)</label><input id="dk-ziel" maxlength="40" autocomplete="off" placeholder="z. B. Käse" value="${esc(ziel)}"${dis}></div>${DUFT.map(q=>frage(p,q,dis)).join('')}${aromaWahl(p,'C',dis)}</section>`;
  const mehrHtml=`<details class="key dk-mehr" data-key="dk-mehr"${openKeys.has('dk-mehr')?' open':''}><summary>Weitere Angaben (zählen nicht zur Note)</summary>${mehr.map(it=>mehrRow(r,p,it,dis)).join('')}<div class="dk-wonach">Haptik beschreiben</div><div class="dk-tabs">${HAPTIK.map(h=>`<button type="button" data-dhap="${h[0]}" aria-pressed="${(p.haptik||[]).includes(h[0])}"${dis}>${h[1]}</button>`).join('')}</div></details>`;
  return `${duftVgl(r,p)}
   <div class="fld" style="margin-top:12px"><label for="dk-name">Name der Pflanze</label><input id="dk-name" data-df="name" value="${esc(p.name||'')}"${dis}></div>
   <div class="hint" style="margin-top:8px">Nicht beobachtet: leer lassen. Nochmal auf dieselbe Note tippen setzt zurück.</div>
   ${pflHtml}${trHtml}${mehrHtml}
   <section class="dk-grp"><h4>Glas</h4>${glasHtml}${fotoHtml}${ernteHtml}</section>
   <section class="dk-grp"><h4>Entscheid für diese Pflanze</h4><div class="seg">${DUFT_ENT.map(e=>`<button type="button" class="${e[0]==='behalten'?'weiter':e[0]==='beobachten'?'beobachten':'beenden'}" data-dent="${e[0]}" aria-pressed="${p.entscheid===e[0]}"${dis}>${e[1]}</button>`).join('')}</div>
    <div class="fld" style="margin-top:12px"><label for="dk-kom">Ein Satz dazu</label><textarea id="dk-kom" data-df="kommentar" style="min-height:64px"${dis}>${esc(p.kommentar||'')}</textarea></div>
    <div style="margin-top:8px">${duftConf?`<div class="hint" style="margin-bottom:6px">Diese Pflanze wirklich aus der Duftkarte löschen?</div><div class="two"><button class="btn danger" type="button" data-ddel="yes"${dis}>Ja, löschen</button><button class="btn" type="button" data-ddel="no">Abbrechen</button></div>`:`<button class="btn" type="button" data-ddel="ask"${dis}>Pflanze entfernen</button>`}</div></section>`;
}
function duftSumHtml(r){
  const pl=duftPlants(r);
  if(!pl.length)return `<div class="dk-empty"><b>Noch keine Pflanze bewertet.</b><br>Leg oben die erste Pflanze an. Pro Pflanze gibt es eine eigene Duftkarte, hier erscheint dann die Zusammenfassung des ganzen Batches.</div>`;
  const avgK=k=>{const v=pl.map(p=>p[k]).filter(x=>typeof x==='number');return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const head=`<tr><th class="l">Kriterium</th>${pl.map((p,i)=>`<th><button type="button" class="dk-th" data-dtab="${i}">${esc(p.name||'P'+(i+1))}</button></th>`).join('')}<th class="avg">Ø Batch</th></tr>`;
  const zeile=(l,f,a)=>`<tr><td class="l">${esc(l)}</td>${pl.map(p=>{const v=f(p);return `<td style="${typeof v==='number'?cellStyle(v):''}">${typeof v==='number'?v:'–'}</td>`}).join('')}<td class="avg" style="${a==null?'':cellStyle(a)}">${n1(a)}</td></tr>`;
  const pv=pl.map(p=>(pflStk(r,p)||{}).v).filter(Boolean),gr=x=>`<tr class="g"><td colspan="${pl.length+2}">${x}</td></tr>`,txt=(l,f)=>`<tr><td class="l">${l}</td>${pl.map(p=>`<td class="en">${esc((f(p)||[]).join(', '))||'–'}</td>`).join('')}<td class="avg"></td></tr>`;
  const mehr=DUFT_MEHR.filter(it=>pl.some(p=>typeof p[it[0]]==='number')),no=pl.map(pAvg),top=Math.max(...no.map(x=>x||0));
  const rows=gr('An der Pflanze')+zeile('Stärke',p=>(pflStk(r,p)||{}).v,pv.length?pv.reduce((a,b)=>a+b,0)/pv.length:null)+txt('Riecht nach',p=>p.aromaFrisch)
    +gr('Getrocknet')+DUFT.map(q=>zeile(q[1],p=>p[q[0]],avgK(q[0]))).join('')+txt('Riecht nach',p=>p.aromaCuring);
  const foot=`<tr class="t"><td class="l">Duftnote</td>${no.map(x=>`<td${x!=null&&x===top&&no.filter(y=>y!=null).length>1?' class="best"':''}>${n1(x)}</td>`).join('')}<td class="avg">${n1(duftAvg(r))}</td></tr>
   <tr><td class="l">Entscheid</td>${pl.map(p=>{const e=DUFT_ENT.find(x=>x[0]===p.entscheid);return `<td class="en ${p.entscheid||''}">${e?e[1]:'offen'}</td>`}).join('')}<td class="avg"></td></tr>
   ${mehr.length||pl.some(p=>(p.haptik||[]).length)?gr('Weitere Angaben, zählen nicht')+mehr.map(it=>zeile(duftLabel(r,it[0]),p=>p[it[0]],avgK(it[0]))).join('')+txt('Haptik',p=>p.haptik):''}`;
  /* Wer weniger als 3 Fragen beantwortet hat, kommt in der Rangliste nach hinten. */
  const rank=pl.map((p,i)=>({n:p.name||'P'+(i+1),s:no[i],c:pVals(p).length})).filter(x=>x.c).sort((a,b)=>(b.c>=3)-(a.c>=3)||b.s-a.s);
  const keep=pl.filter(p=>p.entscheid==='behalten').map(p=>p.name).join(', ');
  const com=pl.filter(p=>p.kommentar).map(p=>`<li><b>${esc(p.name)}:</b> ${esc(p.kommentar)}</li>`).join('');
  return `<div class="dk-tblwrap"><table class="dk-tbl"><thead>${head}</thead><tbody>${rows}${foot}</tbody></table></div>
   <section class="dk-grp"><h4>Rangliste nach Duftnote</h4>${rank.length?`<ol class="dk-rank">${rank.map(x=>`<li><b>${esc(x.n)}</b> · ${n1(x.s)}${x.c<DUFT_KEYS.length?` <span class="hint">(${x.c} von ${DUFT_KEYS.length} Fragen)</span>`:''}</li>`).join('')}</ol>`:'<div class="hint">Noch keine der 5 Fragen beantwortet.</div>'}
    ${keep?`<div style="margin-top:6px">Zum Behalten markiert: <b>${esc(keep)}</b></div>`:''}</section>
   ${com?`<section class="dk-grp"><h4>Kommentare</h4><ul class="dk-com">${com}</ul></section>`:''}`;
}
function renderDuft(){
  const box=$('#duft'); if(!duftId){box.innerHTML='';duftHtml='';return}
  const r=runs.get(duftId); if(!r){duftId=null;box.innerHTML='';return}
  const dis=canWrite?'':' disabled', d=r.duft||{}, pl=duftPlants(r), av=duftAvg(r), g=mean(r);
  if(duftTab!=='sum'&&!pl[duftTab])duftTab='sum';
  const tabs=`<div class="dk-tabs" role="tablist"><button type="button" role="tab" data-dtab="sum" aria-pressed="${duftTab==='sum'}">Zusammenfassung</button>${pl.map((p,i)=>`<button type="button" role="tab" data-dtab="${i}" aria-pressed="${duftTab===i}">${p.glas?'Glas '+p.glas+' · ':''}${esc(p.name||'P'+(i+1))}</button>`).join('')}<button type="button" class="dk-add" data-dadd="1"${dis}>+ Pflanze</button></div>`;
  const bodyView=duftTab==='sum'?duftSumHtml(r):duftPlantHtml(r,duftTab,dis);
  const bar=duftTab==='sum'
    ?`<span>Pflanzen <b>${pl.length}</b></span><span>Duftnote Batch <b>${n1(av)}</b></span><span>Gesamt-Ø <b>${n1(g)}</b></span>`
    :`<span>Duftnote <b>${n1(pAvg(pl[duftTab]))}</b> von 5</span><span>${pVals(pl[duftTab]).length} von ${DUFT_KEYS.length} Fragen</span>`;
  const html=`<div class="dk-scrim" data-dkclose></div><div class="dk-box" role="dialog" aria-modal="true" aria-labelledby="dkh">
   <div class="dk-head"><div><h2 id="dkh" tabindex="-1">Duftkarte · ${esc(r.id)}</h2><div class="tr-sub">${esc(r.sorte)} · ${esc(r.linie)} · F${esc(r.gen)} ${r.typ==='batch'?'Batch':'Pflanze'}</div></div><button class="x btn" type="button" data-dkclose aria-label="Zurück zur Sortenkarte">Zurück</button></div>
   <div class="dk-body">
    ${tabs}${bodyView}
    ${duftTab==='sum'?`<div class="two" style="margin-top:12px"><div class="fld"><label>Kreuzung</label><input value="${esc(r.genetik||'')}" disabled></div><div class="fld"><label for="dk-run">Run</label><input id="dk-run" data-df="run" value="${esc(d.run!=null?d.run:(r.jahr||''))}"${dis}></div></div>`:''}
   </div>
   <div class="dk-sum">${bar}</div></div>`;
  if(html===duftHtml&&box.firstChild)return;
  const old=box.querySelector('.dk-body'), sy=old?old.scrollTop:0, ae=document.activeElement, fid=(ae&&box.contains(ae)&&ae.id)?ae.id:null;
  duftHtml=html; box.innerHTML=html;
  const nb=box.querySelector('.dk-body'); if(old)nb.scrollTop=sy; else{const h=document.getElementById('dkh');if(h)h.focus()}
  if(fid){const e=document.getElementById(fid);if(e&&!/INPUT|TEXTAREA/.test(e.tagName))e.focus()}
}
function openDuft(id){const r=runs.get(id),listeAuf=!!duftPick;duftId=id;duftHtml='';duftConf=false;duftPick='';duftQ='';const n=r?duftPlants(r).length:0;duftTab=n===1?0:'sum';if(listeAuf)renderLayer(true);renderDuft()}
function closeDuft(){const id=duftId;duftId=null;duftHtml='';duftConf=false;$('#duft').innerHTML='';if(id){const b=document.querySelector('[data-duft="'+CSS.escape(id)+'"]');if(b)b.focus()}}

