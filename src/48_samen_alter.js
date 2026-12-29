/* ---------- Alter der Samen: nach 5 Jahren erinnern, ob sie noch gut keimen ----------
   Alter aus «Herstellung» (jahr), sonst aus dem frühsten Start Grow (älter sind sie sicher).
   Einträge aus denselben Samen (gleiche Eltern bzw. gleicher Kauf) zählen als eine Gruppe.
   samenChk {a:'gut'|'neu'|'leer', d:Datum}: gut = in 1 Jahr wieder, neu = zählt ab dann neu, leer = nie mehr.
   Gibt es schon Samen der nächsten Generation (samNach), kommt keine Erinnerung mehr. */
const SAM_JAHRE=5;
function samDatum(s){
  s=String(s||'').trim();let m;const iso=(j,mo)=>+mo>=1&&+mo<=12?j+'-'+String(+mo).padStart(2,'0')+'-01':null;
  if(m=/\b((?:19|20)\d\d)[-\/.](\d{1,2})\b/.exec(s))return iso(m[1],m[2])||m[1]+'-01-01';
  if(m=/\b(\d{1,2})[-\/. ]+((?:19|20)\d\d)\b/.exec(s))return iso(m[2],m[1])||m[2]+'-01-01';
  if(m=/\b((?:19|20)\d\d)\b/.exec(s))return m[1]+'-01-01';
  if(m=/^(\d{1,2})[\/.](\d\d)$/.exec(s))return iso('20'+m[2],m[1]);
  return null;
}
const samPlus=(d,n)=>(+d.slice(0,4)+n)+d.slice(4);
const samKey=r=>JSON.stringify(r.mutter||r.vater?[r.sorte,r.gen,r.mutter,r.vater]:[r.sorte,r.gen,'',r.genetik||'',r.prod||'']);
function samGruppen(){
  const M=new Map();
  runs.forEach(r=>{if(r.ausBatch)return;const k=samKey(r);if(!M.has(k))M.set(k,[]);M.get(k).push(r)});
  return [...M.values()].map(samGruppe);
}
/* Jüngere Generation derselben Sorte: gleiche Linie oder direkte Kinder. Es zählt nur, was es wirklich gibt:
   geplante Batches ohne Herstellung, beendete Einträge und «Keine mehr da» lösen die alten Samen nicht ab. */
function samNach(L){
  const a=L[0], k=samKey(a), h=isoToday(), kind=x=>{const p=x&&runs.get(x);return !!p&&samKey(p)===k};
  const N=[...runs.values()].filter(r=>{
    if(r.sorte!==a.sorte||!(r.gen>a.gen)||r.entscheid==='beenden'||(r.samenChk&&r.samenChk.a==='leer'))return false;
    if(!(r.linie===a.linie||L.some(x=>x.linie===r.linie)||kind(r.mutter)||kind(r.vater)))return false;
    const d=samDatum(r.jahr);return d?d<=h:!(r.typ==='batch'&&statOf(r)==='geplant');
  });
  return N.length?Math.max(...N.map(r=>r.gen)):null;
}
function samGruppe(L){
  const J=L.map(r=>samDatum(r.jahr)).filter(Boolean).sort(), S=L.map(r=>r.startGrow).filter(x=>plTs(x)!=null).sort(), chk=L.map(r=>r.samenChk).filter(c=>c&&c.a&&c.d).sort((a,b)=>b.d.localeCompare(a.d))[0]||null;
  const seit=chk&&chk.a==='neu'?chk.d:J.length?J[J.length-1]:S[0]||null, ca=!(chk&&chk.a==='neu')&&!J.length;
  let ab=seit?samPlus(seit,SAM_JAHRE):null;if(ab&&chk&&chk.a==='gut'){const x=samPlus(chk.d,1);if(x>ab)ab=x}
  const nach=samNach(L);if(nach||chk&&chk.a==='leer')ab=null;
  const h=isoToday(), alter=seit?Math.max(0,+h.slice(0,4)-+seit.slice(0,4)-(h.slice(5)<seit.slice(5)?1:0)):null;
  return {L,seit,ca,chk,ab,alter,nach,faellig:!!ab&&ab<=h&&!L.every(r=>r.entscheid==='beenden')};
}
function samenSec(r){
  if(r.ausBatch)return '';
  const g=samGruppe([...runs.values()].filter(x=>!x.ausBatch&&samKey(x)===samKey(r))), a=g.chk&&g.chk.a, jr=n=>n+(n===1?' Jahr':' Jahre');
  const kn=(k,l)=>`<button type="button" class="btn" data-samchk="${k}" aria-pressed="${a===k}"${canWrite?'':' disabled'}>${l}</button>`;
  return `<div class="sec"><h4>Alter der Samen</h4>${!g.seit?'<div class="hint">Unbekannt. Trag unten bei «Herkunft» die Herstellung ein (z. B. 2025 oder 07.2025), dann erinnert dich die App nach 5 Jahren.</div>'
   :`<div>${g.ca?'mindestens ':'rund '}<b>${jr(g.alter)}</b>${g.ca?' (gerechnet ab dem ersten Start Grow, genauer mit «Herstellung»)':''}</div>
   ${g.faellig?'<div class="nf-box warn">Zeit für einen Keimtest: Keimen sie noch gut, oder musst du neue machen?</div>':`<div class="hint">${g.nach?'Es gibt schon F'+g.nach+', darum keine Erinnerung mehr.':a==='leer'?'Keine Samen mehr da, keine Erinnerung.':'Nächste Erinnerung ab '+fmtDat(g.ab)+'.'}</div>`}
   ${g.nach?'':`<div class="nf-b">${kn('gut','Keimen noch gut')}${kn('neu','Neu gemacht')}${kn('leer','Keine mehr da')}</div>
   <div class="hint" style="margin-top:6px">«Keimen noch gut» fragt in 1 Jahr wieder, «Neu gemacht» in 5 Jahren. Nochmal tippen nimmt es zurück.${g.L.length>1?' Gilt für alle '+g.L.length+' Einträge aus diesen Samen.':''}</div>`}`}</div>`;
}
document.addEventListener('click',ev=>{
  const t=ev.target.closest&&ev.target.closest('[data-samchk]'), r=t&&runs.get(sel);if(!r||!canWrite)return;
  const k=samKey(r), L=[...runs.values()].filter(x=>!x.ausBatch&&samKey(x)===k), alt=samGruppe(L).chk, weg=alt&&alt.a===t.dataset.samchk, v=weg?null:{a:t.dataset.samchk,d:isoToday()};
  L.forEach(x=>save(x.id,{samenChk:v}));flash(weg?'Zurückgenommen.':'Gemerkt.');
});
