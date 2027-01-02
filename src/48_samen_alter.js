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
/* ---------- Keimtest: aus jeder Aussaat abgeleitet ----------
   Batch: gesaet, keimN (über der Erde bis Tag 7), keimT1 (Tag des ersten), keimTm (Tag, an dem die meisten da waren), keimOk (davon kräftig), keimZw (Zwillinge: Samen mit zwei Keimlingen).
   keimN zählt Samen, nicht Keimlinge: Zwillinge zählen bei der Keimrate einmal, bei «kräftig» beide. Tempo nach Bennis Erfahrung: die meisten an Tag 3, Spätzünder Tag 5 bis 6.
   Tage zählen ab Start Grow. Die Grenzen sind Faustwerte, keine Norm. Unter 10 Samen steuert das Ergebnis keine Erinnerung. */
const KEIM_TAG=7, KEIM_GUT=80, KEIM_MITTEL=50, KEIM_MIN=10;
const keimGes=r=>r.gesaet>0?+r.gesaet:Array.isArray(r.ablauf)&&r.ablauf[0]&&r.ablauf[0].n>0?+r.ablauf[0].n:null;
function keimVon(r){
  const g=keimGes(r), n=r.keimN;if(r.typ!=='batch'||!g||typeof n!=='number'||n<0||n>g)return null;
  const p=n/g, pct=Math.round(p*100), z=1.96, m=1+z*z/g, c=(p+z*z/(2*g))/m, h=z*Math.sqrt(p*(1-p)/g+z*z/(4*g*g))/m, t=plTs(r.startGrow), d=t==null?null:plIso(t+KEIM_TAG*DAYMS);
  return {r,g,n,pct,von:Math.round((c-h)*100),bis:Math.round((c+h)*100),d,frueh:!!d&&d>isoToday(),st:pct>=KEIM_GUT?'ok':pct>=KEIM_MITTEL?'warn':'bad'};
}
const keimPfl=r=>(r.keimN||0)+(r.keimZw||0); // Keimlinge samt Zwillingen
const keimRat=k=>k.st==='ok'?'Samen noch gut.':k.st==='warn'?'Bald neue machen.':'Jetzt neue machen.';
function keimFehler(r){
  const g=keimGes(r),n=r.keimN,z=x=>typeof x==='number';
  return z(n)&&g&&n>g?'Mehr gekommen als gesät. Waren Zwillinge dabei? Dann zählst du hier den Samen nur einmal und trägst sie bei «Zwillinge» ein.':z(r.keimZw)&&z(n)&&r.keimZw>n?'Mehr Zwillinge als gekommene Samen. Eine der beiden Zahlen stimmt nicht.':z(r.keimOk)&&z(n)&&r.keimOk>keimPfl(r)?'Mehr kräftige als gekommene Keimlinge. Fehlen noch Zwillinge?':z(r.keimT1)&&z(r.keimTm)&&r.keimTm<r.keimT1?'Die meisten können nicht vor dem ersten da sein. Bitte die Tage prüfen.':'';
}
function keimText(k){
  const r=k.r,z=x=>typeof x==='number',o=[k.pct+' % gekeimt'];
  if(z(r.keimTm))o.push(r.keimTm<=3?'zügig':r.keimTm===4?'etwas später als üblich':'langsam');
  if(z(r.keimTm)&&z(r.keimT1)&&k.n>1){const s=r.keimTm-r.keimT1;o.push(s<=1?'gleichmässig':s===2?'etwas verzettelt':'verzettelt')}
  if(z(r.keimOk)&&k.n)o.push(r.keimOk+' von '+keimPfl(r)+' kräftig');
  if(r.keimZw>0)o.push(r.keimZw===1?'1 Zwillingspaar':r.keimZw+' Zwillingspaare');
  return o.join(', ')+'.';
}
/* Lag es an den Samen oder am Drumherum? Andere Samen, die höchstens 7 Tage früher oder später gesät wurden, geben den Hinweis. */
function keimVgl(k){
  const t=plTs(k.r.startGrow);if(t==null)return '';
  const A=[...runs.values()].filter(x=>x.id!==k.r.id&&samKey(x)!==samKey(k.r)&&plTs(x.startGrow)!=null&&Math.abs(plTs(x.startGrow)-t)<=7*DAYMS).map(keimVon).filter(x=>x&&!x.frueh&&x.g>=KEIM_MIN).sort((a,b)=>b.pct-a.pct)[0];
  return !A?'Kein Vergleich aus dem gleichen Zeitraum. Es kann auch an Temperatur, Nässe oder Saattiefe liegen.':A.st==='ok'?A.r.id+' keimte zur gleichen Zeit gut ('+A.pct+' %). Es liegt also eher an den Samen.':'Auch '+A.r.id+' keimte zur gleichen Zeit schwach ('+A.pct+' %). Es liegt also eher an Temperatur, Nässe oder Saattiefe.';
}
function keimSec(r){
  if(r.typ!=='batch')return '';
  const dis=canWrite?'':' disabled', g=keimGes(r), t=plTs(r.startGrow), F=keimFehler(r), k=F?null:keimVon(r);
  const num=(f,l,v,min)=>`<div class="fld"><label for="f-${f}">${l}</label><input id="f-${f}" data-f="${f}" type="number" inputmode="numeric" min="${min}" step="1" value="${v==null?'':esc(v)}"${dis}></div>`;
  let res='';
  if(F)res=`<div class="nf-box bad" role="alert">${F}</div>`;
  else if(k){
    const schwach=k.n&&typeof r.keimOk==='number'&&r.keimOk/keimPfl(r)<.75;
    res=`<div class="nf-box ${k.frueh?'warn':k.st}"><b>${esc(keimText(k))}</b> ${k.frueh?'Vorläufig, gezählt wird bis '+fmtDat(k.d)+'.':k.g<KEIM_MIN?'Zu wenige Samen für ein Urteil.':keimRat(k)}</div>
      <div class="hint">Bei ${k.g} Samen liegt der wahre Wert etwa zwischen ${k.von} und ${k.bis} %.${k.g<KEIM_MIN?' Ab '+KEIM_MIN+' Samen wird es brauchbar.':''}${!k.frueh&&k.st!=='ok'?' '+esc(keimVgl(k)):''}${schwach?' Viele schwache Keimlinge: Kommt das bei diesen Samen wiederholt vor, kann Inzucht oder das Alter dahinterstecken.':''}</div>`;
  }
  return `<div class="sec" id="keim"><h4>Keimung</h4><div class="hint" style="margin-bottom:8px">Gekommen = Samen mit Keimling über der Erde, Zwillinge zählen dort einmal. Tage zählen ab Start Grow.${t==null?' Trag ihn unter «Übersicht» ein, dann fliesst das Ergebnis in «Alter der Samen» ein.':' Tag '+KEIM_TAG+' ist der '+fmtDat(plIso(t+KEIM_TAG*DAYMS))+'.'}</div>
    <div class="two">${num('gesaet','Gesät',g,1)}${num('keimN','Gekommen bis Tag '+KEIM_TAG,r.keimN,0)}</div>
    <div class="two">${num('keimT1','Erster kam an Tag',r.keimT1,1)}${num('keimTm','Die meisten da an Tag',r.keimTm,1)}</div>
    <div class="two">${num('keimZw','Zwillinge (Samen mit zwei)',r.keimZw,0)}${num('keimOk','Keimlinge kräftig',r.keimOk,0)}</div>${res}</div>`;
}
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
  /* Jüngster brauchbarer Keimtest. Ein später getippter Knopf geht vor. */
  const test=L.map(r=>keimFehler(r)?null:keimVon(r)).filter(k=>k&&k.d&&!k.frueh&&k.g>=KEIM_MIN).sort((a,b)=>b.d.localeCompare(a.d))[0]||null, gilt=!!test&&!(chk&&chk.d>=test.d);
  let ab=seit?samPlus(seit,SAM_JAHRE):null;const gutAm=gilt?(test.st==='ok'?test.d:null):chk&&chk.a==='gut'?chk.d:null;if(ab&&gutAm){const x=samPlus(gutAm,1);if(x>ab)ab=x}
  const nach=samNach(L);if(nach||chk&&chk.a==='leer')ab=null;
  const schwach=gilt&&test.st!=='ok'&&!nach&&!(chk&&chk.a==='leer');
  const h=isoToday(), alter=seit?Math.max(0,+h.slice(0,4)-+seit.slice(0,4)-(h.slice(5)<seit.slice(5)?1:0)):null;
  return {L,seit,ca,chk,ab,alter,nach,test,schwach,faellig:(schwach||!!ab&&ab<=h)&&!L.every(r=>r.entscheid==='beenden')};
}
function samenSec(r){
  if(r.ausBatch)return '';
  const g=samGruppe([...runs.values()].filter(x=>!x.ausBatch&&samKey(x)===samKey(r))), a=g.chk&&g.chk.a, jr=n=>n+(n===1?' Jahr':' Jahre');
  const kn=(k,l)=>`<button type="button" class="btn" data-samchk="${k}" aria-pressed="${a===k}"${canWrite?'':' disabled'}>${l}</button>`;
  return `<div class="sec"><h4>Alter der Samen</h4>${!g.seit?'<div class="hint">Unbekannt. Trag unten bei «Herkunft» die Herstellung ein (z. B. 2025 oder 07.2025), dann erinnert dich die App nach 5 Jahren.</div>'
   :`<div>${g.ca?'mindestens ':'rund '}<b>${jr(g.alter)}</b>${g.ca?' (gerechnet ab dem ersten Start Grow, genauer mit «Herstellung»)':''}</div>
   ${g.test?`<div class="hint" style="margin-top:6px">Letzter Keimtest: <b>${g.test.pct} %</b> (${g.test.n} von ${g.test.g}), ${esc(g.test.r.id)}, ${fmtDat(g.test.d)}</div>`:''}
   ${g.schwach?`<div class="nf-box ${g.test.st}">Nur ${g.test.pct} % gekeimt. ${keimRat(g.test)}</div>`:g.faellig?'<div class="nf-box warn">Zeit für einen Keimtest: Keimen sie noch gut, oder musst du neue machen?</div>':`<div class="hint">${g.nach?'Es gibt schon F'+g.nach+', darum keine Erinnerung mehr.':a==='leer'?'Keine Samen mehr da, keine Erinnerung.':'Nächste Erinnerung ab '+fmtDat(g.ab)+'.'}</div>`}
   ${g.nach?'':`<div class="nf-b">${kn('gut','Keimen noch gut')}${kn('neu','Neu gemacht')}${kn('leer','Keine mehr da')}</div>
   <div class="hint" style="margin-top:6px">«Keimen noch gut» fragt in 1 Jahr wieder, «Neu gemacht» in 5 Jahren. Trägst du bei einem Batch die Keimung ein, beantwortet das die Frage von selbst. Nochmal tippen nimmt es zurück.${g.L.length>1?' Gilt für alle '+g.L.length+' Einträge aus diesen Samen.':''}</div>`}`}</div>`;
}
document.addEventListener('click',ev=>{
  const t=ev.target.closest&&ev.target.closest('[data-samchk]'), r=t&&runs.get(sel);if(!r||!canWrite)return;
  const k=samKey(r), L=[...runs.values()].filter(x=>!x.ausBatch&&samKey(x)===k), alt=samGruppe(L).chk, weg=alt&&alt.a===t.dataset.samchk, v=weg?null:{a:t.dataset.samchk,d:isoToday()};
  L.forEach(x=>save(x.id,{samenChk:v}));flash(weg?'Zurückgenommen.':'Gemerkt.');
});
