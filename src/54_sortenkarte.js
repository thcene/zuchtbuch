/* ---------- Schublade: Sortenkarte und Formular ---------- */
function dots(r,t){
  const v=(r.ratings||{})[t[0]]||0, L=t[4], open=openKeys.has(t[0]);
  const now=v?`<b>${v} · ${esc(L[v-1][0])}:</b> ${esc(L[v-1][1])}`:'Noch nicht bewertet. Wenn nicht beobachtet: leer lassen.';
  const key=`<details class="key" data-key="${t[0]}"${open?' open':''}><summary>Notenschlüssel ansehen</summary><p class="when">${esc(t[3])}</p><ol>${L.map((x,i)=>`<li class="${i+1===v?'cur':''}"><span class="n">${i+1}</span><span><b>${esc(x[0])}:</b> ${esc(x[1])}</span></li>`).join('')}</ol></details>`;
  return `<div class="trait"><div class="tn">${esc(t[1])}<span class="th">${esc(t[2])}</span></div><div class="dots" role="radiogroup" aria-label="${esc(t[1])}">${[1,2,3,4,5].map(n=>`<button type="button" class="dot${n<=v?' on':''}" data-rate="${t[0]}" data-v="${n}" role="radio" aria-checked="${n===v}" aria-label="${esc(t[1])} ${n} von 5"${canWrite?'':' disabled'}></button>`).join('')}</div><div class="now">${now}</div>${key}</div>`;
}
const DG_FILE='Canna-bank_Duengerplan.html';
/* Am Natel und im Browser läuft der Düngerplan als Fenster im Zuchtbuch, weil nur das Zuchtbuch den Schlüssel kennt. */
let dgAuf=false;
function dgOeffnen(url){
  if(dgAuf)return;dgAuf=true;const o=document.createElement('div');o.id='dgbox';o.style.cssText='position:fixed;inset:0;z-index:99980;background:var(--bg,#FAFAF7)';
  const f=document.createElement('iframe');f.title='Düngerplan';f.style.cssText='width:100%;height:100%;border:0;display:block';f.src=url;o.appendChild(f);document.body.appendChild(o);
  try{history.pushState({dg:1},'')}catch(e){}
}
function dgWeg(){const o=document.getElementById('dgbox');if(o)o.remove();dgAuf=false}
window.addEventListener('popstate',()=>{if(dgAuf)dgWeg()});
window.__zbDgZu=href=>{const q=new URLSearchParams(String(href||'').split('?')[1]||''),o=idJetzt(q.get('open')),so=q.get('sorte');dgWeg();try{history.back()}catch(e){}
  if(o&&runs.has(o)){closeAll();cur=runs.get(o).sorte;openCard(o)}else if(so&&[...runs.values()].some(x=>x.sorte===so)){closeAll();cur=so;setView('sorten')}};
if(!window.__ZB_DESKTOP)document.addEventListener('click',ev=>{const a=ev.target.closest&&ev.target.closest('a[href^="Canna-bank_Duengerplan.html"]');if(!a)return;ev.preventDefault();dgOeffnen(a.getAttribute('href'))});
function dgUrl(r){const q=['sorte='+encodeURIComponent(r.sorte||''),...(r.sorteAlt||[]).map(x=>'frueher='+encodeURIComponent(x)),'id='+encodeURIComponent(r.id)];
  if(parseFloat(r.wochen)>0)q.push('bluete='+encodeURIComponent(r.wochen));
  if(r.startGrow)q.push('start='+encodeURIComponent(r.startGrow));else if(r.endeBloom)q.push('ernte='+encodeURIComponent(r.endeBloom));
  return DG_FILE+'?'+q.join('&')}
let dtab='ue';
const DT=[['ue','Übersicht'],['ge','Genetik'],['be','Bewertung'],['er','Erwartung'],['du','Duftkarte']];
function tabbed(html){
  const i=html.indexOf('<div class="sec"'); if(i<0)return html;
  const head=html.slice(0,i), secs=html.slice(i).split(/(?=<div class="sec")/);
  const grp=s=>{const m=/<h4>([^<]*)/.exec(s), x=m?m[1]:'';
    return /^Duftkarte/.test(x)?'du':/^Erwartung/.test(x)?'er':/^(Abstammung|Anzahl Eltern|Wie sicher|Alter der Samen|Inzucht|Genetik-Anteile|Herkunft)/.test(x)?'ge':/^(Keimung|Merkmale|Duft an der Pflanze|Zwitter-Protokoll|Vergleich)/.test(x)?'be':'ue'};
  const has=new Set(secs.map(grp)); if(!has.has('er')&&dtab==='er')dtab='ue';
  const bar=`<div class="dtabs" role="tablist" aria-label="Bereiche der Sortenkarte">${DT.filter(([k])=>k!=='er'||has.has('er')).map(([k,l])=>`<button type="button" role="tab" data-dt="${k}" aria-selected="${k===dtab}">${l}</button>`).join('')}</div>`;
  return head+bar+secs.filter(s=>grp(s)===dtab).join('');
}
function duftList(r){
  const pl=duftPlants(r); if(!pl.length)return '';
  const no=pl.map(pAvg),top=Math.max(...no.map(x=>x||0)),kurz=(v,L)=>[v?v+' von 5':'',(L||[]).join(', ')].filter(Boolean).join(' · ')||'offen';
  return `<div class="dk-ls">${pl.map((p,i)=>{const e=DUFT_ENT.find(x=>x[0]===p.entscheid);return `<button type="button" class="dk-li" data-duft="${esc(r.id)}" data-dp="${i}"><b>${esc(p.name||'P'+(i+1))}</b><span>Duftnote ${n1(no[i])}${no[i]!=null&&no[i]===top&&no.filter(y=>y!=null).length>1?' · beste':''}</span><span class="en ${p.entscheid||''}">${e?e[1]:'offen'}</span><span class="dk-pg">An der Pflanze: <b>${esc(kurz((pflStk(r,p)||{}).v,p.aromaFrisch))}</b><br>Getrocknet: <b>${esc(kurz(p.d4,p.aromaCuring))}</b></span></button>`}).join('')}<button type="button" class="dk-li" data-duft="${esc(r.id)}" data-dp="sum"><b>Zusammenfassung</b><span>Tabelle und Rangliste</span><span></span></button></div>`;
}
function schnittSec(r){
  if(r.typ!=='pflanze'&&r.typ!=='batch')return '';const isB=r.typ==='batch', L=(r.schnitte||[]).slice().sort((a,b)=>b.nr-a.nr), dis=canWrite?'':' disabled';
  const row=(x,i)=>{const k=r.id+'|'+x.nr, op=sOpen.has(k)||(i===0&&!sOpen.has('-'+k));return `<details class="sn-row" data-snk="${esc(k)}"${op?' open':''}><summary class="sn-h"><b>${esc(sName(r,x.nr))}</b><span class="hint">${x.datum?fmtDat(x.datum):'ohne Datum'}${x.pflanzen?' · '+x.pflanzen+' Stk':''}${x.von?' · von '+esc(x.von):''}${x.samenlauf?' · Samenlauf':''}${x.ende?' · abgeschlossen':''}</span>
    ${canWrite?`<button type="button" class="btn sn-pl${x.imPlan===true?' on':''}" data-splan="${esc(k)}">${x.imPlan===true?'✓ In Planung':'In Planung'}</button>`:''}</summary>
    <div class="two"><div class="fld"><label>Geschnitten am</label><input type="date" data-sf="${x.nr}|datum" value="${esc(x.datum)}"${dis}></div>
    <div class="fld"><label>Anzahl Stecklinge</label><input type="number" min="1" step="1" placeholder="1" data-sf="${x.nr}|pflanzen" value="${esc(x.pflanzen)}"${dis}></div></div>
    ${isB?`<div class="fld"><label>Von Pflanze</label><input data-sf="${x.nr}|von" value="${esc(x.von)}" placeholder="z. B. Nr. 3 oder Ph5"${dis}></div>`:''}
    <div class="fld"><label>Notiz</label><input data-sf="${x.nr}|notiz" value="${esc(x.notiz)}"${dis}></div>
    ${abHtml(r.id+'~S'+x.nr)}
    <label class="chkl"><input type="checkbox" data-sf="${x.nr}|ende"${x.ende?' checked':''}${dis}><span>Abgeschlossen (geerntet oder entsorgt)</span></label>
    ${canWrite?(sDelAsk===k?`<div class="two"><button type="button" class="btn danger" data-sdel="${esc(k)}">Ja, ${esc(sName(r,x.nr))} löschen</button><button type="button" class="btn" data-sdel="x">Abbrechen</button></div>`:`<button type="button" class="lk sn-del" data-sdel="${esc(k)}">Schnitt löschen</button>`):''}</details>`};
  return `<div class="sec"><h4>Stecklinge</h4><div class="hint" style="margin-bottom:8px">${isB?`Stecklinge von Pflanzen aus diesem Batch, z. B. vor dem Outing oder der Selektion. Bei «Von Pflanze» trägst du ein, von welcher Pflanze sie sind.`:`Diese Pflanze ist die Mutter <b>${esc((r.pheno||r.id)+'.0')}</b>.`} Jeder Schnitt bekommt die nächste Nummer (${esc(sName(r,1))}, ${esc(sName(r,2))} … ${esc(sName(r,12))}) und kann mit «In Planung» als eigener Grow in die Planung.</div>
    ${canWrite?`<button type="button" class="btn primary" data-sadd="${esc(r.id)}"><svg class="i" aria-hidden="true"><use href="#i-schnitt"/></svg>Neuen Schnitt anlegen (${esc(sName(r,(r.schnitte||[]).reduce((a,x)=>Math.max(a,x.nr||0),0)+1))})</button>`:''}
    ${L.map(row).join('')}</div>`;
}
function viewHtml(r){return tabbed(viewHtml0(r)+erwSec(r))}
function viewHtml0(r){
  const kids=[...runs.values()].filter(x=>x.mutter===r.id||x.vater===r.id);
  const dis=canWrite?'':' disabled';
  const chip=id=>runs.has(id)?`<button type="button" class="chip" data-open="${esc(id)}">${esc(id)}</button>`:`<span class="chip">${esc(id)}</span>`;
  return `<div class="d-head"><div><h2 class="d-id" tabindex="-1" id="dhead">${esc(r.id)}</h2><div class="d-sub">${esc(r.sorte)} · ${esc(r.linie)} · F${r.gen} ${r.typ==='batch'?'Batch':'Pflanze'}</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  <div class="sec"><h4>Notizen</h4>${noteItems(r.notiz).length?`<div class="nb"><ul>${noteItems(r.notiz).map(noteLi).join('')}</ul></div>`:'<div class="nb-empty">Noch keine Notizen. Unten bei «Beschreibung» eintragen.</div>'}</div>
  ${pkSecHtml(r)}
  ${picHtml(r)}
  <div class="sec"><h4>Abstammung</h4><div class="lin">
    ${r.mutter||r.vater?`<span>♀</span>${r.mutter?chip(r.mutter):'<span class="hint">?</span>'}<span>×</span><span>♂</span>${r.vater?chip(r.vater):'<span class="hint">?</span>'}`:`<span class="hint">${esc(r.genetik||'Herkunft unbekannt')}${r.prod?' · '+esc(r.prod):''}</span>`}
  </div>${kids.length?`<div class="lin" style="margin-top:8px"><span class="hint">Nachkommen:</span>${kids.map(k=>chip(k.id)).join('')}</div>`:''}</div>
  ${r.typ==='batch'?zsBatchSec(r):zsPlantSec(r)}${renSec(r)}
  ${elternHtml(r)}${vaterSec(r)}${samenSec(r)}${inzHtml(r)}${anteileHtml(r)}
  ${keimSec(r)}
  <div class="sec"><h4>Merkmale (1 schwach, 5 stark)</h4><div class="hint" style="margin-bottom:6px">Faustregel: 3 = normal. Eine 5 gibt es nur, wenn es nichts zu meckern gibt. Im Zweifel die kleinere Note. Nicht beobachtet = leer lassen. Nochmal auf dieselbe Note tippen setzt zurück.</div>${TRAITS.map(t=>dots(r,t)).join('')}${dots(r,STRETCH_T)}
    <div class="fld" style="margin-top:12px"><label for="f-wochen">Blütezeit in Wochen</label><input id="f-wochen" data-f="wochen" type="number" step="0.1" min="0" value="${esc(r.wochen)}"${dis}></div></div>
  ${pflDuftSec(r)}
  ${zwSec(r)}
  <div class="sec"><h4>Vergleich</h4><button type="button" class="btn" data-vgl="${esc(r.id)}">Mit einem anderen Eintrag vergleichen</button></div>
  ${schnittSec(r)}
  <div class="sec"><h4>Zeitraum</h4>${canWrite?`<div class="impl${r.imPlan===true?' on':''}"><button type="button" class="btn${r.imPlan===true?'':' primary'}" data-implan="${esc(r.id)}">${r.imPlan===true?'✓ In der Planung · entfernen':'<svg class="i" aria-hidden="true"><use href="#i-plan"/></svg>In Planung aufnehmen'}</button><span class="hint">${r.imPlan===true?'Erscheint in Planung und Agenda.':'Erscheint erst nach dem Aufnehmen in Planung und Agenda.'}</span></div>`:''}<div class="two"><div class="fld"><label for="f-startgrow">Start Grow</label><input id="f-startgrow" data-f="startGrow" type="date" value="${esc(r.startGrow)}"${dis}></div><div></div></div>
    ${r.typ==='batch'||r.typ==='pflanze'?abHtml(r.id):''}
    <div class="hint" style="margin-top:6px">Für die Schrankbelegung unter «Planung». Die Blütezeit in Wochen trägst du bei den Merkmalen ein; ohne Eintrag nimmt die App die der Sorte.</div></div>
  <div class="sec"><h4>Duftkarte</h4><div class="dk-link"><button class="btn" type="button" data-duft="${esc(r.id)}">Duftkarte öffnen →</button><span class="dk-val">${duftAvg(r)==null?'Noch keine Duftnote.':'Duftnote <b>'+n1(duftAvg(r))+'</b> von 5'}</span></div>${duftList(r)}${!duftPlants(r).length&&pflStk(r)?`<div class="hint" style="margin-top:8px">An der Pflanze: frühere Note <b>${pflStk(r).v} von 5</b>${r.typ==='batch'?' (ganzer Batch)':''}</div>`:''}<div class="fld" style="margin-top:12px"><label for="f-aromen">Aromen in Worten (stärkstes zuerst)</label><input id="f-aromen" data-f="aromen" value="${esc(r.aromen)}"${dis}></div><div class="hint" style="margin-top:6px">Hier steht alles zum Duft: an der Pflanze (Blüte-Woche 5 bis 6) und getrocknet (nach 4 Wochen Curing). Die Duftnote zählt als eine Note im Gesamt-Ø.</div></div>
  <div class="sec"><h4>Düngerplan</h4><a class="btn" href="${dgUrl(r)}">Düngerplan für diesen Eintrag öffnen →</a><div class="hint" style="margin-top:6px">Übernimmt Sorte, Start Grow und Blütezeit. Die Datei Canna-bank_Duengerplan.html muss im selben Ordner liegen.</div></div>
  <div class="sec"><h4>Entscheid</h4><div class="seg">${ENT.map(e=>`<button type="button" class="${e[0]}" data-ent="${e[0]}" aria-pressed="${r.entscheid===e[0]}"${dis}>${e[1]}</button>`).join('')}</div>
    <div class="hint" style="margin-top:6px">Nochmal tippen setzt zurück auf «offen».</div></div>
  <div class="sec"><h4>Beschreibung</h4>
    <div class="fld"><label for="f-farbe">Blütenfarbe</label><input id="f-farbe" data-f="farbe" value="${esc(r.farbe)}"${dis}></div>
    <div class="fld"><label for="f-notiz">Notizen bearbeiten (Punkte mit | trennen)</label><textarea id="f-notiz" data-f="notiz"${dis}>${esc(r.notiz)}</textarea></div></div>
  <div class="sec"><h4>Herkunft</h4>
    <div class="fld"><label for="f-genetik">Genetik</label><input id="f-genetik" data-f="genetik" value="${esc(r.genetik)}"${dis}></div>
    <div class="two"><div class="fld"><label for="f-prod">Produzent</label><input id="f-prod" data-f="prod" value="${esc(r.prod)}"${dis}></div>
    <div class="fld"><label for="f-jahr">Herstellung</label><input id="f-jahr" data-f="jahr" value="${esc(r.jahr)}"${dis}></div></div></div>
  <div class="sec">${canWrite?(confirmDel?`<div class="hint" style="margin-bottom:8px">Wirklich endgültig löschen? Das geht nicht rückgängig und gilt beim Laden einer Sicherung auch auf dem anderen Gerät.</div><div class="two"><button class="btn danger" type="button" data-del="yes">Ja, endgültig löschen</button><button class="btn" type="button" data-del="no">Abbrechen</button></div>`:`<button class="btn" type="button" data-del="ask" style="color:var(--bad);border-color:var(--bad)">Endgültig löschen</button>`):''}</div>`;
}
function addHtml(){
  const f=form, s=sorten();
  const names=[...s.keys()];
  const lines=[...new Set([...runs.values()].filter(r=>r.sorte===f.sorte).map(r=>r.linie))];
  const zr=p=>p.zucht==='aktiv'?0:p.zucht==='aus'?2:1;
  const parents=[...runs.values()].filter(r=>r.typ==='pflanze').sort((a,b)=>(b.sorte===f.sorte)-(a.sorte===f.sorte)||zr(a)-zr(b)||(a.order||0)-(b.order||0));
  const groups=[...new Set(parents.map(p=>p.sorte))];
  const phNum=p=>{const m=String(p.pheno||p.id).match(/(\d+)\s*$/);return m?+m[1]:null};
  const opts=(sel0,sex)=>'<option value="">–</option>'+groups.map(g=>`<optgroup label="${esc(g)}${g===f.sorte?' (diese Sorte)':''}">${parents.filter(p=>{if(p.id===sel0)return true;const x=sexOf(p);return !x||x===sex}).filter(p=>p.sorte===g).map(p=>`<option value="${esc(p.id)}"${p.id===sel0?' selected':''}>${p.zucht==='aktiv'?'★ ':''}${esc(p.id)} · F${p.gen}${p.linie?' · '+esc(p.linie):''}${p.zucht==='aus'?' · ausgemustert':''}</option>`).join('')}</optgroup>`).join('');
  return `<div class="d-head"><div><h2 class="d-id" tabindex="-1" id="dhead" style="font-family:var(--f-head)">Neuer Eintrag</h2><div class="d-sub">Pflanze oder Batch in eine Generation einsetzen</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  ${plannedSec(f)}
  <div class="two"><div class="fld"><label for="a-sorte">Sorte</label><input id="a-sorte" data-a="sorte" list="dl-sorte" value="${esc(f.sorte)}"><datalist id="dl-sorte">${names.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div>
  <div class="fld"><label for="a-linie">Linie</label><input id="a-linie" data-a="linie" list="dl-linie" value="${esc(f.linie)}" placeholder="z. B. PP Ph1"><datalist id="dl-linie">${lines.map(n=>`<option value="${esc(n)}">`).join('')}</datalist></div></div>
  <div class="two"><div class="fld"><label for="a-gen">Generation</label><select id="a-gen" data-a="gen">${GENS.map(g=>`<option value="${g}"${g===f.gen?' selected':''}>F${g} · ${GLABEL[g]}</option>`).join('')}</select></div>
  <div class="fld"><label for="a-pheno">Pheno / Name</label><input id="a-pheno" data-a="pheno" value="${esc(f.pheno)}" placeholder="z. B. Ph2"></div></div>
  <div class="fld"><span class="lbl">Typ</span><div class="radio"><button type="button" data-atyp="pflanze" aria-pressed="${f.typ==='pflanze'}">Einzelne Pflanze</button><button type="button" data-atyp="batch" aria-pressed="${f.typ==='batch'}">Ganzer Batch</button></div></div>
  <div class="two"><div class="fld"><label for="a-mutter">♀ Mutter</label><select id="a-mutter" data-a="mutter">${opts(f.mutter,'f')}</select></div>
  <div class="fld"><label for="a-vater">♂ Vater</label><select id="a-vater" data-a="vater">${opts(f.vater,f.femx?'f':'m')}</select></div></div>
  <div class="fld"><button type="button" class="chip tg" data-femx="1" aria-pressed="${!!f.femx}">Fem-Kreuzung: Vater ist ein umgedrehtes Weibchen</button><div class="hint" style="margin-top:4px">${f.femx?'An: beim Vater siehst du jetzt die Weibchen (ungerade Nummern).':'Aus: beim Vater nur Männchen (gerade Nummern). Anschalten, wenn du feminisierte Samen selber machst.'}</div></div>
  ${femAdd(f)}${addEl(f)}${inzPrev(f)}
  <div class="fld"><label for="a-genetik">Genetik / Herkunft (optional)</label><input id="a-genetik" data-a="genetik" value="${esc(f.genetik)}"></div>
  <div class="hint" style="margin-bottom:12px">${parents.length?'Eltern: alle bisher angelegten Pflanzen, auch aus anderen Sorten. Bei der Mutter siehst du nur ungerade Ph-Nummern (Weibchen), beim Vater nur gerade (Männchen), ausser du schaltest «Fem-Kreuzung» an. Für eine neue Kreuzung tippst du oben einen neuen Sortennamen ein, wählst Mutter und Vater und stellst F1 ein. Ohne Eltern (gekaufte Samen) lässt du beides leer.':'Noch keine Pflanzen angelegt. Bei gekauften Samen lässt du die Eltern leer.'}</div>
  <button class="btn primary" type="button" data-create>Eintragen</button> <span class="hint" id="a-err" role="alert"></span>`;
}
function renderLayer(force){
  const L=$('#layer');
  if(!sel&&mode!=='add'&&!SEITEN[mode]){L.innerHTML='';return}
  const open=L.firstChild!=null;
  const ae=document.activeElement;
  if(open&&!force&&ae&&L.contains(ae)&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName))return;
  const fid=(ae&&L.contains(ae)&&ae.id)?ae.id:null;
  let body='';
  if(mode==='add')body=addHtml();
  else if(mode==='stamm')body=stammHtml();
  else if(mode==='gal')body=galHtml();
  else if(mode==='vgl')body=vglHtml();
  else{const r=runs.get(sel);if(!r){sel=null;L.innerHTML='';return}body=viewHtml(r)}
  const scroll=L.querySelector('.drawer')?L.querySelector('.drawer').scrollTop:0;
  L.innerHTML=`<div class="scrim" data-close></div><aside class="drawer${SEITEN[mode]?' drawer-page':''}" role="dialog" aria-modal="true" aria-label="${SEITEN[mode]||'Sortenkarte'}">${body}</aside>`;
  const d=L.querySelector('.drawer'); if(open)d.scrollTop=scroll;
  if(!open){const h=$('#dhead');if(h)h.focus()}
  else if(fid){const e=document.getElementById(fid);if(e)e.focus()}
}
function closeLayer(){
  const was=sel; sel=null; mode=''; confirmDel=false; form=null; $('#layer').innerHTML=''; renderMain();
  const c=was&&document.querySelector('.card[data-id="'+CSS.escape(was)+'"]'); if(c)c.focus();
}
function openCard(id){zwF=zwDel=zsRen=null;sdTab=0;duftPick='';duftQ='';sel=id;mode='view';confirmDel=false;$('#layer').innerHTML='';render(true)}
function openAdd(linie,gen){
  mode='add';sel=null;
  form={sorte:cur||'',linie:linie||'',gen:gen||1,typ:'pflanze',pheno:'',mutter:'',vater:'',genetik:''};
  if(gen&&gen>1)form.typ='batch';
  $('#layer').innerHTML='';render(true);
}
function kuerzel(sorte){
  const ex=[...runs.values()].find(r=>r.sorte===sorte);
  if(ex)return ex.id.split('-')[0];
  const w=sorte.trim().split(/\s+/);
  return (w.length>1?w.map(x=>x[0]).join(''):sorte.slice(0,3)).toUpperCase();
}
async function create(){
  const f=form, err=$('#a-err');
  const sorte=f.sorte.trim(), linie=f.linie.trim();
  if(!sorte||!linie){err.textContent='Sorte und Linie fehlen noch.';return}
  const pkL=f.typ==='batch'?pkList(sorte,linie,f.gen):[];
  const bnr=f.typ==='batch'?(pkL.length?Math.max(...pkL.map(bnrOf))+1:1):null;
  const phn=f.pheno.trim().replace(/\s+/g,'')||((f.typ==='batch'&&pkL.length)?'B'+bnr:'');
  let id=[kuerzel(sorte),'F'+f.gen,phn].filter(Boolean).join('-').replace(/[^A-Za-z0-9_.\-]/g,'');
  let base=id,n=2; while(runs.has(id)){id=base+'-'+n;n++}
  const order=Math.max(-1,...[...runs.values()].map(r=>r.order||0))+1;
  const pn=pid=>{const p=runs.get(pid);return p?[p.sorte,'F'+p.gen,p.pheno].filter(Boolean).join(' '):''};
  let gtk=f.genetik.trim(); if(!gtk&&f.mutter&&f.vater)gtk=pn(f.mutter)+' x '+pn(f.vater);
  const exS=sorten().get(sorte);
  const elt=exS?isElt(exS):(!f.mutter&&!f.vater&&!!f.fem&&!!seedPatch(f.fem).fem&&f.elt!==false);
  const doc={id,order,sorte,linie,gen:f.gen,typ:f.typ,bnr,status:'',pheno:f.pheno.trim(),mutter:f.mutter,vater:f.vater,muetter2:(f.muetter2||[]).filter(x=>x&&x!==f.mutter),vaeter2:(f.vaeter2||[]).filter(x=>x&&x!==f.vater),...((f.mutter||f.vater||!f.fem)?{}:seedPatch(f.fem)),genetik:gtk,prod:'',jahr:'',methode:'',wochen:null,aromen:'',farbe:'',notiz:'',ratings:{vital:null,zwitter:null,uniform:null,wuchs:null,bluete:null,harz:null,aroma:null,stretch:null},startGrow:'',endeBloom:'',entscheid:'',...(elt?{eltern:true}:{})};
  try{await db.doc('runs/'+id).set(doc);cur=sorte;if(elt)setEltOpen(true);try{localStorage.setItem('zb-sorte',cur)}catch(e){}
    runs.set(id,doc);runsVer++;view='sorten';such='';$('#q').value='';mode='view';sel=id;form=null;$('#layer').innerHTML='';render(true);flash(id+' ist eingetragen.'+(elt&&!exS?' Die Sorte liegt unter «Eltern».':'')+(doc.typ==='batch'?' Der Batch steht als «geplant» in Spalte F'+doc.gen+'. Zum Starten antippen und den Status setzen.':''))}
  catch(e){err.textContent='Speichern hat nicht geklappt ('+((e&&e.code)||'Fehler')+').'}
}

