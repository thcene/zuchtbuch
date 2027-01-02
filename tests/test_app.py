"""Prüft das Zuchtbuch im simulierten Browser, nur mit Beispieldaten.
Start:  pip install playwright && playwright install chromium && python tests/test_app.py
Bilder der wichtigsten Ansichten liegen danach in tests/bilder/ (nicht im Repo)."""
import datetime, functools, http.server, json, pathlib, sys, threading, traceback
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
BILDER = ROOT / 'tests' / 'bilder'; BILDER.mkdir(exist_ok=True)
PW = 'beispiel-passwort'
NAME = 'Canna-bank_Zuchtbuch.html'
TAG = lambda n: (datetime.date.today() + datetime.timedelta(days=n)).isoformat()


class Still(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def eintrag(id, **k):
    d = dict(id=id, order=0, sorte='Testsorte', linie='L1', gen=2, typ='batch', bnr=1, status='', pheno='', mutter='', vater='', muetter2=[], vaeter2=[],
             genetik='', prod='', jahr='', methode='', wochen=9, aromen='', farbe='', notiz='', startGrow='', endeBloom='', entscheid='', _mod=1000,
             ratings=dict(vital=None, zwitter=None, uniform=None, wuchs=None, bluete=None, harz=None, aroma=None, stretch=None))
    d.update(k); return d


NOTEN = dict(vital=4, zwitter=2, uniform=3, wuchs=4, bluete=3, harz=5, aroma=4, stretch=3)
DATEN = [
    eintrag('TS-F1-Ph1', gen=1, typ='pflanze', pheno='Ph1', ratings=NOTEN),
    eintrag('TS-F1-Ph2', gen=1, typ='pflanze', pheno='Ph2', order=1),
    eintrag('TS-F2-B1', order=2, mutter='TS-F1-Ph1', vater='TS-F1-Ph2', startGrow=TAG(-70), imPlan=True, pflanzen=5, ratings=NOTEN),
    eintrag('TS-F2-B2', order=3, bnr=2, mutter='TS-F1-Ph1', vater='TS-F1-Ph2', startGrow=TAG(-70), imPlan=True, pflanzen=5),
    eintrag('TS-F2-B3', order=4, bnr=3, mutter='TS-F1-Ph1', vater='TS-F1-Ph2', startGrow=TAG(-300)),
    eintrag('TS-F2-Ph3', order=5, typ='pflanze', pheno='Ph3', bnr=None, mutter='TS-F1-Ph1', vater='TS-F1-Ph2', ausBatch='TS-F2-B1', zucht='aktiv', sex='f'),
    eintrag('AN-F1', order=6, sorte='Andere', linie='A', gen=1, startGrow=TAG(5), imPlan=True),
]


class App:
    """Ein frisches Gerät mit Passwort. fehler sammelt alle Skriptfehler der Seite."""
    def __init__(self, browser, url, handy=False, breite=None, daten=DATEN, seite=NAME):
        w = breite or (390 if handy else 1360)
        ua = dict(user_agent='Mozilla/5.0 (Linux; Android 14; SM-S921B) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36') if handy else {}
        self.ctx = browser.new_context(viewport=dict(width=w, height=844), service_workers='block', accept_downloads=True, **ua)
        self.ctx.add_init_script("try{localStorage.setItem('zb-setup-seen','1');localStorage.setItem('zb-help-seen','1');localStorage.setItem('zb-last-backup',String(Date.now()))}catch(e){};Object.defineProperty(navigator,'share',{value:undefined})")
        self.p = self.ctx.new_page(); self.fehler = []; self.dialoge = []
        self.p.on('pageerror', lambda e: self.fehler.append(str(e)))
        self.p.on('dialog', lambda d: (self.dialoge.append(d.message), d.accept()))
        self.p.goto(url + seite)
        self.p.fill('#zbp1', PW); self.p.fill('#zbp2', PW); self.p.click('#zblock [type=submit]')
        self.p.wait_for_selector('#zblock', state='detached')
        if daten: self.p.evaluate('t=>window.__zbLocal.loadText(t)', json.dumps(daten)); self.p.wait_for_selector('.hte')

    def daten(self): return {d['id']: d for d in json.loads(self.p.evaluate('window.__zbLocal.jsonText()'))}
    def karte(self, id, reiter=None):
        self.p.evaluate("id=>{const b=document.createElement('button');b.dataset.open=id;document.body.appendChild(b);b.click();b.remove()}", id)
        assert self.p.inner_text('#dhead') == id
        if reiter: self.p.click(f'.dtabs >> text={reiter}')
    def bild(self, n): self.p.wait_for_timeout(150); self.p.screenshot(path=str(BILDER / (n + '.png')))
    def zu_breit(self): return self.p.evaluate("[document.documentElement,...document.querySelectorAll('#layer .drawer')].some(e=>e.scrollWidth>e.clientWidth+1)")
    def ende(self):
        self.ctx.close(); assert not self.fehler, 'Skriptfehler: ' + ' | '.join(self.fehler)


# ---------- Prüfungen ----------
def t_oeffnen_und_passwort(b, u):
    a = App(b, u); a.karte('TS-F2-B1'); a.p.wait_for_timeout(300)
    roh = a.p.evaluate("localStorage.getItem('canna-bank-zuchtbuch-runs-v1')")
    assert roh.startswith('ZBE1:') and 'Testsorte' not in roh, 'Daten liegen offen im Speicher'
    a.p.reload(); a.p.fill('#zbpw', 'falsch-falsch'); a.p.click('#zblock [type=submit]'); a.p.wait_for_function("document.querySelector('#zberr').textContent!==''")
    a.p.fill('#zbpw', PW); a.p.click('#zblock [type=submit]'); a.p.wait_for_selector('.hte')
    assert 'TS-F2-B1' in a.daten(); a.ende()


def t_note_speichern(b, u):
    a = App(b, u); a.karte('TS-F2-B2', 'Bewertung'); a.p.click('[data-rate=vital][data-v="4"]')
    assert a.daten()['TS-F2-B2']['ratings']['vital'] == 4; a.ende()


def t_neuer_eintrag(b, u):
    a = App(b, u); a.p.click('#btnAdd'); a.p.fill('#a-sorte', 'Neue Sorte'); a.p.press('#a-sorte', 'Tab'); a.p.fill('#a-linie', 'N1'); a.p.fill('#a-pheno', 'Ph1'); a.p.click('[data-create]')
    a.p.wait_for_function("document.querySelector('#dhead')?.textContent.startsWith('NS')")
    assert any(d['sorte'] == 'Neue Sorte' for d in a.daten().values()); a.ende()


def t_planung(b, u):
    for handy in (False, True):
        a = App(b, u, handy); a.p.click('#zbnav [data-go=btnPlan]' if handy else '#btnPlan'); a.p.wait_for_selector('#plan .dk-box')
        assert 'Testsorte' in a.p.inner_text('#plan'); a.bild('planung_' + ('handy' if handy else 'pc')); a.ende()


def t_planung_quer(b, u):
    a = App(b, u, True, 848); p = a.p; p.set_viewport_size(dict(width=848, height=400))
    p.evaluate("document.querySelector('#btnPlan').click()"); p.wait_for_selector('#plan .dk-body')
    p.wait_for_timeout(200); a.bild('planung_quer'); k = p.evaluate("document.querySelector('.wrap>header.top').offsetHeight"); h = p.locator('#plan .dk-body').bounding_box()['height']
    assert p.locator('#plan .dk-head').bounding_box()['height'] <= 1 and h >= 330, (k, h)
    assert not a.zu_breit(); a.ende()


def t_zwitter(b, u):
    a = App(b, u, True); a.karte('TS-F2-B1', 'Bewertung'); p = a.p
    p.click('[data-zwneu]'); p.click('[data-zwok]'); assert 'Welche Pflanze' in p.inner_text('#zw-err')
    p.fill('#zw-p', '<b>Nr. 3</b>'); p.fill('#zw-w', '4'); p.click('[data-zwok]'); assert 'geöffnet' in p.inner_text('#zw-err')
    p.click('[data-zwo=nein]'); assert p.input_value('#zw-p') == '<b>Nr. 3</b>'
    p.select_option('#zw-u', 'Licht im Dunkeln'); a.bild('zwitter_formular'); p.click('[data-zwok]')
    z = a.daten()['TS-F2-B1']['zwLog']; assert len(z) == 1 and z[0]['w'] == 4 and z[0]['offen'] == 'nein' and z[0]['u'] == 'Licht im Dunkeln'
    assert '<b>Nr. 3</b>' in p.inner_text('.zw-r') and not a.zu_breit(); a.bild('zwitter')
    p.click('[data-zwdel="0"]'); p.click('[data-zwweg="0"]'); assert a.daten()['TS-F2-B1']['zwLog'] == []; a.ende()


def zw(offen): return [dict(p='Nr. 1', w=4, n='1', o='unten', u='Hitze', offen=offen)]


def t_vater(b, u):
    # Nichts geöffnet: kein Hinweis. Geöffnet: Hinweis auch für das Batch im gleichen Schrank.
    for offen, soll in (('nein', 0), ('ja', 1), ('unsicher', 1)):
        d = [dict(x) for x in DATEN] + [eintrag('TS-F3-B1', gen=3, mutter='TS-F2-Ph3', vater='TS-F1-Ph2', order=9)]
        next(x for x in d if x['id'] == 'TS-F2-B2')['zwLog'] = zw(offen)
        a = App(b, u, True, daten=d); a.karte('TS-F3-B1', 'Genetik'); p = a.p
        assert 'Nicht angegeben' in p.inner_text('.drawer'), 'alte Einträge dürfen nicht als sicher gelten'
        assert p.locator('.nf-box.warn').count() == soll, (offen, soll)
        if soll: p.click('.nf-box [data-vs=unklar]'); assert a.daten()['TS-F3-B1']['vaterS'] == 'unklar'; a.bild('vater')
        else: p.click('[data-vs=sicher]'); p.click('[data-vs=sicher]'); assert a.daten()['TS-F3-B1']['vaterS'] == ''
        a.ende()


def t_offene_punkte(b, u):
    d = [dict(x) for x in DATEN]; d[2]['zwLog'] = zw('ja'); d[3]['zwLog'] = zw('nein')
    d += [eintrag(f'TS-F2-B{i}', bnr=i, order=i, startGrow=TAG(-300)) for i in (4, 5)]
    for handy in (True, False):
        a = App(b, u, handy, daten=d); T = a.p.locator('.op .tm'); assert T.count() == 3 and 'offen oder unsicher' in T.first.inner_text()
        assert 'TS-F2-B3: Bewertung fehlt' in a.p.inner_text('.op'); a.p.click('[data-opall]'); assert T.count() == 5; a.bild('heute_' + ('handy' if handy else 'pc'))
        if handy: assert a.p.evaluate("document.querySelector('.op').getBoundingClientRect().top<document.querySelector('.shelf').getBoundingClientRect().top")
        a.p.click('.op .tm'); assert a.p.inner_text('#dhead') == 'TS-F2-B1' and a.p.locator('.zw-r').count() == 1; a.ende()
    a = App(b, u, daten=DATEN[:2]); assert a.p.locator('.op').count() == 0; a.ende()


def t_samen_alter(b, u):
    j = datetime.date.today().year
    d = [eintrag('AL-F2-B1', jahr=str(j - 5), mutter='x', vater='y'), eintrag('AL-F2-B2', bnr=2, order=1, mutter='x', vater='y'),
         eintrag('JU-F2', sorte='Jung', order=2, jahr=f'01.{j - 4}'), eintrag('ST-F2', sorte='Start', order=3, startGrow=TAG(-6 * 366), ratings=NOTEN),
         eintrag('EN-F2', sorte='Ende', order=4, jahr='2001', entscheid='beenden'), eintrag('UN-F2', sorte='Unbekannt', order=5, jahr='weiss nicht')]
    a = App(b, u, True, daten=d); p = a.p; T = p.inner_text('.op'); assert p.locator('.op .tm').count() == 2, T
    assert 'Testsorte F2: Samen 5 Jahre alt' in T and '2 Einträge' in T and 'Start F2: Samen mindestens' in T
    p.click('.op >> text=Testsorte F2'); assert 'Zeit für einen Keimtest' in p.inner_text('.drawer') and not a.zu_breit(); p.locator('[data-samchk=gut]').scroll_into_view_if_needed(); a.bild('samen_alter')
    p.click('[data-samchk=gut]'); D = a.daten(); assert D['AL-F2-B1']['samenChk']['a'] == D['AL-F2-B2']['samenChk']['a'] == 'gut' and str(j + 1) in p.inner_text('.drawer')
    p.click('[data-samchk=gut]'); assert 'Zeit für einen Keimtest' in p.inner_text('.drawer')
    p.click('[data-samchk=neu]'); assert str(j + 5) in p.inner_text('.drawer'); p.click('[data-samchk=leer]'); assert 'keine Erinnerung' in p.inner_text('.drawer')
    a.karte('UN-F2', 'Genetik'); assert 'Unbekannt. Trag' in p.inner_text('.drawer'); p.fill('#f-jahr', '03.2015'); p.press('#f-jahr', 'Tab'); p.wait_for_timeout(100)
    p.click('.drawer [data-close]'); assert 'Unbekannt F2' in p.inner_text('.op') and 'Testsorte' not in p.inner_text('.op'); a.ende()


def t_samen_abgeloest(b, u):
    """Alte Samen melden sich nicht mehr, sobald es die nächste Generation gibt."""
    alt = str(datetime.date.today().year - 7); neu = str(datetime.date.today().year - 2)
    def s(n, o, **f3): return [eintrag(n + '-F2', sorte=n, order=o, jahr='1Q ' + alt, mutter=n + '-a', vater=n + '-b'), eintrag(n + '-F3', sorte=n, order=o + 1, gen=3, **f3)]
    d = (s('Papaya', 0, jahr='4Q. ' + neu) + s('Geplant', 2) + s('Andere', 4, jahr=neu, linie='L2') + s('Kind', 6, jahr=neu, linie='L2', mutter='Kind-F2')
         + s('Leer', 8, jahr=neu, samenChk=dict(a='leer', d=TAG(-1))) + s('Beendet', 10, jahr=neu, entscheid='beenden') + s('Laeuft', 12, startGrow=TAG(-30)))
    a = App(b, u, True, daten=d); p = a.p
    if p.locator('.op [data-opall], .op .op-mehr').count(): p.locator('.op [data-opall], .op .op-mehr').first.click()
    alle = p.evaluate("[...document.querySelectorAll('.op .tm')].map(e=>e.textContent)"); T = ' '.join(alle)
    assert not any(x in T for x in ('Papaya', 'Kind', 'Laeuft')) and len(alle) >= 3, alle
    for n in ('Papaya', 'Kind', 'Laeuft'):
        a.karte(n + '-F2', 'Genetik'); K = p.inner_text('.drawer'); assert 'Es gibt schon F3' in K and '7 Jahre' in K, K
        assert p.locator('[data-samchk]').count() == 0; p.click('.drawer [data-close]')
    for n in ('Geplant', 'Andere', 'Leer', 'Beendet'):
        a.karte(n + '-F2', 'Genetik'); assert 'Zeit für einen Keimtest' in p.inner_text('.drawer'), n; p.click('.drawer [data-close]')
    a.karte('Papaya-F2', 'Genetik'); p.locator('.drawer >> text=Es gibt schon F3').scroll_into_view_if_needed(); a.bild('samen_abgeloest'); assert not a.zu_breit(); a.ende()


def t_vergleich(b, u):
    a = App(b, u, True, 360); a.karte('TS-F2-B1', 'Bewertung'); a.p.click('.drawer [data-vgl]')
    assert a.p.input_value('#vgl-a') == 'TS-F2-B1' and a.p.input_value('#vgl-b') == 'TS-F2-B2'
    a.p.select_option('#vgl-b', 'TS-F1-Ph1'); assert 'Vitalität' in a.p.inner_text('.vgl') and not a.zu_breit(); a.bild('vergleich')
    a.ende(); a = App(b, u, daten=DATEN[:1]); a.p.click('#btnSorten'); assert a.p.locator('.sk-b [data-vgl]').count() == 0; a.ende()


def t_sicherung(b, u):
    """Sicherung vom einen Gerät aufs andere: neue Felder kommen verschlüsselt mit, der neuere Stand gewinnt."""
    d = [dict(x) for x in DATEN]; d[2].update(zwLog=zw('nein'), vaterS='sicher', _mod=5000)
    a = App(b, u, daten=d); a.p.click('#btnSet')
    with a.p.expect_download() as dl: a.p.click('#btnExp')
    f = BILDER / 'sicherung.json'; dl.value.save_as(f); text = f.read_text(); assert 'Testsorte' not in text and 'zwLog' not in text
    z = App(b, u, True); z.p.evaluate("window.__zbLocal.loadText(window.__zbLocal.jsonText())")
    z.p.click('#zbnav [data-go=btnSet]'); z.p.set_input_files('#fileImp', str(f)); z.p.wait_for_timeout(1200)
    if z.p.locator('input[type=password]:visible').count():
        z.p.locator('input[type=password]:visible').first.fill(PW); z.p.keyboard.press('Enter')
    z.p.wait_for_function("window.__zbLocal.jsonText().includes('zwLog')", timeout=15000)
    n = z.daten(); assert n['TS-F2-B1']['vaterS'] == 'sicher' and n['TS-F2-B1']['zwLog'][0]['p'] == 'Nr. 1'; f.unlink(); a.ende(); z.ende()


def t_alle_seiten(b, u):
    for w, handy in ((360, True), (820, False), (1100, False), (1360, False), (1920, False)):
        a = App(b, u, handy, w)
        for k in ('btnHeute', 'btnSorten', 'btnPlan', 'btnGal', 'btnStamm', 'btnGlas', 'btnSet'):
            a.p.evaluate("k=>document.getElementById(k).click()", k); a.p.wait_for_timeout(60)
            assert not a.p.evaluate("document.documentElement.scrollWidth>innerWidth+1"), (w, k, 'zu breit')
        if handy: assert a.p.evaluate("document.querySelector('#zbnav').getBoundingClientRect().top<=document.querySelector('#setbox').getBoundingClientRect().bottom"), 'Spalt über der Leiste'
        a.p.evaluate("document.getElementById('btnHeute').click()"); a.bild(f'breite_{w}'); a.ende()


def t_samenbank_weg(b, u):
    """Chargen aus zb-v89 verschwinden beim Laden, alles andere bleibt."""
    a = App(b, u, daten=DATEN); a.p.evaluate("()=>{return window.claude.use('db').then(d=>d.doc('runs/_samen-1').set({id:'_samen-1',typ:'meta',sorte:'_',name:'X',stk:5}))}"); a.p.wait_for_timeout(400)
    a.p.reload(); a.p.fill('#zbpw', PW); a.p.click('#zblock [type=submit]'); a.p.wait_for_selector('.hte'); d = a.daten()
    assert '_samen-1' not in d and len([x for x in d if x[0] != '_']) == len(DATEN); assert 'Samenbank' not in a.p.inner_text('body'); a.ende()


def t_duengerplan(b, u):
    a = App(b, u); a.p.click('#btnDg'); f = a.p.frame_locator('#dgbox iframe'); f.locator('body').wait_for(); a.p.wait_for_timeout(500)
    assert 'Testsorte' in f.locator('body').inner_html(); a.ende()


DUFT = dict(run='1', pflanzen=[dict(name='P1', d4=5, d5=4, d9=3, d7=5, d11=2, aromaFrisch=['Erdbeere', 'Süss'], aromaCuring=['Käse', 'Erdbeere'], glas=3), dict(name='P2')])


def t_duftkarte(b, u):
    """Alte Noten bleiben, nur die 5 Fragen zählen, Pflanze und getrocknet stehen nebeneinander."""
    d = [dict(x) for x in DATEN]; d[2].update(duft=DUFT)
    a = App(b, u, True, 360, daten=d); p = a.p; a.karte('TS-F2-B1', 'Bewertung'); assert 'Aroma' not in p.inner_text('.drawer')
    p.click('.dtabs >> text=Duftkarte'); s = p.inner_text('.drawer'); assert 'Duftnote 4.0' in s and '4 von 5 · Erdbeere, Süss' in s and '5 von 5 · Käse, Erdbeere' in s, s
    assert not a.zu_breit(); a.bild('duft_sortenkarte'); p.click('.dk-li >> nth=0')
    assert 'ganzer Batch' in p.inner_text('.dv') and 'Wurde stärker. Neu: Käse. Weg: Süss.' in p.inner_text('.dv-s'); a.bild('duft_vergleich')
    P = lambda: a.daten()['TS-F2-B1']['duft']['pflanzen'][0]
    p.click('[data-drate=dPfl][data-v="2"]'); assert P()['dPfl'] == 2 and 'ganzer Batch' not in p.inner_text('.dv')
    p.click('[data-drate=d13][data-v="2"]'); assert P()['d13'] == 2 and 'Duftnote 3.5' in p.inner_text('.dk-sum') and P()['d7'] == 5
    p.fill('#dk-ziel', 'Käse'); p.press('#dk-ziel', 'Tab'); p.wait_for_timeout(200); z = a.daten(); assert z['TS-F2-B1']['duftZiel'] == z['TS-F2-B2']['duftZiel'] == 'Käse' and 'duftZiel' not in z['AN-F1']
    p.click('[data-dpick=C]'); p.type('#dk-such', 'zi'); assert 'Zimt' in p.inner_text('#dk-liste') and 'Mango' not in p.inner_text('#dk-liste'); a.bild('duft_suche')
    p.fill('#dk-such', 'Omas <b>Keller'); p.click('#dk-liste .btn'); assert P()['aromaCuring'] == ['Käse', 'Erdbeere', 'Omas <b>Keller']
    p.click('.ar-g >> nth=1 >> summary'); a.bild('duft_liste'); p.click('#dk-liste [data-dar="C:Orange"]'); assert len(P()['aromaCuring']) == 3
    p.click('[data-dar="C:Käse"] >> nth=0'); p.click('#dk-liste [data-dar="C:Orange"]'); assert P()['aromaCuring'] == ['Erdbeere', 'Omas <b>Keller', 'Orange'], P()
    p.click('[data-dtab="1"]'); p.click('[data-dpick=F]'); assert 'Omas <b>Keller' in p.inner_text('#dk-liste')
    assert not p.evaluate("(e=>e.scrollWidth>e.clientWidth+1)(document.querySelector('.dk-body'))")
    p.click('[data-dtab=sum]'); assert '3.5' in p.inner_text('.dk-rank') and 'P2' not in p.inner_text('.dk-rank'); a.bild('duft_summe'); a.ende()


def t_duft_bei_pflanze(b, u):
    """Auf der Karte eingeben, in der Duftkarte sehen, und umgekehrt."""
    a = App(b, u, True, 360); p = a.p; D = lambda i: a.daten()[i].get('duft', {}).get('pflanzen', [])
    a.karte('TS-F2-Ph3', 'Bewertung'); assert D('TS-F2-Ph3') == []
    p.click('#sd-pfl [data-drate=dPfl][data-v="4"]'); p.click('#sd-pfl [data-dpick=F]'); p.type('#dk-such', 'mang'); p.click('#dk-liste [data-dar="F:Mango"]')
    d = D('TS-F2-Ph3'); assert len(d) == 1 and d[0]['name'] == 'Ph3' and d[0]['dPfl'] == 4 and d[0]['aromaFrisch'] == ['Mango'], d
    assert not a.zu_breit(); p.locator('#sd-pfl').scroll_into_view_if_needed(); a.bild('duft_bei_pflanze')
    p.click('#sd-pfl [data-duft]'); assert '4 von 5' in p.inner_text('.dv') and 'Mango' in p.inner_text('.dv') and p.locator('#dk-such').count() == 0
    p.click('#duft [data-drate=dPfl][data-v="2"]'); p.click('#duft [data-dkclose].btn'); assert p.locator('#sd-pfl .dot.on').count() == 2
    a.karte('TS-F2-B1', 'Bewertung'); assert 'frühere Note 4' in p.inner_text('#sd-pfl'); p.click('#sd-pfl [data-sdadd]'); p.click('#sd-pfl [data-drate=dPfl][data-v="5"]')
    d = D('TS-F2-B1'); assert [x['name'] for x in d] == ['P1', 'P2'] and d[1]['dPfl'] == 5 and 'dPfl' not in d[0], d
    p.click('#sd-pfl [data-sdtab="0"]'); p.click('#sd-pfl [data-drate=dPfl][data-v="1"]'); assert D('TS-F2-B1')[0]['dPfl'] == 1; a.ende()


def t_keimung(b, u):
    """Fünf Zahlen ergeben Keimrate und Urteil, und das Ergebnis steuert die Erinnerung zum Samenalter."""
    j = datetime.date.today().year
    d = [eintrag('KE-F2-B1', jahr=str(j - 6), mutter='x', vater='y', startGrow=TAG(-20)), eintrag('VG-F2-B1', sorte='Vergleich', order=1, jahr=str(j - 1), startGrow=TAG(-18), gesaet=20, keimN=19),
         eintrag('SC-F2-B1', sorte='Schwach', order=2, jahr=str(j - 1), startGrow=TAG(-200), gesaet=24, keimN=10), eintrag('FR-F2-B1', sorte='Frisch', order=3, jahr=str(j - 1), startGrow=TAG(-3), gesaet=24, keimN=2),
         eintrag('KL-F2-B1', sorte='Klein', order=4, jahr=str(j - 1), startGrow=TAG(-60), gesaet=5, keimN=1), eintrag('AB-F2-B1', sorte='Ablauf', order=5, startGrow=TAG(-60), ablauf=[dict(ph='wuchs', lb=1, z='', n=12)])]
    a = App(b, u, True, 360, daten=d); p = a.p; O = lambda: p.inner_text('.op'); T = lambda: p.inner_text('#keim')
    p.click('.op [data-opall]'); assert 'Testsorte F2: Samen 6 Jahre' in O() and 'Schwach F2: Samen keimten nur zu 42 %' in O() and 'Jetzt neue machen' in O() and 'Frisch' not in O() and 'Klein' not in O(), O()
    a.karte('KE-F2-B1', 'Bewertung')
    for k, v in (('gesaet', 24), ('keimN', 18), ('keimT1', 3), ('keimTm', 4), ('keimZw', 2), ('keimOk', 19)):
        p.click('#f-' + k); p.wait_for_timeout(40); assert p.evaluate('document.activeElement.id') == 'f-' + k, k; p.keyboard.type(str(v))
    p.keyboard.press('Tab'); p.wait_for_timeout(120)
    assert '75 % gekeimt, etwas später als üblich, gleichmässig, 19 von 20 kräftig, 2 Zwillingspaare. Bald neue machen.' in T() and 'zwischen 55 und 88 %' in T() and 'VG-F2-B1 keimte zur gleichen Zeit gut (95 %)' in T(), T()
    assert not a.zu_breit(); p.locator('#keim').scroll_into_view_if_needed(); a.bild('keimung')
    p.click('.dtabs >> text=Genetik'); assert 'Nur 75 % gekeimt' in p.inner_text('.drawer'); p.click('[data-samchk=gut]'); assert 'Nur 75 %' not in p.inner_text('.drawer') and str(j + 1) in p.inner_text('.drawer'); p.click('[data-samchk=gut]')
    p.click('.dtabs >> text=Bewertung'); p.fill('#f-keimN', '22'); p.keyboard.press('Tab'); p.wait_for_timeout(120); assert 'Samen noch gut' in T()
    p.click('.dtabs >> text=Genetik'); assert 'Letzter Keimtest: 92 %' in p.inner_text('.drawer') and 'Zeit für' not in p.inner_text('.drawer')
    p.click('.dtabs >> text=Bewertung'); p.fill('#f-keimN', '30'); p.keyboard.press('Tab'); p.wait_for_timeout(120); assert 'Waren Zwillinge dabei' in T()
    for t1, tm, w in ((2, 3, 'zügig, gleichmässig'), (3, 5, 'langsam, etwas verzettelt'), (3, 6, 'langsam, verzettelt')):
        for k, v in (('keimN', 20), ('keimT1', t1), ('keimTm', tm)): p.fill('#f-' + k, str(v)); p.keyboard.press('Tab'); p.wait_for_timeout(60)
        assert w in T(), (w, T())
    a.karte('FR-F2-B1', 'Bewertung'); assert 'Vorläufig' in T(); a.karte('KL-F2-B1', 'Bewertung'); assert 'Zu wenige Samen' in T()
    a.karte('AB-F2-B1', 'Bewertung'); assert p.input_value('#f-gesaet') == '12' and 'Saattiefe' not in T(); a.ende()


def t_umbenennen(b, u):
    d = [dict(x) for x in DATEN]; d[2].update(genetik='Testsorte F1 Ph1 x Testsorte F1 Ph2', bilder=['TS-F2-B1-abcdefghij.webp'])
    a = App(b, u, True, 360, daten=d); p = a.p
    def neu(id, was, name, kurz=None):
        a.karte(id, 'Übersicht'); p.click(f'[data-ren={was}]'); p.fill('#ren-name', name)
        if kurz: p.fill('#ren-kurz', kurz)
        p.click('[data-ren=ok]'); p.wait_for_timeout(250)
    a.karte('TS-F2-B1', 'Übersicht'); p.locator('.ren-z').first.scroll_into_view_if_needed(); a.bild('namen')
    neu('TS-F2-B1', 'ich', 'Erster'); z = a.daten(); assert z['TS-F2-Ph3']['ausBatch'] == 'TS-F2-Erster' and 'TS-F2-B1' not in z and z['TS-F2-Erster']['bilder']
    neu('TS-F2-Erster', 'ich', 'B2'); assert 'gibt es schon' in p.inner_text('.drawer')
    neu('TS-F1-Ph1', 'ich', 'Ph5'); z = a.daten(); assert z['TS-F2-Erster']['mutter'] == 'TS-F1-Ph5' and z['TS-F2-Erster']['genetik'] == 'Testsorte F1 Ph5 x Testsorte F1 Ph2'
    neu('TS-F1-Ph5', 'linie', 'Linie Neu'); z = a.daten(); assert sum(x.get('linie') == 'Linie Neu' for x in z.values()) == 6 and z['AN-F1']['linie'] == 'A'
    neu('TS-F1-Ph5', 'sorte', 'andere'); assert 'gibt es schon' in p.inner_text('.drawer')
    neu('TS-F1-Ph5', 'sorte', 'Käse Prinz', 'AN'); assert 'andere Sorte' in p.inner_text('.drawer'); a.bild('sorte_umbenennen')
    neu('TS-F1-Ph5', 'sorte', 'Käse Prinz', 'kp'); z = a.daten(); assert p.inner_text('#dhead') == 'KP-F1-Ph5' and not a.zu_breit()
    e = z['KP-F2-Erster']; assert e['mutter'] == 'KP-F1-Ph5' and e['vater'] == 'KP-F1-Ph2' and e['genetik'] == 'Käse Prinz F1 Ph5 x Käse Prinz F1 Ph2' and 'TS-F2-B1' in e['altIds'] and e['sorteAlt'] == ['Testsorte'], e
    assert z['KP-F2-Ph3']['ausBatch'] == 'KP-F2-Erster' and len([x for x in z if x[0] != '_']) == len(DATEN) and not [x for x in z if x.startswith('TS-')]
    p.reload(); p.fill('#zbpw', PW); p.click('#zblock [type=submit]'); p.wait_for_selector('.hte'); assert 'KP-F2-Erster' in a.daten(); a.ende()


def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Still, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
    url = f'http://localhost:{srv.server_port}/'; nur = sys.argv[1:]; schlecht = 0
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        for n, f in [(n, f) for n, f in globals().items() if n.startswith('t_') and (not nur or n[2:] in nur)]:
            try: f(b, url); print('ok     ', n[2:], flush=True)
            except Exception: schlecht += 1; print('FEHLER ', n[2:]); traceback.print_exc(limit=3)
        b.close()
    print('Alles bestanden.' if not schlecht else f'{schlecht} Prüfungen fehlgeschlagen.'); sys.exit(1 if schlecht else 0)


if __name__ == '__main__': main()
