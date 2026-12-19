# Planer – Stand (Schnellstart für Claude)

Zuletzt aktualisiert: 19.12.2026 · Version **zb-v71**

## Ablauf bei «Zuchtbuch aktualisieren»
1. Repo `thcene/zuchtbuch` klonen (`--depth 1`), Branch anlegen.
2. Änderungen in `Canna-bank_Zuchtbuch.html` (alles in einer Datei: CSS, HTML, JS).
3. Version hochzählen: `APP_VERSION` in der HTML **und** `VERSION` in `sw.js` (müssen gleich sein).
4. Testen: Seite in Chrome/Playwright öffnen → «Erst ein Beispiel ansehen» → «📋 Planung». Handy mit iPhone-User-Agent (setzt Klasse `zbphone`).
5. PR auf `main`, mergen, Workflow `.github/workflows/windows.yml` baut die neue `Zuchtbuch.exe`.
6. Diese Datei nachführen.

## Planung – wo was im Code steht
- `renderPlan()` baut die ganze Planungsansicht.
- Zustände: `plOpen`, `plTab` ('next' | 'year', nur Handy), `plFull` (Vollbild PC), `plList` (Handy Liste/Raster), `plSorte`, `plHi`, `plSel`, `plGrowSel`.
- Agenda «Was als Nächstes kommt»: Ereignisse `E` (mit Grow-`id`), Karten `.ag-c`, gruppiert Diese Woche / Nächste Woche / Monat. Karte → `data-plgrow` (Grow planen).
- Engpässe + Meldungen: `engH`; Agenda: `agS`.
- Klick-Handler: `data-planopen`, `data-pltab`, `data-plfull`, `data-pllist`, `data-plgrow`, `data-plsel`.

## Verlauf
- **zb-v71** (PR #26): «Als Nächstes» als Karten über volle Breite; Handy öffnet Planung mit «Als Nächstes», Jahresplan per Knopf «📅 Jahresplan». Fix: offenes `<b>` bei «nicht in der Planung».
- **zb-v70** (PR #25): Handy-Liste pro Schrank, Heute-Linie rot, Anzahl im Balken, grössere Schrift am PC.

## Offen / Ideen
- –
