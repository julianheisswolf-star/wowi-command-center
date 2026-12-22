import { useRouter } from 'expo-router';
import { BellOff, Cake, ListTodo, TriangleAlert } from 'lucide-react-native';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useStore } from '@/store';
import { useHinweise } from '@/store/abgeleitet';
import { Karte, Leer, Trenner, Zeile } from '@/ui/basis';
import { Seite } from '@/ui/seite';
import { TERMINFARBE, useFarben } from '@/ui/thema';

export default function Hinweise() {
  const liste = useHinweise(), router = useRouter(), f = useFarben(), gesehen = useStore((s) => s.hinweiseGesehen);
  useEffect(() => gesehen(), [gesehen]);
  const stil = { warnung: { Icon: TriangleAlert, farbe: f.schlecht }, aufgabe: { Icon: ListTodo, farbe: f.akzent }, termin: { Icon: Cake, farbe: TERMINFARBE.geburtstag } };
  return <Seite titel="Hinweise">{liste.length ? <Karte style={{ paddingVertical: 4 }}>{liste.map((h, i) => <View key={h.id}>{i > 0 && <Trenner />}<Zeile {...stil[h.art]} titel={h.titel} unter={h.text} onPress={() => (h.ziel === '/kalender' ? router.navigate(h.ziel) : router.push(h.ziel))} /></View>)}</Karte> : <Leer Icon={BellOff} titel="Alles im Griff" text="Kein Angebot gefährdet, nichts überfällig." />}</Seite>;
}
