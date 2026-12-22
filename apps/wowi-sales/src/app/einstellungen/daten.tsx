import { Database, RotateCcw, Trash2, UserRound } from 'lucide-react-native';
import { frage } from '@/services/geraet';
import { useOberflaeche, useStore } from '@/store';
import { Karte, T, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';

export default function Daten() {
  const { modus, ladeDemo, eigeneDaten } = useStore(), melde = useOberflaeche((s) => s.melde), demo = modus === 'demo';
  return (
    <Seite titel="Daten">
      <Karte style={{ paddingVertical: 4 }}>
        <Zeile Icon={Database} titel={demo ? 'Demomodus' : 'Eigene Daten'} unter={demo ? 'Alle Firmen, Personen und Zahlen sind erfunden.' : 'Nur was du erfasst oder verbindest.'} /><Trenner />
        {demo ? <><Zeile Icon={UserRound} titel="Mit eigenen Daten starten" unter="Entfernt die Beispiele, behält deine Einstellungen" onPress={() => frage('Eigene Daten nutzen?', 'Beispieldaten und alles, was du darin erfasst hast, werden entfernt. Einstellungen, Memos und Scans bleiben.', 'Starten', () => { eigeneDaten(); melde('Bereit für deine Zahlen'); })} /><Trenner /><Zeile Icon={RotateCcw} titel="Beispieldaten zurücksetzen" onPress={() => { ladeDemo(); melde('Beispieldaten zurückgesetzt'); }} /></>
          : <Zeile Icon={Trash2} farbe="#FF7F6B" titel="Zurück in den Demomodus" unter="Löscht deine erfassten Daten" onPress={() => frage('Eigene Daten löschen?', 'Alle erfassten Abschlüsse, Termine, Aufgaben und Gespräche werden endgültig gelöscht.', 'Löschen', () => { ladeDemo(); melde('Demomodus aktiv'); }, true)} />}
      </Karte>
      <T ton="leise">Alles bleibt auf diesem iPhone. Zugangsdaten liegen im Schlüsselbund von iOS, Outlook-Mails werden nicht gespeichert. Die App verschickt keine E-Mails und schreibt nur nach deiner Bestätigung in fremde Kalender.</T>
      <T ton="leise">Einen Abgleich zwischen Geräten gibt es noch nicht. Löschst du die App, sind die erfassten Daten weg, sofern kein iPhone-Backup existiert.</T>
    </Seite>
  );
}
