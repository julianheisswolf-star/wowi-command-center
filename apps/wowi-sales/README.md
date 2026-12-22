# WOWI SALES

Persönliche Vertriebs-App für das iPhone. React Native, Expo SDK 58, TypeScript.
Startet im **Demomodus**: Alle Firmen, Personen und Zahlen sind erfunden, das Schild DEMO steht auf jeder Hauptansicht.

## Auf dem iPhone starten

Du brauchst einmalig einen Mac oder PC mit [Node.js 22](https://nodejs.org) und die kostenlose App [Expo Go](https://apps.apple.com/de/app/expo-go/id982107779).

```bash
git clone https://github.com/julianheisswolf-star/wowi-command-center.git
cd wowi-command-center/apps/wowi-sales
npm ci
npm start
```

QR-Code mit der iPhone-Kamera scannen, Expo Go öffnet die App. iPhone und Rechner müssen im selben WLAN sein. Im Firmennetz klappt das oft nicht, dann `npm run start:tunnel`.

| Befehl | Zweck |
| --- | --- |
| `npm start` | Entwicklungsserver mit QR-Code |
| `npm run start:tunnel` | dasselbe über das Internet statt über das WLAN |
| `npm run ios` | iPhone-Simulator (nur Mac mit Xcode) |
| `npm run web` | im Browser |
| `npm run check` | Typprüfung und Tests |
| `npm run build:vorschau` | eine einzelne HTML-Datei zum Ausprobieren: `dist/vorschau.html` |

## Eigene App auf dem Home-Bildschirm

Expo Go läuft nur, solange der Rechner mitläuft. Für eine dauerhafte App braucht es das Apple Developer Program (99 US-Dollar im Jahr) und ein Expo-Konto:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --platform ios --profile preview
```

Die Kennung `eu.wowienergy.sales` in `app.json` ist ein Vorschlag. Vor dem ersten Build mit dem Unternehmen abstimmen, danach ist sie fest.

## Outlook verbinden

**Schneller Weg, geht schon in Expo Go.** Auf dem iPhone unter Einstellungen > Apps > Kalender > Kalenderaccounts das wowi-Konto als *Microsoft Exchange* hinzufügen. In der App: Profil > Schnittstellen > iPhone-Kalender wählen. Liest Termine samt Teams-Links. Neue Termine schreibt die App nur nach Rückfrage. Sperrt die IT fremde Kalender-Apps, geht dieser Weg nicht.

**Direkter Weg, zusätzlich Mails und To Do.** Braucht den eigenen Build und die IT:

1. In Microsoft Entra eine App vom Typ „Mobil und Desktop“ registrieren, Rückkehradresse `wowisales://auth`.
2. Delegierte Rechte freigeben, siehe `GRAPH_RECHTE` in `src/services/microsoft/graph.ts`. Das Recht zum Mailversand ist bewusst nicht dabei.
3. Mandanten-ID und Anwendungs-ID in der App unter Schnittstellen eintragen und anmelden. Es gibt kein Geheimnis in der App (OAuth mit PKCE).

## HubSpot

HubSpot verlangt beim Anmelden ein Client-Geheimnis. Das gehört nicht in eine App, weil es sich auslesen lässt. Nötig ist ein kleiner eigener Server, der es hält; seine Adresse kommt in `EXPO_PUBLIC_BACKEND_URL`. Die Umwandlung der Deals ist geschrieben und mit Beispieldaten getestet (`src/services/hubspot`), aber **noch nicht mit der Oberfläche verbunden**.

## Annahmen, die du prüfen musst

- **Provisionsmodell.** Voreingestellt: 6 %, ab 1,5 Mio. € 8 % nur auf den Umsatz darüber. Alternative als Vorlage: 6/7/8 % rückwirkend. Bei 1,6 Mio. € sind das 98.000 € oder 128.000 €.
- **Ziele.** Zwölf Monatsziele von 100.000 € ergeben 1,2 Mio. €, das Jahresziel ist 1 Mio. €. Das Quartalsziel von 250.000 € ist ein Viertel des Jahresziels.
- **Rechner.** Rechnet auf den Jahresumsatz, umschaltbar auf die ganze Laufzeit.
- **Status.** Vergleicht mit dem Soll nach vollendeten Arbeitstagen, der laufende Tag zählt noch nicht.
- **Feiertage.** Bayern, umstellbar. Mariä Himmelfahrt gilt dort nur in überwiegend katholischen Gemeinden.

## Was noch nicht geht

- Face ID: In Expo Go fragt iOS nach dem Gerätecode, Face ID kommt mit dem eigenen Build.
- Widgets und Push vom Server brauchen den eigenen Build und sind nicht gebaut. Lokale Erinnerungen gehen.
- Assistent: feste Regeln, kein KI-Modell. Sprachnotizen über das Diktat der iOS-Tastatur, Memos werden nicht verschriftlicht.
- Kein Abgleich zwischen Geräten. Daten liegen nur auf dem iPhone.
- App-Symbol: neutral gestaltet, kein Firmenlogo. Das Originallogo steht in `src/marke/logo.ts` und kommt von der Unternehmenswebsite. Vor einer Weitergabe der App das Marketing um Freigabe bitten.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/domain` | Berechnungen ohne Oberfläche, vollständig testbar |
| `src/data` | Beispieldaten |
| `src/store` | Zustand und Speicherung |
| `src/services` | iPhone-Kalender, Microsoft Graph, HubSpot, Gerätefunktionen |
| `src/ui` | Designsystem und Bausteine |
| `src/app` | Ansichten (Expo Router) |
| `tests` | automatische Tests |

## Sicherheit

Keine Schlüssel im Code. Zugangstoken liegen im iOS-Schlüsselbund, Outlook-Mails werden nicht gespeichert. Umsätze, Termine und Notizen liegen unverschlüsselt im geschützten App-Bereich; ihr Schutz ist der Gerätecode. Die App verschickt keine E-Mails und hat keine Statistik- oder Trackingdienste.
