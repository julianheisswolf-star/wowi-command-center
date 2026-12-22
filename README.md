# WOWI Command Center

Einseitiges Vertriebs-Cockpit für Julian Heißwolf (wowi energy solutions gmbh, PLZ 34–36, 60–65, 90–92, 95–99).
Alles auf einem Monitor, ohne Scrollen: Uhr, Kalender, Aufgaben, Posteingang, Sales Circle mit den Top 20,
Einwandbehandlung und Gehalt & Provision mit Netto-Auszahlung.

Auf dem Handy (bis 760 px Breite oder 500 px Höhe) zeigt dieselbe Seite eine App-Ansicht mit Tab-Leiste:
Heute, Top 20, Einwände (mit Stichwortsuche), Gehalt, Mails.

## Schnellstart

```bash
npm install
npm run dev      # lokale Entwicklung
npm test         # Lohnsteuer, Provision, Ranking
npm run build    # dist/index.html: eine einzige Datei, läuft als claude.ai-Artifact oder auf jedem Webspace
```

## Aufbau

| Pfad | Inhalt |
|---|---|
| `src/lib/lohnsteuer.ts` | Lohnsteuer, Soli, Kirchensteuer nach BMF-Programmablaufplan 2026, Sozialabgaben. Gegen die amtliche Prüftabelle getestet. |
| `src/lib/gehalt.ts` | Fixgehalt mit Probezeit, Provisionsstufen 6/7/8 %, Einmalauszahlung im Folgemonat, Monatsabrechnung. |
| `src/lib/ranking.ts` | Bewertung und Top 20 (Größe, Beschaffungsweg, aktuelles Signal). |
| `src/lib/abgleich.ts` | Abgleich Handy/PC: je Datensatz gewinnt die jüngste Änderung, Gelöschtes bleibt gelöscht. |
| `src/kalender.ts`, `src/lib/termine.ts` | Google Kalender über den claude.ai-Connector, nur lesend (`list_events`). |
| `src/wolke.ts` | Anbindung an den privaten Speicher des Artifacts (`data/users/<id>`), mit Wiederholung bei Fehlern. |
| `src/data/markt.json` | Stammliste der Wohnungsunternehmen. Wird im Build als `<script id="markt-data">` eingebettet. |
| `src/data/einwaende.json` | 26 Einwände aus der Wissensbasis v0.1 (Entwurf, nicht freigegeben). |
| `src/main.ts` | UI-Schicht (aus dem Prototyp übernommen, noch untypisiert). |
| `scripts/markt-einsetzen.mjs` | Tauscht die Marktdaten in einem fertigen HTML aus, ohne neu zu bauen. |

## Annahmen, die fachlich bestätigt werden müssen

- Provision für die gesamte Vertragslaufzeit wird im Folgemonat des Abschlusses komplett ausgezahlt
  (Aussage Julian; Anlage 1 sagt „aufgeteilt auf die Vertragslaufzeit“).
- Beim Überschreiten von 1.000.001 € bzw. 1.500.001 € Jahres-VoC wird der höhere Satz auf den gesamten
  Jahres-VoC im Folgemonat nachgezahlt.
- Provision wird als sonstiger Bezug versteuert (Jahreslohnsteuer-Methode, anteilige Beitragsbemessungsgrenze).
- 2027: Sozialversicherungswerte final, Einkommensteuertarif 2027 noch nicht final, daher Tarif 2026.
- Aufgaben, Verträge und Einstellungen liegen im `localStorage` und, im Artifact, im privaten Speicher des Nutzers.
  Außerhalb von claude.ai gibt es keinen Abgleich zwischen Geräten.
- Das Artifact muss `db`, `user`, `ui` und `mcp` (Google Calendar: `list_events`) deklarieren. Die App braucht eine Internetverbindung.

## Tägliches Update

Eine geplante Aufgabe (täglich 6:23 Uhr Berlin) recherchiert Signale, aktualisiert `markt.json` und setzt die Daten
mit `scripts/markt-einsetzen.mjs` in das veröffentlichte Artifact ein. Anleitung: `docs/top20-job.md`.

## Noch Demo-Daten

Nur noch der Posteingang zeigt Beispieldaten.
