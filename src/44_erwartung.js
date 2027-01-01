/* ---------- Erwartung: Schätzung aus den Noten der Eltern ---------- */
let erwAll=false;
const f1=x=>String(Math.round(x*10)/10).replace('.',',');
function parAvg(ids,key){const v=ids.map(i=>runs.get(i)).filter(Boolean).map(p=>key==='_duft'?duftNote(p):(p.ratings||{})[key]).filter(x=>typeof x==='number');return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
function erwRows(f){
  const M=[f.mutter].concat(f.muetter2||[]).filter(x=>x&&runs.has(x)),V=[f.vater].concat(f.vaeter2||[]).filter(x=>x&&runs.has(x));
  if(!M.length||!V.length)return [];
  return TRAITS.concat([['_duft','Duft']]).map(t=>{const a=parAvg(M,t[0]),b=parAvg(V,t[0]);if(a==null||b==null)return null;
    const lo=Math.min(a,b),hi=Math.max(a,b);return {k:t[0],n:t[1],a,b,mid:(a+b)/2,lo:Math.max(1,lo-.4),hi:Math.min(5,hi+.4),d:Math.abs(a-b)}}).filter(Boolean);
}
const heteros=F=>F==null?null:F<=.0625?['hoch','Eltern kaum verwandt']:F<=.125?['mittel','Eltern entfernt verwandt']:['gering','Eltern näher verwandt'];
function erwPills(f){
  const rows=erwRows(f).filter(r=>r.d>=1).sort((a,b)=>b.d-a.d).slice(0,3);
  return rows.length?'<div class="erw-pills">'+rows.map(r=>`<span><b>${esc(r.n)}</b> ca. ${f1(r.mid)} (${f1(Math.min(r.a,r.b))} bis ${f1(Math.max(r.a,r.b))})</span>`).join('')+'</div>':'';
}
function erwSec(r){
  const f={mutter:r.mutter,vater:r.vater,muetter2:r.muetter2,vaeter2:r.vaeter2}, h=hypo(f);
  if(!h)return '';
  const L=h.S.length>=2?h.S:h.G, ht=heteros(h.F), [fk]=fq(h.F);
  const chips=`<div class="erw-chips"><div><small>GENETIK</small><b>${L.length>=2?L.slice(0,2).map(x=>fmtS(x[1]).replace(' %','')).join(' / '):'–'}</b><span>${L.length>=2?esc(L.slice(0,2).map(x=>x[0]).join(' · ')):'Ausgangsgenetik unbekannt'}</span></div><div><small>INZUCHT KIND</small><b class="fq ${fk}"><i></i>${fmtF(h.F)}</b><span>${fq(h.F)[1]}</span></div><div><small>HETEROSIS</small><b>${ht?ht[0]:'–'}</b><span>${ht?ht[1]:''}</span></div></div>`;
  const rows=erwRows(f).sort((a,b)=>b.d-a.d), shown=erwAll?rows:rows.slice(0,4);
  const pc=v=>(v-1)/4*100, act=Object.assign({},r.ratings,{_duft:duftNote(r)});
  const bars=shown.map(x=>{const m=typeof act[x.k]==='number'?act[x.k]:null;
    return `<div class="erw-r"><div class="erw-h"><b>${esc(x.n)}</b><span>♀ ${f1(x.a)} · ♂ ${f1(x.b)} → ca. ${f1(x.mid)}${m!=null?' · jetzt '+f1(m):''}</span></div><div class="erw-t"><i class="erw-band" style="left:${pc(x.lo)}%;width:${pc(x.hi)-pc(x.lo)}%"></i><i class="erw-mid" style="left:calc(${pc(x.mid)}% - 1px)"></i><i class="erw-m" style="left:${pc(x.a)}%"></i><i class="erw-v" style="left:${pc(x.b)}%"></i>${m!=null?`<i class="erw-act" style="left:${pc(m)}%"></i>`:''}</div></div>`}).join('');
  const more=rows.length>4?`<button type="button" class="erw-more" data-erw="1">${erwAll?'Nur die 4 grössten Unterschiede':'Alle '+rows.length+' Merkmale anzeigen'}</button>`:'';
  const body=rows.length?`<div class="erw-top"><b>Was ist zu erwarten (Schätzung)</b><span>Skala 1 bis 5</span></div>${bars}${more}<div class="erw-leg"><span><i class="erw-m"></i>Mutter</span><span><i class="erw-v"></i>Vater</span><span><i class="erw-band"></i>möglicher Bereich</span><span><i class="erw-mid"></i>Mitte</span>${shown.some(x=>typeof act[x.k]==='number')?'<span><i class="erw-act"></i>so ist es geworden</span>':''}</div>`
    :'<div class="hint">Sobald Mutter und Vater Noten haben, erscheinen hier die Balken.</div>';
  return `<div class="sec"><h4>Erwartung</h4>${chips}${body}<div class="erw-note">Das ist eine Schätzung aus den Noten der Eltern. In der F2 spaltet sich vieles auf, da kann es auch ganz anders kommen.</div></div>`;
}
function inzPrev(f){
  if(!f.mutter||!f.vater)return '<div class="hint" style="margin:-2px 0 12px">Mit Mutter und Vater siehst du hier, wie eng die Kinder gezüchtet wären und welche Sorten-Anteile sie haben.</div>';
  const h=hypo(f); if(!h)return '';
  const [k,w]=fq(h.F), L=h.S.length>=2?h.S:h.G, ht=heteros(h.F), pl=erwPills(f);
  return `<div class="inz-prev ${k}">Kinder aus dieser Kreuzung: Inzucht <b>${fmtF(h.F)}</b> (${w})${f.mutter===f.vater?'. Mutter und Vater sind dieselbe Pflanze, das ist Selbstung.':''}${L.length>=2?'<br>Anteile: '+shText(L,6):''}${ht?'<br>Heterosis-Chance: <b>'+ht[0]+'</b> ('+ht[1]+')':''}${pl?'<div class="hint" style="margin-top:6px">Erwartete Mitte der Kinder, wo sich die Eltern stark unterscheiden:</div>'+pl+'<div class="hint">Mehr Details im Reiter «Erwartung» der Sortenkarte.</div>':''}</div>`;
}
function noteItems(t){return String(t||'').split(/\s*\|\s*/).map(x=>x.trim()).filter(Boolean)}
function noteLi(x){const m=x.match(/^\[([^\]]+)\]\s*(.*)$/);return m?`<li><span class="tagline">${esc(m[1])}</span>${esc(m[2])}</li>`:`<li>${esc(x)}</li>`}
function metaCard(r){
  const L=[], st=(r.ratings||{}).stretch;
  if(typeof st==='number')L.push('Stretch <b>'+st+'/5</b>');
  const wk=x=>String(Math.round(x*10)/10).replace('.',',');
  const bl=parseFloat(r.wochen), ms=x=>{const m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(x||'');return m?Date.UTC(+m[1],+m[2]-1,+m[3]):null};
  const a=ms(r.startGrow), b=ms(r.endeBloom);
  let veg=null;
  const u=ms(r.umstellung);
  if(a!=null&&u!=null&&u>a)veg=(u-a)/604800000;else if(a!=null&&b!=null&&bl>0){const v=(b-a)/604800000-bl;if(v>0)veg=v}
  if(veg!=null||bl>0||r.startGrow||r.endeBloom||r.umstellung){
    L.push('Veg <b>'+(veg!=null?wk(veg)+' Wo.':'?')+'</b>');
    L.push('Blüte <b>'+(bl>0?wk(bl)+' Wo.':'?')+'</b>');
  }
  return L.length?'<div class="c-meta">'+L.map(x=>'<span>'+x+'</span>').join('')+'</div>':'';
}
function picsOf(r){return Array.isArray(r.bilder)?r.bilder:(r.bild?[r.bild]:[])}
/* Bilder der Pflanze ohne die Bilder von den Gläsern: [Name, Platz in picsOf]. Gespeichert sind beide in «bilder», damit Abgleich und Natel-Zuordnung sie kennen. */
function pflFotos(r){const g=new Set(duftPlants(r).flatMap(p=>glasFotoNames(r,p)));return picsOf(r).map((n,i)=>[n,i]).filter(x=>!g.has(x[0]))}
function picCard(r){
  const list=pflFotos(r).map(x=>x[0]); if(!list.length)return '';
  const I=window.__zbImg, u=I?I.get(list[0]):null;
  return `<div class="c-pic">${u?`<img src="${u}" alt="">`:(u===''?'Bild lädt …':'Bild nicht verfügbar')}${list.length>1?`<b class="c-cnt">${list.length} Bilder</b>`:''}</div>`;
}
let zbSuper=false;
function zbSuperOn(){return zbSuper}
window.zbSuperOn=zbSuperOn;
function zbSuperOff(){if(!zbSuper)return;zbSuper=false;document.querySelectorAll('input[data-super]').forEach(i=>{i.checked=false})}
const superChk=dis=>`<label class="chkl" title="Volle Auflösung, WebP 90. Braucht etwa 3-mal so viel Platz. Schaltet sich nach dem Speichern wieder aus."><input type="checkbox" data-super="1"${zbSuper?' checked':''}${dis}><span>Super-Foto (volle Grösse, für besondere Bilder)</span></label>`;
function picHtml(r){
  const I=window.__zbImg, ok=!!(I&&I.ready()), list=pflFotos(r).map(x=>x[0]);
  if(window.zbPhone&&window.zbPhone()){
    const dis0=canWrite?'':' disabled';
    return `<div class="sec"><h4>Bilder${list.length?' ('+list.length+')':''}</h4>${list.length?`<div class="gal">${list.map((n,i)=>{const u=I?I.get(n):null;return `<button type="button" class="gal-i" data-lbopen="${i}" aria-label="Bild ${i+1} vergrössern">${u?`<img src="${u}" alt="">`:`<span>${u===''?'lädt …':'in OneDrive'}</span>`}</button>`}).join('')}</div><div class="hint" style="margin-top:6px">Antippen = gross ansehen. Das Original liegt in OneDrive (Zuchtbuch-Daten › Bilder) und am PC.</div>`:'<div class="pic-empty">Noch kein Bild.</div>'}<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" type="button" data-pic="cam"${dis0} style="min-height:48px"><svg class="i" aria-hidden="true"><use href="#i-foto"/></svg>Foto aufnehmen</button><button class="btn" type="button" data-pic="gal"${dis0} style="min-height:48px">Aus Galerie</button></div>${superChk(dis0)}<div class="hint" style="margin-top:6px">${pqKann()?'Fotos sind immer verschlüsselt, hier und in OneDrive.':'Dieses Gerät ist noch nicht mit dem PC gekoppelt: am PC «Jetzt sichern», hier «Sicherung laden». Fotografieren geht trotzdem schon.'}</div><div class="hint" style="margin-top:6px">Nach dem Foto kommt «In OneDrive ablegen». Dort wählst du einmal den Ordner dein Sync-Ordner › Zuchtbuch-Daten › Bilder.</div><input type="file" id="piccam" accept="image/*" capture="environment" hidden><input type="file" id="picgal" accept="image/*" multiple hidden></div>`;
  }
  let body;
  if(!list.length)body='<div class="pic-empty">Noch kein Bild.</div>';
  else if(!ok)body='<div class="pic-empty">Die Bilder liegen im Speicherordner. Ordner verbinden, dann erscheinen sie.</div>';
  else body=`<div class="gal">${list.map((n,i)=>{const u=I.get(n);return `<button type="button" class="gal-i" data-lbopen="${i}" aria-label="Bild ${i+1} vergrössern">${u?`<img src="${u}" alt="">`:`<span>${u===''?'lädt …':'fehlt'}</span>`}</button>`}).join('')}</div><div class="hint" style="margin-top:6px">Antippen zum Vergrössern. Zoomen mit Mausrad, + und − oder zwei Fingern. Verschieben mit Ziehen.</div>`;
  const dis=(canWrite&&ok)?'':' disabled';
  return `<div class="sec"><h4>Bilder${list.length?' ('+list.length+')':''}</h4>${body}<div style="margin-top:8px"><button class="btn" type="button" data-pic="pick"${dis}>+ Bilder hinzufügen</button></div>${superChk(dis)}${ok?'':'<div class="hint" style="margin-top:6px">Bilder liegen im Speicherordner. Zuerst oben den Ordner verbinden (Edge oder Chrome).</div>'}<input type="file" id="picfile" accept="image/*" multiple hidden></div>`;
}
function pheno(id,so){const r=runs.get(id);return r?((so&&r.sorte!==so)?r.id:(r.pheno||r.id)):id}
window.zbFlash=t=>flash(t);function flash(t){const f=$('#flash');f.textContent=t;f.hidden=false;clearTimeout(flash.t);flash.t=setTimeout(()=>{f.hidden=true},4000)}

