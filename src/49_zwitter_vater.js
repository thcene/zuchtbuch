/* ---------- Zwitter-Protokoll und Vater-Angabe ----------
   zwLog [{p Pflanze, w Blütewoche, n wie viele, o wo, offen 'nein'|'ja'|'unsicher', u was war vorher}], vaterS am Eintrag. */
const VATER={sicher:['ok','Vater sicher','Nur dieses eine Männchen konnte bestäuben.'],gemischt:['warn','Vater gemischt','Mehrere bekannte Männchen. Gut für den Erhalt, nicht für eine gezielte Kreuzung.'],unklar:['bad','Vater unklar','Fremder Pollen oder ein Zwitter ist möglich. Nicht für den Linienerhalt nehmen.']};
const ZW_N=['1','2 bis 10','viele'], ZW_O=['unten','oben','überall'], ZW_U=['nichts bemerkt','Licht im Dunkeln','Hitze','Trockenheit','anderes'], ZW_OFF=[['nein','Nein'],['ja','Ja'],['unsicher','Unsicher']];
const zwListe=r=>Array.isArray(r.zwLog)?r.zwLog:[], zwOffen=r=>zwListe(r).some(z=>z.offen==='ja'||z.offen==='unsicher');
const vaterKnoepfe=(attr,v,dis)=>`<div class="radio">${['sicher','gemischt','unklar'].map(k=>`<button type="button" ${attr}="${k}" aria-pressed="${v===k}"${dis}>${k}</button>`).join('')}</div>`;
let zwF=null, zwDel=null;
/* Konnte offener Zwitter-Pollen an diese Mutter? Gleicher Eintrag, ihr Batch oder laut Planung zur gleichen Zeit im gleichen Schrank. */
function zwQuelle(mid){
  const M=runs.get(mid);if(!M)return null;const S=new Set([mid,M.ausBatch].filter(x=>runs.has(x))), Z=[...runs.values()].filter(zwOffen);
  if(!Z.length)return null;
  const eigen=Z.find(r=>S.has(r.id));if(eigen)return eigen;
  let G=[];try{G=plGrows()}catch(e){return null}
  const A=G.filter(g=>S.has(g.mom)||S.has(g.id)).flatMap(g=>g.P);
  return Z.find(r=>G.filter(g=>g.id===r.id).some(g=>g.P.some(q=>q.role!=='wuchs'&&q.role!=='anz'&&q.k&&A.some(p=>p.k===q.k&&p.a<q.b&&p.b>q.a))))||null;
}
function zwHinweis(mid,v,attr){
  if(!mid||v==='unklar')return '';const z=zwQuelle(mid);if(!z)return '';
  return `<div class="nf-box warn">Bei <b>${esc(z.id)}</b> ist im gleichen Umfeld eine Zwitterblüte offen oder unsicher notiert. Stammen die Samen aus diesem Grow, ist der Vater nicht sicher. ${canWrite?`<button type="button" class="btn" ${attr}="unklar">Auf «unklar» setzen</button>`:''}</div>`;
}
function vaterSec(r){
  if(!r.mutter&&!r.vater)return '';const v=r.vaterS||'', C=[...samen.values()].filter(c=>c.mutter&&c.mutter===r.mutter);
  return `<div class="sec"><h4>Wie sicher ist der Vater?</h4>${vaterKnoepfe('data-vs',v,canWrite?'':' disabled')}
   ${v?`<div class="nf-box ${VATER[v][0]}">${VATER[v][2]}</div>`:'<div class="hint" style="margin-top:6px">Nicht angegeben. Nochmal tippen setzt wieder auf «nicht angegeben».</div>'}
   ${v==='sicher'&&(r.vaeter2||[]).length?'<div class="hint">Du hast weitere Väter gewählt. Passt «gemischt» besser?</div>':''}${zwHinweis(r.mutter,v,'data-vs')}
   ${C.length?`<div class="hint" style="margin-top:8px">Samen dieser Mutter in der Samenbank: ${C.map(c=>`${esc(c.name)} (${c.stk})`).join(', ')}</div>`:''}</div>`;
}
function zwSec(r){
  const L=zwListe(r), wahl=(id,k,O,v)=>`<select id="${id}" data-zwf="${k}">${O.map(x=>`<option${x===v?' selected':''}>${x}</option>`).join('')}</select>`, f=zwF&&zwF.id===r.id?zwF:null, B=r.typ==='batch';
  return `<div class="sec"><h4>Zwitter-Protokoll</h4>
   ${L.length?L.map((z,i)=>`<div class="zw-r"><div><b>${esc(z.p||(B?'Pflanze ?':r.pheno||r.id))}</b> · Blütewoche ${esc(z.w)} <span class="nf ${z.offen==='nein'?'ok':z.offen==='ja'?'bad':'warn'}">${z.offen==='nein'?'nichts geöffnet':z.offen==='ja'?'geöffnet':'offen: unsicher'}</span><div class="hint">${esc(z.n)} ${z.n==='1'?'Blüte':'Blüten'}, ${esc(z.o)} · Vorher: ${esc(z.u)}</div></div>${canWrite?(zwDel===r.id+'|'+i?`<div class="nf-b"><button type="button" class="btn danger" data-zwweg="${i}">Löschen</button><button type="button" class="btn" data-zwno="1">Nein</button></div>`:`<button type="button" class="btn" data-zwdel="${i}" aria-label="Zwitter ${i+1} löschen">×</button>`):''}</div>`).join(''):'<div class="hint">Kein Zwitter notiert. So darf es bleiben.</div>'}
   ${!canWrite?'':f?`<div class="nf-form"><div class="two">${B?`<div class="fld"><label for="zw-p">Pflanze</label><input id="zw-p" data-zwf="p" maxlength="40" value="${esc(f.p)}" placeholder="z. B. Nr. 3"></div>`:''}<div class="fld"><label for="zw-w">Blütewoche</label><input id="zw-w" data-zwf="w" type="number" inputmode="numeric" min="1" max="30" step="1" value="${esc(f.w)}"></div></div>
     <div class="fld"><span class="lbl">Hat sich etwas geöffnet?</span><div class="radio">${ZW_OFF.map(([k,l])=>`<button type="button" data-zwo="${k}" aria-pressed="${f.offen===k}">${l}</button>`).join('')}</div></div>
     <div class="two"><div class="fld"><label for="zw-n">Wie viele Blüten</label>${wahl('zw-n','n',ZW_N,f.n)}</div><div class="fld"><label for="zw-o">Wo</label>${wahl('zw-o','o',ZW_O,f.o)}</div></div>
     <div class="fld"><label for="zw-u">Was war vorher</label>${wahl('zw-u','u',ZW_U,f.u)}</div>
     <div class="nf-err" id="zw-err" role="alert"></div><div class="nf-b"><button type="button" class="btn primary" data-zwok="1">Speichern</button><button type="button" class="btn" data-zwno="1">Abbrechen</button></div></div>`
   :'<button type="button" class="btn" data-zwneu="1" style="margin-top:10px">Zwitter notieren</button>'}</div>`;
}
const zwSet=ev=>{const k=ev.target.dataset.zwf;if(k&&zwF)zwF[k]=ev.target.value};
document.addEventListener('input',zwSet);document.addEventListener('change',zwSet);
document.addEventListener('click',ev=>{
  const t=ev.target.closest&&ev.target.closest('button');if(!t||!sel||!canWrite)return;const d=t.dataset, r=runs.get(sel);if(!r||mode!=='view')return;
  if(d.vs){save(sel,{vaterS:r.vaterS===d.vs?'':d.vs});return}
  if(d.zwneu){zwDel=null;zwF={id:sel,p:'',w:'',n:ZW_N[0],o:ZW_O[0],u:ZW_U[0],offen:''};renderLayer(true);const e=document.getElementById(r.typ==='batch'?'zw-p':'zw-w');if(e)e.focus();return}
  if(d.zwno){zwF=zwDel=null;renderLayer(true);return}
  if(d.zwo&&zwF){zwF.offen=d.zwo;renderLayer(true);return}
  if(d.zwdel){zwDel=sel+'|'+d.zwdel;renderLayer(true);return}
  if(d.zwweg){const i=+d.zwweg;zwDel=null;save(sel,{zwLog:zwListe(r).filter((_,k)=>k!==i)});return}
  if(d.zwok&&zwF&&zwF.id===sel){
    const er=x=>{const e=document.getElementById('zw-err');if(e)e.textContent=x}, w=samZahl(zwF.w), p=zwF.p.trim();
    if(r.typ==='batch'&&!p){er('Welche Pflanze war es?');return}
    if(!w||w>30){er('Bitte die Blütewoche eintragen (1 bis 30).');return}
    if(!zwF.offen){er('Hat sich etwas geöffnet? Bitte antippen.');return}
    const z={p,w,n:zwF.n,o:zwF.o,u:zwF.u,offen:zwF.offen};zwF=null;save(sel,{zwLog:zwListe(r).concat(z)});flash('Zwitter notiert.')}
});
