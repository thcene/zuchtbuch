ZUCHTBUCH ALS APP (PC + ANDROID)

WAS IM PAKET IST
- Canna-bank_Zuchtbuch.html   (LEERE Version, ohne deine Sorten und Pflanzen)
- manifest.webmanifest, sw.js, Ordner icons   (machen daraus eine installierbare App)
Lege deine Canna-bank_Duengerplan.html in denselben Ordner, dann geht der Düngerplan auch offline.

SCHRITT 1: INS NETZ STELLEN (einmalig, nötig für die Installation aufs Handy)
Variante A, am einfachsten (ohne Konto): 
 1. Im Browser app.netlify.com/drop öffnen.
 2. Den ganzen Ordner (alle Dateien zusammen) ins Fenster ziehen.
 3. Du bekommst eine Adresse wie https://irgendwas.netlify.app.
Variante B: GitHub Pages (Konto nötig): neues Repository, alle Dateien hochladen, unter Settings > Pages aktivieren.
Hinweis: Die Seite ist dann öffentlich erreichbar, wer die Adresse kennt, sieht das leere Zuchtbuch. Deine Daten liegen nie dort, sie bleiben im Gerät.

SCHRITT 2: INSTALLIEREN
 PC (Chrome oder Edge): Adresse öffnen, in der Adressleiste auf das Installieren-Symbol klicken.
 Android (Chrome): Adresse öffnen, Menü (drei Punkte) > «App installieren» oder «Zum Startbildschirm».

SCHRITT 3: DATEN ABGLEICHEN (PC <-> HANDY)
 PC: In der App «Stick / Ordner wählen» und deinen Sync-Ordner (z. B. einen Ordner in OneDrive) wählen. Dann speichert der PC dort automatisch zuchtbuch-daten.json.
 Handy, Stand holen: «Sicherung laden», im Sync-Ordner die Datei zuchtbuch-daten.json wählen.
 Handy, Stand zurückgeben: «Sichern (Datei)», die Datei im OneDrive-Ordner speichern. Am PC dann «Sicherung laden».
 Faustregel: Immer nur auf EINEM Gerät eintragen, das andere zum Nachschauen. Sonst überschreibt der spätere Stand den anderen.

NEUE VERSION EINSPIELEN
 Dateien auf dieselbe Adresse hochladen (Netlify: Ordner nochmal ziehen). In sw.js die Zahl bei VERSION hochzählen (zb-v1 -> zb-v2). Die App holt sich die neue Version beim nächsten Start mit Internet.

ERSTER START MIT DER LEEREN VERSION
 Nach der Installation ist das Zuchtbuch leer. Deine Daten holst du einmal rein:
 1. Am PC: «Sicherung laden», die Datei zuchtbuch-daten.json oder eine «zuchtbuch-sicherung-...json» wählen.
 2. Danach «Stick / Ordner wählen» und deinen Sync-Ordner (z. B. in OneDrive) verbinden.
 Vorher bitte in deinem bisherigen Zuchtbuch einmal «Sichern (Datei)» drücken, damit du eine aktuelle Sicherung hast.
