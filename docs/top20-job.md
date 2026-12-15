# Tägliches Top-20-Update für Julians Command Center

Ziel: Jeden Morgen vor 7:00 (Europe/Berlin) die Top 20 Wohnungsunternehmen in Julians Gebiet
(PLZ 34–36, 60–65, 90–92, 95–99) neu bewerten und im Command Center anzeigen.

## Ablauf
1. `/mnt/project-files/data/top20-stammliste.json` lesen (Felder: n, ort, we, typ, sig, s).
2. Signal-Scan (täglich): Für jedes Unternehmen per Websuche nach Meldungen der letzten 14 Tage suchen
   (Neubau, Zukauf, Sanierung, Wärmewende/Fernwärme/Wärmepumpe, PV/Mieterstrom, Ausschreibung Energie
   oder Messdienst, Vorstandswechsel, Fernablesung/Heizkostenverordnung).
   - sig = 2: konkreter Energie-/Wärme-/Messdienst-Anlass oder Ausschreibung.
   - sig = 1: Wachstum oder Bauprojekt ohne direkten Energiebezug.
   - sig = 0: nichts Neues. Ältere Signale nach 60 Tagen auf 1, nach 180 Tagen auf 0 setzen.
   - s = ein Satz mit Datum, nur belegte Fakten. Nichts erfinden.
3. Montags zusätzlich Tiefen-Scan: neue Wohnungsunternehmen/Genossenschaften ab ca. 1.500 WE in den
   PLZ-Gebieten suchen und Bestandszahlen (we) der bestehenden Einträge prüfen.
4. JSON zurückschreiben (Feld `stand` = heutiges Datum, ISO).
5. Artifact `9a6225f1-1434-4a0a-8ed0-dd074bcf0d38` aktualisieren: Datei mit read_file/read_artifact holen,
   als HTML speichern, `node scripts/markt-einsetzen.mjs <html> <markt.json>` ausführen (Skript liegt im Repo
   `wowi-command-center` und als Kopie unter /mnt/project-files/data/markt-einsetzen.mjs), dann mit publish_files
   und base_version = gelesene Version veröffentlichen. Sonst nichts an der Seite ändern.
6. Kurzes Ergebnis (neue Signale, Rangänderungen in den Top 5) in `/mnt/project-files/data/top20-log.md`
   anhängen.

Bewertung (src/lib/ranking.ts, im HTML eingebaut): Größe (Sweet Spot 3.000–20.000 WE) + Beschaffungsweg (Genossenschaft/kirchlich
ohne Vergaberecht) + Signal × 12, normiert auf 100. Die Top 20 und Ränge berechnet die Seite selbst.
