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
  ['Zuckerguss','Schon ab Woche 5 bis 6 glitzert alles, Schere und Finger kleben sofort.']]]];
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

/* Duft-Fragen am getrockneten Produkt. Jede Frage: [Feld, Frage, [Worte zu 1 bis 5]]. Nur diese fünf zählen zur Duftnote. */
const DUFT=[
 ['d4','Wie stark?',['Nase im Glas, nichts','Schwach','Deutlich beim Öffnen','Kommt einem entgegen','Nachbar fragt nach']],
 ['d13','Wie klar?',['«Riecht halt grün»','Irgendwas ist da','Richtung erkennbar','Fast sicher benennbar','Sofort benennbar']],
 ['d5','Wie angenehm?',['Turnsack','Na ja','Ganz okay','Angenehm','Nase will nicht mehr raus']],
 ['d14','Trifft es das Zuchtziel?',['Gar nicht','Kaum','Teilweise','Fast','Volltreffer']],
 ['d9','Wie schmeckt es?',['Nie wieder','Geht so','Gut','Sehr gut','Bitte mehr davon']]];
/* Duft an der lebenden Pflanze: nur zum Vergleichen. */
const DUFT_PFL=['dPfl','Wie stark?',['Nichts','Nur ganz nah','Deutlich beim Reiben','Auch ohne Reiben','Das ganze Zelt riecht']];
/* Angaben ohne Einfluss auf die Note. d7 und d8 (alte Käse- und Frucht-Note) erscheinen nur, wenn es dort noch Noten gibt. */
const DUFT_MEHR=[['d11','Aussehen (Harz)','1 kahl und matt, 5 glitzert'],['d12','Haptik','5 = genau so, wie du sie willst'],['d6','Duft-Haltbarkeit','5 = Duft bleibt oder wird stärker'],['d10','Gesamteindruck','1 schlecht, 5 top'],
 ['d7','Käse-Note','frühere Note',1],['d8','Frucht- und Erdbeer-Note','frühere Note',1]];
const HAPTIK=[['kleberig','kleberig'],['sandig','sandig'],['hart','hart'],['weich','weich']];
const HAP_OPP={kleberig:'sandig',sandig:'kleberig',hart:'weich',weich:'hart'};
/* Düfte nach Gruppen. Der erste Eintrag mit * ist der allgemeine Duft der Gruppe. */
const AROMEN={
 'Frucht und Beeren':['*Frucht','Erdbeere','Himbeere','Heidelbeere','Kirsche','Mango','Papaya','Banane','Ananas','Melone','Apfel','Traube'],
 'Zitrus':['*Zitrus','Zitrone','Orange','Limette','Grapefruit'],
 'Süss und Dessert':['*Süss','Vanille','Karamell','Cookie-Teig','Honig','Schokolade'],
 'Käse und Milch':['Käse','Rahm','Joghurt','Butter'],
 'Würzig und Kräuter':['*Würzig','Pfeffer','Zimt','Nelke','Minze','Salbei'],
 'Erdig und Holz':['*Erdig','Waldboden','Tanne','Zeder','Nuss','Kaffee'],
 'Diesel und scharf':['Diesel','Gummi','Skunk','Knoblauch'],
 'Blumig':['*Blumig','Lavendel','Rose'],
 'Fehltöne':['Heu/Gras','Muffig','Chemisch']};
const AROMA_MAX=3, AROMEN_ALLE=Object.values(AROMEN).flat().map(a=>a.replace('*',''));
const GLAS_MAX=16;
function aromaDiff(p){const a=p.aromaFrisch||[],c=p.aromaCuring||[];return{neu:c.filter(x=>!a.includes(x)),weg:a.filter(x=>!c.includes(x))}}
function fmtDat(s){const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(s||'');return m?m[3]+'.'+m[2]+'.'+m[1]:(s||'')}

const DUFT_KEYS=DUFT.map(x=>x[0]), DUFT_ALLE=DUFT_KEYS.concat('dPfl',DUFT_MEHR.map(x=>x[0]));
const DUFT_ENT=[['behalten','Behalten'],['beobachten','Beobachten'],['raus','Raus']];
/* Duft-Daten: r.duft = {run, ld7, ld8, pflanzen:[{name, dPfl, d4..d14, aromaFrisch (an der Pflanze), aromaCuring (getrocknet), entscheid, kommentar}]}. Ältere Einzel-Karte wird als Pflanze 1 gelesen. */
function duftPlants(r){const d=r.duft||{};if(Array.isArray(d.pflanzen))return d.pflanzen;
  if(DUFT_ALLE.some(k=>typeof d[k]==='number')||d.entscheid||d.kommentar){const p={name:d.pflanze||'P1',entscheid:d.entscheid||'',kommentar:d.kommentar||''};DUFT_ALLE.forEach(k=>{if(typeof d[k]==='number')p[k]=d[k]});return [p]}
  return []}
function pVals(p){return DUFT_KEYS.map(k=>p[k]).filter(x=>typeof x==='number')}
function pAvg(p){const v=pVals(p);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
const n1=v=>v==null?'–':v.toFixed(1);
function duftVals(r){return duftPlants(r).reduce((a,p)=>a.concat(pVals(p)),[])}
function duftAvg(r){const v=duftVals(r);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
/* Stärke an der Pflanze. Ohne eigene Note gilt die frühere Note «Aroma» des Eintrags (ratings.aroma, bis zb-v92 ein Merkmal). */
function pflStk(r,p){const a=(r.ratings||{}).aroma;return p&&typeof p.dPfl==='number'?{v:p.dPfl}:typeof a==='number'?{v:a,alt:true}:null}
function duftNote(r){const d=duftAvg(r),a=(r.ratings||{}).aroma;return d!=null?d:typeof a==='number'?a:null}
/* Gesamt-Ø: die Pflanzen-Merkmale (ohne Stretch und ohne die frühere Aroma-Note) plus die Duftnote aus der Duftkarte als eine weitere Note. */
function mean(r){const da=duftAvg(r);const v=Object.entries(r.ratings||{}).filter(e=>e[0]!=='stretch'&&e[0]!=='aroma').map(e=>e[1]).filter(x=>typeof x==='number');if(da!=null)v.push(da);return v.length?v.reduce((a,b)=>a+b,0)/v.length:null}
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
