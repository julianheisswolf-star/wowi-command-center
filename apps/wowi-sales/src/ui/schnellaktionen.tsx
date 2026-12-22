import { useRouter, type Href } from 'expo-router';
import { Calculator, CalendarPlus, ListPlus, MessageSquareText, Mic, PhoneCall, ScanLine, Trophy, type LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';
import { useOberflaeche } from '@/store';
import { T, Druck } from './basis';
import { Blatt } from './blatt';
import { MARKE, RADIUS, TERMINFARBE, useFarben } from './thema';

const AKTIONEN: { name: string; Icon: LucideIcon; farbe: string; ziel: Href }[] = [
  { name: 'Gespräch dokumentieren', Icon: MessageSquareText, farbe: MARKE.orange, ziel: '/neu/gespraech' },
  { name: 'Abschluss erfassen', Icon: Trophy, farbe: '#FFD27A', ziel: '/neu/abschluss' },
  { name: 'Neuer Termin', Icon: CalendarPlus, farbe: TERMINFARBE.aussen, ziel: '/neu/termin' },
  { name: 'Rückruf erstellen', Icon: PhoneCall, farbe: TERMINFARBE.rueckruf, ziel: { pathname: '/neu/termin', params: { art: 'rueckruf' } } },
  { name: 'Neue Aufgabe', Icon: ListPlus, farbe: TERMINFARBE.wiedervorlage, ziel: '/neu/aufgabe' },
  { name: 'Neue Sprachmemo', Icon: Mic, farbe: TERMINFARBE.geburtstag, ziel: '/neu/memo' },
  { name: 'Provisions\u00adrechner', Icon: Calculator, farbe: MARKE.orange, ziel: '/neu/rechner' },
  { name: 'Dokument scannen', Icon: ScanLine, farbe: '#A3ADB7', ziel: '/neu/scan' },
];
export function Schnellaktionen() {
  const { schnell, zeigeSchnell } = useOberflaeche(), router = useRouter(), f = useFarben();
  return (
    <Blatt offen={schnell} zu={() => zeigeSchnell(false)} name="Schnellaktionen">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {AKTIONEN.map((a) => (
          <Druck key={a.name} name={a.name.replace('\u00ad', '')} hit={0} onPress={() => { zeigeSchnell(false); router.push(a.ziel); }} style={{ flexBasis: '45%', flexGrow: 1, minHeight: 68, borderRadius: RADIUS.mittel + 4, borderCurve: 'continuous', backgroundColor: f.erhoben, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 13, paddingVertical: 10 }}>
            <a.Icon size={22} color={f.hell ? f.text : a.farbe} strokeWidth={1.9} />
            <T s="fett" g="klein" zeilen={2} style={{ flex: 1 }}>{a.name}</T>
          </Druck>
        ))}
      </View>
    </Blatt>
  );
}
