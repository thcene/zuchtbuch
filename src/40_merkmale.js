const GENS=[1,2,3,4,5,6,7];
const GLABEL={1:'Eltern',2:'Töchter',3:'Enkel',4:'Urenkel',5:'Ur-Urenkel',6:'Dynastie',7:'Legende'};
const TRAITS=[
 ['vital','Vitalität','Wie kräftig und gesund ist der ganze Batch? Ausfälle zählen mit.','Beurteilen in der Veg (Woche 3 bis 5) und nochmal in der Blüte.',[
  ['Schwächlinge','Mehr als 1 von 3 Pflanzen kümmert oder fällt aus. Missbildungen wachsen sich nicht aus.'],
  ['Schwach','Etwa 1 von 4 kümmert. Wurzeln schwach, Wachstum startet spät.'],
  ['Normal','Ein paar Nachzügler (ca. 1 von 6), der Rest wächst normal.'],
  ['Kräftig','Fast alle kräftig, höchstens 1 bis 2 Nachzügler.'],
  ['Top','Alle kräftig und gleichmässig, gute Wurzeln, kein Ausfall.']]],
 ['zwitter','Zwitter-Freiheit','Wie viele Pflanzen bilden Bananen oder Pollensäcke?','Zählen, wenn alle Pflanzen sicher ausgeprägt sind (spätestens Blüte-Woche 5). Spätzwitter kurz vor der Ernte zählen mit. Anteil an allen Pflanzen in Blüte.',[
  ['Zwitter-Plage','Über 40 % (mehr als 4 von 10).'],
  ['Viele','25 bis 40 % (ca. 1 von 3).'],
  ['Einige','10 bis 25 % (ca. 1 von 5).'],
  ['Selten','Unter 10 % (z. B. 1 von 12 oder weniger).'],
  ['Sauber','Kein einziger Zwitter, auch keine einzelne Banane.']]],
 ['uniform','Uniformität','Wie ähnlich sehen die Pflanzen im Batch aus?','Alle Pflanzen nebeneinander vergleichen (Höhe, Blütezeit, Duft, Blütenform) und die erkennbaren Phänos zählen.',[
  ['Chaos','6 oder mehr Phänos, fast jede Pflanze anders.'],
  ['Sehr bunt','4 bis 5 Phänos.'],
  ['Gemischt','3 Phänos.'],
  ['Ziemlich einheitlich','2 Phänos, sonst gleich.'],
  ['Wie geklont','Alle fast identisch, nur 1 Phänotyp.']]],
 ['wuchs','Wuchs','Wie buschig wächst sie und wie schnell erholt sie sich nach dem Schnitt?','Beurteilen in der Veg: Seitentriebe, Verzweigung und Erholung nach Topping oder FIM.',[
  ['Zickig','Kaum Seitentriebe, nach dem Topping steht sie wochenlang still.'],
  ['Zäh','Wenig Seitentriebe, Erholung dauert über 2 Wochen.'],
  ['Normal','Normale Verzweigung, Erholung in ca. 1 bis 2 Wochen.'],
  ['Buschig','Viele Seitentriebe, Erholung in ca. 1 Woche.'],
  ['Wuchsmonster','Sehr buschig, treibt nach dem Topping innert weniger Tage kräftig neu aus.']]],
 ['bluete','Blüte / Blatt','Wie viel Blüte bleibt nach dem Trimmen, wie viel ist Blatt?','Beurteilen bei Ernte und Trimmen. Nur Blüte gegen Blatt zählen. Wie fest die Buds sind, kommt unter Bud-Dichte.',[
  ['Nur Blatt','Fast nur Blatt, wenig Blüte.'],
  ['Viel Blatt','Viel Zuckerblatt, langes Trimmen.'],
  ['Okay','Etwa halb Blüte, halb Blatt, normaler Trimmaufwand.'],
  ['Gut','Wenig Blatt, schnell getrimmt.'],
  ['Top','Fast nur Blüte, kaum Blatt, Trimmen dauert Minuten.']]],
 ['dichte','Bud-Dichte','Wie fest oder fluffy ist die Blüte?','Beurteilen am Ende der Blüte und getrocknet. Test: Blüte vorsichtig zwischen Daumen und Zeigefinger drücken, gibt sie nach? Dichter ist nicht automatisch besser: sehr feste Buds brauchen mehr Luft, sonst droht Schimmel im Kern.',[
  ['Fluffy','Sehr luftig, gibt sofort nach, Kelche stehen einzeln ab, oft Foxtails.'],
  ['Locker','Weich und luftig, lässt sich leicht zusammendrücken, viel Luft im Bud.'],
  ['Mittel','Fester Kern, aussen noch etwas Luft, gibt beim Drücken leicht nach.'],
  ['Dicht','Fest und kompakt, gibt kaum nach, wenig Luft im Bud.'],
  ['Steinhart','Hart wie ein Golfball, gibt nicht nach, auch getrocknet «rockhard». Schimmelgefahr im Kern: viel Luft, früh entlauben.']]],
 ['harz','Harz','Wie stark sind die Blüten mit Trichomen bedeckt?','Beurteilen in Blüte-Woche 6 und kurz vor der Ernte, mit Auge oder Lupe. Test: Blüte berühren, klebt sie?',[
  ['Kahl','Kaum Trichome sichtbar, Blüten fühlen sich trocken an.'],
  ['Wenig','Nur dünn auf den Blüten, Blätter ohne Harz.'],
  ['Mittel','Blüten gut bedeckt, Zuckerblätter nur wenig.'],
  ['Harzig','Blüten und Zuckerblätter deutlich bedeckt, klebt an den Fingern.'],
  ['Zuckerguss','Schon ab Woche 5 bis 6 glitzert alles, Schere und Finger kleben sofort.']]],
 ['aroma','Aroma','Wie früh und wie stark duftet sie, und kann man den Duft benennen?','Beurteilen in Blüte-Woche 5 bis 6 (Blüte leicht reiben) und nach dem Trocknen. Erst die Stärke, dann ob man den Duft benennen kann.',[
  ['Kaum Duft','Fast geruchlos oder heuig-muffig.'],
  ['Schwach','Nur beim Reiben, undeutlich.'],
  ['Deutlich','Klarer Duft, aber unspezifisch oder erst spät (ab Woche 7).'],
  ['Intensiv','Intensiv und benennbar (z. B. Käse, Frucht), ab Woche 5 bis 6.'],
  ['Raumfüller','Schon früh sehr stark, klar zuordenbar und angenehm. Der Raum riecht danach.']]]];
const STRETCH_T=['stretch','Stretch nach Umstellung','Wie viel wächst sie nach dem Umstellen auf 12/12 in die Höhe? Zählt nicht im Ø.','Höhe am Tag des Umstellens messen und nach 3 Wochen Blüte nochmal. Mehrwuchs in % = (neu minus alt) geteilt durch alt mal 100.',[
  ['Extrem','+200 % oder mehr (50 cm wird 150 cm oder mehr).'],
  ['Viel','ca. +150 % (50 cm wird 125 cm).'],
  ['Normal','ca. +125 % (50 cm wird 112 cm).'],
  ['Mässig','ca. +100 % (50 cm wird 100 cm).'],
  ['Kaum','Bis ca. +75 % (50 cm wird 88 cm).']]];
const openKeys=new Set();
const ENT=[['weiter','weiterzüchten'],['beobachten','beobachten'],['beenden','Linie beenden']];
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db=null, canWrite=false, loaded=false, runs=new Map(), cur=null, sel=null, mode='', confirmDel=false, form=null;
try{cur=localStorage.getItem('zb-sorte')}catch(e){}

const DUFT=[
 {g:'Endprodukt: Aussehen und Haptik',w:'Getrocknete, gecurte Blüte anschauen und zwischen den Fingern prüfen.',items:[
  ['d11','Aussehen (Harz)','1 kahl und matt, 5 voller Harz, glitzert',0],
  ['d12','Haptik','5 = genau so, wie du sie willst (kleberig, nicht bröselig)',0,1]]},
 {g:'Duft nach dem Curing (4 Wochen)',w:'Erst nach 4 Wochen Reifung beurteilen, da zeigt sich der echte Duft.',items:[
  ['d4','Duftstärke','1 kaum, 5 Raumfüller'],
  ['d5','Duftqualität','1 muffig oder flach, 5 klar und angenehm'],
  ['d6','Duft-Haltbarkeit','5 = Duft bleibt oder wird stärker']]},
 {g:'Zielrichtung',w:'Die zwei Bezeichnungen darfst du pro Projekt ändern.',items:[
  ['d7','Käse-Note','1 fehlt, 5 voll da',1],
  ['d8','Frucht- und Erdbeer-Note','1 fehlt, 5 voll da',1]]},
 {g:'Konsum',w:'Wenn geraucht oder verdampft wurde.',items:[
  ['d9','Geschmack','1 schlecht, 5 top'],
  ['d10','Gesamteindruck','1 schlecht, 5 top']]}];
const HAPTIK=[['kleberig','kleberig'],['sandig','sandig'],['hart','hart'],['weich','weich']];
const HAP_OPP={kleberig:'sandig',sandig:'kleberig',hart:'weich',weich:'hart'};
const AROMEN=['Käse','Erdbeere','Frucht','Süss','Zitrus','Erdig','Würzig','Blumig','Diesel','Heu/Gras','Muffig','Chemisch'];
const GLAS_MAX=16;
function aromaDiff(p){const a=p.aromaFrisch||[],c=p.aromaCuring||[];return{neu:c.filter(x=>!a.includes(x)),weg:a.filter(x=>!c.includes(x))}}
function fmtDat(s){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?m[3]+'.'+m[2]+'.'+m[1]:(s||'')}

const DUFT_KEYS=DUFT.reduce((a,g)=>a.concat(g.items.map(i=>i[0])),[]);
const DUFT_NR={};DUFT_KEYS.forEach((k,i)=>DUFT_NR[k]=i+1);
const DUFT_MAX=DUFT_KEYS.length*5;
const DUFT_ENT=[['behalten','Behalten'],['beobachten','Beobachten'],['raus','Raus']];
/* Duft-Daten: r.duft = {run, ld7, ld8, pflanzen:[{name, d1..d10, entscheid, kommentar}]}. Ältere Einzel-Karte wird als Pflanze 1 gelesen. */
function duftPlants(r){const d=r.duft||{};if(Array.isArray(d.pflanzen))return d.pflanzen;
  if(DUFT_KEYS.some(k=>typeof d[k]==='number')||d.entscheid||d.kommentar){const p={name:d.pflanze||'P1',entscheid:d.entscheid||'',kommentar:d.kommentar||''};DUFT_KEYS.forEach(k=>{if(typeof d[k]==='number')p[k]=d[k]});return [p]}
  return []}
function pVals(p){return DUFT_KEYS.map(k=>p[k]).filter(x=>typeof x==='number')}
function pSum(p){return pVals(p).reduce((a,b)=>a+b,0)}
function duftVals(r){return duftPlants(r).reduce((a,p)=>a.concat(pVals(p)),[])}
function duftBest(r){const l=duftPlants(r).map(pSum);return l.length?Math.max(...l):0}
function duftAvg(r){const v=duftVals(r);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
/* Gesamt-Ø: die 8 Pflanzen-Merkmale (ohne Stretch) plus der Duft-Ø des Endprodukts aus der Duftkarte als neunte Note. */
function mean(r){const da=duftAvg(r);const v=Object.entries(r.ratings||{}).filter(e=>e[0]!=='stretch').map(e=>e[1]).filter(x=>typeof x==='number');if(da!=null)v.push(da);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
/* Elternpflanzen: Sorten, die nur als Eltern dienen (z. B. gekaufte Fem-Samen), bekommen keinen eigenen Tab.
   Sie bleiben normale Einträge: Eltern-Auswahl, Stammbaum und Inzucht rechnen weiter mit ihnen. */
function isElt(list){return !!(list&&list.some(r=>r.eltern))}
let eltOpen=false;try{eltOpen=localStorage.getItem('zb-elt')==='1'}catch(e){}
function setEltOpen(v){eltOpen=v;try{localStorage.setItem('zb-elt',v?'1':'0')}catch(e){}}
function shideAct(n){
  if(!db||!canWrite)return;
  const l=sorten().get(n)||[]; if(!l.length)return;
  const v=!isElt(l);
  l.forEach(r=>save(r.id,{eltern:v}));
  if(v){const nx=[...sorten().entries()].find(([k,ll])=>k!==n&&!isElt(ll));if(nx){cur=nx[0];try{localStorage.setItem('zb-sorte',cur)}catch(e){}}else setEltOpen(true)}
  renderTabs();renderMain();
  try{window.scrollTo({top:0,behavior:'smooth'})}catch(e){window.scrollTo(0,0)}
  flash(v?'«'+n+'» liegt jetzt unter «Eltern» (Tab-Leiste ganz rechts). Stammbaum und Inzucht rechnen weiter mit.':'«'+n+'» ist wieder eine normale Sorte mit eigenem Tab.');
}
function sorten(){const m=new Map();[...runs.values()].sort((a,b)=>(a.order||0)-(b.order||0)).forEach(r=>{if(!m.has(r.sorte))m.set(r.sorte,[]);m.get(r.sorte).push(r)});return m}
const role=r=>role0(r)+(r.fem?' · Fem':'')+(r.zucht==='aktiv'?' · Zucht':'');
function role0(r){
  if(r.typ==='batch')return 'Batch · '+(GLABEL[r.gen]||'');
  const all=[...runs.values()];
  const m=all.some(x=>x.mutter===r.id), v=all.some(x=>x.vater===r.id);
  return m&&v?'♀♂ Elter':m?'♀ Mutter':v?'♂ Vater':'Pflanze';
}
