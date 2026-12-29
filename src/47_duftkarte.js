/* ---------- Rendering ---------- */

/* ---------- Duftkarte: eigene Seite ---------- */
let duftId=null, duftHtml='', duftTab='sum', duftConf=false;
function cellStyle(v){const n=Math.round(v);return n>=1?`background:var(--r${n});${n>=4?'color:var(--accent-ink)':''}`:''}
function duftWrite(plants,extra){const r=runs.get(duftId);if(!r)return;const d=r.duft||{};
  save(duftId,{duft:Object.assign({run:d.run,ld7:d.ld7,ld8:d.ld8},extra||{},{pflanzen:plants})})}
function duftPatchPlant(i,patch){const r=runs.get(duftId);if(!r)return;const pl=duftPlants(r).map(p=>Object.assign({},p));if(!pl[i])return;Object.assign(pl[i],patch);duftWrite(pl)}
function duftLabel(r,k){const d=r.duft||{};return d['l'+k]||DUFT.reduce((a,g)=>a||(g.items.find(i=>i[0]===k)||[])[1],'')}
function duftRow(r,pi,it,dis){
  const p=duftPlants(r)[pi], k=it[0], v=p[k]||0;
  const name=it[3]?`<input class="dk-lbl" id="dk-l-${k}" data-dl="${k}" value="${esc(duftLabel(r,k))}" aria-label="Bezeichnung Kriterium ${DUFT_NR[k]}"${dis}>`:esc(it[1]);
  return `<div class="trait"><div class="tn"><span class="dk-nr">${DUFT_NR[k]}</span>${name}<span class="th">${esc(it[2])}</span></div><div class="dots" role="radiogroup" aria-label="${esc(it[1])}">${[1,2,3,4,5].map(n=>`<button type="button" class="dot${n<=v?' on':''}" data-drate="${k}" data-v="${n}" role="radio" aria-checked="${n===v}" aria-label="${esc(it[1])} ${n} von 5"${dis}></button>`).join('')}</div></div>`;
}
function duftPlantHtml(r,pi,dis){
  const p=duftPlants(r)[pi];
  const used={};runs.forEach(rr=>duftPlants(rr).forEach((pp,ii)=>{if(pp.glas&&!(rr.id===r.id&&ii===pi))used[pp.glas]=rr.id+' '+(pp.name||'P'+(ii+1))}));
  const glasHtml=`<div class="fld" style="margin-top:12px"><label>Glas-Nummer${p.glas?' · jetzt Glas '+p.glas:''}</label><div class="dk-glas">${Array.from({length:GLAS_MAX},(_,k)=>k+1).map(n=>`<button type="button" data-dglas="${n}" class="${used[n]?'used':''}" aria-pressed="${p.glas===n}"${used[n]?' title="'+esc(used[n])+'"':''}${dis}>${n}${used[n]?'<small>'+esc(used[n].split(' ')[0].split('-').slice(0,2).join('-'))+'</small>':''}</button>`).join('')}</div>${p.glas?`<div style="margin-top:8px"><button class="btn" type="button" data-glfree="1"${dis}>Glas ${p.glas} ist leer, freigeben</button></div><div class="hint">Gibt nur die Nummer frei. Erntedatum, Aroma, Foto und Noten bleiben bei der Pflanze.</div>`:'<div class="hint">Welche Nummer steht auf dem Glas? Graue Nummern sind schon vergeben.</div>'}</div>`;
  const I=window.__zbImg,handy=window.zbPhone(),gfs=glasFotoNames(r,p),voll=gfs.length>=GLAS_FOTOS,ordner=handy||!!(I&&I.ready()),fdis=(voll||!ordner)?' disabled':dis;
  const fotoHtml=`<div class="fld"><label>Bilder vom Glas (${gfs.length} von ${GLAS_FOTOS})</label>${gfs.length?`<div class="gal" style="grid-template-columns:repeat(3,minmax(0,1fr));max-width:420px">${gfs.map((n,i)=>{const u=I?I.get(n):null;return `<button type="button" class="gal-i" data-glfoto="open" data-glk="${i}" aria-label="Bild ${i+1} vergrössern">${u?`<img src="${u}" alt="" style="width:100%;height:100%;object-fit:cover;display:block">`:`<span>${u===''?'lädt …':handy?'in OneDrive':'fehlt'}</span>`}</button>`}).join('')}</div><div class="hint" style="margin-top:6px">Antippen = gross ansehen oder entfernen.</div>`:'<div class="pic-empty">Noch kein Bild.</div>'}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">${handy?`<button class="btn" type="button" data-glfoto="cam"${fdis} style="min-height:48px"><svg class="i" aria-hidden="true"><use href="#i-foto"/></svg>Foto aufnehmen</button><button class="btn" type="button" data-glfoto="pick"${fdis} style="min-height:48px">Aus Galerie</button>`:`<button class="btn" type="button" data-glfoto="pick"${fdis}>+ Bilder hinzufügen</button>`}</div>${voll?`<div class="hint" style="margin-top:6px">Mehr als ${GLAS_FOTOS} Bilder gehen nicht. Entferne eines, dann ist wieder Platz.</div>`:superChk(fdis)}<input type="file" id="glcam" accept="image/*" capture="environment" hidden><input type="file" id="glpick" accept="image/*" multiple hidden></div>`;
  const ernteHtml=`<div class="fld"><label for="dk-ernte">Erntedatum</label><input id="dk-ernte" type="date" data-df="ernte" value="${esc(p.ernte||'')}"${dis}>${!p.ernte&&r.endeBloom?`<div class="hint">Leer = Ende Bloom (${esc(fmtDat(r.endeBloom))}) wird in der Gläser-Ansicht grau angezeigt.</div>`:''}</div>`;
  const df=aromaDiff(p),both=(p.aromaFrisch||[]).length&&(p.aromaCuring||[]).length;
  const chips=(w,key)=>`<div class="dk-ar">${AROMEN.map(a=>`<button type="button" data-dar="${w}:${a}" aria-pressed="${(p[key]||[]).includes(a)}"${dis}>${esc(a)}</button>`).join('')}</div>`;
  const aromaHtml=`<section class="dk-grp"><h4>Aroma: frisch und nach dem Curing</h4><div class="dk-when">Frisch (beim Ernten und Trocknen) einmal notieren, nach 4 Wochen Curing nochmal. So siehst du, was sich verändert hat.</div><div class="hint"><b>Frisch</b></div>${chips('F','aromaFrisch')}<div class="hint"><b>Nach dem Curing</b></div>${chips('C','aromaCuring')}${both?`<div class="dk-ab">${df.neu.length||df.weg.length?`<b>Abweichung:</b> ${df.neu.length?'neu dazu: '+esc(df.neu.join(', ')):''}${df.neu.length&&df.weg.length?' · ':''}${df.weg.length?'weggefallen: '+esc(df.weg.join(', ')):''}`:'Keine Abweichung, das Aroma ist gleich geblieben.'}</div>`:''}</section>`;
  const grp=DUFT.map(G=>`<section class="dk-grp"><h4>${esc(G.g)}</h4><div class="dk-when">${esc(G.w)}</div>${G.items.map(it=>duftRow(r,pi,it,dis)).join('')}</section>`).join('');
  return `<div class="fld" style="margin-top:12px"><label for="dk-name">Name der Pflanze</label><input id="dk-name" data-df="name" value="${esc(p.name||'')}"${dis}></div>
   ${glasHtml}${fotoHtml}${ernteHtml}
   <div class="hint">Note 1 bis 5: 1 kaum oder schlecht, 3 gut, 5 top. Nur Pflanzen aus demselben Run vergleichen. Nicht beobachtet: leer lassen. Nochmal auf dieselbe Note tippen setzt zurück.</div>
   ${grp}
   ${aromaHtml}
   <section class="dk-grp"><h4>Haptik beschreiben</h4><div class="dk-when">Gegensätze: kleberig ↔ sandig, hart ↔ weich. Ein Tipp auf den Gegenpart wechselt. Zählt nicht in der Note.</div><div class="dk-tabs">${HAPTIK.map(h=>`<button type="button" data-dhap="${h[0]}" aria-pressed="${(p.haptik||[]).includes(h[0])}"${dis}>${h[1]}</button>`).join('')}</div></section>
   <section class="dk-grp"><h4>Entscheid für diese Pflanze</h4><div class="seg">${DUFT_ENT.map(e=>`<button type="button" class="${e[0]==='behalten'?'weiter':e[0]==='beobachten'?'beobachten':'beenden'}" data-dent="${e[0]}" aria-pressed="${p.entscheid===e[0]}"${dis}>${e[1]}</button>`).join('')}</div>
    <div class="fld" style="margin-top:12px"><label for="dk-kom">Ein Satz dazu</label><textarea id="dk-kom" data-df="kommentar" style="min-height:64px"${dis}>${esc(p.kommentar||'')}</textarea></div>
    <div style="margin-top:8px">${duftConf?`<div class="hint" style="margin-bottom:6px">Diese Pflanze wirklich aus der Duftkarte löschen?</div><div class="two"><button class="btn danger" type="button" data-ddel="yes"${dis}>Ja, löschen</button><button class="btn" type="button" data-ddel="no">Abbrechen</button></div>`:`<button class="btn" type="button" data-ddel="ask"${dis}>Pflanze entfernen</button>`}</div></section>`;
}
function duftSumHtml(r){
  const pl=duftPlants(r);
  if(!pl.length)return `<div class="dk-empty"><b>Noch keine Pflanze bewertet.</b><br>Leg oben die erste Pflanze an. Pro Pflanze gibt es eine eigene Duftkarte, hier erscheint dann die Zusammenfassung des ganzen Batches.</div>`;
  const avgK=k=>{const v=pl.map(p=>p[k]).filter(x=>typeof x==='number');return v.length?v.reduce((a,b)=>a+b,0)/v.length:null};
  const head=`<tr><th class="l">Kriterium</th>${pl.map((p,i)=>`<th><button type="button" class="dk-th" data-dtab="${i}">${esc(p.name||'P'+(i+1))}</button></th>`).join('')}<th class="avg">Ø Batch</th></tr>`;
  const rows=DUFT.map(G=>`<tr class="g"><td colspan="${pl.length+2}">${esc(G.g)}</td></tr>`+G.items.map(it=>{const k=it[0],a=avgK(k);
    return `<tr><td class="l"><span class="dk-nr">${DUFT_NR[k]}</span>${esc(duftLabel(r,k))}</td>${pl.map(p=>{const v=p[k];return `<td style="${typeof v==='number'?cellStyle(v):''}">${typeof v==='number'?v:'–'}</td>`}).join('')}<td class="avg" style="${a==null?'':cellStyle(a)}">${a==null?'–':a.toFixed(1)}</td></tr>`}).join('')).join('');
  const sums=pl.map(pSum), bi=sums.indexOf(Math.max(...sums));
  const foot=`<tr class="t"><td class="l">Summe von ${DUFT_MAX}</td>${sums.map((x,i)=>`<td${i===bi&&pl.length>1?' class="best"':''}>${x}</td>`).join('')}<td class="avg">${duftAvg(r)==null?'–':(duftAvg(r)*DUFT_KEYS.length).toFixed(0)}</td></tr>
   <tr><td class="l">Haptik</td>${pl.map(p=>`<td class="en">${esc((p.haptik||[]).join(', '))||'–'}</td>`).join('')}<td class="avg"></td></tr>
   <tr><td class="l">Entscheid</td>${pl.map(p=>{const e=DUFT_ENT.find(x=>x[0]===p.entscheid);return `<td class="en ${p.entscheid||''}">${e?e[1]:'offen'}</td>`}).join('')}<td class="avg"></td></tr>`;
  const rank=pl.map((p,i)=>({n:p.name||'P'+(i+1),s:sums[i],c:pVals(p).length,e:p.entscheid})).sort((a,b)=>b.s-a.s);
  const keep=pl.filter(p=>p.entscheid==='behalten').map(p=>p.name).join(', ');
  const com=pl.filter(p=>p.kommentar).map(p=>`<li><b>${esc(p.name)}:</b> ${esc(p.kommentar)}</li>`).join('');
  const incomplete=pl.some(p=>pVals(p).length<DUFT_KEYS.length);
  return `<div class="dk-tblwrap"><table class="dk-tbl"><thead>${head}</thead><tbody>${rows}${foot}</tbody></table></div>
   <section class="dk-grp"><h4>Rangliste nach Summe</h4><ol class="dk-rank">${rank.map(x=>`<li><b>${esc(x.n)}</b> · ${x.s} von ${DUFT_MAX}${x.c<DUFT_KEYS.length?` <span class="hint">(${x.c} von ${DUFT_KEYS.length} bewertet)</span>`:''}</li>`).join('')}</ol>
    ${keep?`<div style="margin-top:6px">Zum Behalten markiert: <b>${esc(keep)}</b></div>`:''}${incomplete?'<div class="hint" style="margin-top:6px">Pflanzen mit weniger als alle Noten sind in der Rangliste benachteiligt. Der Batch-Ø zählt nur die vergebenen Noten.</div>':''}</section>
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
    ?`<span>Pflanzen <b>${pl.length}</b></span><span>Duft-Ø Batch <b>${av==null?'–':av.toFixed(1)}</b></span><span>Gesamt-Ø <b>${g==null?'–':g.toFixed(1)}</b></span><span class="dk-note">Der Duft-Ø zählt als neunte Note im Gesamt-Ø.</span>`
    :`<span>Summe <b>${pSum(pl[duftTab])}</b> von ${DUFT_MAX}</span><span>${pVals(pl[duftTab]).length} von ${DUFT_KEYS.length} bewertet</span><span>Duft-Ø Batch <b>${av==null?'–':av.toFixed(1)}</b></span><span class="dk-note">Der Duft-Ø zählt als neunte Note im Gesamt-Ø.</span>`;
  const html=`<div class="dk-scrim" data-dkclose></div><div class="dk-box" role="dialog" aria-modal="true" aria-labelledby="dkh">
   <div class="dk-head"><div><h2 id="dkh" tabindex="-1">Duftkarte · ${esc(r.id)}</h2><div class="tr-sub">${esc(r.sorte)} · ${esc(r.linie)} · F${esc(r.gen)} ${r.typ==='batch'?'Batch':'Pflanze'}</div></div><button class="x btn" type="button" data-dkclose aria-label="Zurück zur Sortenkarte">Zurück</button></div>
   <div class="dk-body">
    <div class="two" style="margin-top:12px"><div class="fld"><label>Kreuzung</label><input value="${esc(r.genetik||'')}" disabled></div><div class="fld"><label for="dk-run">Run</label><input id="dk-run" data-df="run" value="${esc(d.run!=null?d.run:(r.jahr||''))}"${dis}></div></div>
    ${tabs}${bodyView}
   </div>
   <div class="dk-sum">${bar}</div></div>`;
  if(html===duftHtml&&box.firstChild)return;
  const old=box.querySelector('.dk-body'), sy=old?old.scrollTop:0, ae=document.activeElement, fid=(ae&&box.contains(ae)&&ae.id)?ae.id:null;
  duftHtml=html; box.innerHTML=html;
  const nb=box.querySelector('.dk-body'); if(old)nb.scrollTop=sy; else{const h=document.getElementById('dkh');if(h)h.focus()}
  if(fid){const e=document.getElementById(fid);if(e&&!/INPUT|TEXTAREA/.test(e.tagName))e.focus()}
}
function openDuft(id){const r=runs.get(id);duftId=id;duftHtml='';duftConf=false;const n=r?duftPlants(r).length:0;duftTab=n===1?0:'sum';renderDuft()}
function closeDuft(){const id=duftId;duftId=null;duftHtml='';duftConf=false;$('#duft').innerHTML='';if(id){const b=document.querySelector('[data-duft="'+CSS.escape(id)+'"]');if(b)b.focus()}}

