/* ---------- Samenbank: welche Samen wo liegen und ob sie noch keimen ----------
   Jede Charge ist ein eigener Meta-Eintrag «_samen-…». So gewinnt beim Abgleich pro Charge der neuere Stand, nicht die ganze Liste.
   Felder: name, mutter, datum (Ernte), stk, ort, vater ('sicher'|'gemischt'|'unklar'|''), notiz, tests [{d,n,k}] */
let samen=new Map(), sbF=null, kF=null, sbDel=null;
const samTest=c=>(c.tests||[]).slice(-1)[0]||null;
const samRate=c=>{const t=samTest(c);return t&&t.n>0?Math.round(t.k/t.n*100):null};
const samStufe=q=>q==null?'':q>=80?'ok':q>=50?'warn':'bad';
/* Vater-Angabe der Charge, sonst die vom Eintrag mit derselben Mutter */
function samVater(c){if(c.vater)return c.vater;const V=c.mutter?[...new Set([...runs.values()].filter(r=>r.mutter===c.mutter&&r.vaterS).map(r=>r.vaterS))]:[];return V.length===1?V[0]:''}
function samWrite(c){samen.set(c.id,c);render(true);db.doc('runs/'+c.id).set(c).catch(()=>flash('Speichern hat nicht geklappt.'))}
const samZahl=v=>{const n=Number(String(v).trim());return String(v).trim()!==''&&Number.isInteger(n)&&n>=0?n:null};
const samErr=t=>{const e=document.getElementById('sb-err');if(e)e.textContent=t};
function samForm(){
  const f=sbF, P=[...runs.values()].filter(r=>r.typ==='batch'||sexOf(r)!=='m').sort((a,b)=>String(a.sorte).localeCompare(String(b.sorte))||(a.order||0)-(b.order||0)), orte=[...new Set([...samen.values()].map(c=>c.ort).filter(Boolean))];
  return `<div class="nf-form"><h4>${f.id?'Charge ändern':'Neue Charge'}</h4>
   <div class="fld"><label for="sb-name">Name</label><input id="sb-name" data-sb="name" maxlength="60" value="${esc(f.name)}" placeholder="z. B. ORT-F3"></div>
   <div class="two"><div class="fld"><label for="sb-stk">Anzahl Samen</label><input id="sb-stk" data-sb="stk" type="number" inputmode="numeric" min="0" step="1" value="${esc(f.stk)}"></div>
   <div class="fld"><label for="sb-datum">Ernte</label><input id="sb-datum" data-sb="datum" type="date" value="${esc(f.datum)}"></div></div>
   <div class="two"><div class="fld"><label for="sb-ort">Lagerort</label><input id="sb-ort" data-sb="ort" maxlength="60" list="dl-ort" value="${esc(f.ort)}" placeholder="z. B. Kühlschrank, Dose 1"><datalist id="dl-ort">${orte.map(o=>`<option value="${esc(o)}">`).join('')}</datalist></div>
   <div class="fld"><label for="sb-mutter">Mutter ♀ (optional)</label><select id="sb-mutter" data-sb="mutter"><option value="">–</option>${P.map(r=>`<option value="${esc(r.id)}"${r.id===f.mutter?' selected':''}>${esc(r.id)}</option>`).join('')}${f.mutter&&!runs.has(f.mutter)?`<option value="${esc(f.mutter)}" selected>${esc(f.mutter)}</option>`:''}</select></div></div>
   <div class="fld"><span class="lbl">Vater</span>${vaterKnoepfe('data-sbv',f.vater,'')}</div>${zwHinweis(f.mutter,f.vater,'data-sbv')}
   <div class="fld"><label for="sb-notiz">Notiz (optional)</label><input id="sb-notiz" data-sb="notiz" maxlength="200" value="${esc(f.notiz)}"></div>
   <div class="nf-err" id="sb-err" role="alert"></div>
   <div class="nf-b"><button type="button" class="btn primary" data-sbok="1">Speichern</button><button type="button" class="btn" data-sbno="1">Abbrechen</button></div></div>`;
}
function samCharge(c){
  const q=samRate(c), t=samTest(c), v=samVater(c), dis=canWrite?'':' disabled';
  if(sbF&&sbF.id===c.id)return samForm();
  return `<article class="sb-c"><div class="sb-h"><h3>${esc(c.name)}</h3><b>${c.stk} Samen</b></div>
   <div class="hint">${[c.datum?'Ernte '+fmtDat(c.datum):'Ernte offen',c.ort||'Lagerort offen',c.notiz].filter(Boolean).map(esc).join(' · ')}</div>
   <div class="nf-t">${q==null?'<span class="nf off">Keimtest fehlt</span>':`<span class="nf ${samStufe(q)}">${q} % ${q>=80?'keimen':q>=50?', bald auffrischen':', jetzt auffrischen'}</span>`.replace(' % ,',' %,')}${v?`<span class="nf ${VATER[v][0]}">${VATER[v][1]}</span>`:''}${c.mutter?(runs.has(c.mutter)?`<button type="button" class="chip" data-open="${esc(c.mutter)}">♀ ${esc(c.mutter)}</button>`:`<span class="chip">♀ ${esc(c.mutter)}</span>`):''}</div>
   ${t?`<div class="sb-bar" aria-hidden="true"><i class="${samStufe(q)}" style="width:${q}%"></i></div><div class="hint">${t.k} von ${t.n} gekeimt${t.d?' am '+fmtDat(t.d):''}${(c.tests||[]).length>1?' · davor '+(c.tests||[]).slice(0,-1).map(x=>Math.round(x.k/x.n*100)+' %').join(', '):''}</div>`:''}
   ${kF&&kF.id===c.id?`<div class="nf-form"><div class="two"><div class="fld"><label for="kt-n">Getestete Samen</label><input id="kt-n" data-kt="n" type="number" inputmode="numeric" min="1" step="1" value="${esc(kF.n)}"></div><div class="fld"><label for="kt-k">Davon gekeimt</label><input id="kt-k" data-kt="k" type="number" inputmode="numeric" min="0" step="1" value="${esc(kF.k)}"></div></div><div class="hint">Die getesteten Samen gehen vom Vorrat ab.</div><div class="nf-err" id="sb-err" role="alert"></div><div class="nf-b"><button type="button" class="btn primary" data-ktok="1">Speichern</button><button type="button" class="btn" data-sbno="1">Abbrechen</button></div></div>`
   :sbDel===c.id?`<div class="nf-form"><div class="hint">Charge «${esc(c.name)}» wirklich löschen? Das gilt beim Abgleich auch auf dem anderen Gerät.</div><div class="nf-b"><button type="button" class="btn danger" data-sbweg="${esc(c.id)}">Ja, löschen</button><button type="button" class="btn" data-sbno="1">Abbrechen</button></div></div>`
   :canWrite?`<div class="nf-b"><button type="button" class="btn" data-ktneu="${esc(c.id)}"${c.stk>0?dis:' disabled'}>Keimtest</button><button type="button" class="btn" data-sbedit="${esc(c.id)}">Ändern</button>${t?`<button type="button" class="btn" data-ktweg="${esc(c.id)}">Letzten Test zurücknehmen</button>`:''}<button type="button" class="btn" data-sbdel="${esc(c.id)}">Löschen</button></div>`:''}</article>`;
}
function samenHtml(){
  const L=[...samen.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),'de',{numeric:true})||String(b.datum||'').localeCompare(String(a.datum||''))), n=L.reduce((s,c)=>s+(c.stk||0),0);
  return `<div class="d-head"><div><h2 class="d-id" tabindex="-1" id="dhead" style="font-family:var(--f-head)">Samenbank</h2><div class="d-sub">${L.length?`${L.length} ${L.length===1?'Charge':'Chargen'} · ${n} Samen`:'Welche Samen wo liegen und ob sie noch keimen'}</div></div><button class="x" type="button" data-close aria-label="Schliessen">×</button></div>
  ${sbF&&!sbF.id?samForm():canWrite?'<button type="button" class="btn primary" data-sbneu="1"><svg class="i" aria-hidden="true"><use href="#i-plus"/></svg>Charge eintragen</button>':''}
  ${L.length?`<div class="sb-l">${L.map(samCharge).join('')}</div>`:sbF?'':'<div class="nb-empty" style="margin-top:16px">Noch keine Samen eingetragen. Der sicherste Tresor ist eine trockene Dose mit Etikett.</div>'}
  <div class="hint" style="margin-top:18px">Trocken, kühl, dunkel und luftdicht lagern, die Reserve an zwei Orten. Grün ab 80 % Keimrate, gelb ab 50 %, darunter rot. Bei 10 getesteten Samen ist das ein grober Wert.</div>`;
}
document.addEventListener('input',ev=>{const d=ev.target.dataset;if(d.sb&&sbF)sbF[d.sb]=ev.target.value;if(d.kt&&kF)kF[d.kt]=ev.target.value});
document.addEventListener('change',ev=>{if(ev.target.id==='sb-mutter'&&sbF){sbF.mutter=ev.target.value;renderLayer(true)}});
document.addEventListener('click',ev=>{
  const t=ev.target.closest&&ev.target.closest('button');if(!t)return;const d=t.dataset, foc=x=>{renderLayer(true);const e=document.getElementById(x);if(e)e.focus()};
  if(t.id==='btnSamen'){mode='samen';sel=null;form=null;confirmDel=false;sbF=kF=sbDel=null;$('#layer').innerHTML='';renderLayer(true);return}
  if(mode!=='samen')return;
  if(d.sbno){sbF=kF=sbDel=null;renderLayer(true);return}
  if(!db||!canWrite)return;
  if(d.sbneu){kF=sbDel=null;sbF={id:'',name:'',stk:'',datum:'',ort:'',mutter:'',vater:'',notiz:''};foc('sb-name');return}
  if(d.sbedit){const c=samen.get(d.sbedit);if(!c)return;kF=sbDel=null;sbF={id:c.id,name:c.name||'',stk:c.stk==null?'':c.stk,datum:c.datum||'',ort:c.ort||'',mutter:c.mutter||'',vater:c.vater||'',notiz:c.notiz||''};foc('sb-name');return}
  if(d.sbv!==undefined&&sbF){sbF.vater=sbF.vater===d.sbv?'':d.sbv;renderLayer(true);return}
  if(d.sbok&&sbF){
    const name=sbF.name.trim(),stk=samZahl(sbF.stk);
    if(!name){samErr('Der Name fehlt noch.');return}
    if(stk==null){samErr('Bitte die Anzahl Samen als ganze Zahl eintragen.');return}
    const alt=samen.get(sbF.id)||{id:'_samen-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),typ:'meta',sorte:'_',tests:[]};
    const c=Object.assign({},alt,{name,stk,datum:sbF.datum,ort:sbF.ort.trim(),mutter:sbF.mutter,vater:sbF.vater,notiz:sbF.notiz.trim()});
    sbF=null;samWrite(c);flash(name+' ist gespeichert.');return}
  if(d.ktneu){const c=samen.get(d.ktneu);if(!c)return;sbF=sbDel=null;kF={id:c.id,n:String(Math.min(10,c.stk)),k:''};foc('kt-k');return}
  if(d.ktok&&kF){
    const c=samen.get(kF.id),n=samZahl(kF.n),k=samZahl(kF.k);if(!c)return;
    if(!n||k==null){samErr('Bitte beide Zahlen eintragen.');return}
    if(k>n){samErr('Mehr gekeimt als getestet? Schön wär’s.');return}
    if(n>c.stk){samErr('So viele Samen sind nicht mehr da (Vorrat: '+c.stk+').');return}
    kF=null;samWrite(Object.assign({},c,{stk:c.stk-n,tests:(c.tests||[]).concat({d:isoToday(),n,k})}));flash('Keimtest gespeichert: '+Math.round(k/n*100)+' %.');return}
  if(d.ktweg){const c=samen.get(d.ktweg),x=c&&samTest(c);if(!x)return;samWrite(Object.assign({},c,{stk:c.stk+x.n,tests:c.tests.slice(0,-1)}));flash('Letzter Keimtest zurückgenommen, '+x.n+' Samen sind wieder im Vorrat.');return}
  if(d.sbdel){sbF=kF=null;sbDel=d.sbdel;renderLayer(true);return}
  if(d.sbweg){const id=d.sbweg;sbDel=null;samen.delete(id);renderLayer(true);db.doc('runs/'+id).delete().then(()=>flash('Charge gelöscht.')).catch(()=>flash('Löschen hat nicht geklappt.'))}
});
